(() => {
  const host = document.getElementById('ytmAdvancedCalculator');
  if (!host) return;
  const frame = document.createElement('iframe');
  frame.title = 'محاسبات اوراق';
  frame.src = '/bond-calculator.html?v=symbol-search-v1';
  frame.style.cssText = 'display:block;width:100%;min-height:1000px;border:0';
  frame.addEventListener('load', () => {
    const body = frame.contentDocument?.body;
    if (!body) return;
    const syncTheme = () => { frame.contentDocument.documentElement.dataset.theme = document.documentElement.dataset.theme || 'light'; };
    syncTheme();
    new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const resize = () => { frame.style.height = Math.max(1000, body.scrollHeight + 24) + 'px'; };
    new ResizeObserver(resize).observe(body);
    resize();
  });
  host.replaceChildren(frame);
})();
