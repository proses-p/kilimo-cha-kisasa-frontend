(() => {
  const DISMISSED_KEY = 'kilimo-pwa-install-dismissed';
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches
    || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let installPrompt = null;
  let banner = null;

  const wasDismissed = () => {
    try {
      return window.sessionStorage.getItem(DISMISSED_KEY) === 'yes';
    } catch {
      return false;
    }
  };

  const removeBanner = () => {
    banner?.remove();
    banner = null;
  };

  const showBanner = (iosHint = false) => {
    if (banner || isStandalone() || wasDismissed()) return;

    const root = document.createElement('aside');
    root.className = 'kilimo-pwa-install-banner';
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Sakinisha Kilimo cha Kisasa');

    const copy = document.createElement('div');
    copy.className = 'kilimo-pwa-install-copy';
    const title = document.createElement('strong');
    title.textContent = 'Kilimo cha Kisasa';
    const subtitle = document.createElement('span');
    subtitle.textContent = iosHint
      ? 'Bonyeza Share kisha Add to Home Screen kuweka App'
      : 'Weka App kwenye simu yako kwa matumizi ya haraka';
    copy.append(title, subtitle);

    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'kilimo-pwa-install-dismiss';
    dismiss.setAttribute('aria-label', 'Funga ujumbe wa kusakinisha');
    dismiss.textContent = '×';
    dismiss.addEventListener('click', () => {
      try {
        window.sessionStorage.setItem(DISMISSED_KEY, 'yes');
      } catch {
        // The banner still closes when session storage is unavailable.
      }
      removeBanner();
    });

    root.append(copy);
    if (!iosHint) {
      const install = document.createElement('button');
      install.type = 'button';
      install.className = 'kilimo-pwa-install-action';
      install.textContent = 'Weka App';
      install.addEventListener('click', async () => {
        if (!installPrompt) return;
        try {
          installPrompt.prompt();
          await installPrompt.userChoice;
        } catch (error) {
          console.warn('Kidokezo cha kusakinisha App hakikufunguka.', error);
        } finally {
          installPrompt = null;
          removeBanner();
        }
      });
      root.append(install);
    }
    root.append(dismiss);

    const style = document.createElement('style');
    style.textContent = `
      .kilimo-pwa-install-banner {
        position: fixed; z-index: 2147483000; right: 16px; bottom: max(16px, env(safe-area-inset-bottom));
        left: 16px; display: flex; width: min(560px, calc(100% - 32px)); min-height: 76px;
        align-items: center; gap: 14px; margin: 0 auto; padding: 14px 14px 14px 18px;
        border: 1px solid #047857; border-radius: 18px; background: #059669; color: #fff;
        box-shadow: 0 16px 40px rgb(6 78 59 / 28%); font-family: Inter, ui-sans-serif, system-ui, sans-serif;
      }
      .kilimo-pwa-install-copy { display: grid; flex: 1; gap: 4px; min-width: 0; }
      .kilimo-pwa-install-copy strong { font-size: 15px; font-weight: 800; letter-spacing: normal; }
      .kilimo-pwa-install-copy span { font-size: 12px; line-height: 1.45; }
      .kilimo-pwa-install-action { flex: 0 0 auto; min-height: 40px; padding: 0 14px; border: 0; border-radius: 11px; background: #fff; color: #047857; cursor: pointer; font: inherit; font-size: 12px; font-weight: 800; }
      .kilimo-pwa-install-dismiss { display: grid; width: 30px; height: 30px; flex: 0 0 30px; place-items: center; border: 0; border-radius: 9px; background: rgb(255 255 255 / 14%); color: #fff; cursor: pointer; font: inherit; font-size: 23px; line-height: 1; }
      .kilimo-pwa-install-action:focus-visible, .kilimo-pwa-install-dismiss:focus-visible { outline: 3px solid #d1fae5; outline-offset: 2px; }
      @media (max-width: 480px) {
        .kilimo-pwa-install-banner { right: 10px; bottom: max(10px, env(safe-area-inset-bottom)); left: 10px; width: auto; gap: 8px; padding: 12px; }
        .kilimo-pwa-install-copy strong { font-size: 13px; }
        .kilimo-pwa-install-copy span { font-size: 10px; }
        .kilimo-pwa-install-action { min-height: 38px; padding: 0 10px; font-size: 11px; }
      }
    `;
    document.head.append(style);
    document.body.append(root);
    banner = root;
  };

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .catch((error) => console.warn('Usajili wa Service Worker umeshindikana.', error));
    }, { once: true });
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    if (isStandalone()) return;
    event.preventDefault();
    installPrompt = event;
    showBanner(false);
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    removeBanner();
  });

  if (isIOS() && !isStandalone()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => showBanner(true), { once: true });
    } else {
      showBanner(true);
    }
  }
})();
