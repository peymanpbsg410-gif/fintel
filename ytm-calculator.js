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
    frame.src = '/bond-calculator.html?v=persian-typography-v1';
  frame.style.cssText = 'display:block;width:100%;min-height:500px;border:0';
  frame.addEventListener('load', () => {
    const body = frame.contentDocument?.body;
    if (!body) return;
    const syncTheme = () => { frame.contentDocument.documentElement.dataset.theme = document.documentElement.dataset.theme || 'light'; };
    syncTheme();
    deliverQuote();
    new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const content = frame.contentDocument.querySelector('.shell');
    const resize = () => {
      if (!content) return;
      const height = Math.max(500, Math.ceil(content.offsetTop + content.scrollHeight + 24));
      if (frame.style.height !== height + 'px') frame.style.height = height + 'px';
    };
    if (content) new ResizeObserver(resize).observe(content);
    resize();
  });
  host.replaceChildren(frame);
  });
})();
