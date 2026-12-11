/* Independent scheduled debt-bond shareholder snapshots and analysis. */
let shareholderDates = [];
let shareholderSelectedDate = "";
let shareholderSelectedTime = "";
let shareholderPayload = null;
let shareholderPayloadCache = new Map();
let shareholderAnalysisCache = null;
let shareholderMode = "bond";
let shareholderCapturePollTimer = 0;
let visibleShareholderSuggestions = [];
let shareholderSuggestionActiveIndex = -1;

function shareholderNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
function shareholderHolder(item) {
  if (Array.isArray(item)) return {name:String(item[0] || ""), shares:shareholderNumber(item[1]), percent:shareholderNumber(item[2])};
  return {name:String(item && item.name || ""), shares:shareholderNumber(item && item.shares), percent:shareholderNumber(item && item.percent)};
}
function shareholderNormalizeIsin(value) {
  return String(value || "").normalize("NFKC").replace(/[^a-z0-9]/gi, "").toUpperCase();
}
function shareholderInstrument(item) {
  if (Array.isArray(item)) {
    const hasIsin = item.length >= 5;
    const holders = item[hasIsin ? 4 : 3];
    return {
      insCode:String(item[0] || ""),
      symbol:String(item[1] || ""),
      name:String(item[2] || ""),
      isin:hasIsin ? String(item[3] || "") : "",
      holders:(Array.isArray(holders) ? holders : []).map(shareholderHolder)
    };
  }
  const row = item || {};
  return {
    ...row,
    insCode:String(row.insCode || ""),
    symbol:String(row.symbol || ""),
    name:String(row.name || ""),
    isin:String(row.isin || row.cIsin || ""),
    holders:(Array.isArray(row.holders) ? row.holders : []).map(shareholderHolder)
  };
}
function shareholderInstrumentKey(instrument) {
  return shareholderNormalizeIsin(instrument && instrument.isin) || String(instrument && instrument.insCode || "");
}
function shareholderMap(snapshot) {
  const rows = snapshot && Array.isArray(snapshot.instruments) ? snapshot.instruments : [];
  const result = new Map();
  for (const item of rows) {
    const instrument = shareholderInstrument(item);
    const key = shareholderInstrumentKey(instrument);
    if (!key) continue;
    const previous = result.get(key);
    if (!previous || instrument.holders.length > previous.holders.length) result.set(key, instrument);
  }
  return result;
}
function shareholderAnalysisData(payload) {
  if (shareholderAnalysisCache && shareholderAnalysisCache.payload === payload)
    return shareholderAnalysisCache.data;
  const currentMap = shareholderMap(payload && payload.current);
  const previousMap = alignShareholderPreviousMap(currentMap, shareholderMap(payload && payload.previous));
  const codes = new Set([...currentMap.keys(), ...previousMap.keys()]);
  const portfolioByName = new Map();
  for (const code of codes) {
    const nowBond = currentMap.get(code) || null;
    const oldBond = previousMap.get(code) || null;
    const holdersByName = new Map();
    for (const holder of (oldBond && oldBond.holders) || []) {
      const key = shareholderNormalizeName(holder.name);
      if (key && !holdersByName.has(key)) holdersByName.set(key, {before:holder});
    }
    for (const holder of (nowBond && nowBond.holders) || []) {
      const key = shareholderNormalizeName(holder.name);
      if (!key) continue;
      const record = holdersByName.get(key) || {};
      record.now = holder;
      holdersByName.set(key, record);
    }
    for (const [key, holders] of holdersByName) {
      const record = {key, row:nowBond || oldBond, now:holders.now || null, before:holders.before || null,
        name:(holders.now || holders.before).name};
      if (!portfolioByName.has(key)) portfolioByName.set(key, []);
      portfolioByName.get(key).push(record);
    }
  }
  const holderNames = [...portfolioByName].map(([key, records]) => {
    const representative = records.find(record => record.now) || records[0] || {};
    return {
      key,
      name:representative.name || key,
      compact:key.replace(/\s/g, ""),
      tokens:key.split(/\s+/).filter(Boolean),
      bondCount:records.filter(record => record.now).length
    };
  });
  const data = {currentMap, previousMap, portfolioByName, holderNames};
  shareholderAnalysisCache = {payload, data};
  return data;
}
function alignShareholderPreviousMap(currentMap, previousMap) {
  const aligned = new Map();
  for (const previous of previousMap.values()) {
    let current = previous.isin ? currentMap.get(shareholderInstrumentKey(previous)) : null;
    if (!current && previous.insCode) {
      current = [...currentMap.values()].find(item => item.insCode === previous.insCode) || null;
    }
    const key = current ? shareholderInstrumentKey(current) : shareholderInstrumentKey(previous);
    const existing = aligned.get(key);
    if (!existing || previous.holders.length > existing.holders.length) aligned.set(key, previous);
  }
  return aligned;
}
function shareholderSafe(value) {
  return escapeHtml(String(value == null ? "" : value));
}
function shareholderNormalizeName(value) {
  return normalizeArabicPersianText(value)
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/\s+/g, " ");
}
function shareholderEditDistanceAtMostOne(left, right) {
  if (left === right) return true;
  if (left.length === right.length) {
    for (let index = 0; index < left.length - 1; index++) {
      if (left.slice(0, index) === right.slice(0, index) && left[index] !== right[index] &&
          left[index] === right[index + 1] && left[index + 1] === right[index] &&
          left.slice(index + 2) === right.slice(index + 2)) return true;
    }
  }
  if (Math.abs(left.length - right.length) > 1 || Math.min(left.length, right.length) < 3) return false;
  let i = 0, j = 0, edits = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (left.length > right.length) i++;
    else if (right.length > left.length) j++;
    else { i++; j++; }
  }
  if (i < left.length || j < right.length) edits++;
  return edits <= 1;
}
function shareholderNameMatches(name, query) {
  const normalizedName = shareholderNormalizeName(name);
  const normalizedQuery = shareholderNormalizeName(query);
  if (!normalizedName || !normalizedQuery) return false;
  if (normalizedName.replace(/\s/g, "").includes(normalizedQuery.replace(/\s/g, ""))) return true;
  const queryTokens = normalizedQuery.split(" ").filter(Boolean);
  const nameTokens = normalizedName.split(" ").filter(Boolean);
  return queryTokens.every(queryToken => nameTokens.some(nameToken =>
    nameToken.includes(queryToken) || shareholderEditDistanceAtMostOne(queryToken, nameToken)));
}
function hideShareholderSuggestions() {
  const input = document.getElementById("shareholderSearch");
  const list = document.getElementById("shareholderSearchSuggestions");
  if (list) {
    list.hidden = true;
    list.replaceChildren();
  }
  if (input) {
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }
  visibleShareholderSuggestions = [];
  shareholderSuggestionActiveIndex = -1;
}
function shareholderSuggestionRank(entry, query, compactQuery, queryTokens) {
  if (entry.key === query) return 0;
  if (entry.key.startsWith(query)) return 1;
  if (compactQuery.length >= 2 && entry.compact.startsWith(compactQuery)) return 2;
  if (queryTokens.length > 1 && queryTokens.every(token =>
    entry.tokens.some(nameToken => nameToken.startsWith(token)))) return 3;
  if (compactQuery.length >= 3 && entry.compact.includes(compactQuery)) return 4;
  if (queryTokens.length > 1 && queryTokens.every(token =>
    entry.tokens.some(nameToken => nameToken.includes(token) ||
      (token.length >= 4 && shareholderEditDistanceAtMostOne(token, nameToken))))) return 5;
  return -1;
}
function renderShareholderSuggestions(analysisData) {
  const input = document.getElementById("shareholderSearch");
  const list = document.getElementById("shareholderSearchSuggestions");
  if (!input || !list || shareholderMode !== "holder") return hideShareholderSuggestions();
  const query = shareholderNormalizeName(input.value);
  const analysis = analysisData || (shareholderAnalysisCache && shareholderAnalysisCache.data);
  if (query.length < 2 || !analysis || !analysis.holderNames.length) return hideShareholderSuggestions();
  const compactQuery = query.replace(/\s/g, "");
  const queryTokens = query.split(/\s+/).filter(Boolean);
  const ranked = [];
  for (const entry of analysis.holderNames) {
    const rank = shareholderSuggestionRank(entry, query, compactQuery, queryTokens);
    if (rank < 0) continue;
    const candidate = {entry, rank};
    const insertAt = ranked.findIndex(item => item.rank > rank);
    if (insertAt < 0) {
      if (ranked.length < 8) ranked.push(candidate);
    } else {
      ranked.splice(insertAt, 0, candidate);
      if (ranked.length > 8) ranked.pop();
    }
  }
  if (!ranked.length) return hideShareholderSuggestions();
  visibleShareholderSuggestions = ranked.map(item => item.entry);
  shareholderSuggestionActiveIndex = -1;
  list.innerHTML = visibleShareholderSuggestions.map((entry, index) =>
    '<button id="shareholderSuggestion-' + index + '" class="shareholder-suggestion" type="button" role="option" ' +
    'aria-selected="false" data-suggestion-index="' + index + '"><span>' + shareholderSafe(entry.name) +
    '</span><small>' + faNum(entry.bondCount) + ' ورقه</small></button>').join("");
  list.hidden = false;
  input.setAttribute("aria-expanded", "true");
  input.removeAttribute("aria-activedescendant");
}
function setShareholderSuggestionActive(index) {
  const input = document.getElementById("shareholderSearch");
  const list = document.getElementById("shareholderSearchSuggestions");
  if (!input || !list || list.hidden || !visibleShareholderSuggestions.length) return;
  shareholderSuggestionActiveIndex = (index + visibleShareholderSuggestions.length) % visibleShareholderSuggestions.length;
  list.querySelectorAll(".shareholder-suggestion").forEach((option, optionIndex) => {
    const selected = optionIndex === shareholderSuggestionActiveIndex;
    option.classList.toggle("active", selected);
    option.setAttribute("aria-selected", selected ? "true" : "false");
  });
  input.setAttribute("aria-activedescendant", "shareholderSuggestion-" + shareholderSuggestionActiveIndex);
}
function chooseShareholderSuggestion(index) {
  const input = document.getElementById("shareholderSearch");
  const entry = visibleShareholderSuggestions[index];
  if (!input || !entry) return;
  input.value = entry.name;
  renderShareholderAnalysis();
  hideShareholderSuggestions();
  input.focus();
}
function shareholderDay() {
  return shareholderDates.find(day => day.date === shareholderSelectedDate) || null;
}
function shareholderSnapshotLabel(snapshot) {
  if (!snapshot) return "سابقهٔ قبلی موجود نیست";
  const time = snapshot.scheduledTime || (snapshot.capturedAt || "").slice(11, 16);
  return formatJalali(snapshot.date) + (time ? " · " + time : "");
}
function renderShareholderTimeOptions() {
  const select = document.getElementById("shareholderHistoryTime");
  const day = shareholderDay();
  if (!select) return;
  const slots = day && Array.isArray(day.slots) ? day.slots : [];
  const selectedSlot = slots.find(slot => slot.time === shareholderSelectedTime);
  const latestCompleteSlot = [...slots].reverse().find(slot => slot.status !== "partial");
  const chosen = (selectedSlot && selectedSlot.status !== "partial" ? selectedSlot : null) ||
    latestCompleteSlot || selectedSlot || slots[slots.length - 1];
  select.innerHTML = slots.length
    ? slots.map(slot => '<option value="' + shareholderSafe(slot.time) + '">' + shareholderSafe(slot.time) +
      (slot.status === "partial" ? " · ناقص" : "") + "</option>").join("")
    : '<option value="">برای این تاریخ سابقه‌ای نیست</option>';
  select.disabled = !slots.length;
  shareholderSelectedTime = chosen ? chosen.time : "";
  select.value = shareholderSelectedTime;
}
async function loadShareholderOperationalStatus() {
  const status = document.getElementById("shareholderStatus");
  try {
    const response = await fetch("/api/shareholders/status", {cache:"no-store"});
    const payload = await response.json();
    if (!response.ok || !payload.success) throw new Error(payload.message || "وضعیت دریافت اطلاعات خوانده نشد.");
    const run = payload.lastRun;
    const times = payload.settings && Array.isArray(payload.settings.captureTimes) ? payload.settings.captureTimes : ["09:00", "13:00", "18:00"];
    if (!run) {
      if (status) status.textContent = "هنوز تصویری ذخیره نشده است. نوبت‌های برنامه‌ریزی‌شده: " + times.join("، ") + " به وقت تهران؛ برای شروع، دریافت فوری را بزنید.";
      return "idle";
    }
    if (status) {
      const counts = run.completedCount != null ? " · " + faNum(run.completedCount) + " از " + faNum(run.universeCount || 0) + " ورقه" : "";
      const time = run.updatedAt ? " · " + run.updatedAt.slice(11, 16) : "";
      status.textContent = (run.message || "وضعیت دریافت موجود است.") + counts + time;
    }
    return run.state || "idle";
  } catch (error) {
    if (status) status.textContent = error.message || "وضعیت دریافت اطلاعات خوانده نشد.";
    return "error";
  }
}
async function loadShareholderHistoryDays() {
  const status = document.getElementById("shareholderStatus");
  const dateSelect = document.getElementById("shareholderHistoryDate");
  if (status) status.textContent = "در حال دریافت فهرست سابقه‌های سهامداران…";
  try {
    const response = await fetch("/api/shareholders/history/days", {cache:"no-store"});
    const payload = await response.json();
    if (!response.ok || !payload.success) throw new Error(payload.message || "فهرست تاریخ‌ها دریافت نشد.");
    shareholderDates = Array.isArray(payload.days) ? payload.days : [];
    if (!shareholderDates.some(day => day.date === shareholderSelectedDate)) {
      const completeDay = shareholderDates.find(day => (day.slots || []).some(slot => slot.status !== "partial"));
      shareholderSelectedDate = completeDay ? completeDay.date : (shareholderDates.length ? shareholderDates[0].date : "");
    }
    if (dateSelect) {
      dateSelect.innerHTML = shareholderDates.length
        ? shareholderDates.map(day => '<option value="' + shareholderSafe(day.date) + '">' +
          shareholderSafe(formatJalali(day.date)) + " · " + faNum((day.slots || []).length) + " نوبت</option>").join("")
        : '<option value="">هنوز سابقه‌ای ثبت نشده</option>';
      dateSelect.value = shareholderSelectedDate;
    }
    renderShareholderTimeOptions();
    if (shareholderSelectedDate && shareholderSelectedTime)
      await loadShareholderSnapshot(shareholderSelectedDate, shareholderSelectedTime);
    else {
      shareholderPayload = null;
      await loadShareholderOperationalStatus();
      renderShareholderAnalysis();
    }
  } catch (error) {
    if (status) status.textContent = error.message || "دریافت فهرست سابقه‌ها ناموفق بود.";
  }
}
async function loadShareholderSnapshot(dayKey, timeLabel) {
  if (!dayKey || !timeLabel) return;
  shareholderSelectedDate = dayKey;
  shareholderSelectedTime = timeLabel;
  const status = document.getElementById("shareholderStatus");
  const cacheKey = dayKey + "." + timeLabel;
  if (status) status.textContent = "در حال بارگذاری تصویر " + formatJalali(dayKey) + " · " + timeLabel + "…";
  shareholderPayload = null;
  renderShareholderAnalysis();
  try {
    let payload = shareholderPayloadCache.get(cacheKey);
    if (!payload) {
      const response = await fetch("/api/shareholders/history/snapshot?date=" + encodeURIComponent(dayKey) +
        "&time=" + encodeURIComponent(timeLabel), {cache:"no-store"});
      payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.message || "تصویر سهامداران دریافت نشد.");
      shareholderPayloadCache.set(cacheKey, payload);
      while (shareholderPayloadCache.size > 12) shareholderPayloadCache.delete(shareholderPayloadCache.keys().next().value);
    }
    shareholderPayload = payload;
    shareholderAnalysisCache = null;
    renderShareholderBondOptions();
    const current = payload.current || {};
    const note = current.status === "partial" ? " · دریافت بخشی از نمادها ناموفق بود" : "";
    const capturedHolderCount = current.holderCount != null ? current.holderCount :
      (current.instruments || []).reduce((total, item) => total + (Array.isArray(item) ?
        (Array.isArray(item[4]) ? item[4].length : (Array.isArray(item[3]) ? item[3].length : 0)) : ((item && item.holders) || []).length), 0);
    if (status) status.textContent = faNum(current.completedCount || 0) + " از " +
      faNum(current.universeCount || 0) + " ورقه در تصویر " +
      (current.scheduledTime || timeLabel) + " · " + faNum(capturedHolderCount) + " سهامدار" +
      (current.status === "partial" ? " (ناقص)" : "") + note;
    renderShareholderAnalysis();
  } catch (error) {
    if (status) status.textContent = error.message || "بارگذاری تصویر سهامداران ناموفق بود.";
  }
}
function renderShareholderBondOptions() {
  const select = document.getElementById("shareholderBondSelect");
  if (!select) return;
  const search = document.getElementById("shareholderBondSearch");
  const rows = shareholderPayload && shareholderPayload.current
    ? [...shareholderMap(shareholderPayload.current).values()] : [];
  rows.sort((a, b) => normalizedKey(a.symbol || a.name).localeCompare(normalizedKey(b.symbol || b.name)));
  const rawQuery = String(search && search.value || "").trim();
  const symbolQuery = normalizedKey(rawQuery);
  const isinQuery = shareholderNormalizeIsin(rawQuery);
  const filtered = rawQuery ? rows.filter(row =>
    normalizedKey((row.symbol || "") + " " + (row.name || "")).includes(symbolQuery) ||
    (!!isinQuery && shareholderNormalizeIsin(row.isin).includes(isinQuery))
  ) : rows;
  const selected = select.value;
  select.innerHTML = filtered.length
    ? filtered.map(row => '<option value="' + shareholderSafe(shareholderInstrumentKey(row)) + '">' +
      shareholderSafe(row.symbol || row.name || row.insCode) +
      (row.name && row.name !== row.symbol ? " · " + shareholderSafe(row.name) : "") + "</option>").join("")
    : '<option value="">' + (rawQuery ? "ورقه‌ای با این نماد یا ISIN پیدا نشد" : "نمادی در این تصویر نیست") + "</option>";
  select.disabled = !filtered.length;
  select.value = filtered.some(row => shareholderInstrumentKey(row) === selected)
    ? selected : (filtered.length ? shareholderInstrumentKey(filtered[0]) : "");
}
function shareholderState(now, before, hasPrevious, completeComparison) {
  if (!hasPrevious) return "نیاز به تصویر قبلی";
  if ((!before || !now) && !completeComparison) return "نیاز به تصویر کامل";
  if (!before) return "ورود به فهرست";
  if (!now) return "خروج از فهرست";
  if (now.shares === before.shares && now.percent === before.percent) return "بدون تغییر";
  if (now.shares != null && before.shares != null && now.shares > before.shares) return "افزایش";
  if (now.shares != null && before.shares != null && now.shares < before.shares) return "کاهش";
  return "تغییر درصد";
}
function renderShareholderAnalysis() {
  const target = document.getElementById("shareholderInstrumentResults");
  const reverse = document.getElementById("shareholderReverseResults");
  if (!target || !reverse) return;
  const bondCompare = document.getElementById("shareholderBondCompareDates");
  const holderCompare = document.getElementById("shareholderHolderCompareDates");
  if (!shareholderPayload || !shareholderPayload.current) {
    hideShareholderSuggestions();
    target.innerHTML = '<div class="market-history-empty">یک تاریخ و نوبت دریافت را انتخاب کنید.</div>';
    reverse.innerHTML = '<div class="market-history-empty">نام سهامدار را جست‌وجو کنید.</div>';
    if (bondCompare) bondCompare.textContent = "—";
    if (holderCompare) holderCompare.textContent = "—";
    return;
  }
  const current = shareholderPayload.current;
  const previous = shareholderPayload.previous;
  const analysis = shareholderAnalysisData(shareholderPayload);
  renderShareholderSuggestions(analysis);
  const currentMap = analysis.currentMap;
  const previousMap = analysis.previousMap;
  const completeComparison = !!previous && current.status !== "partial" && previous.status !== "partial";
  const previousLabel = shareholderSnapshotLabel(previous);
  if (bondCompare) bondCompare.textContent = shareholderSnapshotLabel(current) + " در برابر " + previousLabel;
  if (holderCompare) holderCompare.textContent = shareholderSnapshotLabel(current) + " در برابر " + previousLabel;

  const select = document.getElementById("shareholderBondSelect");
  const bond = select && select.value ? currentMap.get(select.value) : null;
  if (!bond) {
    target.innerHTML = '<div class="market-history-empty">برای جست‌وجوی فعلی ورقه‌ای پیدا نشد یا فهرست این نوبت خالی است.</div>';
  } else {
    const beforeBond = previousMap.get(shareholderInstrumentKey(bond));
    const beforeMap = new Map((beforeBond ? beforeBond.holders : []).map(holder => [shareholderNormalizeName(holder.name), holder]));
    const nowMap = new Map(bond.holders.map(holder => [shareholderNormalizeName(holder.name), holder]));
    const names = new Set([...beforeMap.keys(), ...nowMap.keys()]);
    const rows = [...names].map(key => ({now:nowMap.get(key) || null, before:beforeMap.get(key) || null}))
      .sort((a,b) => ((b.now && b.now.percent) || 0) - ((a.now && a.now.percent) || 0));
    const body = rows.map(item => {
      const now = item.now, before = item.before;
      const delta = now && before && now.shares != null && before.shares != null ? now.shares - before.shares : null;
      const label = delta == null ? "—" : (delta > 0 ? "+" : "") + formatMarketNumber(delta);
      const style = delta > 0 ? "market-history-up" : delta < 0 ? "market-history-down" : "";
      return "<tr><td><b>" + shareholderSafe(now ? now.name : before.name) + "</b></td><td>" +
        (now ? formatMarketNumber(now.shares) : "—") + "</td><td>" +
        (now && now.percent != null ? marketHistoryPercent(now.percent) : "—") + "</td><td>" +
        (before ? formatMarketNumber(before.shares) : "—") + "</td><td>" +
        (before && before.percent != null ? marketHistoryPercent(before.percent) : "—") +
        '</td><td class="' + style + '">' + label + "</td><td>" +
        shareholderState(now, before, !!previous, completeComparison) + "</td></tr>";
    }).join("");
    target.innerHTML = '<div class="shareholder-table-caption"><b>' + shareholderSafe(bond.symbol || bond.name) +
      "</b><span>" + faNum(rows.length) + ' سهامدار در تصویر جاری</span></div>' +
      '<div class="table-scroll shareholder-table-scroll"><table class="market-history-table shareholder-table">' +
      "<thead><tr><th>نام سهامدار</th><th>تعداد فعلی</th><th>درصد فعلی</th><th>تعداد قبلی</th>" +
      "<th>درصد قبلی</th><th>تغییر تعداد</th><th>وضعیت</th></tr></thead><tbody>" +
      (body || '<tr><td colspan="7">فهرست سهامداران این ورقه خالی است.</td></tr>') + "</tbody></table></div>" +
      (previous ? '<p class="market-history-footnote">مقایسه با نزدیک‌ترین تصویر قبلی موجود انجام شده است.</p>' :
      '<p class="market-history-footnote">برای نمایش تغییرات، دست‌کم دو نوبت تصویر سهامداران لازم است.</p>');
  }

  const rawQuery = String((document.getElementById("shareholderSearch") || {}).value || "").trim();
  const query = shareholderNormalizeName(rawQuery);
  if (!query) {
    reverse.innerHTML = '<div class="market-history-empty">نام سهامدار را جست‌وجو کنید تا اوراق موجود در سبد او نمایش داده شود.</div>';
    return;
  }
  const byInstrument = new Map();
  for (const [name, records] of analysis.portfolioByName) {
    if (!shareholderNameMatches(name, query)) continue;
    for (const record of records) {
      const key = shareholderInstrumentKey(record.row);
      if (!key) continue;
      const existing = byInstrument.get(key);
      const percent = (record.now || record.before || {}).percent || 0;
      const existingPercent = existing ? ((existing.now || existing.before || {}).percent || 0) : -1;
      if (!existing || (!!record.now && !existing.now) || (!!record.now === !!existing.now && percent > existingPercent))
        byInstrument.set(key, record);
    }
  }
  const matches = [...byInstrument.values()];
  matches.sort((a,b) => ((b.now || b.before).percent || 0) - ((a.now || a.before).percent || 0));
  const body = matches.map(item => {
    const delta = item.now && item.before && item.now.shares != null && item.before.shares != null
      ? item.now.shares - item.before.shares : null;
    const style = delta > 0 ? "market-history-up" : delta < 0 ? "market-history-down" : "";
    const label = delta == null ? "—" : (delta > 0 ? "+" : "") + formatMarketNumber(delta);
    return "<tr><td><b>" + shareholderSafe(item.row.symbol || item.row.name) + "</b><small>" +
      shareholderSafe(item.row.name) + "</small></td><td>" +
      "<b>" + shareholderSafe(item.name) + "</b></td><td>" +
      (item.now ? formatMarketNumber(item.now.shares) : "—") + "</td><td>" +
      (item.now && item.now.percent != null ? marketHistoryPercent(item.now.percent) : "—") +
      "</td><td>" + (item.before ? formatMarketNumber(item.before.shares) : "—") + "</td><td>" +
      (item.before && item.before.percent != null ? marketHistoryPercent(item.before.percent) : "—") +
      '</td><td class="' + style + '">' + label + "</td><td>" +
      shareholderState(item.now, item.before, !!previous, completeComparison) + "</td></tr>";
  }).join("");
  const currentCount = matches.filter(item => item.now).length;
  const exitedCount = matches.length - currentCount;
  const portfolioSummary = completeComparison
    ? faNum(exitedCount) + " خروج از تصویر قبلی"
    : "ورود و خروج با تصویر کامل قابل‌تأیید است";
  reverse.innerHTML = matches.length
    ? '<div class="shareholder-table-caption"><b>نتایج «' + shareholderSafe(rawQuery) + '» · ' + faNum(currentCount) + " ورقه در سبد فعلی</b><span>" +
      portfolioSummary + " · بررسی " + faNum(currentMap.size) +
      ' ورقهٔ ثبت‌شده</span></div><div class="table-scroll shareholder-table-scroll">' +
      '<table class="market-history-table shareholder-table"><thead><tr><th>ورقه</th><th>نام سهامدار</th><th>تعداد فعلی</th>' +
      "<th>درصد فعلی</th><th>تعداد قبلی</th><th>درصد قبلی</th><th>تغییر تعداد</th><th>وضعیت</th></tr></thead><tbody>" +
      body + "</tbody></table></div>"
    : '<div class="market-history-empty">' + (current.status === "partial"
      ? 'تصویر انتخاب‌شده ناقص است؛ این نام در داده‌های دریافت‌شده پیدا نشد. یک نوبت کامل‌تر را انتخاب کنید یا دریافت فوری را اجرا کنید.'
      : 'سهامداری با این نام در تصویر انتخاب‌شده پیدا نشد.') + '</div>';
}
function setShareholderMode(mode) {
  shareholderMode = mode === "holder" ? "holder" : "bond";
  document.querySelectorAll("[data-shareholder-view]").forEach(button => {
    const selected = button.dataset.shareholderView === shareholderMode;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-selected", selected ? "true" : "false");
  });
  document.querySelectorAll("[data-shareholder-panel]").forEach(panel => {
    panel.hidden = panel.dataset.shareholderPanel !== shareholderMode;
  });
}
document.querySelectorAll("[data-shareholder-view]").forEach(button =>
  button.addEventListener("click", () => setShareholderMode(button.dataset.shareholderView)));
