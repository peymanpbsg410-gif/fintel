"""Local Fintelmp web server and TSETMC quote adapter.

Uses only Python's standard library. The server binds to loopback so it is
available to this computer only.
"""

from __future__ import annotations

import json
import gzip
import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import threading
import time
import unicodedata
from contextlib import contextmanager
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, datetime, timedelta, timezone
from http.cookies import SimpleCookie
from html import unescape as html_unescape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, quote, urlencode, urlsplit
from urllib.request import Request, urlopen

import tablo_watch


ROOT = Path(__file__).resolve().parent
AUTH_FILE = Path(os.environ.get("FINTELMP_AUTH_FILE", str(ROOT / ".fintelmp-auth.json")))
_history_base_dir = AUTH_FILE.parent if AUTH_FILE.parent != ROOT else ROOT / "data"
MARKET_HISTORY_DIR = Path(os.environ.get("FINTELMP_HISTORY_DIR", str(_history_base_dir / "market-history")))
SHAREHOLDER_HISTORY_DIR = Path(os.environ.get("FINTELMP_SHAREHOLDER_HISTORY_DIR", str(_history_base_dir / "shareholder-history")))
SHAREHOLDER_DEFAULT_CAPTURE_TIMES = ("09:00", "13:00", "18:00")
SHAREHOLDER_CAPTURE_GRACE_SECONDS = 60
SHAREHOLDER_SETTINGS_PATH = SHAREHOLDER_HISTORY_DIR / "settings.json"
SHAREHOLDER_STATUS_PATH = SHAREHOLDER_HISTORY_DIR / "status.json"
MARKET_HISTORY_START_DATE = date(2026, 12, 7)  # 1405/09/16 in the Tehran calendar.
MARKET_HISTORY_DEFAULT_BACKUP_TIME = "21:00"
TEHRAN_TZ = timezone(timedelta(hours=3, minutes=30), name="Asia/Tehran")
AUTH_SESSION_SECONDS = 12 * 60 * 60
AUTH_PBKDF2_ROUNDS = 310_000
MIN_PASSWORD_LENGTH = 12
AUTH_LOGIN_WINDOW_SECONDS = 15 * 60
AUTH_LOGIN_MAX_ATTEMPTS = 10
STATIC_ASSET_PATHS = frozenset({"/", "/index.html", "/script.js", "/shareholders.js", "/ytm-calculator.js", "/bond-calculator.html", "/tablo-watch.html", "/tablo-watch.js", "/bond-yield.js", "/bond-database.js", "/calculator-messages.js", "/style.css", "/fjord-jade.css", "/fintelmp-logo.svg", "/market-symbols.svg"})
_auth_lock = threading.Lock()
_auth_sessions: dict[str, tuple[str, str, float]] = {}
_auth_login_failures: dict[str, list[float]] = {}
_market_history_lock = threading.RLock()
_market_history_current_date: str | None = None
_market_history_current_archive: dict | None = None
HOST = os.environ.get("FINTELMP_HOST", "127.0.0.1")
PORT = int(os.environ.get("FINTELMP_PORT", os.environ.get("DEBTLENS_PORT", "5000")))
TSETMC_API = "https://cdn.tsetmc.com/api"
REQUEST_TIMEOUT_SECONDS = 9
INSTRUMENT_CACHE_SECONDS = 24 * 60 * 60
QUOTE_CACHE_SECONDS = 8
MAX_SYMBOLS = 20
MARKET_CACHE_SECONDS = 60
MARKET_QUOTE_CACHE_SECONDS = 180
MARKET_ARAD_QUOTE_CACHE_SECONDS = 300
MARKET_QUOTE_WORKERS = 4
DEBT_MARKET_PARAMS = {
    "market": 0,
    "industrialGroup": "",
    "paperTypes": list(range(1, 10)),
    "showTraded": "false",
    "withBestLimits": "false",
    "hEven": "0",
    "RefID": "0",
}
DEBT_MARKET_MAP_PARAMS = {
    "market": "TseDebt-OtcDebt-",
    "size": "1920",
    "sector": "0",
    "typeSelected": "1",
    "hEven": "0",
}
DEBT_MARKET_TYPES = {208, 306, 706}

_cache_lock = threading.Lock()
_instrument_cache: dict[str, tuple[float, dict]] = {}
_quote_cache: dict[str, tuple[float, dict]] = {}
_market_quote_cache: dict[str, tuple[float, dict]] = {}
_shareholder_cache: dict[str, tuple[float, dict]] = {}
SHAREHOLDER_CACHE_SECONDS = 900
_shareholder_isin_cache: dict[str, tuple[float, str]] = {}
SHAREHOLDER_ISIN_CACHE_SECONDS = 24 * 60 * 60
REFERENCE_DB_PATH = Path(os.environ.get("FINTELMP_REFERENCE_DB", str(_history_base_dir / "reference.sqlite3")))
_market_refresh_lock = threading.Lock()
_market_cache: tuple[float, dict] | None = None
_market_latest_disk_load_lock = threading.Lock()
_market_latest_disk_loaded = False
_market_background_refresh_lock = threading.Lock()
_market_background_refresh_active = False
_market_history_capture_lock = threading.Lock()
_market_history_capture_days: set[str] = set()
_shareholder_history_capture_lock = threading.Lock()
_shareholder_history_capture_slots: set[str] = set()
_shareholder_history_last_attempt: dict[str, float] = {}
_shareholder_history_settings_lock = threading.RLock()
_shareholder_history_status_lock = threading.Lock()
_shareholder_history_status: dict | None = None

IFB_YTM_URL = "https://www.ifb.ir/ytm.aspx"
IFB_MARKET_MAKER_URL = "https://www.ifb.ir/MarketMaker/MarketMakingAuctionBasedList.aspx"
IFB_CATALOG_CACHE_SECONDS = 24 * 60 * 60
IFB_MARKET_MAKER_CACHE_SECONDS = 300
IFB_DETAIL_CACHE_SECONDS = 21600
IFB_REQUEST_TIMEOUT_SECONDS = 25
_ifb_cache_lock = threading.Lock()
_ifb_market_maker_lock = threading.Lock()
_ifb_catalog_cache: tuple[float, dict] | None = None
_ifb_market_maker_cache: tuple[float, dict] | None = None
_ifb_detail_cache: dict[str, tuple[float, dict]] = {}


class QuoteError(Exception):
    def __init__(self, message: str, candidates: list[str] | None = None):
        super().__init__(message)
        self.candidates = candidates or []


def _read_auth_users() -> list[dict]:
    if not AUTH_FILE.exists():
        return []
    with AUTH_FILE.open("r", encoding="utf-8") as auth_file:
        data = json.load(auth_file)
    users = data.get("users", []) if isinstance(data, dict) else []
    return users if isinstance(users, list) else []


def _save_auth_users(users: list[dict]) -> None:
    temporary = AUTH_FILE.with_suffix(".tmp")
    with temporary.open("w", encoding="utf-8") as auth_file:
        json.dump({"users": users}, auth_file, ensure_ascii=False, indent=2)
    os.replace(temporary, AUTH_FILE)


def _make_password_record(username: str, password: str, role: str) -> dict:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, AUTH_PBKDF2_ROUNDS)
    return {"username": username, "salt": salt.hex(), "password_hash": digest.hex(), "role": role}


def normalized_symbol(value: object) -> str:
    text = unicodedata.normalize("NFKC", str(value or ""))
    text = text.replace("ي", "ی").replace("ك", "ک").replace("ۀ", "ه")
    text = text.translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789"))
    return re.sub(r"\s+", "", text).casefold()


def fetch_ifb_html(url: str) -> str:
    request = Request(
        url,
        headers={
            "Accept": "text/html,application/xhtml+xml",
            "Referer": "https://www.ifb.ir/",
            "User-Agent": "Mozilla/5.0 (compatible; FintelmpLocal/1.0)",
        },
    )
    try:
        with urlopen(request, timeout=IFB_REQUEST_TIMEOUT_SECONDS) as response:
            return response.read().decode("utf-8-sig", errors="replace")
    except (HTTPError, URLError, TimeoutError, OSError) as exc:
        raise QuoteError(f"دریافت اطلاعات از فرابورس ناموفق بود: {exc}") from exc


def _ifb_text(markup: str) -> str:
    markup = re.sub(r"(?is)<(script|style)\b[^>]*>.*?</\1>", " ", markup)
    markup = re.sub(r"(?is)<br\b[^>]*>", " ", markup)
    markup = re.sub(r"(?is)<[^>]+>", " ", markup)
    return re.sub(r"\s+", " ", html_unescape(markup)).strip()


def _ifb_digits(value: object) -> str:
    digit_map = str.maketrans(
        "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩",
        "01234567890123456789",
    )
    return unicodedata.normalize("NFKC", str(value or "")).translate(digit_map)


def _ifb_number(value: object, percent: bool = False) -> float | None:
    text = _ifb_digits(value).strip()
    text = text.replace("٪", "").replace("%", "").replace("٫", ".")
    if percent:
        text = text.replace("/", ".").replace(",", ".")
    else:
        text = text.replace(",", "").replace("٬", "")
    match = re.search(r"[-+]?\d+(?:\.\d+)?", text)
    if not match:
        return None
    try:
        return float(match.group(0))
    except ValueError:
        return None


def _ifb_money(value: object) -> float | None:
    text = _ifb_digits(value).strip().replace(" ", "")
    if not text:
        return None
    # IFB presents fractional rials with a slash (for example 115,315/07).
    if "/" in text:
        text = text.replace(",", "").replace("٬", "").replace("/", ".")
    else:
        text = text.replace(",", "").replace("٬", "").replace("٫", ".")
    match = re.search(r"[-+]?\d+(?:\.\d+)?", text)
    if not match:
        return None
    try:
        return float(match.group(0))
    except ValueError:
        return None


def _ifb_coupon_payments(page: str, face_value: float | None) -> list[dict]:
    table = re.search(
        r'(?is)<table\b[^>]*\bid=["\']ContentPlaceHolder1_grdPBs["\'][^>]*>(.*?)</table>',
        page,
    )
    if not table:
        return []
    payments: dict[tuple[str, float], dict] = {}
    for row in re.finditer(r"(?is)<tr\b[^>]*>(.*?)</tr>", table.group(1)):
        cells = re.findall(r"(?is)<t[dh]\b[^>]*>(.*?)</t[dh]>", row.group(1))
        if len(cells) < 2:
            continue
        date = _ifb_date(_ifb_text(cells[0]))
        amount = _ifb_money(_ifb_text(cells[1]))
        if not date or amount is None:
            continue
        # The IFB grid also lists redemption of face value on maturity.
        if face_value is not None and abs(amount - face_value) < 0.01:
            continue
        payments[(date, amount)] = {"date": date, "amount": amount}
    return sorted(payments.values(), key=lambda payment: payment["date"], reverse=True)


def _ifb_date(value: object) -> str:
    text = _ifb_digits(value).strip()
    match = re.search(r"(?<!\d)(\d{4})[./-](\d{1,2})[./-](\d{1,2})(?!\d)", text)
    if not match:
        return text
    year, month, day = (int(part) for part in match.groups())
    return f"{year:04d}/{month:02d}/{day:02d}"


def _ifb_table_rows(markup: str):
    for row_match in re.finditer(r"(?is)<tr\b[^>]*>(.*?)</tr>", markup):
        cells = [
            _ifb_text(cell_match.group(1))
            for cell_match in re.finditer(
                r"(?is)<t[dh]\b[^>]*>(.*?)</t[dh]>",
                row_match.group(1),
            )
        ]
        if cells:
            yield cells


def _ifb_interval_months(value: object) -> int | None:
    text = _ifb_digits(value).strip()
    if not text:
        return None
    if "سالانه" in text:
        return 12
    amount = _ifb_number(text)
    if amount is None:
        word_amounts = {"شش": 6, "سه": 3, "دو": 2, "یک": 1, "يک": 1}
        amount = next((number for word, number in word_amounts.items() if word in text), None)
    if amount is None:
        return None
    if "سال" in text or "ساله" in text:
        return int(amount * 12)
    if "ماه" in text:
        return int(amount)
    if "سالانه" in text:
        return 12
    return int(amount) if amount in (1, 2, 3, 4, 6, 12) else None


def get_ifb_catalog(force_refresh: bool = False) -> dict:
    global _ifb_catalog_cache
    now = time.time()
    with _ifb_cache_lock:
        if not force_refresh and _ifb_catalog_cache and now - _ifb_catalog_cache[0] < IFB_CATALOG_CACHE_SECONDS:
            return _ifb_catalog_cache[1]
        page = fetch_ifb_html(IFB_YTM_URL)
        ids_by_symbol: dict[str, str] = {}
        for option in re.finditer(r"(?is)<option\b([^>]*)>(.*?)</option>", page):
            value = re.search(r"(?i)\bvalue\s*=\s*[\"']?(\d+)", option.group(1))
            symbol = _ifb_text(option.group(2))
            if value and symbol:
                ids_by_symbol[normalized_symbol(symbol)] = value.group(1)

        ytm_table_ids = {
            "contentplaceholder1_grdytm",
            "contentplaceholder1_grdytmforkhazaneh",
        }
        ytm_rows = []
        for table_match in re.finditer(r"(?is)<table\b([^>]*)>(.*?)</table>", page):
            table_attrs, table_markup = table_match.groups()
            table_id = re.search(r"""(?i)\bid\s*=\s*["']([^"']+)["']""", table_attrs)
            if table_id and table_id.group(1).casefold() in ytm_table_ids:
                ytm_rows.extend(_ifb_table_rows(table_markup))

        yields_by_symbol: dict[str, dict] = {}
        for cells in ytm_rows:
            if len(cells) < 6 or not re.fullmatch(r"\d+", _ifb_digits(cells[0]).strip()):
                continue
            symbol = cells[1]
            key = normalized_symbol(symbol)
            if not key:
                continue
            record = {
                "symbol": symbol,
                "ifbId": ids_by_symbol.get(key),
                "ifbUrl": None,
                "ifbPrice": _ifb_number(cells[2]),
                "ytmDate": _ifb_date(cells[3]),
                "maturityDate": _ifb_date(cells[4]),
                "ytm": _ifb_number(cells[5], percent=True),
            }
            if record["ifbId"]:
                record["ifbUrl"] = (
                    "https://www.ifb.ir/Instrumentsmfi.aspx?id="
                    + record["ifbId"]
                )
            yields_by_symbol[key] = record

        result = {
            "success": True,
            "source": "IFB",
            "count": len(yields_by_symbol),
            "data": list(yields_by_symbol.values()),
        }
        _ifb_catalog_cache = (now, result)
        return result


def get_ifb_market_makers() -> dict[str, str]:
    global _ifb_market_maker_cache
    now = time.time()
    with _ifb_market_maker_lock:
        if _ifb_market_maker_cache and now - _ifb_market_maker_cache[0] < IFB_MARKET_MAKER_CACHE_SECONDS:
            return _ifb_market_maker_cache[1]
        try:
            page = fetch_ifb_html(IFB_MARKET_MAKER_URL)
            makers: dict[str, str] = {}
            for cells in _ifb_table_rows(page):
                if len(cells) < 2 or normalized_symbol(cells[0]) == normalized_symbol("نماد"):
                    continue
                symbol_key = normalized_symbol(cells[0])
                if symbol_key:
                    makers[symbol_key] = cells[1]
        except QuoteError:
            makers = {}
        _ifb_market_maker_cache = (now, makers)
        return makers


def get_ifb_instrument_details(symbol: str, include_market_maker: bool = True, force_refresh: bool = False) -> dict:
    requested_key = normalized_symbol(symbol)
    catalog = get_ifb_catalog()
    market_record = next(
        (
            row for row in catalog["data"]
            if normalized_symbol(row.get("symbol")) == requested_key
        ),
        None,
    )
    if not market_record or not market_record.get("ifbId"):
        raise QuoteError("نماد در فهرست فرابورس پیدا نشد.")

    instrument_id = str(market_record["ifbId"])
    now = time.time()
    with _ifb_cache_lock:
        cached = _ifb_detail_cache.get(instrument_id)
        cached_result = dict(cached[1]) if not force_refresh and cached and now - cached[0] < IFB_DETAIL_CACHE_SECONDS else None

    if cached_result is not None:
        if include_market_maker:
            cached_result["marketMaker"] = get_ifb_market_makers().get(requested_key)
        return cached_result

    page = fetch_ifb_html(
        "https://www.ifb.ir/Instrumentsmfi.aspx?id=" + quote(instrument_id)
    )
    labels = {
        normalized_symbol("نام اوراق"): "name",
        normalized_symbol("نام اوراق بهادار"): "name",
        normalized_symbol("عنوان اوراق"): "name",
        normalized_symbol("نام ابزار"): "name",
        normalized_symbol("تاریخ انتشار"): "issueDate",
        normalized_symbol("تاریخ سررسید"): "maturityDate",
        normalized_symbol("تاریخ پرداخت اولین سود"): "firstCouponDate",
        normalized_symbol("مواعد پرداخت سود"): "couponInterval",
        normalized_symbol("ناشر"): "issuer",
        normalized_symbol("نرخ سود اسمی"): "couponRate",
        normalized_symbol("مبلغ اسمی هر ورقه"): "faceValue",
        normalized_symbol("نوع ابزار"): "instrumentType",
    }
    fields: dict[str, str] = {}
    for cells in _ifb_table_rows(page):
        if len(cells) < 2:
            continue
        field = labels.get(normalized_symbol(cells[0].rstrip(":：")))
        if field:
            fields[field] = cells[1]

    face_value = _ifb_money(fields.get("faceValue"))
    coupon_payments = _ifb_coupon_payments(page, face_value)
    result = {
        "success": True,
        "symbol": market_record["symbol"],
        "ifbId": instrument_id,
        "ifbUrl": market_record["ifbUrl"],
        "source": "IFB",
        "name": fields.get("name"),
        "ytm": market_record.get("ytm"),
        "ytmDate": market_record.get("ytmDate"),
        "ifbPrice": market_record.get("ifbPrice"),
        "issueDate": fields.get("issueDate"),
        "maturityDate": fields.get("maturityDate") or market_record.get("maturityDate"),
        "firstCouponDate": fields.get("firstCouponDate"),
        "couponInterval": fields.get("couponInterval"),
        "couponIntervalMonths": _ifb_interval_months(fields.get("couponInterval")),
        "issuer": fields.get("issuer"),
        "couponRate": _ifb_number(fields.get("couponRate"), percent=True),
        "faceValue": face_value,
        "couponPayments": coupon_payments,
        "instrumentType": fields.get("instrumentType"),
        "marketMaker": None,
    }
    with _ifb_cache_lock:
        _ifb_detail_cache[instrument_id] = (now, result)
    if include_market_maker:
        return {**result, "marketMaker": get_ifb_market_makers().get(requested_key)}
    return result

def fetch_json(url: str) -> dict | list:
    request = Request(
        url,
        headers={
            "Accept": "application/json",
            "Referer": "https://www.tsetmc.com/",
            "User-Agent": "Mozilla/5.0 (compatible; FintelmpLocal/1.0)",
        },
    )
    try:
        with tablo_watch.tsetmc_urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
            return json.loads(response.read().decode("utf-8-sig"))
    except tablo_watch.TsetmcRateLimited as exc:
        raise QuoteError(str(exc)) from exc
    except HTTPError as exc:
        raise QuoteError(f"منبع بازار پاسخ HTTP {exc.code} برگرداند.") from exc
    except (URLError, TimeoutError, OSError) as exc:
        raise QuoteError(f"ارتباط با منبع بازار برقرار نشد: {exc}") from exc
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise QuoteError("پاسخ منبع بازار JSON معتبر نبود.") from exc


def instrument_rows(payload: dict | list) -> list[dict]:
    if isinstance(payload, list):
        return [row for row in payload if isinstance(row, dict)]
    if isinstance(payload, dict):
        for key in ("instrumentSearch", "instruments", "data", "result", "results"):
            rows = payload.get(key)
            if isinstance(rows, list):
                return [row for row in rows if isinstance(row, dict)]
    return []


