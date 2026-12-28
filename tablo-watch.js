(() => {
  const host = document.getElementById('tabloWatch');
  const button = document.querySelector('[data-tab="tablo"]');
  if (!host || !button) return;
  button.addEventListener('click', () => {
    if (host.firstElementChild) return;
    const frame = document.createElement('iframe');
    frame.title = 'پایش تابلو اوراق بدهی';
    frame.src = '/tablo-watch.html?v=persian-typography-v1';
    frame.style.cssText = 'display:block;width:100%;min-height:1000px;border:0';
    frame.addEventListener('load', () => {
      const documentInFrame = frame.contentDocument;
      if (!documentInFrame?.body) return;
      const syncTheme = () => { documentInFrame.documentElement.dataset.theme = document.documentElement.dataset.theme || 'light'; };
      syncTheme();
      new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      const resize = () => { frame.style.height = Math.max(1000, documentInFrame.body.scrollHeight + 24) + 'px'; };
      new ResizeObserver(resize).observe(documentInFrame.body);
      resize();
    });
    host.append(frame);
  });
})();