async function startShareholderCapture() {
  const button = document.getElementById("shareholderCaptureNow");
  const status = document.getElementById("shareholderStatus");
  if (!button || button.disabled) return;
  button.disabled = true;
  if (status) status.textContent = "در حال آغاز دریافت تصویر از TSETMC…";
  try {
    const response = await fetch("/api/shareholders/history/capture", {method:"POST", headers:{"Content-Type":"application/json"}, body:"{}"});
    const payload = await response.json();
    if (!response.ok || !payload.success) throw new Error(payload.message || "دریافت فوری آغاز نشد.");
    const deadline = Date.now() + 12 * 60 * 1000;
    let lastArchiveRevision = 0;
    const poll = async () => {
      shareholderCapturePollTimer = 0;
      try {
        const statusResponse = await fetch("/api/shareholders/status", {cache:"no-store"});
        const statusPayload = await statusResponse.json();
        if (!statusResponse.ok || !statusPayload.success) throw new Error(statusPayload.message || "وضعیت دریافت قابل خواندن نیست.");
        const run = statusPayload.lastRun || {};
        const archiveRevision = Number(run.archiveRevision || 0);
        if (archiveRevision > lastArchiveRevision) {
          lastArchiveRevision = archiveRevision;
          shareholderPayloadCache.clear();
          await loadShareholderHistoryDays();
        }
        if (run.state === "running" && Date.now() < deadline) {
          if (status) status.textContent = run.message || "دریافت اطلاعات در حال انجام است؛ ممکن است چند دقیقه طول بکشد.";
          shareholderCapturePollTimer = setTimeout(poll, 2500);
          return;
        }
        if (run.state === "success" || run.state === "partial") {
          if (archiveRevision <= lastArchiveRevision) {
            shareholderPayloadCache.clear();
            await loadShareholderHistoryDays();
          }
          if (status && run.state === "partial") status.textContent = (run.message || "تصویر ناقص ذخیره شد.") + " · " + faNum(run.completedCount || 0) + " از " + faNum(run.universeCount || 0) + " ورقه";
        } else if (status) {
          status.textContent = run.message || (Date.now() >= deadline ? "دریافت بیش از ۱۲ دقیقه طول کشید؛ وضعیت را از رویدادهای Liara بررسی کنید." : "دریافت تصویر پایان یافت، اما نتیجه‌ای ثبت نشد.");
        }
      } catch (error) {
        if (status) status.textContent = error.message || "بررسی نتیجهٔ دریافت ناموفق بود.";
        if (Date.now() < deadline) shareholderCapturePollTimer = setTimeout(poll, 3000);
      } finally {
        if (!shareholderCapturePollTimer) button.disabled = false;
      }
    };
    shareholderCapturePollTimer = setTimeout(poll, 1000);
  } catch (error) {
    if (status) status.textContent = error.message || "دریافت تصویر سهامداران آغاز نشد.";
    button.disabled = false;
  }
}
document.getElementById("shareholderCaptureNow")?.addEventListener("click", startShareholderCapture);
const shareholderTabButton = document.querySelector('.tab[data-tab="shareholders"]');
if (shareholderTabButton) shareholderTabButton.addEventListener("click", loadShareholderHistoryDays);
document.getElementById("shareholderHistoryDate")?.addEventListener("change", event => {
  shareholderSelectedDate = event.target.value;
  shareholderSelectedTime = "";
  renderShareholderTimeOptions();
  if (shareholderSelectedTime) loadShareholderSnapshot(shareholderSelectedDate, shareholderSelectedTime);
  else { shareholderPayload = null; renderShareholderAnalysis(); }
});
document.getElementById("shareholderHistoryTime")?.addEventListener("change", event =>
  loadShareholderSnapshot(shareholderSelectedDate, event.target.value));
