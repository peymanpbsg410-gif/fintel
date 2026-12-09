/* Daily debt-bond shareholder history and comparison. */
let shareholderDates = [];
let shareholderSelectedDate = "";
let shareholderPayload = null;
let shareholderPayloadCache = new Map();
let shareholderDatesLoaded = false;

function shareholderNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
function shareholderHolder(item) {
  if (Array.isArray(item)) return {name:String(item[0] || ""), shares:shareholderNumber(item[1]), percent:shareholderNumber(item[2])};
  return {name:String(item && item.name || ""), shares:shareholderNumber(item && item.shares), percent:shareholderNumber(item && item.percent)};
}
function shareholderInstrument(item) {
  if (!Array.isArray(item)) return item || {};
  return {insCode:String(item[0] || ""), symbol:String(item[1] || ""), name:String(item[2] || ""), holders:(Array.isArray(item[3]) ? item[3] : []).map(shareholderHolder)};
}
function shareholderMap(snapshot) {
  const rows = snapshot && Array.isArray(snapshot.instruments) ? snapshot.instruments : [];
  return new Map(rows.map(item => {
    const instrument = shareholderInstrument(item);
    return [instrument.insCode, instrument];
  }));
}
function shareholderSafe(value) {
  return escapeHtml(String(value == null ? "" : value));
}
function loadShareholderHistoryDays() {
  const status = document.getElementById("shareholderStatus");
  const dateSelect = document.getElementById("shareholderHistoryDate");
  if (status) status.textContent = "در حال دریافت تاریخ‌های دارای سابقهٔ سهامداران…";
  fetch("/api/market-history/shareholders/days", {cache:"no-store"})
    .then(async response => {
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "فهرست تاریخ‌ها دریافت نشد.");
      shareholderDates = Array.isArray(payload.days) ? payload.days : [];
      shareholderDatesLoaded = true;
      if (!shareholderDates.some(day => day.date === shareholderSelectedDate)) shareholderSelectedDate = shareholderDates.length ? shareholderDates[0].date : "";
      if (dateSelect) {
        dateSelect.innerHTML = shareholderDates.length
          ? shareholderDates.map(day => '<option value="' + shareholderSafe(day.date) + '">' + shareholderSafe(formatJalali(day.date)) + "</option>").join("")
          : '<option value="">هنوز سابقه‌ای ثبت نشده</option>';
        dateSelect.value = shareholderSelectedDate;
      }
      if (shareholderSelectedDate) loadShareholderHistoryDay(shareholderSelectedDate);
      else {
        if (status) status.textContent = "اولین تصویر سهامداران در نوبت بعدی ثبت روزانه ذخیره می‌شود.";
        const target = document.getElementById("shareholderInstrumentResults");
        if (target) target.innerHTML = '<div class="market-history-empty">پس از ثبت روزانه، اطلاعات سهامداران اوراق در این قسمت نمایش داده می‌شود.</div>';
      }
    })
    .catch(error => { if (status) status.textContent = error.message || "دریافت فهرست تاریخ‌ها انجام نشد."; });
}
async function loadShareholderHistoryDay(dayKey) {
  if (!dayKey) return;
  shareholderSelectedDate = dayKey;
  const status = document.getElementById("shareholderStatus");
  const dateSelect = document.getElementById("shareholderHistoryDate");
  if (dateSelect) dateSelect.value = dayKey;
  if (status) status.textContent = "در حال خواندن سابقهٔ " + formatJalali(dayKey) + "…";
  try {
    let payload = shareholderPayloadCache.get(dayKey);
    if (!payload) {
      const response = await fetch("/api/market-history/shareholders/day?date=" + encodeURIComponent(dayKey), {cache:"no-store"});
      payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "سابقهٔ سهامداران دریافت نشد.");
      shareholderPayloadCache.set(dayKey, payload);
      while (shareholderPayloadCache.size > 8) shareholderPayloadCache.delete(shareholderPayloadCache.keys().next().value);
    }
    shareholderPayload = payload;
    renderShareholderBondOptions();
    const current = payload.current || {};
    const note = current.status === "partial" ? " · دریافت بعضی نمادها از TSETMC ناموفق بود" : "";
    if (status) status.textContent = faNum(current.completedCount || 0) + " از " + faNum(current.universeCount || 0) + " ورقه ذخیره شد" + note;
    renderShareholderAnalysis();
  } catch (error) {
    if (status) status.textContent = error.message || "بارگذاری سابقهٔ سهامداران انجام نشد.";
  }
}
function renderShareholderBondOptions() {
  const select = document.getElementById("shareholderBondSelect");
  if (!select) return;
  const rows = shareholderPayload && shareholderPayload.current && Array.isArray(shareholderPayload.current.instruments)
    ? shareholderPayload.current.instruments.map(shareholderInstrument) : [];
  const selected = select.value;
  select.innerHTML = rows.length
    ? rows.map(row => '<option value="' + shareholderSafe(row.insCode) + '">' + shareholderSafe(row.symbol || row.name || row.insCode) + (row.name && row.name !== row.symbol ? " · " + shareholderSafe(row.name) : "") + "</option>").join("")
    : '<option value="">نمادی در تصویر نیست</option>';
  select.disabled = !rows.length;
  select.value = rows.some(row => row.insCode === selected) ? selected : (rows.length ? rows[0].insCode : "");
}
function shareholderState(now, before) {
  if (!before) return "جدید در فهرست";
  if (!now) return "در فهرست امروز نیست";
  if (now.shares === before.shares && now.percent === before.percent) return "بدون تغییر";
  if (now.shares > before.shares) return "افزایش";
  if (now.shares < before.shares) return "کاهش";
  return "تغییر درصد";
}
function renderShareholderAnalysis() {
  const target = document.getElementById("shareholderInstrumentResults");
  const reverse = document.getElementById("shareholderReverseResults");
  const compareDates = document.getElementById("shareholderCompareDates");
  if (!target || !reverse || !shareholderPayload || !shareholderPayload.current) return;
  const current = shareholderPayload.current;
  const previous = shareholderPayload.previous;
  const currentMap = shareholderMap(current);
  const previousMap = shareholderMap(previous);
  const previousLabel = previous ? formatJalali(previous.date) : "سابقهٔ قبلی موجود نیست";
  if (compareDates) compareDates.textContent = formatJalali(current.date) + " در برابر " + previousLabel;

  const select = document.getElementById("shareholderBondSelect");
  const bond = currentMap.get(select && select.value) || currentMap.values().next().value;
  if (!bond) {
    target.innerHTML = '<div class="market-history-empty">برای این تاریخ فهرست ورقه‌ای ثبت نشده است.</div>';
  } else {
    const beforeBond = previousMap.get(bond.insCode);
    const beforeMap = new Map((beforeBond ? beforeBond.holders : []).map(holder => [normalizedKey(holder.name), holder]));
    const nowMap = new Map(bond.holders.map(holder => [normalizedKey(holder.name), holder]));
    const names = new Set([...beforeMap.keys(), ...nowMap.keys()]);
    const rows = [...names].map(key => ({now:nowMap.get(key) || null, before:beforeMap.get(key) || null}))
      .sort((a,b) => ((b.now && b.now.percent) || 0) - ((a.now && a.now.percent) || 0));
    const body = rows.map(item => {
      const now = item.now, before = item.before;
      const delta = now && before && now.shares != null && before.shares != null ? now.shares - before.shares : null;
      const deltaLabel = delta == null ? "—" : (delta > 0 ? "+" : "") + formatMarketNumber(delta);
      const deltaClass = delta > 0 ? "market-history-up" : delta < 0 ? "market-history-down" : "";
      return "<tr><td><b>" + shareholderSafe(now ? now.name : before.name) + "</b></td><td>" + (now ? formatMarketNumber(now.shares) : "—") +
        "</td><td>" + (now && now.percent != null ? marketHistoryPercent(now.percent) : "—") + "</td><td>" + (before ? formatMarketNumber(before.shares) : "—") +
        "</td><td>" + (before && before.percent != null ? marketHistoryPercent(before.percent) : "—") + '</td><td class="' + deltaClass + '">' + deltaLabel +
        "</td><td>" + shareholderState(now, before) + "</td></tr>";
    }).join("");
    target.innerHTML = '<div class="shareholder-table-caption"><b>' + shareholderSafe(bond.symbol || bond.name) + "</b><span>" + faNum(rows.length) +
      ' سهامدار در تصویر جاری</span></div><div class="table-scroll shareholder-table-scroll"><table class="market-history-table shareholder-table"><thead><tr><th>نام سهامدار</th><th>تعداد فعلی</th><th>درصد فعلی</th><th>تعداد قبلی</th><th>درصد قبلی</th><th>تغییر تعداد</th><th>وضعیت</th></tr></thead><tbody>' +
      (body || '<tr><td colspan="7">فهرست سهامدار برای این ورقه خالی است.</td></tr>') + "</tbody></table></div>" +
      (previous ? '<p class="market-history-footnote">مقایسه با نزدیک‌ترین روز قبلی دارای تصویر سهامداران انجام شده است.</p>' : '<p class="market-history-footnote">پس از ذخیرهٔ دو تصویر روزانه، مقایسهٔ تغییرات فعال می‌شود.</p>');
  }

  const query = normalizedKey((document.getElementById("shareholderSearch") || {}).value || "");
  if (!query) {
    reverse.innerHTML = '<div class="market-history-empty">نام سهامدار را جست‌وجو کنید تا اوراقی را که در فهرست سهامداران دارد ببینید.</div>';
    return;
  }
  const matches = [];
  for (const [code, row] of currentMap) {
    const holder = row.holders.find(item => normalizedKey(item.name).includes(query));
    if (!holder) continue;
    const oldBond = previousMap.get(code);
    const before = (oldBond && oldBond.holders || []).find(item => normalizedKey(item.name) === normalizedKey(holder.name));
    matches.push({row, holder, before});
  }
  matches.sort((a,b) => (b.holder.percent || 0) - (a.holder.percent || 0));
  const body = matches.map(item => {
    const delta = item.before && item.holder.shares != null && item.before.shares != null ? item.holder.shares - item.before.shares : null;
    const deltaClass = delta > 0 ? "market-history-up" : delta < 0 ? "market-history-down" : "";
    const deltaLabel = delta == null ? "—" : (delta > 0 ? "+" : "") + formatMarketNumber(delta);
    return "<tr><td><b>" + shareholderSafe(item.row.symbol || item.row.name) + "</b><small>" + shareholderSafe(item.row.name) + "</small></td><td>" +
      formatMarketNumber(item.holder.shares) + "</td><td>" + (item.holder.percent == null ? "—" : marketHistoryPercent(item.holder.percent)) +
      "</td><td>" + (item.before ? formatMarketNumber(item.before.shares) : "—") + "</td><td>" +
      (item.before && item.before.percent != null ? marketHistoryPercent(item.before.percent) : "—") + '</td><td class="' + deltaClass + '">' + deltaLabel + "</td></tr>";
  }).join("");
  reverse.innerHTML = matches.length
    ? '<div class="shareholder-table-caption"><b>' + faNum(matches.length) + " ورقه</b><span>جست‌وجو در " + faNum(currentMap.size) +
      '</span></div><div class="table-scroll shareholder-table-scroll"><table class="market-history-table shareholder-table"><thead><tr><th>ورقه</th><th>تعداد سهام</th><th>درصد</th><th>تعداد قبلی</th><th>درصد قبلی</th><th>تغییر تعداد</th></tr></thead><tbody>' + body + "</tbody></table></div>"
    : '<div class="market-history-empty">سهامداری با این نام در تصویر انتخاب‌شده پیدا نشد.</div>';
}

const shareholderTabButton = document.querySelector('.tab[data-tab="shareholders"]');
if (shareholderTabButton) shareholderTabButton.addEventListener("click", loadShareholderHistoryDays);
document.getElementById("shareholderHistoryDate")?.addEventListener("change", event => loadShareholderHistoryDay(event.target.value));
document.getElementById("shareholderBondSelect")?.addEventListener("change", renderShareholderAnalysis);
let shareholderSearchTimer = 0;
document.getElementById("shareholderSearch")?.addEventListener("input", () => {
  clearTimeout(shareholderSearchTimer);
  shareholderSearchTimer = setTimeout(renderShareholderAnalysis, 120);
});
