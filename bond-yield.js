(() => {
  const dayMs = 86400000;
  const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {year:'numeric', month:'numeric', day:'numeric', timeZone:'UTC'});
  const parts = timestamp => {
    const values = formatter.formatToParts(new Date(timestamp));
    return ['year','month','day'].map(key => Number(values.find(value => value.type === key).value));
  };
  function timestamp(year, month, day) {
    let low = Date.UTC(year + 620, 0, 1), high = Date.UTC(year + 623, 0, 1);
    while (low <= high) {
      const middle = low + Math.floor((high - low) / dayMs / 2) * dayMs;
      const date = parts(middle);
      const difference = date[0] - year || date[1] - month || date[2] - day;
      if (!difference) return middle;
      if (difference < 0) low = middle + dayMs; else high = middle - dayMs;
    }
    throw Error('invalid date');
  }
  function dateValue(value) {
    const normalized = String(value ?? '').replace(/[۰-۹]/g, char => '۰۱۲۳۴۵۶۷۸۹'.indexOf(char)).replace(/[٠-٩]/g, char => '٠١٢٣٤٥٦٧٨٩'.indexOf(char)).trim();
    const match = normalized.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
    if (!match) throw Error('missing date');
    const [, year, month, day] = match.map(Number);
    if (year >= 1200 && year <= 1600) return timestamp(year, month, day);
    if (year >= 1900 && year <= 2200) {
      const result = Date.UTC(year, month - 1, day), date = new Date(result);
      if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) return result;
    }
    throw Error('invalid date');
  }
  function addMonths(value, months) {
    const [year, month, day] = parts(value), total = year * 12 + month - 1 + months;
    const targetYear = Math.floor(total / 12), targetMonth = total % 12 + 1;
    const length = targetMonth <= 6 ? 31 : targetMonth <= 11 ? 30 : (timestamp(targetYear + 1, 1, 1) - timestamp(targetYear, 12, 1)) / dayMs;
    return timestamp(targetYear, targetMonth, Math.min(day, length));
  }
  const numeric = value => {
    if (value == null || String(value).trim() === '') return NaN;
    return Number(String(value).replace(/[۰-۹]/g, char => '۰۱۲۳۴۵۶۷۸۹'.indexOf(char)).replace(/[٠-٩]/g, char => '٠١٢٣٤٥٦٧٨٩'.indexOf(char)).replace(/[٬،,\s]/g, '').replace('٫', '.'));
  };
  function today() {
    const values = new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Tehran', year:'numeric', month:'numeric', day:'numeric'}).formatToParts(new Date());
    const get = key => Number(values.find(value => value.type === key).value);
    return Date.UTC(get('year'), get('month') - 1, get('day'));
  }
  function prepare(bond, date = today()) {
    try {
      const issue = dateValue(bond.issueDate), end = dateValue(bond.maturityDate);
      const face = numeric(bond.faceValue), rate = numeric(bond.couponRate) / 100;
      const months = rate === 0 ? 1 : numeric(bond.couponIntervalMonths);
      if (!(issue < end && issue <= date && date < end && face > 0 && rate >= 0 && rate <= 1 && (rate === 0 || [1,2,3,4,6,12].includes(months)))) return null;
      const payments = [];
      if (rate) for (let index = 1; index <= 1200; index++) {
        const payment = addMonths(issue, index * months);
        if (payment >= end) break;
        payments.push(payment);
        if (index === 1200) return null;
      }
      payments.push(end);
      let start = issue, anniversary = issue, nextAnniversary = issue, yearIndex = 0, accrued = 0;
      const flows = [];
      for (const payment of payments) {
        if (start >= nextAnniversary) { anniversary = nextAnniversary; nextAnniversary = addMonths(issue, 12 * ++yearIndex); }
        const length = (nextAnniversary - anniversary) / dayMs;
        const duration = (payment - start) / dayMs;
        const unit = face * rate / length;
        if (date > start && date <= payment) {
          const elapsed = (date - start) / dayMs;
          const fraction = duration <= 1 ? 1 : (elapsed - 1) / (duration - 1);
          accrued = unit * elapsed * (1 - rate * months / 12 * (1 - fraction));
        }
        if (payment >= date) flows.push({amount: unit * duration + (payment === end ? face : 0), years: (payment - date) / dayMs / 365});
        start = payment;
      }
      return {accrued, flows};
    } catch { return null; }
  }
  function quote(prepared, price) {
    price = numeric(price);
    if (!prepared || !(price > 0)) return null;
    const dirty = price + prepared.accrued, difference = logRate => prepared.flows.reduce((sum, flow) => sum + flow.amount * Math.exp(-logRate * flow.years), 0) - dirty;
    let low = -36, high = 700;
    if (difference(low) < 0 || difference(high) > 0) return null;
    for (let step = 0; step < 120; step++) { const middle = (low + high) / 2; if (difference(middle) > 0) low = middle; else high = middle; }
    const result = Math.expm1((low + high) / 2) * 100;
    return Number.isFinite(result) ? result : null;
  }
  window.BondYield = {prepare, quote};
})();