def resolve_instrument(symbol: str) -> dict:
    cache_key = normalized_symbol(symbol)
    now = time.monotonic()
    with _cache_lock:
        cached = _instrument_cache.get(cache_key)
        if cached and now - cached[0] < INSTRUMENT_CACHE_SECONDS:
            return cached[1]

    # TSETMC symbols are written without the visual space used in Fintelmp.
    search_term = re.sub(r"\s+", "", unicodedata.normalize("NFKC", symbol)).strip()
    url = f"{TSETMC_API}/Instrument/GetInstrumentSearch/{quote(search_term, safe='')}"
    rows = instrument_rows(fetch_json(url))
    exact = [
        row
        for row in rows
        if normalized_symbol(row.get("lVal18AFC") or row.get("symbol") or row.get("ticker")) == cache_key
    ]

    if not exact:
        prefix = [
            row
            for row in rows
            if normalized_symbol(row.get("lVal18AFC") or row.get("symbol") or row.get("ticker")).startswith(cache_key)
        ]
        if len(prefix) == 1:
            exact = prefix
        elif len(prefix) > 1:
            names = [str(row.get("lVal18AFC") or row.get("lVal30") or "") for row in prefix[:5]]
            raise QuoteError(f"نماد «{symbol}» کوتاه یا مبهم است.", names)

    if not exact:
        raise QuoteError(f"نماد «{symbol}» در جست‌وجوی منبع بازار پیدا نشد.")
    if len(exact) > 1:
        names = [str(row.get("lVal30") or row.get("lVal18AFC") or "") for row in exact[:5]]
        raise QuoteError(f"برای نماد «{symbol}» چند شناسه پیدا شد؛ انتخاب دقیق لازم است.", names)

    row = exact[0]
    ins_code = str(row.get("insCode") or "").strip()
    if not ins_code:
        raise QuoteError(f"شناسه بازار نماد «{symbol}» در پاسخ وجود نداشت.")
    resolved = {"insCode": ins_code, "source_symbol": str(row.get("lVal18AFC") or symbol)}
    with _cache_lock:
        _instrument_cache[cache_key] = (now, resolved)
    return resolved


def closing_price(ins_code: str) -> dict:
    now = time.monotonic()
    with _cache_lock:
        cached = _quote_cache.get(ins_code)
        if cached and now - cached[0] < QUOTE_CACHE_SECONDS:
            return cached[1]

    payload = fetch_json(f"{TSETMC_API}/ClosingPrice/GetClosingPriceInfo/{quote(ins_code, safe='')}")
    info = payload.get("closingPriceInfo") if isinstance(payload, dict) else None
    if not isinstance(info, dict):
        raise QuoteError("اطلاعات قیمت پایانی در پاسخ منبع بازار وجود نداشت.")

    result = {
        "last": info.get("pDrCotVal"),
        "close": info.get("pClosing"),
        "volume": info.get("qTotTran5J"),
        "trade_value": info.get("qTotCap"),
        "price_yesterday": info.get("priceYesterday"),
        "trade_date": info.get("dEven"),
        "trade_time": info.get("hEven"),
    }
    if not any(isinstance(result[key], (int, float)) and result[key] > 0 for key in ("last", "close")):
        raise QuoteError("منبع بازار برای این نماد هنوز قیمت معتبر ندارد.")
    with _cache_lock:
        _quote_cache[ins_code] = (now, result)
    return result


def market_closing_price(
    ins_code: str,
    cache_seconds: int = MARKET_QUOTE_CACHE_SECONDS,
    include_daily_history: bool = False,
) -> dict:
    """Return the latest stored trade price, including on no-trade days."""
    now = time.monotonic()
    with _cache_lock:
        cached = _market_quote_cache.get(ins_code)
        if cached and now - cached[0] < cache_seconds:
            return cached[1]

    payload = fetch_json(f"{TSETMC_API}/ClosingPrice/GetClosingPriceInfo/{quote(ins_code, safe='')}")
    info = payload.get("closingPriceInfo") if isinstance(payload, dict) else None
    if not isinstance(info, dict):
        raise QuoteError("اطلاعات قیمت آخرین معامله در پاسخ منبع بازار وجود نداشت.")

    last = _number(info.get("pDrCotVal"))
    close = _number(info.get("pClosing"))
    result = {
        "last": last if last and last > 0 else None,
        "close": close if close and close > 0 else None,
        "volume": _number(info.get("qTotTran5J")),
        "trade_value": _number(info.get("qTotCap")),
        "price_yesterday": _number(info.get("priceYesterday")),
        "trade_date": info.get("dEven"),
        "trade_time": info.get("hEven"),
    }
    if include_daily_history and (not result["volume"] or result["volume"] <= 0 or not result["trade_date"]):
        try:
            daily_payload = fetch_json(
                f"{TSETMC_API}/ClosingPrice/GetClosingPriceDailyList/"
                f"{quote(ins_code, safe='')}/10"
            )
            daily_rows = daily_payload.get("closingPriceDaily", []) if isinstance(daily_payload, dict) else []
            for daily in daily_rows if isinstance(daily_rows, list) else []:
                if not isinstance(daily, dict):
                    continue
                daily_volume = _number(daily.get("qTotTran5J")) or 0
                daily_trades = _number(daily.get("zTotTran")) or 0
                daily_last = _number(daily.get("pDrCotVal"))
                if daily_volume <= 0 or daily_trades <= 0 or not daily_last or daily_last <= 0:
                    continue
                result.update({
                    "last": daily_last,
                    "close": _number(daily.get("pClosing")) or result["close"],
                    "volume": daily_volume,
                    "trade_value": _number(daily.get("qTotCap")) or result["trade_value"],
                    "price_yesterday": _number(daily.get("priceYesterday")) or result["price_yesterday"],
                    "trade_date": daily.get("dEven"),
                    "trade_time": daily.get("hEven"),
                })
                break
        except Exception:
            # Preserve the latest stored quote if the optional trade history is unavailable.
            pass
    with _cache_lock:
        _market_quote_cache[ins_code] = (now, result)
    return result


def get_symbol_quote(symbol: str) -> dict:
    instrument = resolve_instrument(symbol)
    quote_data = closing_price(instrument["insCode"])
    trade_value = quote_data["trade_value"]
    return {
        "symbol": symbol,
        "source_symbol": instrument["source_symbol"],
        "last": quote_data["last"],
        "close": quote_data["close"],
        "volume": quote_data["volume"],
        "tradeValue": trade_value,
        "value_m_toman": trade_value / 10_000_000 if isinstance(trade_value, (int, float)) else None,
        "timestamp": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }


def _market_rows(payload: dict | list) -> list[dict]:
    if isinstance(payload, list):
        return [row for row in payload if isinstance(row, dict)]
    if isinstance(payload, dict):
        for key in ("marketwatch", "marketWatch", "marketMap", "market_map", "data", "items", "result", "results"):
            rows = payload.get(key)
            if isinstance(rows, list):
                return [row for row in rows if isinstance(row, dict)]
    return []


def _number(value: object) -> float | int | None:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, (int, float)):
        return value
    try:
        return float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return None


_reference_init_lock = threading.Lock()
_reference_initialized = False
_reference_db_local = threading.local()


@contextmanager
def _reference_db():
    global _reference_initialized
    if not _reference_initialized:
        with _reference_init_lock:
            if not _reference_initialized:
                REFERENCE_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
                initial = sqlite3.connect(str(REFERENCE_DB_PATH), timeout=15)
                try:
                    initial.execute("PRAGMA journal_mode=WAL")
                    initial.execute("""CREATE TABLE IF NOT EXISTS instruments (
                        ins_code TEXT PRIMARY KEY, isin TEXT, symbol TEXT NOT NULL, name TEXT,
                        category TEXT, static_json TEXT NOT NULL DEFAULT '{}', active INTEGER NOT NULL DEFAULT 1,
                        updated_at TEXT NOT NULL)""")
                    initial.execute("DROP INDEX IF EXISTS instruments_isin_unique")
                    initial.execute("CREATE INDEX IF NOT EXISTS instruments_isin_idx ON instruments(isin)")
                    initial.execute("""CREATE TABLE IF NOT EXISTS bond_database (
                        symbol_key TEXT PRIMARY KEY, symbol TEXT NOT NULL, official_json TEXT NOT NULL DEFAULT '{}',
                        manual_json TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL)""")
                    bond_columns = {row[1] for row in initial.execute("PRAGMA table_info(bond_database)")}
                    if "manual_lock" not in bond_columns:
                        initial.execute("ALTER TABLE bond_database ADD COLUMN manual_lock INTEGER NOT NULL DEFAULT 0")
                        initial.execute("UPDATE bond_database SET manual_lock=1 WHERE manual_json NOT IN ('{}', '') OR official_json IN ('{}', '')")
                    if "freeze_updates" not in bond_columns:
                        initial.execute("ALTER TABLE bond_database ADD COLUMN freeze_updates INTEGER NOT NULL DEFAULT 0")
                    initial.execute("""CREATE TABLE IF NOT EXISTS shared_fee_settings (
                        id INTEGER PRIMARY KEY CHECK(id=1), rows_json TEXT NOT NULL,
                        revision INTEGER NOT NULL, updated_at TEXT NOT NULL)""")
                    initial.execute("""CREATE TABLE IF NOT EXISTS calculator_message_settings (username TEXT PRIMARY KEY, channel TEXT NOT NULL, chat_id TEXT NOT NULL, sms_phone TEXT NOT NULL, bot_token TEXT NOT NULL)""")
                    initial.commit()
                finally:
                    initial.close()
                _reference_initialized = True
    connection = getattr(_reference_db_local, "connection", None)
    if connection is None:
        connection = sqlite3.connect(str(REFERENCE_DB_PATH), timeout=15)
        _reference_db_local.connection = connection
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise


def _get_reference_map(include_inactive: bool = False) -> dict[str, dict]:
    with _reference_db() as connection:
        query = "SELECT * FROM instruments" + ("" if include_inactive else " WHERE active=1")
        rows = connection.execute(query).fetchall()
    result = {}
    for row in rows:
        try:
            static = json.loads(row["static_json"] or "{}")
        except ValueError:
            static = {}
        result[row["ins_code"]] = {"insCode": row["ins_code"], "isin": row["isin"],
            "symbol": row["symbol"], "name": row["name"], "category": row["category"], **static}
    return result


def get_reference_instrument(ins_code: str) -> dict | None:
    with _reference_db() as connection:
        row = connection.execute("SELECT * FROM instruments WHERE ins_code=? AND active=1", (str(ins_code),)).fetchone()
    if not row:
        return None
    try:
        static = json.loads(row["static_json"] or "{}")
    except ValueError:
        static = {}
    return {"insCode": row["ins_code"], "isin": row["isin"], "symbol": row["symbol"],
            "name": row["name"], "category": row["category"], **static}


_bond_sync_lock = threading.Lock()
_bond_sync_status = {"running": False, "message": ""}
_bond_fields = ("name", "issueDate", "maturityDate", "couponRate", "couponIntervalMonths", "faceValue", "description", "firstCouponDate")


def _bond_matured(value, today):
    match = re.fullmatch(r"(1[2-5]\d\d)/(0[1-9]|1[0-2])/(0[1-9]|[12]\d|3[01])", _ifb_date(value))
    if not match or (int(match[2]) > 6 and int(match[3]) > 30):
        return False
    return "".join(match.groups()) <= today


def _bond_board_alias_pair(first, second):
    first, second = normalized_symbol(first), normalized_symbol(second)
    short, long = sorted((first, second), key=len)
    return bool(re.fullmatch(r"اراد\d{3}", short) and len(long) == len(short) + 1 and long.startswith(short) and long[-1] in "1234")


def _bond_database_upsert_official(catalog, records):
    by_symbol = {}
    for row in catalog.get("data", []):
        symbol = str(row.get("symbol") or "").strip()
        if symbol:
            by_symbol[normalized_symbol(symbol)] = {"symbol": symbol, **{key: row[key] for key in (*_bond_fields, "ifbId", "ifbUrl") if row.get(key) not in (None, "")}}
    for record in records:
        symbol = record[2]
        key = normalized_symbol(symbol)
        detail = json.loads(record[5] or "{}")
        item = by_symbol.setdefault(key, {"symbol": symbol})
        if record[1]:
            item["isin"] = _normalize_shareholder_isin(record[1])
        if record[3]:
            item["name"] = record[3]
        item.update({field: detail[field] for field in _bond_fields if detail.get(field) not in (None, "")})
    updated = datetime.now(TEHRAN_TZ).isoformat(timespec="seconds")
    with _reference_db() as connection:
        locked = connection.execute("SELECT symbol_key,official_json FROM bond_database WHERE manual_lock=1 OR freeze_updates=1").fetchall()
        isins = {}
        for record in records:
            key = normalized_symbol(record[2])
            isin = _normalize_shareholder_isin(record[1])
            if key and isin:
                isins.setdefault(key, set()).add(isin)
        for key, item in by_symbol.items():
            isin = _normalize_shareholder_isin(item.get("isin"))
            if isin:
                isins.setdefault(key, set()).add(isin)
        protected = set()
        protected_isins = set()
        for row in locked:
            protected.add(row["symbol_key"])
            protected_isins.update(isins.get(row["symbol_key"], set()))
            saved_isin = _normalize_shareholder_isin(json.loads(row["official_json"] or "{}").get("isin"))
            if saved_isin:
                protected_isins.add(saved_isin)
        for key, known in isins.items():
            if known & protected_isins:
                protected.add(key)
        for key in list(protected):
            if re.fullmatch(r"اراد\d{3}", key):
                protected.update(key + board for board in "1234" if key + board in by_symbol)
            elif re.fullmatch(r"اراد\d{3}[1-4]", key) and key[:-1] in by_symbol:
                protected.add(key[:-1])
        for key, item in by_symbol.items():
            if key in protected or _normalize_shareholder_isin(item.get("isin")) in protected_isins:
                continue
            previous = connection.execute("SELECT official_json FROM bond_database WHERE symbol_key=?", (key,)).fetchone()
            official = json.loads(previous[0]) if previous else {}
            official.update(item)
            connection.execute("""INSERT INTO bond_database(symbol_key,symbol,official_json,manual_json,updated_at)
                VALUES(?,?,?,'{}',?) ON CONFLICT(symbol_key) DO UPDATE SET
                official_json=excluded.official_json,updated_at=excluded.updated_at""",
                (key, item["symbol"], json.dumps(official, ensure_ascii=False), updated))


def get_bond_database():
    with _reference_db() as connection:
        rows = connection.execute("SELECT * FROM bond_database ORDER BY symbol").fetchall()
        references = connection.execute("SELECT ins_code,isin,symbol,name,category,static_json FROM instruments WHERE active=1").fetchall() if not rows else []
    if references:
        _bond_database_upsert_official({"data": []}, references)
        with _reference_db() as connection:
            rows = connection.execute("SELECT * FROM bond_database ORDER BY symbol").fetchall()
    references_by_symbol = {}
    for reference in _get_reference_map(include_inactive=True).values():
        key = normalized_symbol(reference.get("symbol"))
        isin = _normalize_shareholder_isin(reference.get("isin"))
        if key and isin:
            references_by_symbol.setdefault(key, set()).add(isin)
    grouped = {}
    for row in rows:
        official = json.loads(row["official_json"] or "{}")
        manual = json.loads(row["manual_json"] or "{}")
        candidates = references_by_symbol.get(row["symbol_key"], set())
        isin = _normalize_shareholder_isin(official.get("isin"))
        if not isin and len(candidates) == 1:
            isin = next(iter(candidates))
        identity = "isin:" + isin if isin else "symbol:" + row["symbol_key"]
        item = {**official, **manual, "symbol": row["symbol"], "isin": isin,
                "manual": manual, "isManual": bool(row["manual_lock"]), "isFrozen": bool(row["freeze_updates"]), "updatedAt": row["updated_at"],
                "storageKey": row["symbol_key"], "storageSymbol": row["symbol"]}
        grouped.setdefault(identity, []).append(item)
    symbols = {normalized_symbol(item["symbol"]): identity for identity, entries in grouped.items() for item in entries}
    for identity in list(grouped):
        if identity not in grouped:
            continue
        for item in list(grouped[identity]):
            key = normalized_symbol(item["symbol"])
            if not re.fullmatch(r"اراد\d{3}[1-4]", key):
                continue
            base_identity = symbols.get(key[:-1])
            if not base_identity or base_identity == identity or base_identity not in grouped:
                continue
            base = grouped[base_identity]
            base.extend(grouped.pop(identity))
            break
    result = []
    for entries in grouped.values():
        display = min(entries, key=lambda item: (len(normalized_symbol(item["symbol"])), not bool(item.get("ifbId") or item.get("ifbUrl"))))
        entries.sort(key=lambda item: (not item["isManual"], normalized_symbol(item["symbol"]) != normalized_symbol(display["symbol"])))
        chosen = entries[0].copy()
        chosen["symbol"] = display["symbol"]
        if normalized_symbol(chosen["symbol"]) == "اراد2544":
            chosen["symbol"] = "اراد254"
        chosen["isin"] = chosen["isin"] or next((item["isin"] for item in entries if item["isin"]), "")
        chosen["isins"] = list(dict.fromkeys(item["isin"] for item in entries if item["isin"]))
        for field in _bond_fields:
            if chosen.get(field) in (None, ""):
                chosen[field] = next((item[field] for item in entries if item.get(field) not in (None, "")), None)
        chosen["aliases"] = list(dict.fromkeys(item["symbol"] for item in entries))
        chosen["storageKeys"] = [item["storageKey"] for item in entries]
        chosen["isFrozen"] = any(item["isFrozen"] for item in entries)
        result.append(chosen)
    return sorted(result, key=lambda item: normalized_symbol(item["symbol"]))


def set_bond_updates_frozen(payload):
    key = payload.get("storageKey")
    frozen = payload.get("frozen")
    if not isinstance(key, str) or not key or not isinstance(frozen, bool):
        raise ValueError("درخواست فریز نامعتبر است.")
    with _bond_sync_lock:
        if _bond_sync_status["running"]:
            raise RuntimeError("در حال اجرای بروزرسانی کامل هستید.")
        with _reference_db() as connection:
            row = connection.execute("SELECT symbol_key,official_json FROM bond_database WHERE symbol_key=?", (key,)).fetchone()
            if not row:
                raise ValueError("رکورد اطلاعاتی در پایگاه داده پیدا نشد.")
            keys = {key}
            # board-family siblings (e.g. اخزا123 <-> اخزا1234)
            if re.fullmatch(r"اخزا\d{3}", key):
                for b in "1234":
                    if connection.execute("SELECT 1 FROM bond_database WHERE symbol_key=?", (key + b,)).fetchone():
                        keys.add(key + b)
            elif re.fullmatch(r"اخزا\d{3}[1-4]", key):
                base = key[:-1]
                if connection.execute("SELECT 1 FROM bond_database WHERE symbol_key=?", (base,)).fetchone():
                    keys.add(base)
                for b in "1234":
                    k = base + b
                    if connection.execute("SELECT 1 FROM bond_database WHERE symbol_key=?", (k,)).fetchone():
                        keys.add(k)
            # ISIN siblings
            isin = _normalize_shareholder_isin(json.loads(row["official_json"] or "{}").get("isin"))
            if isin:
                for r in connection.execute("SELECT symbol_key,official_json FROM bond_database").fetchall():
                    other_isin = _normalize_shareholder_isin(json.loads(r["official_json"] or "{}").get("isin"))
                    if other_isin == isin:
                        keys.add(r["symbol_key"])
            connection.executemany("UPDATE bond_database SET freeze_updates=? WHERE symbol_key=?",
                                   [(int(frozen), storage_key) for storage_key in keys])