document.getElementById("shareholderBondSelect")?.addEventListener("change", renderShareholderAnalysis);
document.getElementById("shareholderBondSearch")?.addEventListener("input", () => {
  renderShareholderBondOptions();
  renderShareholderAnalysis();
});
let shareholderSearchTimer = 0;
document.getElementById("shareholderSearch")?.addEventListener("input", () => {
  clearTimeout(shareholderSearchTimer);
  shareholderSearchTimer = setTimeout(renderShareholderAnalysis, 120);
});
document.getElementById("shareholderSearch")?.addEventListener("focus", () => renderShareholderSuggestions());
document.getElementById("shareholderSearch")?.addEventListener("keydown", event => {
  if (event.key === "ArrowDown" && visibleShareholderSuggestions.length) {
    event.preventDefault();
    setShareholderSuggestionActive(shareholderSuggestionActiveIndex + 1);
  } else if (event.key === "ArrowUp" && visibleShareholderSuggestions.length) {
    event.preventDefault();
    setShareholderSuggestionActive(shareholderSuggestionActiveIndex < 0
      ? visibleShareholderSuggestions.length - 1 : shareholderSuggestionActiveIndex - 1);
  } else if (event.key === "Enter" && visibleShareholderSuggestions.length) {
    event.preventDefault();
    chooseShareholderSuggestion(shareholderSuggestionActiveIndex < 0 ? 0 : shareholderSuggestionActiveIndex);
  } else if (event.key === "Escape") {
    hideShareholderSuggestions();
  }
});
document.getElementById("shareholderSearchSuggestions")?.addEventListener("pointerdown", event => {
  const option = event.target.closest("[data-suggestion-index]");
  if (!option) return;
  event.preventDefault();
  chooseShareholderSuggestion(Number(option.dataset.suggestionIndex));
});
document.getElementById("shareholderSearch")?.addEventListener("blur", () => {
  setTimeout(() => hideShareholderSuggestions(), 120);
});
setShareholderMode("bond");
