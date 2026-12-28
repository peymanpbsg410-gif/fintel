#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
پایش تابلو (صف سفارش) نمادهای بورس تهران (TSETMC) بر اساس ISIN/کد نماد/لینک.

ویژگی‌ها:
- ورودی: ISIN یا insCode یا لینک صفحه نماد (مثال: https://www.tsetmc.com/instInfo/971068957336171)
- بررسی خودکار هر 30 ثانیه (قابل تغییر)
- نمایش تابلو سفارش (فقط ردیف اول) با ستون‌های: تعداد، حجم، خرید، فروش، حجم، تعداد
- فقط وقتی ردیف معامله/تابلو عددی وجود دارد نتیجه نمایش داده می‌شود
- نمایش نماد به‌صورت جداگانه
- امکان تغییر آدرس سایت و API از داخل صفحه

اجرا:
    python tablo_watch.py
سپس: http://127.0.0.1:8765
"""
from __future__ import annotations

import json
import re
import sys
import threading
import time
import webbrowser
from concurrent.futures import ThreadPoolExecutor, as_completed
from email.utils import parsedate_to_datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlparse
from urllib.request import Request, urlopen

HOST = "127.0.0.1"
PORT = 8765

DEFAULT_SITE_BASE = "https://www.tsetmc.com"

def build_api_bases(site_base: str) -> list[str]:
    """از آدرس سایت، آدرس‌های API محتمل را می‌سازد."""
    site_base = (site_base or DEFAULT_SITE_BASE).rstrip("/")
    bases = []
    # اولویت با cdn چون معمولا JSON می‌دهد
    bases.append("https://cdn.tsetmc.com")
    try:
        u = urlparse(site_base)
        host = u.netloc or ""
        scheme = u.scheme or "https"
        if host:
            bases.append(f"{scheme}://{host}")
            root = host[4:] if host.startswith("www.") else host
            bases.append(f"{scheme}://cdn.{root}")
            bases.append(f"{scheme}://api.{root}")
    except Exception:
        pass
    out = []
    for b in bases:
        b = b.rstrip("/")
        if b and b not in out:
            out.append(b)
    return out

# کش ساده برای تبدیل کد/ISIN به اطلاعات نماد
isin_cache: dict[tuple[str, str], dict] = {}
info_cache: dict[tuple[str, str], dict] = {}
group_codes_cache: dict[tuple[str, str], tuple[float, list[tuple[int, str]] | None]] = {}
extra_order_cache: dict[tuple[str, str], tuple[float, dict | None]] = {}
cache_lock = threading.Lock()
_request_pace_lock = threading.Lock()
_next_request_at = 0.0
_rate_limited_until = 0.0
_RATE_LIMITED = object()


class TsetmcRateLimited(Exception):
    def __init__(self, retry_after: int):
        self.retry_after = max(1, int(retry_after))
        super().__init__(f"TSETMC درخواست‌ها را موقتاً محدود کرده است؛ {self.retry_after} ثانیه دیگر دوباره تلاش کنید.")


def tsetmc_rate_limit_remaining() -> int:
    with _request_pace_lock:
        return max(0, int(_rate_limited_until - time.monotonic() + 0.999))


def tsetmc_urlopen(request: Request, timeout: int = 15):
    global _next_request_at, _rate_limited_until
    while True:
        with _request_pace_lock:
            now = time.monotonic()
            if now < _rate_limited_until:
                raise TsetmcRateLimited(int(_rate_limited_until - now + 0.999))
            wait = _next_request_at - now
            if wait <= 0:
                _next_request_at = now + 0.25
                break
        time.sleep(min(wait, 0.25))
    try:
        return urlopen(request, timeout=timeout)
    except HTTPError as exc:
        if exc.code != 429:
            raise
        retry_after = exc.headers.get("Retry-After", "") if exc.headers else ""
        try:
            delay = float(retry_after)
        except ValueError:
            try:
                delay = parsedate_to_datetime(retry_after).timestamp() - time.time()
            except (TypeError, ValueError, OverflowError):
                delay = 60
        delay = max(1, delay)
        with _request_pace_lock:
            _rate_limited_until = max(_rate_limited_until, time.monotonic() + delay)
        raise TsetmcRateLimited(int(delay + 0.999)) from exc


def http_get_json(url: str, timeout: int = 15):
    req = Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/120.0 Safari/537.36",
            "Accept": "application/json, text/plain, */*",
            "Accept-Language": "fa,en;q=0.8",
            "Referer": DEFAULT_SITE_BASE + "/",
        },
    )
    with tsetmc_urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8-sig", errors="replace")
        return json.loads(raw)


def extract_code(value: str) -> str:
    """ISIN یا insCode یا لینک tsetmc را دریافت و کد را برمی‌گرداند."""
    v = (value or "").strip()
    if not v:
        return ""
    # نمونه: .../instInfo/971068957336171 یا .../Instrument/Info/971068957336171
    m = re.search(r"(?:instInfo|Instrument/Info)/([A-Za-z0-9]+)", v, re.IGNORECASE)
    if m:
        return m.group(1).upper()
    # نمونه: ?i=971068957336171
    m = re.search(r"[?&](?:i|insCode|inscode)=([A-Za-z0-9]+)", v, re.IGNORECASE)
    if m:
        return m.group(1).upper()
    return "".join(ch for ch in v.upper() if ch.isalnum())


def normalize_isin(value: str) -> str:
    return extract_code(value)


def pick_first(d: dict, *keys, default=None):
    for k in keys:
        if k in d and d[k] not in (None, ""):
            return d[k]
    return default


# TSETMC自身没有提供 ISIN -> insCode 的查询接口（GetInstrumentInfoByISIN 返回 404）。
# 这些对应关系来自 TSETMC 的品种搜索结果（GetInstrumentSearch），因此在本地内置。
KNOWN_ISIN_MAP = {
    "IRB4O2090861": ("3716178316530630", "اراد302"),
    "IRB4O2090862": ("44048272478911006", "اراد3022"),
    "IRB4O2090863": ("46992734850719581", "اراد3023"),
    "IRB4O2090864": ("27236286275087378", "اراد3024"),
    "IRB4O2070851": ("62673924603719324", "اراد300"),
    "IRB4O2070852": ("42039602686792462", "اراد3002"),
    "IRB4O2070853": ("42723435636293191", "اراد3003"),
    "IRB4O2070854": ("11331939419676073", "اراد3004"),
}


def resolve_isin(isin: str, site_base: str) -> dict:
    """ISIN را به insCode و نام نماد تبدیل می‌کند."""
    code = normalize_isin(isin)
    if not code:
        return {"isin": code, "error": "ISIN خالی است"}

    known = KNOWN_ISIN_MAP.get(code.upper())
    if known:
        return {
            "isin": code.upper(),
            "insCode": known[0],
            "symbol": known[1],
            "name": known[1],
            "note": "نماد از فهرست شناخته‌شده (جستجوی TSETMC)",
        }

    last_err = None
    api_bases = build_api_bases(site_base)
    for api_base in api_bases:
        with cache_lock:
            cached = isin_cache.get((api_base, code))
            if cached and not cached.get("error"):
                return cached

        candidates = [
            f"{api_base}/api/Instrument/GetInstrumentInfoByISIN/{code}",
            f"{api_base}/api/Instrument/GetInstrumentInfo/{code}",
            f"{api_base}/api/Instrument/GetInstrumentSearch/{code}",
        ]
        for url in candidates:
            try:
                data = http_get_json(url)
                if data is None:
                    continue
                obj = data
                if isinstance(data, dict):
                    for k in ("instrumentInfo", "instrument", "InstrumentInfo", "Instrument"):
                        if isinstance(data.get(k), dict):
                            obj = data[k]
                            break
                    for k in ("instrumentSearch", "instruments", "records", "items"):
                        if isinstance(data.get(k), list) and data[k]:
                            obj = data[k][0]
                            break
                if isinstance(obj, list):
                    obj = obj[0] if obj else {}
                if not isinstance(obj, dict) or not obj:
                    continue

                ins_code = pick_first(obj, "insCode", "InsCode", "instrumentID", "InstrumentID", "id", "Id")
                symbol = pick_first(obj, "lVal18AFC", "lVal18", "symbol", "Symbol", "shortName", "name", "lVal30")
                name = pick_first(obj, "lVal30", "lVal18AFC", "name", "Name", "title", default=symbol)
                found_isin = pick_first(obj, "instrumentISIN", "isin", "cIsin", "ISIN", default=code)

                if ins_code:
                    result = {
                        "isin": found_isin,
                        "insCode": str(ins_code),
                        "symbol": symbol or str(ins_code),
                        "name": name or symbol or str(ins_code),
                    }
                    with cache_lock:
                        isin_cache[(api_base, code)] = result
                    return result
            except TsetmcRateLimited:
                raise
            except HTTPError as e:
                last_err = f"HTTP {e.code}"
            except URLError as e:
                last_err = f"خطای شبکه: {e.reason}"
            except Exception as e:
                last_err = f"{type(e).__name__}: {e}"

    # اگر کاربر insCode عددی وارد کرده بود (سازگاری)
    if code.isdigit() and len(code) >= 5:
        return {"isin": code, "insCode": code, "symbol": code, "name": code, "note": "به عنوان کد نماد استفاده شد"}

    return {"isin": code, "error": last_err or "این ISIN در سرویس TSETMC پیدا نشد"}


def get_best_limits(ins_code: str, api_base: str) -> dict:
    url = f"{api_base}/api/BestLimits/{ins_code}"
    data = http_get_json(url)
    rows = []
    if isinstance(data, dict):
        for k in ("bestLimits", "BestLimits", "bestLimit", "list", "items"):
            if isinstance(data.get(k), list):
                rows = data[k]
                break
        if not rows and "dEven" in data:
            rows = [data]
    elif isinstance(data, list):
        rows = data

    norm = []
    for r in rows:
        if not isinstance(r, dict):
            continue
        norm.append(
            {
                "row": pick_first(r, "number", "row", "n", default=None),
                "qBuy": pick_first(r, "qTitMeDem", "bidQty", "qBuy", default=0),
                "pBuy": pick_first(r, "pMeDem", "bidPrice", "pBuy", default=0),
                "pSell": pick_first(r, "pMeOf", "askPrice", "pSell", default=0),
                "qSell": pick_first(r, "qTitMeOf", "askQty", "qSell", default=0),
                "countBuy": pick_first(r, "zOrdMeDem", "buyCount", default=0),
                "countSell": pick_first(r, "zOrdMeOf", "sellCount", default=0),
            }
        )

    def row_key(x):
        try:
            return int(x.get("row") or 999)
        except Exception:
            return 999

    norm.sort(key=row_key)
    return {"rows": norm, "raw_count": len(rows)}


def get_market_watch(site_base: str) -> list[dict]:
    """کل دیده‌بان بازار را با BestLimits می‌گیرد (بدون نیاز به ISIN)."""
    last_err = None
    # market=0 معمولا همه بازارها را برمی‌گرداند؛ 1 هم برای اطمینان امتحان می‌شود
    for market in (0, 1):
        for api_base in build_api_bases(site_base):
            url = f"{api_base}/api/ClosingPrice/GetMarketWatch?market={market}&industrialGroup=&showTraded=false&withBestLimits=true"
            try:
                data = http_get_json(url, timeout=45)
            except TsetmcRateLimited:
                raise
            except Exception as e:
                last_err = e
                continue
            items = []
            if isinstance(data, dict):
                items = data.get("marketwatch") or data.get("marketWatch") or data.get("items") or []
            elif isinstance(data, list):
                items = data
            if isinstance(items, list) and items:
                return items
    if last_err:
        raise last_err
    return []


def _is_debt_instrument(x: dict) -> bool:
    """تشخیص اوراق بازار بدهی با نوع و گروه معاملاتی TSETMC."""
    ins_id = str(x.get("insID") or x.get("instrumentID") or "").upper()
    cgr = str(x.get("cGrValCot") or "").strip().upper()
    yval = str(x.get("yVal") or x.get("yval") or "").strip()
    if ins_id.startswith("IRT"):
        return False
    return yval in {"208", "306", "706"} or (ins_id.startswith("IRB") and cgr in {"N2", "N4"})


def build_market_status(site_base: str, only_debt: bool = True) -> list[dict]:
    items = get_market_watch(site_base)
    results = []
    seen = set()
    for x in items:
        if not isinstance(x, dict):
            continue
        ins_code = str(x.get("insCode") or x.get("id") or "").strip()
        ins_id = str(x.get("insID") or x.get("instrumentID") or "").strip()
        if not ins_code or ins_code in seen:
            continue
        if only_debt and not _is_debt_instrument(x):
            continue
        seen.add(ins_code)

        bl = x.get("blDs") or x.get("bestLimits") or []
        rows = []
        if isinstance(bl, list):
            for r in bl:
                if not isinstance(r, dict):
                    continue
                rows.append({
                    "row": r.get("n") or r.get("number"),
                    "qBuy": r.get("qmd", 0),
                    "pBuy": r.get("pmd", 0),
                    "pSell": r.get("pmo", 0),
                    "qSell": r.get("qmo", 0),
                    "countBuy": r.get("zmd", 0),
                    "countSell": r.get("zmo", 0),
                })
            rows.sort(key=lambda rr: int(rr.get("row") or 999) if str(rr.get("row") or "").isdigit() else 999)

        # اگر blDs نبود، از فیلدهای سطح بالا حدس بزن
        if not rows:
            pmd, pmo = x.get("pmd"), x.get("pmo")
            qmd, qmo = x.get("qtd") or x.get("qmd"), x.get("qto") or x.get("qmo")
            zmd, zmo = x.get("zmd"), x.get("zmo")
            if any(to_num(v) > 0 for v in (pmd, pmo, qmd, qmo)):
                rows = [{"row": 1, "qBuy": qmd or 0, "pBuy": pmd or 0, "pSell": pmo or 0, "qSell": qmo or 0, "countBuy": zmd or 0, "countSell": zmo or 0}]

        symbol = x.get("lva") or x.get("lVal18AFC") or ins_code
        name = x.get("lvc") or x.get("lVal30") or symbol
        item = {
            "query": ins_id or ins_code,
            "queryIsin": ins_id,
            "isin": ins_id,
            "insCode": ins_code,
            "symbol": symbol,
            "name": name,
            "checkedAt": time.strftime("%H:%M:%S"),
            "tabloNumeric": has_numeric_row(rows),
            "bestLimits": rows,
            "state": {
                "symbol": symbol,
                "name": name,
                "lastPrice": pick_first(x, "pdv", "pdrCotVal", "pl"),
                "close": pick_first(x, "pClosing", "pcl"),
                "time": pick_first(x, "hEven", "time"),
            },
        }
        item["category"] = categorize_item(item)
        item["tabloNo"] = tablo_number(item)
        item["groupSymbol"] = group_base_symbol(item)
        results.append(item)
    return results


CATEGORY_DEFS = [
    {"key": "اراد", "label": "اراد (مرابحه عام دولت)"},
    {"key": "اخزا", "label": "اخزا (اسناد خزانه)"},
    {"key": "صکوک", "label": "صکوک / اوراق تامین مالی"},
    {"key": "سایر", "label": "سایر اوراق بدهی"},
]
CATEGORY_ORDER = {c["key"]: i for i, c in enumerate(CATEGORY_DEFS)}


def categorize_item(item: dict) -> str:
    """تعیین دسته اوراق بر اساس نماد / نام / ISIN."""
    nsym = _norm_fa(item.get("symbol"))
    nname = _norm_fa(item.get("name"))
    if nsym.startswith("اراد") or "مرابحهعامدولت" in nname:
        return "اراد"
    if nsym.startswith("اخزا") or "اسنادخزانه" in nname:
        return "اخزا"
    if nsym.startswith("ص") or any(k in nname for k in ("صکوک", "مرابحه", "اجاره", "سلف", "مشارکت")):
        return "صکوک"
    return "سایر"


def tablo_number(item: dict) -> int:
    """شماره تابلو (1 تا 4) از آخرین رقم ISIN یا نماد."""
    ins = str(item.get("isin") or "")
    m = re.search(r"([1-4])$", ins)
    if m:
        return int(m.group(1))
    sym = str(item.get("symbol") or "")
    m = re.search(r"([234])$", sym)
    return int(m.group(1)) if m else 1


def group_base_symbol(item: dict) -> str:
    """نماد پایه گروه (برای تابلوهای 2/3/4، آخرین رقم جدا می‌شود)."""
    sym = str(item.get("symbol") or "").strip()
    ins = str(item.get("isin") or "")
    m = re.search(r"([234])$", ins)
    if m and sym.endswith(m.group(1)):
        return sym[:-1].strip()
    return sym


def filter_market_results(results: list[dict], categories=None, custom_filter: str = "") -> list[dict]:
    cats = [str(x).strip() for x in (categories or []) if str(x).strip()]
    all_cats = (not cats) or ("همه" in cats)
    terms = [_norm_fa(t) for t in re.split(r"[\s,;،]+", (custom_filter or "").strip()) if t.strip()]
    out = []
    for r in results:
        if not all_cats and r.get("category") not in cats:
            continue
        if terms:
            hay = " ".join(str(r.get(k) or "") for k in ("symbol", "name", "isin", "insCode"))
            nhay = _norm_fa(hay)
            if not any(t in nhay for t in terms):
                continue
        out.append(r)
    return out


def expand_four_tablos(results: list[dict], site_base: str, allow_network: bool = True) -> tuple[list[dict], dict]:
    """برای هر گروه انتخاب‌شده، هر چهار تابلو (insCode/insCode2/insCode3/insCode4) را پوشش می‌دهد."""
    info = {"checked": False, "groups": 0, "completed": 0, "pending": 0, "extra": 0, "pendingOrders": 0, "failed": 0, "failedOrders": 0}
    api_base = build_api_bases(site_base)[0]
    existing = {str(r.get("insCode")) for r in results if r.get("insCode")}
    groups = {}
    for r in results:
        base = r.get("groupSymbol") or group_base_symbol(r)
        if base and base not in groups:
            groups[base] = r
    if not groups:
        return results, info
    info["checked"] = True
    info["groups"] = len(groups)

    def _fetch_codes(base):
        cache_key = (site_base, _norm_fa(base))
        try:
            data = http_get_json(f"{api_base}/api/Instrument/GetInstrumentSearch/{quote(base)}", timeout=10)
        except TsetmcRateLimited:
            return _RATE_LIMITED
        except Exception:
            with cache_lock:
                group_codes_cache[cache_key] = (time.monotonic(), None)
            return None
        items = []
        if isinstance(data, dict):
            items = data.get("instrumentSearch") or data.get("items") or []
        elif isinstance(data, list):
            items = data
        rep_code = str(groups[base].get("insCode") or "")
        for it in items:
            if not isinstance(it, dict):
                continue
            codes = [(index, str(it.get(key) or "").strip()) for index, key in enumerate(("insCode", "insCode2", "insCode3", "insCode4"), 1) if it.get(key)]
            symbol = pick_first(it, "lVal18AFC", "lVal18", "lva", "symbol", default="")
            if rep_code not in {code for _, code in codes} and _norm_fa(symbol) != _norm_fa(base):
                continue
            with cache_lock:
                group_codes_cache[cache_key] = (time.monotonic(), codes)
            return codes
        with cache_lock:
            group_codes_cache[cache_key] = (time.monotonic(), None)
        return None

    base_codes = {}
    unchecked = []
    now = time.monotonic()
    with cache_lock:
        for base in groups:
            cached = group_codes_cache.get((site_base, _norm_fa(base)))
            if cached and now - cached[0] < (21600 if cached[1] is not None else 600):
                base_codes[base] = cached[1]
            else:
                unchecked.append(base)
    batch = unchecked[:4] if allow_network else []
    if batch:
        with ThreadPoolExecutor(max_workers=len(batch)) as ex:
            futs = {ex.submit(_fetch_codes, base): base for base in batch}
            for fut in as_completed(futs):
                result = fut.result()
                if result is not _RATE_LIMITED:
                    base_codes[futs[fut]] = result
    info["completed"] = sum(codes is not None for codes in base_codes.values())
    info["pending"] = len(groups) - len(base_codes)
    info["failed"] = sum(codes is None for codes in base_codes.values())

    to_check = []
    for base, codes in base_codes.items():
        rep = groups[base]
        for idx, code in codes or []:
            if code not in existing:
                to_check.append((code, idx, rep))
                existing.add(code)
    if not to_check:
        return results, info
    with cache_lock:
        cached_orders = {code: extra_order_cache.get((site_base, code)) for code, _, _ in to_check}
    selected = sorted(to_check, key=lambda task: cached_orders[task[0]][0] if cached_orders[task[0]] else 0)[:8] if allow_network else []

    def _fetch_extra(task):
        code, idx, rep = task
        try:
            bl = get_best_limits(code, api_base)
            rows = bl["rows"]
            ins_info = _get_info_cached(code, site_base)
            base = rep.get("groupSymbol") or group_base_symbol(rep)
            symbol = str(pick_first(ins_info, "lVal18AFC", "lVal18", default="") or (base + str(idx)))
            name = str(pick_first(ins_info, "lVal30", default="") or rep.get("name") or "")
            isin = str(pick_first(ins_info, "instrumentID", "cIsin", default="") or "")
            it = {
                "query": isin or code,
                "queryIsin": isin,
                "isin": isin,
                "insCode": code,
                "symbol": symbol,
                "name": name,
                "checkedAt": time.strftime("%H:%M:%S"),
                "tabloNumeric": has_numeric_row(rows),
                "bestLimits": rows,
                "category": rep.get("category") or categorize_item({"symbol": symbol, "name": name, "isin": isin}),
                "tabloNo": idx,
                "groupSymbol": base,
                "supplemental": True,
                "state": {
                    "symbol": symbol,
                    "name": name,
                    "lastPrice": pick_first(ins_info, "pDrCotVal", "lastPrice", "pl"),
                    "close": pick_first(ins_info, "pClosing", "close", "pc"),
                    "time": pick_first(ins_info, "hEven", "time"),
                },
            }
            return it
        except TsetmcRateLimited:
            return _RATE_LIMITED
        except Exception:
            return None

    fetched = []
    if selected:
        with ThreadPoolExecutor(max_workers=min(4, len(selected))) as ex:
            fetched = list(ex.map(_fetch_extra, selected))
    fetched_at = time.monotonic()
    with cache_lock:
        for task, item in zip(selected, fetched):
            if item is _RATE_LIMITED:
                continue
            entry = (fetched_at, item)
            extra_order_cache[(site_base, task[0])] = entry
            cached_orders[task[0]] = entry
    extras = []
    for code, idx, rep in to_check:
        cached = cached_orders[code]
        if cached and cached[1] and fetched_at - cached[0] <= 90:
            extras.append(cached[1])
            continue
        unavailable = bool(cached and cached[1] is None)
        base = rep.get("groupSymbol") or group_base_symbol(rep)
        extras.append({
            "query": code, "queryIsin": "", "isin": "", "insCode": code,
            "symbol": base + str(idx), "name": rep.get("name") or "",
            "tabloNumeric": False, "bestLimits": [], "category": rep.get("category"),
            "tabloNo": idx, "groupSymbol": base, "supplemental": True,
            "orderPending": not unavailable, "orderUnavailable": unavailable,
            "state": {},
        })
        info["pendingOrders"] += int(not unavailable)
        info["failedOrders"] += int(unavailable)
    info["extra"] = len(extras)
    if extras:
        results = list(results) + extras
    return results, info


def natural_symbol_key(sym: str) -> str:
    return re.sub(r"(\d+)", lambda m: m.group(1).zfill(8), str(sym or ""))


def get_instrument_state(ins_code: str, api_base: str) -> dict:
    """اطلاعات کلی نماد برای نمایش بهتر."""
    url = f"{api_base}/api/Instrument/GetInstrumentInfo/{ins_code}"
    try:
        data = http_get_json(url)
    except TsetmcRateLimited:
        raise
    except Exception:
        return {}
    obj = {}
    if isinstance(data, dict):
        obj = data.get("instrumentInfo") or data.get("instrument") or data
        if not isinstance(obj, dict):
            obj = {}
    return {
        "symbol": pick_first(obj, "lVal18AFC", "lVal18", "symbol"),
        "name": pick_first(obj, "lVal30", "name"),
        "stateTitle": pick_first(obj, "cEtavalTitle", "stateTitle", "etavalTitle"),
        "lastPrice": pick_first(obj, "pDrCotVal", "lastPrice", "pl"),
        "close": pick_first(obj, "pClosing", "close", "pc"),
        "time": pick_first(obj, "hEven", "time"),
    }


def to_num(v):
    try:
        if v is None or v == "":
            return 0
        return float(v)
    except Exception:
        return 0


def has_numeric_row(rows: list[dict]) -> bool:
    for r in rows:
        if any(to_num(r.get(k)) > 0 for k in ("pBuy", "pSell", "qBuy", "qSell")):
            return True
    return False


def _norm_fa(s: str) -> str:
    s = (s or "").strip().lower()
    trans = str.maketrans({
        "ي": "ی", "ك": "ک", "ة": "ه", "ۀ": "ه", "ؤ": "و", "إ": "ا", "أ": "ا", "آ": "ا",
        "\u200c": " ", "\u200f": "", "\u202a": "", "\u202b": "", "\u202c": "",
        **dict(zip("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")),
    })
    s = s.translate(trans)
    s = re.sub(r"[\s\-_.]+", "", s)
    return s


def _search_candidates(symbol_hint: str, site_base: str) -> list[dict]:
    """جستجوی نام نماد و استخراج تمام insCodeهای گروه نتیجه (insCode2/3/4)."""
    hint = re.sub(r"\s+", " ", (symbol_hint or "").strip())
    if not hint:
        return []
    terms = [hint]
    # نمادهایی مثل اراد3002 معمولاً در گروه اراد300 قرار دارند
    base = re.sub(r"\d+$", "", hint).strip()
    if base and base != hint:
        terms.append(base)

    out: list[dict] = []
    seen: set[str] = set()
    for term in terms:
        for api_base in build_api_bases(site_base):
            try:
                # important: encode Persian text for URL
                data = http_get_json(f"{api_base}/api/Instrument/GetInstrumentSearch/{quote(term)}")
            except TsetmcRateLimited:
                raise
            except Exception:
                continue
            items = []
            if isinstance(data, dict):
                items = data.get("instrumentSearch") or data.get("items") or []
            elif isinstance(data, list):
                items = data
            if not isinstance(items, list):
                continue
            for it in items:
                if not isinstance(it, dict):
                    continue
                for key in ("insCode", "insCode2", "insCode3", "insCode4"):
                    code = it.get(key)
                    if not code:
                        continue
                    code = str(code).strip()
                    if not code or code in seen:
                        continue
                    seen.add(code)
                    out.append({"insCode": code, "search": it, "term": term})
            if out:
                return out
    return out


def _get_info_cached(ins_code: str, site_base: str) -> dict:
    key = (ins_code, site_base)
    with cache_lock:
        if key in info_cache:
            return info_cache[key]
    info: dict = {}
    for api_base in build_api_bases(site_base):
        try:
            data = http_get_json(f"{api_base}/api/Instrument/GetInstrumentInfo/{ins_code}")
            candidate = data.get("instrumentInfo") if isinstance(data, dict) else None
            if isinstance(candidate, dict) and candidate:
                info = candidate
                break
        except TsetmcRateLimited:
            raise
        except Exception:
            continue
    if info:
        with cache_lock:
            info_cache[key] = info
    return info


def search_by_name(symbol_hint: str, site_base: str, wanted_isin: str = "") -> dict | None:
    """با نام نماد (و در صورت وجود ISIN، با تطابق ISIN) نماد را پیدا می کند."""
    candidates = _search_candidates(symbol_hint, site_base)
    if not candidates:
        return None

    nh = _norm_fa(symbol_hint)
    n_isin = _norm_fa(wanted_isin)
    best = None
    best_score = -1
    isin_matched = False

    for cand in candidates[:80]:
        info = _get_info_cached(cand["insCode"], site_base)
        sc = cand["search"]
        symbol = str(pick_first(info, "lVal18AFC", "lVal18", "symbol", default="")
                     or sc.get("lVal18AFC") or "")
        name = str(pick_first(info, "lVal30", "name", default="") or sc.get("lVal30") or "")
        instr_id = str(pick_first(info, "instrumentID", default="") or "")
        c_isin = str(pick_first(info, "cIsin", default="") or "")

        nsym, nname = _norm_fa(symbol), _norm_fa(name)
        score = 0
        matched = False
        if n_isin:
            if n_isin and _norm_fa(instr_id) == n_isin:
                score += 1000
                matched = True
            elif n_isin and _norm_fa(c_isin) == n_isin:
                score += 600
                matched = True
        if nh:
            if nsym == nh:
                score += 200
            elif nsym.startswith(nh) or nh.startswith(nsym):
                score += 120
            elif nh and nh in nsym:
                score += 80
            elif nh and nh in nname:
                score += 40

        if score > best_score:
            best_score = score
            isin_matched = matched
            best = {
                "insCode": cand["insCode"],
                "isin": instr_id or c_isin or wanted_isin or "",
                "symbol": symbol or symbol_hint,
                "name": name or symbol_hint,
            }
        # پیدا شدن تطابق دقیق: نیازی به بررسی بقیه نیست
        if (n_isin and matched and score >= 1000) or (not n_isin and score >= 200):
            break

    if not best or best_score < 40:
        return None

    note = "از طریق نام نماد پیدا شد"
    if n_isin and not isin_matched:
        note += " (ISIN واردشده با نماد پیدا شده مطابقت نداشت)"
    return {
        "isin": best["isin"] or wanted_isin,
        "insCode": best["insCode"],
        "symbol": best["symbol"],
        "name": best["name"],
        "note": note,
    }


def build_status(code: str, site_base: str, symbol_hint: str = "") -> dict:
    resolved = resolve_isin(code, site_base)
    out = {
        "query": code,
        "queryIsin": normalize_isin(code),
        "isin": resolved.get("isin", normalize_isin(code)),
        "insCode": resolved.get("insCode"),
        "symbol": resolved.get("symbol") or symbol_hint or None,
        "name": resolved.get("name"),
        "error": resolved.get("error"),
        "note": resolved.get("note"),
        "symbolHint": symbol_hint or "",
        "checkedAt": time.strftime("%H:%M:%S"),
        "tabloNumeric": False,
        "bestLimits": [],
        "state": {},
    }
    if resolved.get("error") or not resolved.get("insCode"):
        # fallback: اگر نام نماد هم داده شده بود، با نام جستجو کن
        if symbol_hint:
            by_name = search_by_name(symbol_hint, site_base, wanted_isin=normalize_isin(code))
            if by_name and by_name.get("insCode"):
                resolved = by_name
                out.update({
                    "isin": by_name.get("isin", out["isin"]),
                    "insCode": by_name.get("insCode"),
                    "symbol": by_name.get("symbol") or symbol_hint,
                    "name": by_name.get("name"),
                    "error": None,
                    "note": by_name.get("note"),
                })
            else:
                # اگر پیدا نشد، همان خطا را نگه دار ولی hint را نشان بده
                out["symbol"] = out.get("symbol") or symbol_hint
                return out
        else:
            return out

    ins_code = str(resolved["insCode"])
    api_bases = build_api_bases(site_base)
    last_err = None
    got = False
    for api_base in api_bases:
        try:
            bl = get_best_limits(ins_code, api_base)
            rows = bl["rows"]
            out["bestLimits"] = rows
            out["tabloNumeric"] = has_numeric_row(rows)
            out["rowsCount"] = len(rows)
            got = True
            break
        except TsetmcRateLimited:
            raise
        except Exception as e:
            last_err = e
    if (not got) and last_err is not None:
        out["error"] = f"خطا در دریافت تابلو: {last_err}"

    try:
        st = {}
        for api_base in api_bases:
            st = get_instrument_state(ins_code, api_base)
            if st:
                break
        if st:
            out["state"] = st
            if st.get("symbol") and (not out.get("symbol") or out.get("symbol") == out.get("insCode")):
                out["symbol"] = st["symbol"]
            if st.get("name") and (not out.get("name") or out.get("name") == out.get("insCode")):
                out["name"] = st["name"]
    except TsetmcRateLimited:
        raise
    except Exception:
        pass

    return out


_request_lock = threading.Lock()
_expansion_lock = threading.Lock()


def schedule_tablo_expansion(results: list[dict], site_base: str) -> None:
    if not results or tsetmc_rate_limit_remaining() or not _expansion_lock.acquire(blocking=False):
        return

    def refresh():
        try:
            deadline = time.monotonic() + 20
            for _ in range(3):
                _, coverage = expand_four_tablos(results, site_base)
                if not (coverage["pending"] or coverage["pendingOrders"]) or tsetmc_rate_limit_remaining() or time.monotonic() >= deadline:
                    break
        finally:
            _expansion_lock.release()

    try:
        threading.Thread(target=refresh, daemon=True).start()
    except Exception:
        _expansion_lock.release()
        raise


def handle_request(mode: str, payload: dict) -> dict:
    site_base = str(payload.get("siteBase") or DEFAULT_SITE_BASE).rstrip("/")
    if site_base not in (DEFAULT_SITE_BASE, "https://tsetmc.com"):
        raise ValueError("فقط نشانی رسمی TSETMC پشتیبانی می‌شود.")
    site_base = DEFAULT_SITE_BASE
    if not _request_lock.acquire(blocking=False):
        raise RuntimeError("درخواست قبلی تابلو در حال اجراست؛ کمی بعد دوباره تلاش کنید.")
    try:
        if mode == "market":
            categories = payload.get("categories") or []
            if not isinstance(categories, list) or len(categories) > 10:
                raise ValueError("دسته‌بندی نامعتبر است.")
            custom_filter = str(payload.get("customFilter") or "")[:500]
            results = build_market_status(site_base, only_debt=True)
            results = filter_market_results(results, categories)
            if custom_filter:
                terms = re.split(r"[\s,;،]+", custom_filter.strip())
                expanded_terms = terms + [term[:-1] for term in terms if len(term) > 1 and term[-1] in "234۲۳۴٢٣٤"]
                results = filter_market_results(results, None, ",".join(expanded_terms))
            base_results = results
            results, coverage = expand_four_tablos(base_results, site_base, allow_network=False)
            if coverage["pending"] or coverage["extra"]:
                schedule_tablo_expansion(base_results, site_base)
            coverage["retryAfter"] = tsetmc_rate_limit_remaining()
            results = filter_market_results(results, categories, custom_filter)
            if payload.get("onlyNumeric", True):
                results = [row for row in results if row.get("tabloNumeric")]
            def rank(row):
                first = (row.get("bestLimits") or [{}])[0]
                sides = int(to_num(first.get("pBuy")) > 0) + int(to_num(first.get("pSell")) > 0)
                return CATEGORY_ORDER.get(row.get("category"), 99), -sides, natural_symbol_key(row.get("symbol"))
            results.sort(key=rank)
            return {"results": results, "siteBase": site_base, "count": len(results), "mode": "market", "categories": CATEGORY_DEFS, "coverage": coverage}
        if mode != "check":
            raise ValueError("درخواست نامعتبر است.")
        raw_items = payload.get("items", [])
        if not isinstance(raw_items, list) or len(raw_items) > 1000:
            raise ValueError("فهرست نمادها نامعتبر است.")
        items = []
        for item in raw_items:
            code = str(item.get("isin") or item.get("code") or "").strip() if isinstance(item, dict) else str(item).strip()
            hint = str(item.get("symbolHint") or item.get("symbol") or item.get("name") or "").strip() if isinstance(item, dict) else ""
            if code:
                items.append((code[:200], hint[:100]))
        def fetch_item(item):
            code, hint = item
            try:
                return build_status(code, site_base, symbol_hint=hint)
            except Exception as exc:
                return {"queryIsin": code, "isin": code, "symbol": hint or None, "symbolHint": hint, "error": str(exc), "tabloNumeric": False, "bestLimits": []}
        with ThreadPoolExecutor(max_workers=min(4, max(1, len(items)))) as executor:
            results = list(executor.map(fetch_item, items))
        return {"results": results, "siteBase": site_base, "count": len(results), "retryAfter": tsetmc_rate_limit_remaining()}
    finally:
        _request_lock.release()