def _single_bond_reference_name(item):
    aliases = {normalized_symbol(symbol) for symbol in (item["symbol"], *item.get("aliases", []))}
    isins = {_normalize_shareholder_isin(isin) for isin in (item.get("isin"), *item.get("isins", [])) if isin}

    def matching_name(rows):
        by_isin, by_symbol = set(), set()
        for row in rows:
            symbol = normalized_symbol(row.get("symbol") or row.get("lVal18AFC") or row.get("ticker"))
            isin = _normalize_shareholder_isin(row.get("isin") or row.get("cIsin"))
            name = str(row.get("name") or row.get("lVal30") or row.get("lvc") or "").strip()
            if not name or name in ("-", "—") or normalized_symbol(name) in aliases:
                continue
            if isin and isin in isins:
                by_isin.add(name)
            elif symbol in aliases and (not isins or not isin or isin in isins):
                by_symbol.add(name)
        candidates = by_isin or by_symbol
        return next(iter(candidates)) if len(candidates) == 1 else None

    name = matching_name(_get_reference_map(include_inactive=True).values())
    if name:
        return name
    try:
        search_term = re.sub(r"\s+", "", unicodedata.normalize("NFKC", item["symbol"])).strip()
        url = f"{TSETMC_API}/Instrument/GetInstrumentSearch/{quote(search_term, safe='')}"
        return matching_name(instrument_rows(fetch_json(url)))
    except QuoteError:
        return None


def refresh_single_bond(payload):
    key = payload.get("storageKey")
    if not isinstance(key, str) or not key:
        raise ValueError("شناسه اطلاعاتی نامعتبر است.")
    with _bond_sync_lock:
        if _bond_sync_status["running"]:
            raise RuntimeError("در حال اجرای بروزرسانی کامل هستید.")
        item = next((entry for entry in get_bond_database() if key in entry["storageKeys"]), None)
        if not item:
            raise ValueError("رکورد اطلاعاتی در پایگاه داده پیدا نشد.")
        if item["isFrozen"] or item["isManual"]:
            raise ValueError("رکورد فریز‌شده یا دستی قابل بروزرسانی تکی نیست.")
        item_snapshot = {
            "symbol": item["symbol"],
            "name": item.get("name"),
            "aliases": list(item.get("aliases", [])),
            "storageKeys": list(item["storageKeys"]),
        }
    # شبکه بیرون از قفل تا بروزرسانی‌های تکی موازی کند نشوند
    catalog = get_ifb_catalog()
    aliases = {normalized_symbol(symbol) for symbol in (item_snapshot["symbol"], *item_snapshot.get("aliases", []))}
    match = next((row for row in catalog.get("data", []) if normalized_symbol(row.get("symbol")) in aliases and row.get("ifbId")), None)
    if not match:
        raise ValueError("نماد در کاتالوگ مرجع پیدا نشد.")
    detail = get_ifb_instrument_details(match["symbol"], include_market_maker=False, force_refresh=True)
    changes = {field: detail[field] for field in (*_bond_fields, "ifbId", "ifbUrl") if detail.get(field) not in (None, "")}
    if not changes.get("name") and not item_snapshot.get("name"):
        name = _single_bond_reference_name(item_snapshot)
        if name:
            changes["name"] = name
    if not any(field in changes for field in _bond_fields):
        raise QuoteError("جزئیات نماد قابل‌بروزرسانی از مرجع دریافت نشد.")
    with _bond_sync_lock:
        if _bond_sync_status["running"]:
            raise RuntimeError("در حال اجرای بروزرسانی کامل هستید.")
        with _reference_db() as connection:
            placeholders = ",".join("?" for _ in item_snapshot["storageKeys"])
            stored = connection.execute(f"SELECT symbol_key,official_json,manual_lock,freeze_updates FROM bond_database WHERE symbol_key IN ({placeholders})", item_snapshot["storageKeys"]).fetchall()
            if len(stored) != len(item_snapshot["storageKeys"]) or any(row["manual_lock"] or row["freeze_updates"] for row in stored):
                raise ValueError("وضعیت رکورد تغییر کرده است؛ صفحه را تازه کنید.")
            updated = datetime.now(TEHRAN_TZ).isoformat(timespec="seconds")
            for row in stored:
                official = json.loads(row["official_json"] or "{}")
                official.update(changes)
                connection.execute("UPDATE bond_database SET official_json=?,updated_at=? WHERE symbol_key=?", (json.dumps(official, ensure_ascii=False), updated, row["symbol_key"]))
    return {"symbol": item_snapshot["symbol"], "nameAvailable": bool(changes.get("name") or item_snapshot.get("name")), "changes": changes, "updatedAt": updated}


def save_bond_database(payload):
    symbol = str(payload.get("symbol") or "").strip()
    key = normalized_symbol(symbol)
    if not key or len(symbol) > 60:
        raise ValueError("نماد معتبر وارد کنید.")
    storage_key = str(payload.get("storageKey") or "").strip()
    if storage_key:
        with _reference_db() as connection:
            existing = connection.execute("SELECT symbol FROM bond_database WHERE symbol_key=?", (storage_key,)).fetchone()
        if not existing or normalized_symbol(existing["symbol"]) != normalized_symbol(payload.get("storageSymbol") or symbol):
            raise ValueError("نماد انتخاب‌شده در پایگاه داده پیدا نشد.")
        symbol = existing["symbol"]
        key = storage_key
    manual = {}
    for field in _bond_fields:
        value = payload.get(field)
        if value is None or not str(value).strip():
            continue
        text = str(value).strip()
        if len(text) > (1500 if field == "description" else 160):
            raise ValueError("مقدار واردشده بیش از اندازه طولانی است.")
        if field in ("couponRate", "faceValue", "couponIntervalMonths"):
            import math
            try:
                number = float(_ifb_digits(text).replace(",", "").replace("٬", "").replace("٫", "."))
            except ValueError:
                raise ValueError("نرخ، ارزش اسمی و دوره پرداخت باید عدد باشند.")
            if not math.isfinite(number) or number < 0 or (field == "faceValue" and number <= 0):
                raise ValueError("مقادیر عددی واردشده معتبر نیستند.")
            if field == "couponIntervalMonths" and number not in (1, 2, 3, 4, 6, 12):
                raise ValueError("دوره پرداخت انتخاب‌شده پشتیبانی نمی‌شود.")
            manual[field] = number
        elif field in ("issueDate", "maturityDate", "firstCouponDate"):
            normalized = _ifb_date(text)
            match = re.fullmatch(r"(1[2-5]\d\d)/(0[1-9]|1[0-2])/(0[1-9]|[12]\d|3[01])", normalized)
            if not match or (int(match[2]) > 6 and int(match[3]) > 30):
                raise ValueError("تاریخ را با قالب شمسی معتبر مانند ۱۴۰۵/۰۱/۰۱ وارد کنید.")
            manual[field] = normalized
        else:
            manual[field] = text
    now = datetime.now(TEHRAN_TZ).isoformat(timespec="seconds")
    with _reference_db() as connection:
        connection.execute("""INSERT INTO bond_database(symbol_key,symbol,official_json,manual_json,updated_at,manual_lock)
            VALUES(?,?,'{}',?,?,1) ON CONFLICT(symbol_key) DO UPDATE SET symbol=excluded.symbol,
            manual_json=excluded.manual_json,updated_at=excluded.updated_at,manual_lock=1""",
            (key, symbol, json.dumps(manual, ensure_ascii=False), now))


def get_shared_fee_settings():
    with _reference_db() as connection:
        row = connection.execute("SELECT rows_json,revision,updated_at FROM shared_fee_settings WHERE id=1").fetchone()
    if not row:
        return {"rows": None, "revision": 0, "updatedAt": None}
    return {"rows": json.loads(row["rows_json"]), "revision": row["revision"], "updatedAt": row["updated_at"]}


def save_shared_fee_settings(payload):
    import math
    rows, revision = payload.get("rows"), payload.get("revision")
    if not isinstance(rows, list) or len(rows) != 6 or isinstance(revision, bool) or not isinstance(revision, int) or revision < 0:
        raise ValueError("اطلاعات ضرایب معتبر نیست؛ صفحه را تازه کنید.")
    clean = []
    for row in rows:
        if not isinstance(row, dict) or not isinstance(row.get("name"), str):
            raise ValueError("عنوان ردیف کارمزد معتبر نیست.")
        name = row["name"].strip()
        if not name or len(name) > 100:
            raise ValueError("عنوان هر ردیف باید بین ۱ تا ۱۰۰ نویسه باشد.")
        item = {"name": name}
        for key in ("buyRate", "buyCap", "sellRate", "sellCap"):
            raw = row.get(key, "")
            if not isinstance(raw, (str, int, float)) or isinstance(raw, bool):
                raise ValueError("ضریب یا سقف واردشده معتبر نیست.")
            text = str(raw).strip()
            if len(text) > 80:
                raise ValueError("مقدار ضریب یا سقف بیش از اندازه طولانی است.")
            if text:
                normalized = _ifb_digits(text).replace(",", "").replace("٬", "").replace("،", "").replace("٫", ".")
                normalized = re.sub(r"\s+", "", normalized)
                try:
                    number = float(normalized)
                except ValueError:
                    raise ValueError("ضریب‌ها و سقف‌ها باید عدد معتبر باشند.")
                if not math.isfinite(number) or number < 0 or (key.endswith("Rate") and number > 100):
                    raise ValueError("ضریب‌ها باید بین صفر تا ۱۰۰ و سقف‌ها نامنفی باشند.")
            item[key] = text
        clean.append(item)
    now = datetime.now(TEHRAN_TZ).isoformat(timespec="seconds")
    with _reference_db() as connection:
        connection.execute("BEGIN IMMEDIATE")
        old = connection.execute("SELECT revision FROM shared_fee_settings WHERE id=1").fetchone()
        current_revision = old["revision"] if old else 0
        if revision != current_revision:
            raise RuntimeError("ضرایب توسط کاربر دیگری تغییر کرده‌اند؛ ابتدا دریافت مجدد را بزنید.")
        next_revision = current_revision + 1
        connection.execute("""INSERT INTO shared_fee_settings(id,rows_json,revision,updated_at) VALUES(1,?,?,?)
            ON CONFLICT(id) DO UPDATE SET rows_json=excluded.rows_json,revision=excluded.revision,updated_at=excluded.updated_at""",
            (json.dumps(clean, ensure_ascii=False), next_revision, now))
    return {"rows": clean, "revision": next_revision, "updatedAt": now}


def get_calculator_message_settings(username):
    with _reference_db() as connection:
        row = connection.execute("SELECT channel,chat_id,sms_phone,bot_token FROM calculator_message_settings WHERE username=?", (username.casefold(),)).fetchone()
    if not row:
        return {"channel": "bale", "chatId": "", "smsPhone": "", "hasToken": False}
    return {"channel": row["channel"], "chatId": row["chat_id"], "smsPhone": row["sms_phone"], "hasToken": bool(row["bot_token"])}


def save_calculator_message_settings(username, payload):
    channel = str(payload.get("channel") or "bale")
    chat_id = _ifb_digits(payload.get("chatId") or "").strip()
    sms_phone = _ifb_digits(payload.get("smsPhone") or "").strip()
    token = str(payload.get("botToken") or "").strip()
    if channel not in ("bale", "sms") or (chat_id and not re.fullmatch(r"-?\d{1,30}", chat_id)):
        raise ValueError("کانال یا شناسه مقصد معتبر نیست.")
    if sms_phone and not re.fullmatch(r"\+?\d{8,16}", sms_phone):
        raise ValueError("شماره پیامک معتبر نیست.")
    if token and (len(token) > 200 or not re.fullmatch(r"[A-Za-z0-9:_-]+", token)):
        raise ValueError("توکن ربات معتبر نیست.")
    with _reference_db() as connection:
        old = connection.execute("SELECT bot_token FROM calculator_message_settings WHERE username=?", (username.casefold(),)).fetchone()
        token = token or (old[0] if old else "")
        connection.execute("""INSERT INTO calculator_message_settings(username,channel,chat_id,sms_phone,bot_token)
            VALUES(?,?,?,?,?) ON CONFLICT(username) DO UPDATE SET channel=excluded.channel,
            chat_id=excluded.chat_id,sms_phone=excluded.sms_phone,bot_token=excluded.bot_token""",
            (username.casefold(),channel,chat_id,sms_phone,token))


