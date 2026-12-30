(() => {
  const host = document.getElementById('tabloWatch');
  const button = document.querySelector('[data-tab="tablo"]');
  if (!host || !button) return;

  const toastCss = `
    .tablo-parent-toast {
      position: fixed; bottom: 20px; left: 20px; z-index: 1200;
      max-width: min(460px, calc(100vw - 32px));
      display: flex; align-items: center; gap: 8px;
      padding: 8px 10px 8px 12px; border-radius: 12px;
      background: var(--fj-accent, #006960); color: var(--fj-button-text, #FFFFFF);
      box-shadow: 0 14px 34px -14px rgba(17,47,58,.32);
      font-family: var(--fj-font, Vazirmatn, Tahoma, sans-serif);
      font-size: 13px; font-weight: 700; line-height: 1.8;
      direction: rtl; text-align: right;
    }
    .tablo-parent-toast-go {
      flex: 1 1 auto; min-width: 0; min-height: 36px;
      display: flex; align-items: center;
      margin: 0; padding: 4px 6px; border: 0; border-radius: 8px;
      background: transparent; color: inherit; font: inherit; text-align: right;
      cursor: pointer;
    }
    .tablo-parent-toast-go:hover { background: rgba(255,255,255,.12); }
    .tablo-parent-toast-close {
      flex: 0 0 auto; width: 36px; height: 36px; min-height: 36px;
      margin: 0; padding: 0; border: 1px solid currentColor; border-radius: 8px;
      background: transparent; color: inherit; font-size: 18px; line-height: 1;
      display: inline-flex; align-items: center; justify-content: center;
      cursor: pointer; opacity: .9;
    }
    .tablo-parent-toast-close:hover { opacity: 1; background: rgba(255,255,255,.12); }
    .tablo-parent-toast :is(button):focus-visible { outline: 2px solid #FFFFFF; outline-offset: 2px; }
    .tablo-parent-toast-text { min-width: 0; overflow-wrap: anywhere; }
  `;
  let toastCssInjected = false;
  let toastEl = null;
  let toastTimer = null;
  const dismissToast = () => {
    if (toastEl) toastEl.remove();
    toastEl = null;
    clearTimeout(toastTimer);
  };
  window.addEventListener('tablo-numeric-alert', (event) => {
    const detail = event.detail || {};
    const count = Number(detail.count || 0);
    if (!count) return;
    dismissToast();
    if (!toastCssInjected) {
      const style = document.createElement('style');
      style.textContent = toastCss;
      document.head.appendChild(style);
      toastCssInjected = true;
    }
    toastEl = document.createElement('div');
    toastEl.className = 'tablo-parent-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');

    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'tablo-parent-toast-go';
    go.title = 'رفتن به پایش تابلو';
    const text = document.createElement('span');
    text.className = 'tablo-parent-toast-text';
    text.textContent = `تابلو عددی جدید (${count}): ${detail.names || ''}`;
    go.appendChild(text);
    go.addEventListener('click', () => {
      dismissToast();
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      host.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'tablo-parent-toast-close';
    close.setAttribute('aria-label', 'بستن هشدار تابلو');
    close.textContent = '×';
    close.addEventListener('click', dismissToast);

    toastEl.append(go, close);
    document.body.appendChild(toastEl);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(dismissToast, 9000);
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') dismissToast(); });

  button.addEventListener('click', () => {
    if (host.firstElementChild) return;
    const frame = document.createElement('iframe');
    frame.title = 'پایش تابلو اوراق بدهی';
    frame.src = '/tablo-watch.html?v=tablo-v6';
    frame.style.cssText = 'display:block;width:100%;min-height:1000px;border:0';
    frame.addEventListener('load', () => {
      const documentInFrame = frame.contentDocument;
      if (!documentInFrame?.body) return;
      const syncTheme = () => { documentInFrame.documentElement.dataset.theme = document.documentElement.dataset.theme || 'light'; };
      syncTheme();
      const themeObserver = new MutationObserver(syncTheme);
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      let lastHeight = 0;
      const resize = () => {
        if (!frame.isConnected) return;
        const body = documentInFrame.body;
        if (!body) return;
        const height = Math.max(1000, Math.ceil(body.getBoundingClientRect().height) + 2);
        if (height !== lastHeight) {
          lastHeight = height;
          frame.style.height = height + 'px';
        }
      };
      const frameObserver = new ResizeObserver(resize);
      frameObserver.observe(documentInFrame.body);
      frameObserver.observe(documentInFrame.documentElement);
      resize();
      const intervalId = setInterval(() => {
        if (!frame.isConnected) {
          clearInterval(intervalId);
          frameObserver.disconnect();
          themeObserver.disconnect();
          return;
        }
        resize();
      }, 1000);
    });
    host.append(frame);
  });
})();
