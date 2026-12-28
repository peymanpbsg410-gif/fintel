(() => {
  const host = document.getElementById('ytmAdvancedCalculator');
  const button = document.querySelector('[data-tab="calc"]');
  if (!host || !button) return;
  let pendingQuote = null;
  function deliverQuote() {
    const frame = host.querySelector('iframe');
    if (!pendingQuote || typeof frame?.contentWindow?.loadTabloQuote !== 'function') return;
    const quote = pendingQuote;
    pendingQuote = null;
    frame.contentWindow.loadTabloQuote(quote);
  }
  window.addEventListener('tablo-open-calculator', event => {
    pendingQuote = event.detail;
    button.click();
    deliverQuote();
  });
  button.addEventListener('click', () => {
  if (host.firstElementChild) return;
  const frame = document.createElement('iframe');
  frame.title = 'محاسبات اوراق';
    frame.src = '/bond-calculator.html?v=transaction-fees-v3';
  frame.style.cssText = 'display:block;width:100%;min-height:1000px;border:0';
  frame.addEventListener('load', () => {
    const body = frame.contentDocument?.body;
    if (!body) return;
    const syncTheme = () => { frame.contentDocument.documentElement.dataset.theme = document.documentElement.dataset.theme || 'light'; };
    syncTheme();
    deliverQuote();
    new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const resize = () => { frame.style.height = Math.max(1000, body.scrollHeight + 24) + 'px'; };
    new ResizeObserver(resize).observe(body);
    resize();
  });
  host.replaceChildren(frame);
  });
})();