def send_calculator_bale(username, text):
    if not isinstance(text, str) or not text.strip() or len(text) > 3500:
        raise ValueError("متن ارسالی معتبر نیست.")
    with _reference_db() as connection:
        row = connection.execute("SELECT channel,chat_id,bot_token FROM calculator_message_settings WHERE username=?", (username.casefold(),)).fetchone()
    if not row or row["channel"] != "bale" or not row["chat_id"] or not row["bot_token"]:
        raise ValueError("ابتدا توکن ربات و شناسه مقصد بله را در تنظیمات ذخیره کنید.")
    data = json.dumps({"chat_id": row["chat_id"], "text": text}, ensure_ascii=False).encode("utf-8")
    request = Request("https://tapi.bale.ai/bot" + row["bot_token"] + "/sendMessage", data=data, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urlopen(request, timeout=15) as response:
            result = json.loads(response.read(16384).decode("utf-8"))
        if result.get("ok") is not True:
            raise ValueError("ارسال بله انجام نشد؛ تنظیمات و دسترسی ربات را بررسی کنید.")
    except ValueError:
        raise
    except Exception:
        raise ValueError("ارسال بله انجام نشد؛ اتصال و تنظیمات ربات را بررسی کنید.")


def start_bond_database_sync():
    with _bond_sync_lock:
        if _bond_sync_status["running"]:
            return False
        _bond_sync_status.update(running=True, message="در حال دریافت اطلاعات فرابورس…")
    def worker():
        try:
            result = _refresh_reference_data(require_ifb=True)
            message = (f"دریافت فرابورس پایان یافت؛ {result['count']} نماد بررسی شد، "
                       f"{result['cached']} نماد از اطلاعات ذخیره‌شده استفاده کردند.")
        except Exception as exc:
            message = "دریافت فرابورس ناموفق بود: " + str(exc)
        with _bond_sync_lock:
            _bond_sync_status.update(running=False, message=message)
    threading.Thread(target=worker, name="bond-database-sync", daemon=True).start()
    return True


def _refresh_reference_data(require_ifb: bool = False) -> dict:
    targets = _fetch_shareholder_instrument_targets(deduplicate=False)
    try:
        catalog = get_ifb_catalog(force_refresh=True)
    except Exception as exc:
        if require_ifb:
            raise
        print(f"Could not refresh IFB static details: {exc}")
        with _ifb_cache_lock:
            catalog = _ifb_catalog_cache[1] if _ifb_catalog_cache else {"data": []}
    catalog_by_symbol = {normalized_symbol(row.get("symbol")): row for row in catalog.get("data", [])}
    saved_by_symbol = {}
    manual_maturity_by_symbol = {}
    frozen_by_symbol = {}
    frozen_by_isin = {}
    for item in _get_reference_map(include_inactive=True).values():
        key = normalized_symbol(item.get("symbol"))
        if key:
            saved_by_symbol.setdefault(key, {}).update({
                field: value for field, value in item.items()
                if field not in ("insCode", "isin", "symbol", "name", "category") and value not in (None, "")
            })
    for item in get_bond_database():
        if item.get("isFrozen") or item.get("isManual"):
            for isin in item.get("isins", []):
                frozen_by_isin[isin] = item
        for symbol in (item.get("symbol"), *item.get("aliases", [])):
            key = normalized_symbol(symbol)
            if key:
                saved = saved_by_symbol.setdefault(key, {})
                saved.update({field: item[field] for field in _bond_fields if item.get(field) not in (None, "")})
                if item.get("manual", {}).get("maturityDate"):
                    manual_maturity_by_symbol[key] = item["manual"]["maturityDate"]
                if item.get("isFrozen") or item.get("isManual"):
                    frozen_by_symbol[key] = item
    for key, item in list(frozen_by_symbol.items()):
        if re.fullmatch(r"اراد\d{3}", key):
            for board in "1234":
                frozen_by_symbol.setdefault(key + board, item)
        elif re.fullmatch(r"اراد\d{3}[1-4]", key):
            frozen_by_symbol.setdefault(key[:-1], item)
    for target in targets:
        key = normalized_symbol(target.get("symbol"))
        item = frozen_by_isin.get(_normalize_shareholder_isin(target.get("isin")))
        if item:
            frozen_by_symbol[key] = item
    try:
        makers = get_ifb_market_makers()
    except Exception:
        makers = {}
    now = datetime.now(TEHRAN_TZ).isoformat(timespec="seconds")
    today = _jalali_day_key(datetime.now(TEHRAN_TZ).date())
    def make_detail(symbol):
        key = normalized_symbol(symbol)
        if key in frozen_by_symbol:
            item = frozen_by_symbol[key]
            return {field: item[field] for field in (*_bond_fields, "ifbId", "ifbUrl", "marketMaker") if item.get(field) not in (None, "")}, True
        current = catalog_by_symbol.get(key, {})
        saved = saved_by_symbol.get(key, {})
        if saved.get("ifbId") and current.get("ifbId") and str(saved["ifbId"]) != str(current["ifbId"]):
            saved = {}
        detail = dict(saved)
        detail.update({field: value for field, value in current.items() if value not in (None, "")})
        detail["marketMaker"] = makers.get(key) or detail.get("marketMaker")
        rate = _number(detail.get("couponRate"))
        complete = (all(detail.get(field) not in (None, "") for field in ("issueDate", "maturityDate"))
                    and (_number(detail.get("faceValue")) or 0) > 0 and rate is not None
                    and (rate == 0 or (_number(detail.get("couponIntervalMonths")) or 0) > 0))
        reused = bool(current.get("ifbId") and complete)
        maturity = manual_maturity_by_symbol.get(key) or detail.get("maturityDate")
        if current.get("ifbId") and not _bond_matured(maturity, today):
            try:
                detail.update({field: value for field, value in get_ifb_instrument_details(symbol, include_market_maker=False, force_refresh=True).items() if value not in (None, "")})
                reused = False
            except Exception:
                pass
        return detail, reused
    symbols = {normalized_symbol(target["symbol"]): target["symbol"] for target in targets}
    with ThreadPoolExecutor(max_workers=6) as executor:
        details = dict(zip(symbols, executor.map(make_detail, symbols.values())))
    records = []
    for target in targets:
        symbol = target["symbol"]
        detail, _ = details[normalized_symbol(symbol)]
        records.append((target["insCode"], target.get("isin") or None, symbol, target.get("name"),
                target.get("category") or "اوراق بدهی", json.dumps(detail, ensure_ascii=False, separators=(",", ":")), now)
        )
    with _reference_db() as connection:
        connection.execute("UPDATE instruments SET active=0")
        connection.executemany("""INSERT INTO instruments
            (ins_code,isin,symbol,name,category,static_json,active,updated_at) VALUES (?,?,?,?,?,?,1,?)
            ON CONFLICT(ins_code) DO UPDATE SET isin=excluded.isin,symbol=excluded.symbol,
            name=excluded.name,category=excluded.category,static_json=excluded.static_json,
            active=1,updated_at=excluded.updated_at""", records)
    _bond_database_upsert_official(catalog, records)
    return {"count": len(records), "cached": sum(cached for _, cached in details.values()), "updatedAt": now}


def _reference_data_collector() -> None:
    last_run_day = None
    try:
        with _reference_db() as connection:
            saved_at = connection.execute("SELECT MAX(updated_at) FROM instruments").fetchone()[0]
        if saved_at and datetime.fromisoformat(saved_at).date() == datetime.now(TEHRAN_TZ).date():
            last_run_day = datetime.now(TEHRAN_TZ).date()
    except Exception:
        pass
    while True:
        now = datetime.now(TEHRAN_TZ)
        should_run = (now.hour, now.minute) >= (6, 0)
        if should_run and last_run_day != now.date():
            try:
                result = _refresh_reference_data()
                last_run_day = now.date()
                print(f"Daily reference data refreshed: {result['count']} instruments")
            except Exception as exc:
                print(f"Daily reference data refresh failed: {exc}")
                time.sleep(300)
                continue
        time.sleep(20)


def get_tsetmc_shareholders(ins_code: str, force_refresh: bool = False) -> dict:
    code = str(ins_code or "").translate(
        str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
    ).strip()
    if not re.fullmatch(r"\d{5,32}", code):
        raise QuoteError("شناسه نماد برای دریافت سهامداران معتبر نیست.")

    now = time.monotonic()
    with _cache_lock:
        cached = _shareholder_cache.get(code)
        if not force_refresh and cached and now - cached[0] < SHAREHOLDER_CACHE_SECONDS:
            return cached[1]

    payload = fetch_json(
        f"{TSETMC_API}/Shareholder/GetInstrumentShareHolderLast/{quote(code, safe='')}"
    )
    if isinstance(payload, list):
        source_rows = payload
    elif isinstance(payload, dict):
        source_rows = next((payload.get(key) for key in ("shareHolder", "shareholder", "shareholders", "data", "items") if isinstance(payload.get(key), list)), [])
    else:
        source_rows = []

    unique: dict[str, dict] = {}
    for row in source_rows:
        if not isinstance(row, dict):
            continue
        name = str(row.get("shareHolderName") or "").strip()
        key = normalized_symbol(name)
        if not key:
            continue
        unique[key] = {
            "name": name,
            "shares": _number(row.get("numberOfShares")),
            "percent": _number(row.get("perOfShares")),
        }
    data = sorted(
        unique.values(),
        key=lambda holder: holder["percent"] if holder["percent"] is not None else -1,
        reverse=True,
    )
    result = {
        "success": True,
        "source": "TSETMC",
        "insCode": code,
        "count": len(data),
        "data": data,
    }
    if not force_refresh:
        with _cache_lock:
            _shareholder_cache[code] = (now, result)
    return result


def _fetch_debt_market_snapshot(force_refresh: bool = False) -> dict:
    """Fetch the full fixed-income universe and attach each latest trade price."""
    global _market_cache
    with _market_refresh_lock:
        now = time.monotonic()
        with _cache_lock:
            cached = _market_cache
        if cached and now - cached[0] < MARKET_CACHE_SECONDS and not force_refresh:
            return cached[1]

        query = urlencode(DEBT_MARKET_PARAMS, doseq=True)
        marketwatch_url = f"{TSETMC_API}/ClosingPrice/GetMarketWatch?{query}"
        map_query = urlencode(DEBT_MARKET_MAP_PARAMS)
        marketmap_url = f"{TSETMC_API}/ClosingPrice/GetMarketMap?{map_query}"
        try:
            with ThreadPoolExecutor(max_workers=2) as source_executor:
                marketwatch_future = source_executor.submit(fetch_json, marketwatch_url)
                marketmap_future = source_executor.submit(fetch_json, marketmap_url)
                source_rows = _market_rows(marketwatch_future.result())
                try:
                    marketmap_rows = _market_rows(marketmap_future.result())
                except Exception:
                    marketmap_rows = []

            debt_by_code: dict[str, dict] = {}
            for row in source_rows:
                if _number(row.get("yVal")) not in DEBT_MARKET_TYPES:
                    continue
                symbol = str(row.get("lva") or row.get("lVal18AFC") or row.get("symbol") or "").strip()
                ins_code = str(row.get("insCode") or "").strip()
                if not symbol or not ins_code:
                    continue
                debt_by_code[ins_code] = dict(row)

            for market_row in marketmap_rows:
                ins_code = str(market_row.get("insCode") or "").strip()
                if not ins_code:
                    continue
                if ins_code in debt_by_code:
                    debt_by_code[ins_code]["_watchRow"] = debt_by_code[ins_code].copy()
                    debt_by_code[ins_code].update(market_row)
                else:
                    debt_by_code[ins_code] = dict(market_row)

            debt_rows = list(debt_by_code.values())

            if not debt_rows:
                raise QuoteError("فهرست نمادهای اوراق بدهی از نمای کامل بازار خالی بود.")

            missing_prices = []
            for row in debt_rows:
                watch_row = row.get("_watchRow") if isinstance(row.get("_watchRow"), dict) else {}
                symbol = normalized_symbol(row.get("lVal18AFC") or row.get("lva") or watch_row.get("lva"))
                last = max(
                    _number(row.get("pDrCotVal")) or 0,
                    _number(watch_row.get("pDrCotVal")) or 0,
                )
                volume = max(
                    _number(row.get("qTotTran5J")) or 0,
                    _number(watch_row.get("qTotTran5J")) or 0,
                )
                # The market watch already carries the latest traded price.
                # Fetch closing history only when that price is missing; doing
                # it for every no-trade ARAD row makes each refresh slow.
                if last <= 0:
                    missing_prices.append(row)
            fallback_quotes: dict[str, dict] = {}

            def load_market_quote(row: dict) -> tuple[str, dict | None]:
                ins_code = str(row.get("insCode") or "").strip()
                watch_row = row.get("_watchRow") if isinstance(row.get("_watchRow"), dict) else {}
                symbol = normalized_symbol(row.get("lVal18AFC") or row.get("lva") or watch_row.get("lva"))
                cache_seconds = (
                    MARKET_ARAD_QUOTE_CACHE_SECONDS
                    if symbol.startswith("اراد")
                    else MARKET_QUOTE_CACHE_SECONDS
                )
                try:
                    return ins_code, market_closing_price(
                        ins_code,
                        cache_seconds,
                        include_daily_history=symbol.startswith("اراد"),
                    )
                except Exception:
                    return ins_code, None

            if missing_prices:
                with ThreadPoolExecutor(max_workers=MARKET_QUOTE_WORKERS) as executor:
                    futures = [executor.submit(load_market_quote, row) for row in missing_prices]
                    for future in as_completed(futures):
                        ins_code, quote_data = future.result()
                        if quote_data:
                            fallback_quotes[ins_code] = quote_data

            references = _get_reference_map()
            now_utc = datetime.now(timezone.utc).isoformat(timespec="seconds")
            data: list[dict] = []
            type_labels = {208: "صکوک", 306: "اوراق بدهی", 706: "اوراق دولتی"}
            for row in debt_rows:
                watch_row = row.get("_watchRow") if isinstance(row.get("_watchRow"), dict) else {}
                symbol = str(row.get("lVal18AFC") or row.get("lva") or watch_row.get("lva") or row.get("symbol") or "").strip()
                ins_code = str(row.get("insCode") or "").strip()
                fallback = fallback_quotes.get(ins_code, {})
                live_last = _number(row.get("pDrCotVal"))
                watch_last = _number(watch_row.get("pDrCotVal"))
                if (not live_last or live_last <= 0) and watch_last and watch_last > 0:
                    live_last = watch_last
                last = live_last if live_last and live_last > 0 else fallback.get("last")
                close = _number(row.get("pClosing"))
                watch_close = _number(watch_row.get("pClosing"))
                if (not close or close <= 0) and watch_close and watch_close > 0:
                    close = watch_close
                if not close or close <= 0:
                    close = fallback.get("close")
                volume = _number(row.get("qTotTran5J"))
                watch_volume = _number(watch_row.get("qTotTran5J"))
                if (volume is None or volume <= 0) and watch_volume and watch_volume > 0:
                    volume = watch_volume
                marketwatch_volume = volume if volume and volume > 0 else 0
                if not marketwatch_volume and fallback.get("volume") and fallback["volume"] > 0:
                    volume = fallback.get("volume")
                has_marketwatch_trade = bool(marketwatch_volume)
                if not has_marketwatch_trade and symbol.startswith("اراد") and fallback.get("last"):
                    last = fallback["last"]
                trade_value = _number(row.get("qTotCap"))
                watch_trade_value = _number(watch_row.get("qTotCap"))
                if (trade_value is None or trade_value <= 0) and watch_trade_value and watch_trade_value > 0:
                    trade_value = watch_trade_value
                if (trade_value is None or trade_value <= 0) and fallback.get("trade_value") and fallback["trade_value"] > 0:
                    trade_value = fallback.get("trade_value")
                change_percent = _number(row.get("priceChangePercent"))
                if change_percent is None:
                    change_percent = _number(row.get("percent"))
                if change_percent is None:
                    change_percent = _number(watch_row.get("priceChangePercent")) or _number(watch_row.get("pcpc"))
                price_yesterday = _number(row.get("priceYesterday")) or _number(watch_row.get("priceYesterday")) or fallback.get("price_yesterday")
                if not has_marketwatch_trade and symbol.startswith("اراد") and fallback.get("volume"):
                    change_percent = None
                if change_percent is None and close and price_yesterday and price_yesterday > 0:
                    change_percent = (close / price_yesterday - 1) * 100
                trade_date = (row.get("dEven") or watch_row.get("dEven")) if has_marketwatch_trade else None
                trade_time = (row.get("hEvenShow") or row.get("hEven") or watch_row.get("hEven")) if has_marketwatch_trade else None
                if not has_marketwatch_trade and fallback.get("volume") and fallback["volume"] > 0:
                    trade_date = fallback.get("trade_date")
                    trade_time = fallback.get("trade_time")
                y_value = _number(row.get("yVal")) or _number(watch_row.get("yVal")) or 0
                market_item = {
                    "insCode": ins_code,
                    "symbol": symbol,
                    "name": str(row.get("lVal30") or row.get("lvc") or watch_row.get("lvc") or "").strip(),
                    "category": type_labels.get(int(y_value), str(row.get("lSecVal") or "اوراق بدهی").strip()),
                    "last": last,
                    "close": close,
                    "volume": volume,
                    "tradeValue": trade_value,
                    "value_m_toman": trade_value / 10_000_000 if trade_value is not None else None,
                    "priceChangePercent": change_percent,
                    "tradeTime": trade_time,
                    "tradeDate": trade_date,
                    "hasLiveTrade": has_marketwatch_trade,
                    "priceSource": "marketwatch" if has_marketwatch_trade and live_last and live_last > 0 else "closingPriceInfo",
                    "timestamp": now_utc,
                }
                reference = references.get(ins_code, {})
                market_item["isin"] = reference.get("isin") or _normalize_shareholder_isin(row.get("cIsin") or watch_row.get("cIsin")) or None
                for field in ("ytm", "ytmDate", "ifbPrice", "issueDate", "maturityDate", "firstCouponDate", "couponInterval",
                              "couponIntervalMonths", "issuer", "couponRate", "faceValue", "couponPayments",
                              "instrumentType", "marketMaker", "ifbId", "ifbUrl"):
                    if reference.get(field) not in (None, ""):
                        market_item[field] = reference[field]
                data.append(market_item)
            body = {
                "success": True,
                "stale": False,
                "count": len(data),
                "lastUpdated": now_utc,
                "data": data,
                "message": "فهرست اوراق بدهی و آخرین قیمت معامله از TSETMC دریافت شد.",
            }
            with _cache_lock:
                _market_cache = (time.monotonic(), body)
            try:
                _save_latest_market_snapshot(body)
            except OSError as exc:
                print(f"Could not persist latest market snapshot: {exc}")
            return body
        except Exception as exc:
            with _cache_lock:
                cached = _market_cache
            if cached:
                stale_body = dict(cached[1])
                stale_body.update({
                    "stale": True,
                    "message": "اتصال به منبع بازار برقرار نشد؛ آخرین فهرست دریافت‌شده نمایش داده می‌شود.",
                    "error": str(exc) or "خطای نامشخص",
                })
                return stale_body
            raise



def _latest_market_cache_path() -> Path:
    return MARKET_HISTORY_DIR / "latest-market.json.gz"


def _save_latest_market_snapshot(snapshot: dict) -> None:
    MARKET_HISTORY_DIR.mkdir(parents=True, exist_ok=True)
    path = _latest_market_cache_path()
    temporary = path.with_name(path.name + ".tmp")
    with gzip.open(temporary, "wt", encoding="utf-8", compresslevel=1) as snapshot_file:
        json.dump(snapshot, snapshot_file, ensure_ascii=False, separators=(",", ":"))
    os.replace(temporary, path)


def _load_latest_market_snapshot() -> dict | None:
    global _market_latest_disk_loaded, _market_cache
    with _market_latest_disk_load_lock:
        if _market_latest_disk_loaded:
            with _cache_lock:
                return _market_cache[1] if _market_cache else None
        _market_latest_disk_loaded = True
        path = _latest_market_cache_path()
        if not path.is_file():
            return None
        try:
            with gzip.open(path, "rt", encoding="utf-8") as snapshot_file:
                snapshot = json.load(snapshot_file)
            if not isinstance(snapshot, dict) or not snapshot.get("success") or not isinstance(snapshot.get("data"), list):
                return None
            snapshot = dict(snapshot)
            snapshot.update({"stale": True, "refreshing": True})
            with _cache_lock:
                if _market_cache is None:
                    _market_cache = (time.monotonic() - MARKET_CACHE_SECONDS - 1, snapshot)
                return _market_cache[1]
        except (OSError, ValueError, gzip.BadGzipFile):
            return None


def _market_background_refresh_worker() -> None:
    global _market_background_refresh_active
    try:
        _fetch_debt_market_snapshot(force_refresh=True)
    except Exception as exc:
        print(f"Background market refresh failed: {exc}")
    finally:
        with _market_background_refresh_lock:
            _market_background_refresh_active = False


def _schedule_market_background_refresh() -> None:
    global _market_background_refresh_active
    with _market_background_refresh_lock:
        if _market_background_refresh_active:
            return
        _market_background_refresh_active = True
    try:
        threading.Thread(
            target=_market_background_refresh_worker,
            name="market-data-refresh",
            daemon=True,
        ).start()
    except Exception:
        with _market_background_refresh_lock:
            _market_background_refresh_active = False
        raise


def get_debt_market_snapshot(force_refresh: bool = False) -> dict:
    if force_refresh:
        return _fetch_debt_market_snapshot(force_refresh=True)

    with _cache_lock:
        cached = _market_cache
    if cached and time.monotonic() - cached[0] < MARKET_CACHE_SECONDS:
        return cached[1]

    if cached is None:
        _load_latest_market_snapshot()
        with _cache_lock:
            cached = _market_cache

    _schedule_market_background_refresh()
    if cached:
        response = dict(cached[1])
        response.update({
            "success": True,
            "stale": True,
            "refreshing": True,
            "message": "آخرین تصویر بازار نمایش داده می‌شود و تازه‌سازی در پس‌زمینه ادامه دارد.",
        })
        return response
    return {
        "success": True,
        "stale": True,
        "refreshing": True,
        "loading": True,
        "count": 0,
        "lastUpdated": None,
        "data": [],
        "message": "دریافت اولیهٔ فهرست بازار در پس‌زمینه در حال انجام است.",
    }


def _history_numeric(value):
    return value if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _history_row_key(row: dict) -> str:
    return str(row.get("insCode") or row.get("symbol") or "").strip()


def _history_summary(rows: list[dict]) -> dict:
    prices = [row.get("priceChangePercent") for row in rows]
    return {
        "instrumentCount": len(rows),
        "tradedSymbols": len(rows),
        "totalVolume": sum(max(0, row.get("volume") or 0) for row in rows),
        "totalTradeValue": sum(max(0, row.get("tradeValue") or 0) for row in rows),
        "gainers": sum(1 for value in prices if value is not None and value > 0),
        "decliners": sum(1 for value in prices if value is not None and value < 0),
        "unchanged": sum(1 for value in prices if value is not None and value == 0),
    }


def _jalali_day_key(value: date) -> str:
    gy, gm, gd = value.year, value.month, value.day
    month_offsets = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
    if gy > 1600:
        jy = 979
        gy -= 1600
    else:
        jy = 0
        gy -= 621
    gy2 = gy + 1 if gm > 2 else gy
    days = (
        365 * gy + (gy2 + 3) // 4 - (gy2 + 99) // 100
        + (gy2 + 399) // 400 - 80 + gd + month_offsets[gm - 1]
    )
    jy += 33 * (days // 12053)
    days %= 12053
    jy += 4 * (days // 1461)
    days %= 1461
    if days > 365:
        jy += (days - 1) // 365
        days = (days - 1) % 365
    if days < 186:
        jm, jd = 1 + days // 31, 1 + days % 31
    else:
        jm, jd = 7 + (days - 186) // 30, 1 + (days - 186) % 30
    return f"{jy:04d}{jm:02d}{jd:02d}"


def _compact_market_rows(snapshot: dict, capture_date: date) -> list[dict]:
    # Archive only mutable trading values; identity and instrument details live in SQLite.
    fields = (
        "insCode", "isin", "last", "close", "volume", "tradeValue",
        "priceChangePercent", "tradeTime", "tradeDate", "hasLiveTrade",
    )
    target_date = _jalali_day_key(capture_date)
    compact_rows = []
    references = _get_reference_map()
    for row in snapshot.get("data", []):
        if not isinstance(row, dict) or not _history_row_key(row):
            continue
        volume = _number(row.get("volume"))
        if volume is None or volume <= 0:
            continue
        raw_date = str(row.get("tradeDate") or "")
        row_date = "".join(str(unicodedata.digit(char)) if char.isdigit() else "" for char in raw_date)
        if row_date != target_date:
            continue
        record = {
            field: row[field]
            for field in fields
            if field in row and row[field] is not None and row[field] != ""
        }
        if not record.get("isin"):
            reference = references.get(str(record.get("insCode") or ""))
            if reference:
                record["isin"] = reference.get("isin")
        compact_rows.append(record)
    return compact_rows

def _compact_ifb_catalog(rows: list[dict], catalog_rows: list[dict]) -> list[dict]:
    # Keep only instruments needed by this image and fields used in archived
    # tables/details. The full catalog is repeated each day and dominates size.
    relevant_symbols = set()
    for row in rows:
        symbol = normalized_symbol(row.get("symbol"))
        if symbol:
            relevant_symbols.add(symbol)
            if symbol[-1:] in {"1", "2", "3", "4"}:
                relevant_symbols.add(symbol[:-1])

    if not relevant_symbols:
        return []

    fields = (
        "symbol", "ytm", "ytmDate", "ifbPrice", "maturityDate", "ifbId",
        "ifbUrl", "issuer", "marketMaker", "couponRate", "faceValue",
        "firstCouponDate", "couponInterval", "couponIntervalMonths",
        "couponPayments", "instrumentType",
    )
    compact = []
    for item in catalog_rows:
        if not isinstance(item, dict) or normalized_symbol(item.get("symbol")) not in relevant_symbols:
            continue
        record = {
            field: item[field]
            for field in fields
            if field in item and item[field] is not None and item[field] != ""
        }
        if record:
            compact.append(record)
    return compact


def get_market_history_settings() -> dict:
    """Return the persistent Tehran-time cutoff used to seal each day."""
    settings_path = MARKET_HISTORY_DIR / "settings.json"
    try:
        with settings_path.open("r", encoding="utf-8") as settings_file:
            settings = json.load(settings_file)
        backup_time = str(settings.get("backupTime", "")) if isinstance(settings, dict) else ""
        if re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", backup_time):
            return {"backupTime": backup_time}
    except (OSError, ValueError, TypeError):
        pass
    return {"backupTime": MARKET_HISTORY_DEFAULT_BACKUP_TIME}


def save_market_history_settings(backup_time: str) -> dict:
    normalized_time = str(backup_time or "").translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789"))
    if not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", normalized_time):
        raise ValueError("ساعت پایان روز را با قالب ۲۴ساعتهٔ HH:MM وارد کنید.")
    MARKET_HISTORY_DIR.mkdir(parents=True, exist_ok=True)
    settings_path = MARKET_HISTORY_DIR / "settings.json"
    temporary = settings_path.with_name(settings_path.name + ".tmp")
    with temporary.open("w", encoding="utf-8", newline="\n") as settings_file:
        json.dump({"backupTime": normalized_time}, settings_file, ensure_ascii=False, separators=(",", ":"))
    os.replace(temporary, settings_path)
    return {"backupTime": normalized_time}


def _market_history_cutoff_minutes() -> int:
    hour_text, minute_text = get_market_history_settings()["backupTime"].split(":", 1)
    return int(hour_text) * 60 + int(minute_text)


def _history_interval_events(previous_rows: list[dict], rows: list[dict]) -> dict:
    previous_by_key = {_history_row_key(row): row for row in previous_rows if _history_row_key(row)}
    changed_prices = []
    volume_delta = 0
    value_delta = 0
    volume_changed_symbols = 0
    for row in rows:
        key = _history_row_key(row)
        previous = previous_by_key.get(key)
        if not previous:
            continue
        old_price = previous.get("last")
        new_price = row.get("last")
        if old_price and new_price is not None and old_price > 0 and new_price != old_price:
            change_percent = (new_price / old_price - 1) * 100
            changed_prices.append({
                "symbol": row.get("symbol") or key,
                "changePercent": change_percent,
                "last": new_price,
            })
        old_volume = previous.get("volume")
        new_volume = row.get("volume")
        if old_volume is not None and new_volume is not None and new_volume > old_volume:
            volume_delta += new_volume - old_volume
            volume_changed_symbols += 1
        old_value = previous.get("tradeValue")
        new_value = row.get("tradeValue")
        if old_value is not None and new_value is not None and new_value > old_value:
            value_delta += new_value - old_value
    changed_prices.sort(key=lambda item: abs(item["changePercent"]), reverse=True)
    return {
        "priceChangedSymbols": len(changed_prices),
        "volumeChangedSymbols": volume_changed_symbols,
        "volumeDelta": volume_delta,
        "tradeValueDelta": value_delta,
        "largestPriceMoves": changed_prices[:5],
    }


def _market_history_daily_summary(captures: list[dict]) -> dict:
    if not captures:
        return {"captureCount": 0, "instrumentCount": 0}
    first = captures[0]
    latest = captures[-1]
    first_by_key = {_history_row_key(row): row for row in first.get("rows", []) if _history_row_key(row)}
    latest_by_key = {_history_row_key(row): row for row in latest.get("rows", []) if _history_row_key(row)}
    volume_delta = 0
    value_delta = 0
    higher = lower = unchanged = 0
    for key, row in latest_by_key.items():
        opening = first_by_key.get(key)
        if not opening:
            continue
        first_price, last_price = opening.get("last"), row.get("last")
        if first_price and last_price is not None and first_price > 0:
            if last_price > first_price:
                higher += 1
            elif last_price < first_price:
                lower += 1
            else:
                unchanged += 1
        first_volume, last_volume = opening.get("volume"), row.get("volume")
        if first_volume is not None and last_volume is not None and last_volume > first_volume:
            volume_delta += last_volume - first_volume
        first_value, last_value = opening.get("tradeValue"), row.get("tradeValue")
        if first_value is not None and last_value is not None and last_value > first_value:
            value_delta += last_value - first_value
    return {
        "captureCount": len(captures),
        "instrumentCount": latest.get("summary", {}).get("instrumentCount", len(latest.get("rows", []))),
        "tradedSymbols": latest.get("summary", {}).get("tradedSymbols", 0),
        "totalVolume": latest.get("summary", {}).get("totalVolume", 0),
        "totalTradeValue": latest.get("summary", {}).get("totalTradeValue", 0),
        "volumeSinceFirstCapture": volume_delta,
        "tradeValueSinceFirstCapture": value_delta,
        "higherSinceFirstCapture": higher,
        "lowerSinceFirstCapture": lower,
        "unchangedSinceFirstCapture": unchanged,
        "firstCapturedAt": first.get("capturedAt"),
        "lastCapturedAt": latest.get("capturedAt"),
    }


def _history_archive_path(day_key: str) -> Path:
    return MARKET_HISTORY_DIR / f"{day_key}.json.gz"


def _history_deleted_path(day_key: str) -> Path:
    return MARKET_HISTORY_DIR / f"{day_key}.deleted"


def _load_market_history_archive(day_key: str) -> dict | None:
    global _market_history_current_date, _market_history_current_archive
    if _market_history_current_date == day_key and _market_history_current_archive is not None:
        return _market_history_current_archive
    path = _history_archive_path(day_key)
    if not path.is_file():
        return None
    with gzip.open(path, "rt", encoding="utf-8") as history_file:
        archive = json.load(history_file)
    if not isinstance(archive, dict) or archive.get("date") != day_key:
        return None
    _market_history_current_date = day_key
    _market_history_current_archive = archive
    return archive


def _history_index_entry(archive: dict) -> dict:
    captures = archive.get("captures", [])
    latest = captures[-1] if captures else {}
    summary = archive.get("summary", {})
    return {
        "date": archive.get("date"),
        "status": archive.get("status", "collecting"),
        "startedAt": archive.get("startedAt"),
        "updatedAt": archive.get("updatedAt"),
        "finalizedAt": archive.get("finalizedAt"),
        "captureCount": summary.get("captureCount", len(captures)),
        "instrumentCount": summary.get("instrumentCount", latest.get("summary", {}).get("instrumentCount", 0)),
        "tradedSymbols": summary.get("tradedSymbols", latest.get("summary", {}).get("tradedSymbols", 0)),
    }


def _write_history_index_entry(archive: dict) -> None:
    index_path = MARKET_HISTORY_DIR / "index.json"
    entries = {}
    if index_path.is_file():
        try:
            with index_path.open("r", encoding="utf-8") as index_file:
                existing = json.load(index_file)
            if isinstance(existing, list):
                entries = {str(item.get("date")): item for item in existing if isinstance(item, dict) and item.get("date")}
        except (OSError, ValueError):
            entries = {}
    entry = _history_index_entry(archive)
    entries[entry["date"]] = entry
    temporary = index_path.with_name(index_path.name + ".tmp")
    with temporary.open("w", encoding="utf-8", newline="\n") as index_file:
        json.dump(sorted(entries.values(), key=lambda item: item["date"], reverse=True), index_file, ensure_ascii=False, separators=(",", ":"))
    os.replace(temporary, index_path)


def _save_market_history_archive(archive: dict) -> None:
    global _market_history_current_date, _market_history_current_archive
    MARKET_HISTORY_DIR.mkdir(parents=True, exist_ok=True)
    path = _history_archive_path(archive["date"])
    temporary = path.with_name(path.name + ".tmp")
    with gzip.open(temporary, "wt", encoding="utf-8", compresslevel=9) as history_file:
        json.dump(archive, history_file, ensure_ascii=False, separators=(",", ":"))
    os.replace(temporary, path)
    _market_history_current_date = archive["date"]
    _market_history_current_archive = archive
    try:
        _write_history_index_entry(archive)
    except OSError as exc:
        print(f"Could not update market history index: {exc}")


def _record_market_history_snapshot(snapshot: dict, captured_at: datetime | None = None, final_capture: bool = False) -> bool:
    if not final_capture or not snapshot.get("success") or snapshot.get("stale"):
        return False
    now = captured_at or datetime.now(TEHRAN_TZ)
    current_minutes = now.hour * 60 + now.minute
    if now.date() < MARKET_HISTORY_START_DATE or current_minutes != _market_history_cutoff_minutes():
        return False
    rows = _compact_market_rows(snapshot, now.date())
    if not rows:
        return False
    day_key = now.date().isoformat()
    captured_at_text = now.isoformat(timespec="seconds")
    with _market_history_lock:
        if _history_deleted_path(day_key).exists():
            return False
        archive = _load_market_history_archive(day_key)
        if archive and archive.get("status") in ("finalized", "no_data"):
            return False
        if archive is None:
            archive = {
                "date": day_key,
                "timezone": "Asia/Tehran",
                "source": "TSETMC aggregate debt-market snapshots",
                "backupTime": get_market_history_settings()["backupTime"],
                "startedAt": captured_at_text,
                "summary": {},
            }
        capture = {
            "capturedAt": captured_at_text,
            "summary": _history_summary(rows),
            "rows": rows,
            "ifbCatalog": [],
            "snapshot": {
                "count": snapshot.get("count", len(rows)),
                "lastUpdated": snapshot.get("lastUpdated"),
                "source": snapshot.get("source", "TSETMC"),
                "stale": bool(snapshot.get("stale")),
                "finalCapture": True,
            },
        }
        # Keep exactly one compact end-of-day image for this date.
        captures = [capture]
        archive.update({
            "captures": captures,
            "status": "finalized",
            "backupTime": get_market_history_settings()["backupTime"],
            "updatedAt": captured_at_text,
            "finalizedAt": captured_at_text,
        })
        archive["summary"] = _market_history_daily_summary(captures)
        _save_market_history_archive(archive)
    return True


def _finalize_market_history_day(day: date) -> None:
    if day < MARKET_HISTORY_START_DATE:
        return
    day_key = day.isoformat()
    now_text = datetime.now(TEHRAN_TZ).isoformat(timespec="seconds")
    with _market_history_lock:
        if _history_deleted_path(day_key).exists():
            return
        archive = _load_market_history_archive(day_key)
        if archive is None:
            archive = {
                "date": day_key,
                "timezone": "Asia/Tehran",
                "source": "TSETMC aggregate debt-market snapshots",
                "backupTime": get_market_history_settings()["backupTime"],
                "status": "no_data",
                "startedAt": None,
                "updatedAt": now_text,
                "finalizedAt": now_text,
                "summary": {"captureCount": 0, "instrumentCount": 0},
                "captures": [],
            }
        elif archive.get("status") not in ("finalized", "no_data"):
            archive["status"] = "finalized"
            archive["finalizedAt"] = now_text
            archive["updatedAt"] = now_text
            archive["backupTime"] = get_market_history_settings()["backupTime"]
            archive["summary"] = _market_history_daily_summary(archive.get("captures", []))
        else:
            return
        _save_market_history_archive(archive)




def _normalize_shareholder_capture_times(values) -> list[str]:
    if not isinstance(values, (list, tuple)) or len(values) != 3:
        raise ValueError("سه ساعت مستقل برای دریافت سهامداران وارد کنید.")
    digit_map = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
    normalized = [str(value or "").translate(digit_map).strip() for value in values]
    if any(not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", value) for value in normalized):
        raise ValueError("ساعت‌ها را با قالب ۲۴ساعتهٔ HH:MM وارد کنید؛ نمونه: 13:00.")
    if len(set(normalized)) != 3:
        raise ValueError("هر سه ساعت دریافت باید متفاوت باشند.")
    return sorted(normalized)


def get_shareholder_history_settings() -> dict:
    try:
        with _shareholder_history_settings_lock:
            with SHAREHOLDER_SETTINGS_PATH.open("r", encoding="utf-8") as settings_file:
                settings = json.load(settings_file)
        return {"captureTimes": _normalize_shareholder_capture_times(settings.get("captureTimes"))}
    except (OSError, ValueError, TypeError, AttributeError):
        return {"captureTimes": list(SHAREHOLDER_DEFAULT_CAPTURE_TIMES)}


def save_shareholder_history_settings(values) -> dict:
    times = _normalize_shareholder_capture_times(values)
    SHAREHOLDER_HISTORY_DIR.mkdir(parents=True, exist_ok=True)
    temporary = SHAREHOLDER_SETTINGS_PATH.with_name(SHAREHOLDER_SETTINGS_PATH.name + ".tmp")
    with _shareholder_history_settings_lock:
        with temporary.open("w", encoding="utf-8", newline="\n") as settings_file:
            json.dump({"captureTimes": times, "timezone": "Asia/Tehran"}, settings_file,
                      ensure_ascii=False, separators=(",", ":"))
        os.replace(temporary, SHAREHOLDER_SETTINGS_PATH)
    return {"captureTimes": times}


def _set_shareholder_history_status(state: str, **details) -> dict:
    global _shareholder_history_status
    status = {
        "state": state,
        "updatedAt": datetime.now(TEHRAN_TZ).isoformat(timespec="seconds"),
        **details,
    }
    with _shareholder_history_status_lock:
        _shareholder_history_status = status
    try:
        SHAREHOLDER_HISTORY_DIR.mkdir(parents=True, exist_ok=True)
        temporary = SHAREHOLDER_STATUS_PATH.with_name(SHAREHOLDER_STATUS_PATH.name + ".tmp")
        with temporary.open("w", encoding="utf-8", newline="\n") as status_file:
            json.dump(status, status_file, ensure_ascii=False, separators=(",", ":"))
        os.replace(temporary, SHAREHOLDER_STATUS_PATH)
    except OSError as exc:
        print(f"Could not persist shareholder collector status: {exc}")
    return status


def get_shareholder_history_status() -> dict:
    status = None
    try:
        with SHAREHOLDER_STATUS_PATH.open("r", encoding="utf-8") as status_file:
            candidate = json.load(status_file)
        if isinstance(candidate, dict):
            status = candidate
    except (OSError, ValueError):
        pass
    if status is None:
        with _shareholder_history_status_lock:
            status = dict(_shareholder_history_status) if _shareholder_history_status else None
    if status and status.get("state") == "running":
        try:
            started = datetime.fromisoformat(str(status.get("startedAt") or status.get("updatedAt")))
            if (datetime.now(TEHRAN_TZ) - started.astimezone(TEHRAN_TZ)).total_seconds() > 1800:
                status = {**status, "state": "error", "message": "فرایند دریافت قبلی بیش از ۳۰ دقیقه بدون نتیجه مانده است؛ سرویس را بررسی کنید."}
        except (TypeError, ValueError):
            pass
    return {"settings": get_shareholder_history_settings(), "lastRun": status}


def _shareholder_archive_path(day_key: str, time_key: str) -> Path:
    return SHAREHOLDER_HISTORY_DIR / f"{day_key}.{time_key}.json.gz"


def _shareholder_archive_meta_path(path: Path) -> Path:
    return path.with_name(path.name[:-8] + ".meta.json")


def _load_shareholder_archive_meta(path: Path) -> dict:
    try:
        with _shareholder_archive_meta_path(path).open("r", encoding="utf-8") as meta_file:
            meta = json.load(meta_file)
        return meta if isinstance(meta, dict) else {}
    except (OSError, ValueError):
        return {}


def _shareholder_time_key(value: str) -> str | None:
    normalized = str(value or "").strip().replace(":", "")
    return normalized if re.fullmatch(r"(?:[01]\d|2[0-3])[0-5]\d", normalized) else None


def _save_shareholder_archive(archive: dict) -> None:
    SHAREHOLDER_HISTORY_DIR.mkdir(parents=True, exist_ok=True)
    path = _shareholder_archive_path(archive["date"], archive["timeKey"])
    temporary = path.with_name(path.name + ".tmp")
    with gzip.open(temporary, "wt", encoding="utf-8", compresslevel=9) as archive_file:
        json.dump(archive, archive_file, ensure_ascii=False, separators=(",", ":"))
    os.replace(temporary, path)
    meta_path = _shareholder_archive_meta_path(path)
    meta_temporary = meta_path.with_name(meta_path.name + ".tmp")
    meta = {key: archive.get(key) for key in (
        "status", "inProgress", "archiveRevision", "completedCount", "processedCount",
        "universeCount", "failedCount", "scheduledTime", "capturedAt", "completedAt",
    )}
    meta_temporary.write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    os.replace(meta_temporary, meta_path)


def _normalize_shareholder_isin(value: object) -> str:
    normalized = unicodedata.normalize("NFKC", str(value or "")).strip().upper()
    compact = re.sub(r"[^A-Z0-9]", "", normalized)
    return compact if len(compact) == 12 else ""


def _get_instrument_isin(ins_code: str, known_isin: str = "") -> str:
    code = str(ins_code or "").strip()
    normalized_known = _normalize_shareholder_isin(known_isin)
    if normalized_known:
        with _cache_lock:
            _shareholder_isin_cache[code] = (time.monotonic(), normalized_known)
        return normalized_known
    if not re.fullmatch(r"\d{5,32}", code):
        return ""

    now = time.monotonic()
    with _cache_lock:
        cached = _shareholder_isin_cache.get(code)
        if cached and now - cached[0] < SHAREHOLDER_ISIN_CACHE_SECONDS:
            return cached[1]

    try:
        payload = fetch_json(f"{TSETMC_API}/Instrument/GetInstrumentInfo/{quote(code, safe='')}")
    except Exception:
        return ""
    info = payload.get("instrumentInfo") if isinstance(payload, dict) else None
    info = info if isinstance(info, dict) else {}
    isin = _normalize_shareholder_isin(info.get("cIsin") or info.get("isin") or info.get("ISIN"))
    with _cache_lock:
        _shareholder_isin_cache[code] = (now, isin)
    return isin


def _fetch_shareholder_instrument_targets(deduplicate: bool = True) -> list[dict]:
    """Fetch the active debt universe and deduplicate instruments by exact ISIN."""
    query = urlencode(DEBT_MARKET_PARAMS, doseq=True)
    watch_url = f"{TSETMC_API}/ClosingPrice/GetMarketWatch?{query}"
    map_url = f"{TSETMC_API}/ClosingPrice/GetMarketMap?{urlencode(DEBT_MARKET_MAP_PARAMS)}"
    with ThreadPoolExecutor(max_workers=2) as executor:
        watch_future = executor.submit(fetch_json, watch_url)
        map_future = executor.submit(fetch_json, map_url)
        watch_rows = _market_rows(watch_future.result())
        try:
            map_rows = _market_rows(map_future.result())
        except Exception:
            map_rows = []
    by_code: dict[str, dict] = {}
    for row in watch_rows:
        row_type = _number(row.get("yVal"))
        section = str(row.get("lSecVal") or row.get("lSecVal18") or row.get("lSecVal30") or "").casefold()
        is_fund = row_type == 18 or "صندوق" in section or "etf" in section
        if row_type not in DEBT_MARKET_TYPES and not is_fund:
            continue
        code = str(row.get("insCode") or "").strip()
        if re.fullmatch(r"\d{5,32}", code):
            by_code[code] = dict(row)
    for row in map_rows:
        code = str(row.get("insCode") or "").strip()
        if not re.fullmatch(r"\d{5,32}", code):
            continue
        row_type = _number(row.get("yVal"))
        section = str(row.get("lSecVal") or row.get("lSecVal18") or row.get("lSecVal30") or "").casefold()
        is_fund = row_type == 18 or "صندوق" in section or "etf" in section
        if row_type is not None and row_type not in DEBT_MARKET_TYPES and not is_fund:
            continue
        if code in by_code:
            by_code[code]["_watchRow"] = by_code[code].copy()
            by_code[code].update(row)
        else:
            by_code[code] = dict(row)

    targets = []
    for code, row in by_code.items():
        watch_row = row.get("_watchRow") if isinstance(row.get("_watchRow"), dict) else {}
        symbol = str(row.get("lVal18AFC") or row.get("lva") or row.get("symbol") or
                     watch_row.get("lva") or watch_row.get("lVal18AFC") or "").strip()
        if not symbol:
            continue
        name = row.get("lVal30") or row.get("lvc") or watch_row.get("lvc") or symbol
        targets.append({
            "insCode": code,
            "symbol": symbol,
            "name": str(name).strip(),
            "category": "صندوق قابل معامله" if (_number(row.get("yVal")) == 18 or "صندوق" in str(row.get("lSecVal") or "")) else "اوراق بدهی",
            "isin": row.get("cIsin") or watch_row.get("cIsin") or "",
            "_volume": max(
                _number(row.get("qTotTran5J")) or 0,
                _number(watch_row.get("qTotTran5J")) or 0,
            ),
        })
    if not targets:
        raise QuoteError("فهرست نمادهای اوراق بدهی از TSETMC دریافت نشد.")

    def resolve_isin(target):
        target["isin"] = _get_instrument_isin(target["insCode"], target.get("isin", ""))

    with ThreadPoolExecutor(max_workers=min(8, len(targets))) as executor:
        list(executor.map(resolve_isin, targets))

    def display_priority(target):
        symbol = normalized_symbol(target["symbol"])
        return (_number(target.get("_volume")) or 0, -len(symbol), symbol)

    unique_targets = {}
    for target in targets:
        isin = target["isin"]
        identity = "isin:" + isin if isin else "insCode:" + target["insCode"]
        existing = unique_targets.get(identity)
        if existing is None or display_priority(target) > display_priority(existing):
            unique_targets[identity] = target

    if deduplicate:
        targets = list(unique_targets.values())
    for target in targets:
        target.pop("_volume", None)
    targets.sort(key=lambda item: normalized_symbol(item["symbol"]))
    return targets


def _capture_shareholder_snapshot(scheduled_at: datetime, manual: bool = False) -> dict:
    started_at = datetime.now(TEHRAN_TZ)
    targets = _fetch_shareholder_instrument_targets()
    instruments = []
    failures = 0
    processed = 0
    archive_revision = 0

    def fetch_one(target):
        payload = get_tsetmc_shareholders(target["insCode"], force_refresh=True)
        holders = [[holder.get("name", ""), _number(holder.get("shares")), _number(holder.get("percent"))]
                   for holder in payload.get("data", [])
                   if isinstance(holder, dict) and holder.get("name")]
        return [target["insCode"], target["symbol"], target["name"], target.get("isin", ""), holders]

    def make_archive(final: bool) -> dict:
        ordered = sorted(instruments, key=lambda item: normalized_symbol(item[1]))
        return {
            "date": scheduled_at.date().isoformat(), "timeKey": scheduled_at.strftime("%H%M"),
            "scheduledTime": scheduled_at.strftime("%H:%M"),
            "capturedAt": started_at.isoformat(timespec="seconds"),
            "completedAt": datetime.now(TEHRAN_TZ).isoformat(timespec="seconds") if final else None,
            "timezone": "Asia/Tehran", "source": "TSETMC debt instrument shareholders",
            "status": "complete" if final and not failures else "partial",
            "inProgress": not final, "archiveRevision": archive_revision,
            "universeCount": len(targets), "completedCount": len(ordered),
            "processedCount": processed,
            "instrumentWithHoldersCount": sum(1 for item in ordered if len(item) > 4 and item[4]),
            "holderCount": sum(len(item[4]) if len(item) > 4 else 0 for item in ordered),
            "failedCount": failures, "instruments": ordered,
        }

    _set_shareholder_history_status(
        "running", startedAt=started_at.isoformat(timespec="seconds"),
        scheduledTime=scheduled_at.strftime("%H:%M"), manual=manual,
        completedCount=0, processedCount=0, universeCount=len(targets), archiveRevision=0,
        message=f"\u0641\u0647\u0631\u0633\u062a {len(targets)} \u0648\u0631\u0642\u0647 \u062f\u0631\u06cc\u0627\u0641\u062a \u0634\u062f\u061b \u062f\u0631\u06cc\u0627\u0641\u062a \u0633\u0647\u0627\u0645\u062f\u0627\u0631\u0627\u0646 \u0622\u063a\u0627\u0632 \u0634\u062f.",
    )
    with ThreadPoolExecutor(max_workers=min(4, max(1, len(targets)))) as executor:
        futures = [executor.submit(fetch_one, target) for target in targets]
        for future in as_completed(futures):
            processed += 1
            try:
                instruments.append(future.result())
            except Exception:
                failures += 1

            checkpoint_due = bool(instruments) and (
                archive_revision == 0 or processed % 3 == 0 or processed == len(targets)
            )
            if checkpoint_due:
                archive_revision += 1
                _save_shareholder_archive(make_archive(final=False))

            _set_shareholder_history_status(
                "running", startedAt=started_at.isoformat(timespec="seconds"),
                scheduledTime=scheduled_at.strftime("%H:%M"), manual=manual,
                completedCount=len(instruments), processedCount=processed,
                universeCount=len(targets), failedCount=failures,
                archiveRevision=archive_revision,
                message=(f"\u062f\u0631\u06cc\u0627\u0641\u062a \u0633\u0647\u0627\u0645\u062f\u0627\u0631\u0627\u0646: {processed} \u0627\u0632 {len(targets)} \u0648\u0631\u0642\u0647 \u067e\u0631\u062f\u0627\u0632\u0634 \u0634\u062f\u061b "
                         f"\u062f\u0627\u062f\u0647\u0654 {len(instruments)} \u0648\u0631\u0642\u0647 \u0622\u0645\u0627\u062f\u0647\u0654 \u0646\u0645\u0627\u06cc\u0634 \u0627\u0633\u062a."),
            )

    if not instruments:
        raise QuoteError("\u062f\u0631\u06cc\u0627\u0641\u062a \u0633\u0647\u0627\u0645\u062f\u0627\u0631\u0627\u0646 \u0647\u06cc\u0686\u200c\u06cc\u06a9 \u0627\u0632 \u0627\u0648\u0631\u0627\u0642 \u062f\u0631 \u0627\u06cc\u0646 \u0646\u0648\u0628\u062a \u0645\u0648\u0641\u0642 \u0646\u0634\u062f.")
    archive_revision += 1
    archive = make_archive(final=True)
    _save_shareholder_archive(archive)
    return archive

def _load_shareholder_archive(path: Path) -> dict | None:
    try:
        with gzip.open(path, "rt", encoding="utf-8") as archive_file:
            archive = json.load(archive_file)
        return archive if isinstance(archive, dict) and isinstance(archive.get("instruments"), list) else None
    except (OSError, ValueError, gzip.BadGzipFile):
        return None


def _shareholder_archive_datetime(archive: dict, day_key: str, time_label: str) -> datetime:
    try:
        parsed = datetime.fromisoformat(str(archive.get("capturedAt") or ""))
        return parsed.replace(tzinfo=TEHRAN_TZ) if parsed.tzinfo is None else parsed.astimezone(TEHRAN_TZ)
    except ValueError:
        try:
            return datetime.fromisoformat(f"{day_key}T{time_label}:00+03:30")
        except ValueError:
            return datetime.min.replace(tzinfo=TEHRAN_TZ)


def _shareholder_archive_entries() -> list[dict]:
    found: dict[tuple[str, str], dict] = {}
    if SHAREHOLDER_HISTORY_DIR.is_dir():
        for path in SHAREHOLDER_HISTORY_DIR.glob("????-??-??.????.json.gz"):
            match = re.fullmatch(r"(\d{4}-\d{2}-\d{2})\.(\d{4})\.json\.gz", path.name)
            if not match or match.group(1) < MARKET_HISTORY_START_DATE.isoformat():
                continue
            day_key, time_key = match.groups()
            label = f"{time_key[:2]}:{time_key[2:]}"
            meta = _load_shareholder_archive_meta(path)
            found[(day_key, time_key)] = {
                "date": day_key, "time": label, "timeKey": time_key,
                "archive": None, "path": path, "legacy": False,
                **{key: meta[key] for key in (
                    "status", "inProgress", "archiveRevision", "completedCount", "processedCount",
                    "universeCount", "failedCount",
                ) if key in meta},
            }
    if MARKET_HISTORY_DIR.is_dir():
        for path in MARKET_HISTORY_DIR.glob("????-??-??.shareholders.json.gz"):
            day_key = path.name[:10]
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day_key) or day_key < MARKET_HISTORY_START_DATE.isoformat():
                continue
            archive = _load_shareholder_archive(path)
            if archive is None:
                continue
            captured = str(archive.get("capturedAt") or "")
            label = str(archive.get("scheduledTime") or (captured[11:16] if len(captured) >= 16 else "21:00"))
            time_key = _shareholder_time_key(label) or "2100"
            found.setdefault((day_key, time_key), {
                "date": day_key, "time": f"{time_key[:2]}:{time_key[2:]}",
                "timeKey": time_key, "archive": archive, "path": path, "legacy": True,
                "status": archive.get("status", "complete"),
                "completedCount": archive.get("completedCount", len(archive.get("instruments", []))),
                "universeCount": archive.get("universeCount", len(archive.get("instruments", []))),
            })
    entries = list(found.values())
    entries.sort(key=lambda item: _shareholder_archive_datetime(
        item.get("archive") or {}, item["date"], item["time"]
    ))
    return entries


def get_shareholder_history_days() -> list[dict]:
    grouped: dict[str, list[dict]] = {}
    for entry in _shareholder_archive_entries():
        archive = entry.get("archive") or {}
        slot = {"time": entry["time"]}
        status = entry.get("status") or archive.get("status")
        if status:
            slot["status"] = status
        completed_count = entry.get("completedCount", archive.get("completedCount"))
        universe_count = entry.get("universeCount", archive.get("universeCount"))
        if completed_count is not None:
            slot["completedCount"] = completed_count
        if universe_count is not None:
            slot["universeCount"] = universe_count
        if entry.get("legacy"):
            slot["legacy"] = True
        grouped.setdefault(entry["date"], []).append(slot)
    return [{"date": day, "slots": sorted(slots, key=lambda item: item["time"])}
            for day, slots in sorted(grouped.items(), reverse=True)]


def get_shareholder_history_snapshot(day_key: str, time_label: str) -> dict | None:
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day_key):
        return None
    try:
        if date.fromisoformat(day_key) < MARKET_HISTORY_START_DATE:
            return None
    except ValueError:
        return None
    time_key = _shareholder_time_key(time_label)
    if not time_key:
        return None
    entries = _shareholder_archive_entries()
    current_entry = next((item for item in entries
                          if item["date"] == day_key and item["timeKey"] == time_key), None)
    if current_entry is None:
        return None
    current = current_entry.get("archive") or _load_shareholder_archive(current_entry["path"])
    if current is None:
        return None
    current_dt = _shareholder_archive_datetime(current, day_key, current_entry["time"])
    earlier = sorted(
        (item for item in entries if item is not current_entry
         and _shareholder_archive_datetime(item.get("archive") or {}, item["date"], item["time"]) < current_dt),
        key=lambda item: _shareholder_archive_datetime(
            item.get("archive") or {}, item["date"], item["time"]
        ),
        reverse=True,
    )
    previous = None
    for item in earlier:
        candidate = item.get("archive") or _load_shareholder_archive(item["path"])
        if candidate and candidate.get("instruments"):
            previous = candidate
            break
    return {"current": current, "previous": previous}


def get_shareholder_history_day(day_key: str) -> dict | None:
    entries = [item for item in _shareholder_archive_entries() if item["date"] == day_key]
    if not entries:
        return None
    latest = max(entries, key=lambda item: _shareholder_archive_datetime(item["archive"], item["date"], item["time"]))
    return get_shareholder_history_snapshot(day_key, latest["time"])


def _shareholder_history_capture_worker(scheduled_at: datetime, manual: bool = False) -> None:
    slot_id = scheduled_at.strftime("%Y-%m-%d.%H%M")
    try:
        archive = _capture_shareholder_snapshot(scheduled_at, manual=manual)
        state = "partial" if archive["status"] == "partial" else "success"
        _set_shareholder_history_status(
            state,
            startedAt=archive["capturedAt"], completedAt=archive["completedAt"],
            scheduledTime=archive["scheduledTime"], manual=manual,
            completedCount=archive["completedCount"], universeCount=archive["universeCount"],
            instrumentWithHoldersCount=archive["instrumentWithHoldersCount"],
            holderCount=archive["holderCount"], failedCount=archive["failedCount"],
            message=(f"تصویر ذخیره شد؛ {archive['holderCount']} سهامدار برای "
                     f"{archive['instrumentWithHoldersCount']} ورقه دریافت شد."
                     if state == "success" else
                     f"تصویر ناقص ذخیره شد؛ {archive['holderCount']} سهامدار دریافت و "
                     f"{archive['failedCount']} ورقه ناموفق بود."),
        )
        print(f"Shareholder snapshot {slot_id}: {archive['completedCount']}/{archive['universeCount']}, {archive['status']}")
    except Exception as exc:
        message = str(exc)[:500] or "دریافت تصویر سهامداران ناموفق بود."
        _set_shareholder_history_status(
            "error", startedAt=datetime.now(TEHRAN_TZ).isoformat(timespec="seconds"),
            scheduledTime=scheduled_at.strftime("%H:%M"), manual=manual, message=message,
        )
        print(f"Could not capture shareholder snapshot {slot_id}: {message}")
    finally:
        with _shareholder_history_capture_lock:
            _shareholder_history_capture_slots.discard(slot_id)


def _schedule_shareholder_history_capture(scheduled_at: datetime, manual: bool = False) -> bool:
    slot_id = scheduled_at.strftime("%Y-%m-%d.%H%M")
    path = _shareholder_archive_path(scheduled_at.date().isoformat(), scheduled_at.strftime("%H%M"))
    existing_archive = _load_shareholder_archive(path) if manual else None
    with _shareholder_history_capture_lock:
        already_complete = bool(existing_archive and existing_archive.get("status") == "complete" and not existing_archive.get("inProgress"))
        if slot_id in _shareholder_history_capture_slots or _shareholder_history_capture_slots or (manual and already_complete):
            return False
        _shareholder_history_capture_slots.add(slot_id)
        _shareholder_history_last_attempt[slot_id] = time.monotonic()
    _set_shareholder_history_status(
        "running", startedAt=datetime.now(TEHRAN_TZ).isoformat(timespec="seconds"),
        scheduledTime=scheduled_at.strftime("%H:%M"), manual=manual,
        message="در حال دریافت فهرست اوراق و سهامداران از TSETMC…",
    )
    try:
        threading.Thread(target=_shareholder_history_capture_worker, args=(scheduled_at, manual),
                         name=f"shareholders-{slot_id}", daemon=True).start()
    except Exception:
        with _shareholder_history_capture_lock:
            _shareholder_history_capture_slots.discard(slot_id)
        _set_shareholder_history_status(
            "error", startedAt=datetime.now(TEHRAN_TZ).isoformat(timespec="seconds"),
            scheduledTime=scheduled_at.strftime("%H:%M"), manual=manual,
            message="راه‌اندازی فرایند دریافت سهامداران ممکن نشد.",
        )
        raise
    return True


def _shareholder_history_collector() -> None:
    while True:
        now = datetime.now(TEHRAN_TZ)
        if now.date() >= MARKET_HISTORY_START_DATE:
            for label in get_shareholder_history_settings()["captureTimes"]:
                hour, minute = (int(value) for value in label.split(":"))
                scheduled = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
                delay = (now - scheduled).total_seconds()
                if delay < 0 or delay > SHAREHOLDER_CAPTURE_GRACE_SECONDS:
                    continue
                slot_id = scheduled.strftime("%Y-%m-%d.%H%M")
                path = _shareholder_archive_path(scheduled.date().isoformat(), scheduled.strftime("%H%M"))
                archive = _load_shareholder_archive(path)
                if archive and not archive.get("inProgress"):
                    continue
                with _shareholder_history_capture_lock:
                    if slot_id in _shareholder_history_capture_slots:
                        continue
                    if time.monotonic() - _shareholder_history_last_attempt.get(slot_id, 0.0) < 45:
                        continue
                try:
                    _schedule_shareholder_history_capture(scheduled)
                except Exception as exc:
                    print(f"Could not schedule shareholder snapshot {slot_id}: {exc}")
        time.sleep(5)



def _market_history_capture_worker(scheduled_at: datetime) -> None:
    day_key = scheduled_at.date().isoformat()
    try:
        with _market_history_lock:
            archive = _load_market_history_archive(day_key)
        if archive and archive.get("status") in ("finalized", "no_data"):
            return
        snapshot = get_debt_market_snapshot(force_refresh=True)
        try:
            _record_market_history_snapshot(snapshot, scheduled_at, final_capture=True)
        except Exception as exc:
            print(f"Could not save market history for {day_key}: {exc}")
        _finalize_market_history_day(scheduled_at.date())
    except Exception as exc:
        print(f"Could not save end-of-day history for {day_key}: {exc}")
        try:
            _finalize_market_history_day(scheduled_at.date())
        except Exception as finalize_exc:
            print(f"Could not close market history day: {finalize_exc}")
    finally:
        with _market_history_capture_lock:
            _market_history_capture_days.discard(day_key)


def _schedule_market_history_capture(scheduled_at: datetime) -> None:
    day_key = scheduled_at.date().isoformat()
    with _market_history_capture_lock:
        if day_key in _market_history_capture_days:
            return
        _market_history_capture_days.add(day_key)
    try:
        threading.Thread(target=_market_history_capture_worker, args=(scheduled_at,),
                         name=f"market-history-{day_key}", daemon=True).start()
    except Exception:
        with _market_history_capture_lock:
            _market_history_capture_days.discard(day_key)
        raise


def _market_history_collector() -> None:
    last_capture_day = None
    while True:
        now = datetime.now(TEHRAN_TZ)
        if now.date() >= MARKET_HISTORY_START_DATE:
            if now.date() != last_capture_day:
                last_capture_day = now.date()
                try:
                    for entry in get_market_history_days():
                        archived_day = date.fromisoformat(entry.get("date", ""))
                        if archived_day < now.date() and entry.get("status") == "collecting":
                            _finalize_market_history_day(archived_day)
                except Exception as exc:
                    print(f"Could not finalize previous market history: {exc}")
            current_minutes = now.hour * 60 + now.minute
            cutoff_minutes = _market_history_cutoff_minutes()
            if current_minutes == cutoff_minutes:
                try:
                    with _market_history_lock:
                        day_archive = _load_market_history_archive(now.date().isoformat())
                    if not _history_deleted_path(now.date().isoformat()).exists() and (not day_archive or day_archive.get("status") not in ("finalized", "no_data")):
                        _schedule_market_history_capture(now)
                except Exception as exc:
                    print(f"Could not schedule end-of-day history: {exc}")
            elif current_minutes > cutoff_minutes:
                try:
                    _finalize_market_history_day(now.date())
                except Exception as exc:
                    print(f"Could not close missed market history day: {exc}")
        time.sleep(5)


def get_market_history_days() -> list[dict]:
    with _market_history_lock:
        index_path = MARKET_HISTORY_DIR / "index.json"
        if index_path.is_file():
            try:
                with index_path.open("r", encoding="utf-8") as index_file:
                    entries = json.load(index_file)
                if isinstance(entries, list):
                    return [item for item in entries if isinstance(item, dict) and item.get("date", "") >= MARKET_HISTORY_START_DATE.isoformat()]
            except (OSError, ValueError):
                pass
        days = []
        if MARKET_HISTORY_DIR.is_dir():
            for path in MARKET_HISTORY_DIR.glob("????-??-??.json.gz"):
                try:
                    with gzip.open(path, "rt", encoding="utf-8") as history_file:
                        archive = json.load(history_file)
                    if archive.get("date", "") >= MARKET_HISTORY_START_DATE.isoformat():
                        days.append(_history_index_entry(archive))
                except (OSError, ValueError):
                    continue
        return sorted(days, key=lambda item: item["date"], reverse=True)


def delete_market_history_day(day_key: str) -> bool:
    global _market_history_current_date, _market_history_current_archive
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day_key):
        raise ValueError("تاریخ انتخاب‌شده معتبر نیست.")
    try:
        requested_day = date.fromisoformat(day_key)
    except ValueError:
        raise ValueError("تاریخ انتخاب‌شده معتبر نیست.")
    if requested_day < MARKET_HISTORY_START_DATE:
        raise ValueError("تاریخ انتخاب‌شده معتبر نیست.")
    with _market_history_lock:
        days = get_market_history_days()
        path = _history_archive_path(day_key)
        if not path.is_file() and not any(item.get("date") == day_key for item in days):
            return False
        MARKET_HISTORY_DIR.mkdir(parents=True, exist_ok=True)
        marker = _history_deleted_path(day_key)
        marker.touch()
        try:
            path.unlink(missing_ok=True)
        except OSError:
            marker.unlink(missing_ok=True)
            raise
        if _market_history_current_date == day_key:
            _market_history_current_date = None
            _market_history_current_archive = None
        index_path = MARKET_HISTORY_DIR / "index.json"
        temporary = index_path.with_name(index_path.name + ".tmp")
        try:
            with temporary.open("w", encoding="utf-8", newline="\n") as index_file:
                json.dump([item for item in days if item.get("date") != day_key], index_file, ensure_ascii=False, separators=(",", ":"))
            os.replace(temporary, index_path)
        except OSError:
            index_path.unlink(missing_ok=True)
            temporary.unlink(missing_ok=True)
    return True


def get_market_history_day(day_key: str) -> dict | None:
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day_key):
        return None
    try:
        requested_day = date.fromisoformat(day_key)
    except ValueError:
        return None
    if requested_day < MARKET_HISTORY_START_DATE:
        return None
    with _market_history_lock:
        archive = _load_market_history_archive(day_key)
        if archive is None:
            return None
        response = dict(archive)
        captures = archive.get("captures", [])
        if captures:
            latest = dict(captures[-1])
            hydrated, catalog = [], []
            references = _get_reference_map(include_inactive=True)
            references_by_isin = {item.get("isin"): item for item in references.values() if item.get("isin")}
            for row in latest.get("rows", []):
                reference = references.get(str(row.get("insCode") or "")) or references_by_isin.get(row.get("isin")) or {}
                merged = {**reference, **row}
                if not merged.get("symbol"):
                    merged["symbol"] = reference.get("symbol") or merged.get("isin") or merged.get("insCode")
                hydrated.append(merged)
                static = {key: value for key, value in reference.items() if key not in {"insCode", "isin", "name", "category"} and value not in (None, "")}
                if static:
                    catalog.append({"symbol": merged["symbol"], **static})
            latest["rows"] = hydrated
            latest["ifbCatalog"] = catalog
            response["captures"] = [latest]
        else:
            response["captures"] = []
        return response


class FintelmpHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def list_directory(self, path):
        self.send_error(404, "Directory listing is disabled")
        return None

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        asset_path = urlsplit(self.path).path
        cache_policy = "private, max-age=604800, stale-while-revalidate=86400" if asset_path in STATIC_ASSET_PATHS and asset_path not in {"/", "/index.html"} else "no-store"
        self.send_header("Cache-Control", cache_policy)
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("X-Frame-Options", "SAMEORIGIN" if asset_path in {"/bond-calculator.html", "/tablo-watch.html"} else "DENY")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        if os.environ.get("FINTELMP_COOKIE_SECURE", "0") == "1":
            self.send_header("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        super().end_headers()

    def _static_content_type(self, path: str) -> str:
        suffix = Path(path).suffix.lower()
        return {
            ".html": "text/html; charset=utf-8",
            ".js": "application/javascript; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".svg": "image/svg+xml",
            ".json": "application/json; charset=utf-8",
            ".txt": "text/plain; charset=utf-8",
        }.get(suffix, "application/octet-stream")

    def serve_static_file(self, request_path: str, head_only: bool = False):
        safe_name = "index.html" if request_path == "/" else request_path.lstrip("/")
        file_path = (ROOT / safe_name).resolve()
        try:
            file_path.relative_to(ROOT.resolve())
        except ValueError:
            return self.send_error(403, "Forbidden")
        if not file_path.is_file():
            return self.send_error(404, "File not found")

        stat = file_path.stat()
        mtime = time.gmtime(stat.st_mtime)
        last_modified = time.strftime("%a, %d %b %Y %H:%M:%S GMT", mtime)
        if_modified_since = self.headers.get("If-Modified-Since")
        if if_modified_since:
            try:
                since = time.strptime(if_modified_since.split(";")[0].strip(), "%a, %d %b %Y %H:%M:%S %Z")
                if since >= mtime:
                    self.send_response(304)
                    self.send_header("Last-Modified", last_modified)
                    self.end_headers()
                    return
            except Exception:
                pass

        data = file_path.read_bytes()
        content_type = self._static_content_type(file_path.name)
        compressible = file_path.suffix.lower() in {".html", ".js", ".css", ".svg", ".json", ".txt"}
        accepts_gzip = "gzip" in self.headers.get("Accept-Encoding", "").lower()
        use_gzip = compressible and accepts_gzip and len(data) >= 1024 and "Range" not in self.headers
        if use_gzip:
            data = gzip.compress(data, compresslevel=5)

        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Last-Modified", last_modified)
        self.send_header("Vary", "Accept-Encoding")
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
        self.end_headers()
        if not head_only:
            self.wfile.write(data)

    def send_json(self, status: int, body: dict):
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        qualities = {}
        for item in self.headers.get("Accept-Encoding", "").split(","):
            coding, *parameters = item.split(";")
            quality = 1.0
            for parameter in parameters:
                key, separator, value = parameter.strip().partition("=")
                if separator and key.lower() == "q":
                    try:
                        quality = float(value)
                    except ValueError:
                        quality = 0.0
            qualities[coding.strip().lower()] = quality
        accepts_gzip = qualities.get("gzip", qualities.get("*", 0.0)) > 0
        compressed = accepts_gzip and len(data) >= 1024
        if compressed:
            data = gzip.compress(data, compresslevel=5)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Vary", "Accept-Encoding")
        if compressed:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def session_cookie(self, token: str, max_age: int = AUTH_SESSION_SECONDS) -> str:
        value = f"fintelmp_session={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={max_age}"
        if os.environ.get("FINTELMP_COOKIE_SECURE", "0") == "1":
            value += "; Secure"
        return value

    def send_auth_json(self, status: int, body: dict, cookie: str | None = None):
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        if cookie:
            self.send_header("Set-Cookie", cookie)
        self.end_headers()
        self.wfile.write(data)

    def auth_client_key(self) -> str:
        if os.environ.get("FINTELMP_TRUST_PROXY", "0") == "1":
            forwarded = self.headers.get("X-Forwarded-For", "").split(",", 1)[0].strip()
            if forwarded:
                return forwarded[:128]
        return self.client_address[0]

    def authenticated_user(self) -> dict | None:
        try:
            cookies = SimpleCookie(self.headers.get("Cookie", ""))
            token = cookies.get("fintelmp_session")
            if not token:
                return None
            with _auth_lock:
                session = _auth_sessions.get(token.value)
                if not session:
                    return None
                username, role, expires = session
                if expires < time.time():
                    _auth_sessions.pop(token.value, None)
                    return None
            return {"username": username, "role": role}
        except Exception:
            return None

    def send_login_page(self):
        try:
            users = _read_auth_users()
        except Exception:
            self.send_error(500, "Authentication configuration is unavailable")
            return
        allow_web_setup = os.environ.get("FINTELMP_ALLOW_WEB_SETUP", "1") == "1"
        setup_required = not users and allow_web_setup
        if not users and not allow_web_setup:
            self.send_error(503, "Administrator account is not configured")
            return
        password_minlength = MIN_PASSWORD_LENGTH if setup_required else 8
        logo_svg = (Path(__file__).resolve().parent / "fintelmp-logo.svg").read_text(encoding="utf-8")
        endpoint = "/api/auth/setup" if setup_required else "/api/auth/login"
        html = f'''<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fintelmp</title><script>try{{document.documentElement.dataset.theme=localStorage.getItem("theme")||"light"}}catch(e){{}}</script>
<style>*{{box-sizing:border-box}}
:root{{color-scheme:light}}
body{{position:relative;isolation:isolate;display:grid;place-items:center;min-width:320px;min-height:100vh;min-height:100svh;margin:0;padding:clamp(18px,4vw,48px);overflow-x:hidden;background:radial-gradient(ellipse at 14% 12%,rgba(105,167,149,.22),transparent 36%),radial-gradient(ellipse at 88% 82%,rgba(59,136,121,.17),transparent 34%),linear-gradient(135deg,#f3f7f5,#dae9e2);font-family:"Vazirmatn",Tahoma,Arial,sans-serif;color:#15413b}}
body::before,body::after{{position:fixed;z-index:-1;content:"";pointer-events:none;border:1px solid rgba(105,167,149,.17);border-radius:50%}}
body::before{{width:min(44vw,510px);aspect-ratio:1;top:-20%;left:-12%;box-shadow:0 0 0 34px rgba(105,167,149,.035),0 0 0 72px rgba(105,167,149,.025)}}
body::after{{width:min(30vw,340px);aspect-ratio:1;right:-10%;bottom:-22%;border-color:rgba(86,156,139,.18);box-shadow:0 0 0 30px rgba(86,156,139,.035)}}
.box{{position:relative;display:flex;flex-direction:column;justify-content:center;width:min(100%,540px);min-height:540px;aspect-ratio:1;padding:54px;overflow:hidden;border:1px solid rgba(255,255,255,.96);border-radius:50%;background:linear-gradient(145deg,rgba(255,255,255,.97),rgba(239,245,243,.94));box-shadow:0 34px 88px rgba(22,67,61,.16),0 5px 20px rgba(105,167,149,.09),inset 0 1px rgba(255,255,255,.98);-webkit-backdrop-filter:blur(20px) saturate(125%);backdrop-filter:blur(20px) saturate(125%);animation:login-enter .42s cubic-bezier(.2,.7,.2,1) both}}
.box::before{{position:absolute;inset:12px;content:"";pointer-events:none;border:1px solid rgba(105,167,149,.20);border-radius:50%;box-shadow:inset 0 0 28px rgba(105,167,149,.035)}}
.box>*{{position:relative;z-index:1}}.brand{{display:flex;align-items:center;justify-content:center;gap:12px;margin:0 0 20px;color:#15413b}}
.brand-mark{{display:block;flex:0 0 58px;width:58px;height:58px;overflow:hidden;border:1px solid rgba(105,167,149,.32);border-radius:18px;box-shadow:0 11px 25px rgba(29,80,72,.22),inset 0 1px rgba(255,255,255,.8)}}
.brand-mark svg{{display:block;width:100%;height:100%}}
.brand-name{{font-size:25px;font-weight:900;letter-spacing:.1px}}
.login-eyebrow{{margin:0 0 10px;color:#2a685d;font-size:13px;font-weight:800;letter-spacing:.1px;text-align:center;line-height:1.9}}
#loginForm{{display:grid;width:min(100%,360px);margin-inline:auto;gap:10px}}
label{{margin:3px 0 -1px;color:#17443e;font-size:14px;font-weight:800;line-height:1.6;text-align:right}}
input{{width:100%;min-width:0;min-height:48px;padding:12px 16px;border:1px solid rgba(49,117,105,.30);border-radius:12px;background:#fff;color:#0f322e;direction:ltr;text-align:center;font-family:inherit;font-size:15px;box-shadow:inset 0 1px 3px rgba(22,67,61,.045);transition:border-color .18s ease,box-shadow .18s ease,background .18s ease}}
input:hover{{border-color:#459282;background:#fff}}
input:focus{{outline:0;border-color:#3a8778;background:#fff;box-shadow:0 0 0 4px rgba(105,167,149,.22),0 8px 20px rgba(22,67,61,.09)}}
button{{width:100%;min-height:48px;margin-top:8px;padding:12px 18px;border:1px solid rgba(255,255,255,.40);border-radius:12px;background:linear-gradient(125deg,#2d6f63,#569c8b);color:#fff;font:inherit;font-size:15px;font-weight:850;box-shadow:0 13px 27px rgba(35,91,82,.26),inset 0 1px rgba(255,255,255,.2);cursor:pointer;transition:transform .18s ease,box-shadow .18s ease,filter .18s ease}}
button:hover:not(:disabled){{transform:translateY(-2px);filter:brightness(1.08);box-shadow:0 18px 34px rgba(35,91,82,.31),inset 0 1px rgba(255,255,255,.25)}}
button:focus-visible{{outline:3px solid rgba(105,167,149,.48);outline-offset:4px}}
button:disabled{{opacity:.68;cursor:wait;box-shadow:none}}
#message{{min-height:24px;margin-top:6px;color:#874333;font-size:13px;font-weight:700;line-height:1.7;text-align:center}}
@keyframes login-enter{{from{{opacity:0;transform:translateY(8px) scale(.99)}}to{{opacity:1;transform:translateY(0) scale(1)}}}}
@media(max-width:560px){{body{{padding:14px}}.box{{width:min(100%,420px);min-height:0;aspect-ratio:auto;padding:28px 22px;border-radius:34px}}.box::before{{inset:8px;border-radius:26px}}.brand{{margin-bottom:18px}}.brand-mark{{flex-basis:48px;width:48px;height:48px;border-radius:15px}}.brand-name{{font-size:21px}}}}
@media(prefers-reduced-motion:reduce){{.box,button,input{{animation:none;transition:none}}}}.box{{width:min(100%,460px);min-height:0;aspect-ratio:auto;padding:clamp(26px,5vw,44px);border-radius:26px}}
.box::before{{inset:9px;border-radius:19px}}
.brand{{margin-bottom:16px}}
#loginForm{{width:100%;gap:12px}}
input{{text-align:left}}
:root{{--background:#EFF5F5;--surface:#FFFFFF;--text:#112F3A;--secondary:#46616A;--accent:#006960;--border:#D5E3E3;--hover:#00574F;--button-text:#FFFFFF;--risk-text:#A32E3B;--primary-grad:linear-gradient(135deg,#00766A,#00574F);color-scheme:light}}
:root[data-theme="dark"]{{--background:#0D1C24;--surface:#162B34;--text:#DEEDF0;--secondary:#A5C0C8;--accent:#70D4BF;--border:#29434C;--hover:#8DE1CF;--button-text:#0D1C24;--risk-text:#FF8E96;--primary-grad:linear-gradient(135deg,#70D4BF,#57C7B0);color-scheme:dark}}
body{{background:var(--background);color:var(--text)}}body::before,body::after,.box::before{{display:none}}
.box{{background:var(--surface);border-color:var(--border);box-shadow:0 14px 40px rgba(17,47,58,.09);backdrop-filter:none}}
.brand,label{{color:var(--text)}}.login-eyebrow{{color:var(--secondary)}}
input,input:hover,input:focus{{background:var(--surface);color:var(--text);border-color:var(--border)}}input:focus{{outline:2px solid var(--accent);outline-offset:2px}}
button{{background:var(--primary-grad);border-color:var(--accent);color:var(--button-text);box-shadow:none}}button:hover:not(:disabled){{background:var(--hover);filter:none;box-shadow:none}}input:focus{{border-color:var(--accent)}}#message{{color:var(--risk-text)}}.brand-mark{{background:var(--surface);box-shadow:0 8px 20px rgba(17,47,58,.10)}}
</style>
<main class="box"><div class="brand"><span class="brand-mark" aria-hidden="true">{logo_svg}</span><span class="brand-name">Fintelmp</span></div><div class="login-eyebrow">سامانه پایش و تحلیل بازار اوراق بدهی</div><form id="loginForm"><label for="username">نام کاربری</label><input id="username" name="username" autocomplete="username" required minlength="3" maxlength="40"><label for="password">رمز عبور</label><input id="password" name="password" type="password" autocomplete="current-password" required minlength="{password_minlength}"><button id="submitButton" type="submit">{'ساخت حساب و ورود' if setup_required else 'ورود به سایت'}</button><div id="message" role="alert"></div></form></main>
<script>document.getElementById('loginForm').addEventListener('submit',async function(e){{e.preventDefault();const button=document.getElementById('submitButton'),message=document.getElementById('message');button.disabled=true;message.textContent='';try{{const response=await fetch('{endpoint}',{{method:'POST',headers:{{'Content-Type':'application/json'}},body:JSON.stringify({{username:document.getElementById('username').value,password:document.getElementById('password').value}})}});const result=await response.json();if(!response.ok)throw new Error(result.message||'ورود انجام نشد.');location.replace('/');}}catch(error){{message.textContent=error.message||'ارتباط با سرور برقرار نشد.';button.disabled=false;}}}});</script></html>'''
        data = html.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        parsed = urlsplit(self.path)
        if parsed.path not in ("/api/auth/setup", "/api/auth/login", "/api/auth/logout", "/api/auth/users", "/api/auth/users/update", "/api/auth/account", "/api/market-history/settings", "/api/market-history/delete", "/api/shareholders/settings", "/api/shareholders/history/capture", "/api/bond-database", "/api/bond-database/freeze", "/api/bond-database/sync", "/api/bond-database/refresh", "/api/calculator-message/settings", "/api/calculator-message/send", "/api/shared-fee-settings", "/api/tablo/market", "/api/tablo/check"):
            return self.send_json(404, {"success": False, "message": "مسیر پیدا نشد."})
        if parsed.path == "/api/auth/setup" and os.environ.get("FINTELMP_ALLOW_WEB_SETUP", "1") != "1":
            return self.send_json(404, {"success": False, "message": "راه‌اندازی حساب از طریق مرورگر غیرفعال است."})
        origin = self.headers.get("Origin")
        if origin:
            try:
                if urlsplit(origin).netloc.casefold() != self.headers.get("Host", "").casefold():
                    return self.send_json(403, {"success": False, "message": "درخواست از مبدأ مجاز نیست."})
            except ValueError:
                return self.send_json(403, {"success": False, "message": "مبدأ درخواست معتبر نیست."})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 0 or length > 8192:
                return self.send_json(413, {"success": False, "message": "درخواست بیش از اندازه بزرگ است."})
            payload = json.loads(self.rfile.read(length) or b"{}")
            if not isinstance(payload, dict):
                raise ValueError("invalid body")
        except (ValueError, json.JSONDecodeError):
            return self.send_json(400, {"success": False, "message": "درخواست نامعتبر است."})

        if parsed.path == "/api/auth/setup":
            username = str(payload.get("username", "")).strip()
            password = str(payload.get("password", ""))
            with _auth_lock:
                try:
                    users = _read_auth_users()
                except Exception:
                    return self.send_json(500, {"success": False, "message": "فایل حساب‌ها قابل خواندن نیست."})
                if users:
                    return self.send_json(409, {"success": False, "message": "حساب مدیر قبلاً ساخته شده؛ وارد شوید."})
                if len(username) < 3 or len(username) > 40 or len(password) < MIN_PASSWORD_LENGTH:
                    return self.send_json(400, {"success": False, "message": "نام کاربری باید ۳ تا ۴۰ نویسه و رمز دست‌کم ۱۲ نویسه باشد."})
                user = _make_password_record(username, password, "admin")
                _save_auth_users([user])
            token = secrets.token_urlsafe(32)
            with _auth_lock:
                _auth_sessions[token] = (username, "admin", time.time() + AUTH_SESSION_SECONDS)
            return self.send_auth_json(201, {"success": True}, self.session_cookie(token))

        if parsed.path == "/api/auth/login":
            client_key = self.auth_client_key()
            now = time.time()
            with _auth_lock:
                attempts = [stamp for stamp in _auth_login_failures.get(client_key, []) if now - stamp < AUTH_LOGIN_WINDOW_SECONDS]
                if attempts:
                    _auth_login_failures[client_key] = attempts
                else:
                    _auth_login_failures.pop(client_key, None)
                if len(attempts) >= AUTH_LOGIN_MAX_ATTEMPTS:
                    return self.send_json(429, {"success": False, "message": "تعداد تلاش ورود بیش از حد است؛ ۱۵ دقیقه دیگر دوباره تلاش کنید."})
            username = str(payload.get("username", "")).strip()
            password = str(payload.get("password", ""))
            try:
                users = _read_auth_users()
            except Exception:
                return self.send_json(500, {"success": False, "message": "فایل حساب‌ها قابل خواندن نیست."})
            user = next((item for item in users if str(item.get("username", "")).casefold() == username.casefold()), None)
            valid = False
            if user:
                try:
                    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(user["salt"]), AUTH_PBKDF2_ROUNDS).hex()
                    valid = hmac.compare_digest(digest, user["password_hash"])
                except (KeyError, ValueError, TypeError):
                    valid = False
            if not valid:
                now = time.time()
                with _auth_lock:
                    attempts = [stamp for stamp in _auth_login_failures.get(client_key, []) if now - stamp < AUTH_LOGIN_WINDOW_SECONDS]
                    attempts.append(now)
                    _auth_login_failures[client_key] = attempts
                return self.send_json(401, {"success": False, "message": "نام کاربری یا رمز عبور درست نیست."})
            token = secrets.token_urlsafe(32)
            role = user.get("role", "user")
            with _auth_lock:
                _auth_login_failures.pop(client_key, None)
                _auth_sessions[token] = (user["username"], role, time.time() + AUTH_SESSION_SECONDS)
            return self.send_auth_json(200, {"success": True}, self.session_cookie(token))

        current_user = self.authenticated_user()
        if not current_user:
            return self.send_json(401, {"success": False, "message": "برای ادامه وارد سایت شوید."})
        if parsed.path in ("/api/tablo/market", "/api/tablo/check"):
            try:
                return self.send_json(200, tablo_watch.handle_request(parsed.path.rsplit("/", 1)[-1], payload))
            except tablo_watch.TsetmcRateLimited as exc:
                return self.send_json(429, {"error": str(exc), "retryAfter": exc.retry_after})
            except ValueError as exc:
                return self.send_json(400, {"error": str(exc)})
            except RuntimeError as exc:
                return self.send_json(409, {"error": str(exc)})
            except Exception:
                return self.send_json(502, {"error": "دریافت اطلاعات تابلو از TSETMC ناموفق بود."})
        if parsed.path == "/api/shared-fee-settings":
            try:
                return self.send_json(200, {"success": True, **save_shared_fee_settings(payload)})
            except ValueError as exc:
                return self.send_json(400, {"success": False, "message": str(exc)})
            except RuntimeError as exc:
                return self.send_json(409, {"success": False, "message": str(exc)})
            except sqlite3.Error:
                return self.send_json(500, {"success": False, "message": "ذخیره ضرایب در سرور انجام نشد."})
        if parsed.path == "/api/calculator-message/settings":
            try:
                save_calculator_message_settings(current_user["username"], payload)
                return self.send_json(200, {"success": True})
            except ValueError as exc:
                return self.send_json(400, {"success": False, "message": str(exc)})
        if parsed.path == "/api/calculator-message/send":
            try:
                send_calculator_bale(current_user["username"], payload.get("text"))
                return self.send_json(200, {"success": True})
            except ValueError as exc:
                return self.send_json(400, {"success": False, "message": str(exc)})
        if parsed.path == "/api/bond-database":
            try:
                save_bond_database(payload)
                return self.send_json(200, {"success": True})
            except ValueError as exc:
                return self.send_json(400, {"success": False, "message": str(exc)})
            except sqlite3.Error:
                return self.send_json(500, {"success": False, "message": "ذخیره در پایگاه داده انجام نشد."})
        if parsed.path == "/api/bond-database/freeze":
            try:
                set_bond_updates_frozen(payload)
                return self.send_json(200, {"success": True})
            except ValueError as exc:
                return self.send_json(400, {"success": False, "message": str(exc)})
            except RuntimeError as exc:
                return self.send_json(409, {"success": False, "message": str(exc)})
            except sqlite3.Error:
                return self.send_json(500, {"success": False, "message": "تثبیت اوراق در پایگاه داده انجام نشد."})
        if parsed.path == "/api/bond-database/refresh":
            try:
                result = refresh_single_bond(payload)
                return self.send_json(200, {"success": True, **result})
            except ValueError as exc:
                return self.send_json(400, {"success": False, "message": str(exc)})
            except RuntimeError as exc:
                return self.send_json(409, {"success": False, "message": str(exc)})
            except QuoteError as exc:
                return self.send_json(502, {"success": False, "message": str(exc)})
            except sqlite3.Error:
                return self.send_json(500, {"success": False, "message": "به‌روزرسانی اوراق در پایگاه داده انجام نشد."})
        if parsed.path == "/api/bond-database/sync":
            if not start_bond_database_sync():
                return self.send_json(409, {"success": False, "message": "دریافت دیگری در حال انجام است."})
            return self.send_json(202, {"success": True})
        if parsed.path == "/api/shareholders/settings":
            if current_user["role"] != "admin":
                return self.send_json(403, {"success": False, "message": "فقط مدیر می‌تواند زمان‌بندی دریافت سهامداران را تغییر دهد."})
            try:
                settings = save_shareholder_history_settings(payload.get("captureTimes"))
                return self.send_json(200, {"success": True, "settings": settings})
            except ValueError as exc:
                return self.send_json(400, {"success": False, "message": str(exc)})
            except OSError as exc:
                return self.send_json(500, {"success": False, "message": str(exc) or "تنظیم زمان‌بندی ذخیره نشد."})
        if parsed.path == "/api/shareholders/history/capture":
            if current_user["role"] != "admin":
                return self.send_json(403, {"success": False, "message": "فقط مدیر می‌تواند دریافت فوری را آغاز کند."})
            started = _schedule_shareholder_history_capture(datetime.now(TEHRAN_TZ), manual=True)
            if not started:
                return self.send_json(409, {"success": False, "message": "یک دریافت در حال اجراست یا برای همین دقیقه تصویری ثبت شده است."})
            return self.send_json(202, {"success": True, "message": "دریافت تصویر سهامداران آغاز شد."})
        if parsed.path == "/api/market-history/delete":
            if current_user["role"] != "admin":
                return self.send_json(403, {"success": False, "message": "فقط مدیر می‌تواند سابقهٔ بازار را حذف کند."})
            try:
                if not delete_market_history_day(str(payload.get("date") or "")):
                    return self.send_json(404, {"success": False, "message": "سابقهٔ این روز پیدا نشد."})
                return self.send_json(200, {"success": True})
            except ValueError as exc:
                return self.send_json(400, {"success": False, "message": str(exc)})
            except OSError:
                return self.send_json(500, {"success": False, "message": "حذف سابقه انجام نشد؛ دوباره تلاش کنید."})
        if parsed.path == "/api/market-history/settings":
            if current_user["role"] != "admin":
                return self.send_json(403, {"success": False, "message": "فقط مدیر می‌تواند ساعت ثبت سابقه را تغییر دهد."})
            try:
                settings = save_market_history_settings(str(payload.get("backupTime", "")))
                return self.send_json(200, {"success": True, "settings": settings})
            except ValueError as exc:
                return self.send_json(400, {"success": False, "message": str(exc)})
            except OSError as exc:
                return self.send_json(500, {"success": False, "message": str(exc) or "تنظیمات سابقه ذخیره نشد."})
        if parsed.path == "/api/auth/logout":
            try:
                cookie = SimpleCookie(self.headers.get("Cookie", ""))
                token = cookie.get("fintelmp_session")
                if token:
                    with _auth_lock:
                        _auth_sessions.pop(token.value, None)
            except Exception:
                pass
            return self.send_auth_json(200, {"success": True}, self.session_cookie("", 0))
        if parsed.path == "/api/auth/account":
            cookies = SimpleCookie(self.headers.get("Cookie", ""))
            session_cookie = cookies.get("fintelmp_session")
            if not session_cookie:
                return self.send_json(401, {"success": False, "message": "نشست ورود معتبر نیست."})
            current_password = str(payload.get("currentPassword", ""))
            new_username = str(payload.get("username", current_user["username"])).strip()
            new_password = str(payload.get("password", ""))
            if len(new_username) < 3 or len(new_username) > 40 or (new_password and (len(new_password) < MIN_PASSWORD_LENGTH or len(new_password) > 256)):
                return self.send_json(400, {"success": False, "message": "نام کاربری باید ۳ تا ۴۰ نویسه و رمز جدید، در صورت وارد شدن، باید ۱۲ تا ۲۵۶ نویسه باشد."})
            old_username = current_user["username"]
            token = session_cookie.value
            if new_username == old_username and not new_password:
                return self.send_json(400, {"success": False, "message": "تغییری برای ذخیره وارد نشده است."})
            with _auth_lock:
                try:
                    users = _read_auth_users()
                except Exception:
                    return self.send_json(500, {"success": False, "message": "فایل حساب‌ها قابل خواندن نیست."})
                user_index = next((i for i, item in enumerate(users) if str(item.get("username", "")).casefold() == old_username.casefold()), None)
                if user_index is None:
                    return self.send_json(404, {"success": False, "message": "حساب کاربر پیدا نشد."})
                user = users[user_index]
                try:
                    digest = hashlib.pbkdf2_hmac("sha256", current_password.encode("utf-8"), bytes.fromhex(user["salt"]), AUTH_PBKDF2_ROUNDS).hex()
                    valid = hmac.compare_digest(digest, user["password_hash"])
                except (KeyError, ValueError, TypeError):
                    valid = False
                if not valid:
                    return self.send_json(401, {"success": False, "message": "رمز عبور فعلی درست نیست."})
                if any(i != user_index and str(item.get("username", "")).casefold() == new_username.casefold() for i, item in enumerate(users)):
                    return self.send_json(409, {"success": False, "message": "این نام کاربری قبلاً ثبت شده است."})
                role = user.get("role", "user")
                if new_password:
                    users[user_index] = _make_password_record(new_username, new_password, role)
                else:
                    updated_user = dict(user)
                    updated_user["username"] = new_username
                    users[user_index] = updated_user
                session = _auth_sessions.get(token)
                if not session or session[0].casefold() != old_username.casefold():
                    return self.send_json(401, {"success": False, "message": "نشست ورود معتبر نیست."})
                expires = session[2]
                _save_auth_users(users)
                for session_token, active_session in list(_auth_sessions.items()):
                    if active_session[0].casefold() == old_username.casefold():
                        if session_token == token:
                            _auth_sessions[session_token] = (new_username, role, expires)
                        else:
                            _auth_sessions.pop(session_token, None)
            return self.send_json(200, {"success": True, "username": new_username})

        if current_user["role"] != "admin":
            return self.send_json(403, {"success": False, "message": "فقط مدیر می‌تواند کاربران را مدیریت کند."})
        if parsed.path == "/api/auth/users/update":
            old_username = str(payload.get("username", "")).strip()
            new_username = str(payload.get("newUsername", "")).strip()
            new_password = str(payload.get("password", ""))
            if len(new_username) < 3 or len(new_username) > 40 or (new_password and (len(new_password) < MIN_PASSWORD_LENGTH or len(new_password) > 256)):
                return self.send_json(400, {"success": False, "message": "نام کاربری باید ۳ تا ۴۰ نویسه و رمز جدید، در صورت وارد شدن، باید ۱۲ تا ۲۵۶ نویسه باشد."})
            with _auth_lock:
                try:
                    users = _read_auth_users()
                except Exception:
                    return self.send_json(500, {"success": False, "message": "فایل حساب‌ها قابل خواندن نیست."})
                user_index = next((i for i, item in enumerate(users) if str(item.get("username", "")).casefold() == old_username.casefold()), None)
                if user_index is None:
                    return self.send_json(404, {"success": False, "message": "حساب کاربر پیدا نشد."})
                if any(i != user_index and str(item.get("username", "")).casefold() == new_username.casefold() for i, item in enumerate(users)):
                    return self.send_json(409, {"success": False, "message": "این نام کاربری قبلاً ثبت شده است."})
                user = users[user_index]
                role = user.get("role", "user")
                if new_password:
                    users[user_index] = _make_password_record(new_username, new_password, role)
                else:
                    updated_user = dict(user)
                    updated_user["username"] = new_username
                    users[user_index] = updated_user
                _save_auth_users(users)
                cookies = SimpleCookie(self.headers.get("Cookie", ""))
                session_cookie = cookies.get("fintelmp_session")
                for session_token, active_session in list(_auth_sessions.items()):
                    if active_session[0].casefold() == old_username.casefold():
                        if old_username.casefold() == current_user["username"].casefold() and session_cookie and session_token == session_cookie.value:
                            _auth_sessions[session_token] = (new_username, role, active_session[2])
                        else:
                            _auth_sessions.pop(session_token, None)
            return self.send_json(200, {"success": True, "username": new_username})
        username = str(payload.get("username", "")).strip()
        password = str(payload.get("password", ""))
        if len(username) < 3 or len(username) > 40 or len(password) < MIN_PASSWORD_LENGTH:
            return self.send_json(400, {"success": False, "message": "نام کاربری باید ۳ تا ۴۰ نویسه و رمز دست‌کم ۱۲ نویسه باشد."})
        with _auth_lock:
            users = _read_auth_users()
            if any(str(item.get("username", "")).casefold() == username.casefold() for item in users):
                return self.send_json(409, {"success": False, "message": "این نام کاربری قبلاً ثبت شده است."})
            users.append(_make_password_record(username, password, "user"))
            _save_auth_users(users)
        return self.send_json(201, {"success": True, "username": username})

    def do_GET(self):
        parsed = urlsplit(self.path)
        if parsed.path == "/healthz":
            return self.send_json(200, {"success": True, "status": "ok"})
        current_user = self.authenticated_user()
        if parsed.path == "/api/auth/users":
            if not current_user:
                return self.send_json(401, {"success": False, "message": "برای ادامه وارد سایت شوید."})
            if current_user["role"] != "admin":
                return self.send_json(403, {"success": False, "message": "فقط مدیر می‌تواند کاربران را ببیند."})
            try:
                return self.send_json(200, {"success": True, "users": [item.get("username", "") for item in _read_auth_users()]})
            except Exception:
                return self.send_json(500, {"success": False, "message": "فهرست کاربران قابل خواندن نیست."})
        if parsed.path == "/api/auth/me":
            if not current_user:
                return self.send_json(401, {"success": False, "message": "نشست ورود معتبر نیست."})
            return self.send_json(200, {"success": True, **current_user})
        if parsed.path in ("/", "/index.html", "/login") and not current_user:
            return self.send_login_page()
        if not current_user:
            return self.send_json(401, {"success": False, "message": "برای مشاهده سایت وارد شوید."})
        if parsed.path == "/api/shared-fee-settings":
            try:
                return self.send_json(200, {"success": True, **get_shared_fee_settings()})
            except (sqlite3.Error, ValueError):
                return self.send_json(500, {"success": False, "message": "دریافت ضرایب از سرور انجام نشد."})
        if parsed.path == "/api/shareholders/settings":
            return self.send_json(200, {"success": True, "settings": get_shareholder_history_settings()})
        if parsed.path == "/api/calculator-message/settings":
            return self.send_json(200, {"success": True, **get_calculator_message_settings(current_user["username"])})
        if parsed.path == "/api/bond-database":
            with _bond_sync_lock:
                sync = dict(_bond_sync_status)
            today = _jalali_day_key(datetime.now(TEHRAN_TZ).date())
            data = [{**item, "isMatured": _bond_matured(item.get("maturityDate"), today)} for item in get_bond_database()]
            return self.send_json(200, {"success": True, "data": data, "sync": sync})
        if parsed.path == "/api/shareholders/status":
            return self.send_json(200, {"success": True, **get_shareholder_history_status()})
        if parsed.path == "/api/market-history/settings":
            return self.send_json(200, {"success": True, "settings": get_market_history_settings()})
        if parsed.path == "/api/market-history/days":
            try:
                return self.send_json(200, {"success": True, "days": get_market_history_days()})
            except Exception as exc:
                return self.send_json(500, {"success": False, "message": str(exc) or "فهرست سابقهٔ بازار قابل خواندن نیست."})
        if parsed.path == "/api/shareholders/history/days":
            return self.send_json(200, {"success": True, "days": get_shareholder_history_days()})
        if parsed.path == "/api/shareholders/history/snapshot":
            params = parse_qs(parsed.query)
            history = get_shareholder_history_snapshot(
                params.get("date", [""])[0].strip(), params.get("time", [""])[0].strip()
            )
            if history is None:
                return self.send_json(404, {"success": False, "message": "برای این تاریخ و نوبت سابقهٔ سهامداران ثبت نشده است."})
            return self.send_json(200, {"success": True, **history})
        if parsed.path == "/api/market-history/shareholders/days":
            return self.send_json(200, {"success": True, "days": get_shareholder_history_days()})
        if parsed.path == "/api/market-history/shareholders/day":
            day_key = parse_qs(parsed.query).get("date", [""])[0].strip()
            history = get_shareholder_history_day(day_key)
            if history is None:
                return self.send_json(404, {"success": False, "message": "برای این تاریخ سابقهٔ سهامداران ثبت نشده است."})
            return self.send_json(200, {"success": True, **history})
        if parsed.path == "/api/market-history/day":
            day_key = parse_qs(parsed.query).get("date", [""])[0].strip()
            archive = get_market_history_day(day_key)
            if archive is None:
                return self.send_json(404, {"success": False, "message": "برای این تاریخ سابقه‌ای ثبت نشده است."})
            return self.send_json(200, {"success": True, "day": archive})
        if parsed.path == "/api/tsetmc/shareholders":
            ins_code = parse_qs(parsed.query).get("insCode", [""])[0].strip()
            if not ins_code:
                return self.send_json(400, {"success": False, "message": "شناسه نماد برای دریافت سهامداران ارسال نشده است."})
            try:
                return self.send_json(200, get_tsetmc_shareholders(ins_code))
            except QuoteError as exc:
                return self.send_json(502, {"success": False, "message": str(exc)})
            except Exception as exc:
                return self.send_json(502, {"success": False, "message": str(exc) or "دریافت سهامداران از TSETMC ناموفق بود."})
        if parsed.path == "/api/instrument/details":
            ins_code = parse_qs(parsed.query).get("insCode", [""])[0].strip()
            if not ins_code:
                return self.send_json(400, {"success": False, "message": "شناسهٔ نماد ارسال نشده است."})
            detail = get_reference_instrument(ins_code)
            if not detail:
                return self.send_json(404, {"success": False, "message": "اطلاعات ثابت نماد هنوز در پایگاه داده ثبت نشده است."})
            return self.send_json(200, {"success": True, **detail})
        if parsed.path == "/api/ifb/market-data":
            try:
                force_refresh = parse_qs(parsed.query).get("refresh", [""])[0] == "1"
                return self.send_json(200, get_ifb_catalog(force_refresh=force_refresh))
            except Exception as exc:
                return self.send_json(502, {"success": False, "count": 0, "data": [], "message": str(exc) or "دریافت اطلاعات بازار از فرابورس ناموفق بود."})
        if parsed.path == "/api/ifb/instrument":
            params = parse_qs(parsed.query)
            symbol = params.get("symbol", [""])[0].strip()
            if not symbol:
                return self.send_json(400, {"success": False, "message": "نماد برای دریافت جزئیات مشخص نشده است."})
            try:
                include_market_maker = params.get("includeMarketMaker", ["1"])[0] != "0"
                return self.send_json(200, get_ifb_instrument_details(symbol, include_market_maker=include_market_maker))
            except QuoteError as exc:
                return self.send_json(404, {"success": False, "message": str(exc)})
            except Exception as exc:
                return self.send_json(502, {"success": False, "message": str(exc) or "دریافت مشخصات نماد از فرابورس ناموفق بود."})
        if parsed.path in ("/api/tsetmc/debt-market", "/api/tsetmc/live"):
            try:
                return self.send_json(200, get_debt_market_snapshot())
            except Exception as exc:
                return self.send_json(502, {"success": False, "stale": False, "count": 0, "data": [], "message": str(exc) or "دریافت فهرست بازار بدهی ناموفق بود."})
        if parsed.path in STATIC_ASSET_PATHS:
            return self.serve_static_file(parsed.path, head_only=False)
        return self.send_json(404, {"success": False, "message": "مسیر پیدا نشد."})

    def do_HEAD(self):
        parsed = urlsplit(self.path)
        if parsed.path not in STATIC_ASSET_PATHS:
            return self.send_error(404, "Path not found")
        if not self.authenticated_user():
            return self.send_error(401, "Authentication required")
        return self.serve_static_file(parsed.path, head_only=True)


if __name__ == "__main__":
    with _reference_db():
        pass
    history_collector = threading.Thread(target=_market_history_collector, name="market-history-collector", daemon=True)
    history_collector.start()
    shareholder_history_collector = threading.Thread(target=_shareholder_history_collector, name="shareholder-history-collector", daemon=True)
    shareholder_history_collector.start()
    _schedule_market_background_refresh()
    server = ThreadingHTTPServer((HOST, PORT), FintelmpHandler)
    print(f"Fintelmp is running at http://{HOST}:{PORT}")
    print("Press Ctrl+C to stop the local server.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nFintelmp server stopped.")
    finally:
        server.server_close()
