(function() {
  'use strict';

  let customStyle = null;
  let observer = null;

  init();

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'applyBackground') {
      applyCustomization(request.settings);
      sendResponse({ success: true });
    } else if (request.action === 'resetBackground') {
      removeCustomization();
      sendResponse({ success: true });
    }
    return true;
  });

  async function init() {
    const data = await chrome.storage.local.get([
      'xCustomMode',
      'xCustomImage',
      'xCustomColor'
    ]);

    if (data.xCustomMode) {
      applyCustomization(data);
    }
  }

  function applyCustomization(settings) {
    removeStyle();

    const style = document.createElement('style');
    style.id = 'x-background-customizer';

    let css = '';

    if (settings.xCustomMode === 'image' && settings.xCustomImage) {
      css = `
        body {
          background-image: url('${settings.xCustomImage}') !important;
          background-size: cover !important;
          background-position: center !important;
          background-attachment: fixed !important;
          background-repeat: no-repeat !important;
        }

        #react-root,
        #react-root > div,
        [data-testid="primaryColumn"],
        [data-testid="sidebarColumn"] {
          background: transparent !important;
        }

        [data-testid="primaryColumn"] > div:first-child {
          background: rgba(255, 255, 255, 0.08) !important;
          backdrop-filter: blur(16px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(16px) saturate(180%) !important;
          border: 1px solid rgba(255, 255, 255, 0.12) !important;
          border-radius: 16px !important;
        }

        header[role="banner"],
        nav[role="navigation"],
        [data-testid="AppTabBar"] {
          background: rgba(22, 24, 28, 0.65) !important;
          backdrop-filter: blur(12px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
          border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
        }

        [data-testid="sidebarColumn"] > div > div {
          background: transparent !important;
        }

        [data-testid="sidebarColumn"] button {
          background: rgba(22, 24, 28, 0.65) !important;
          backdrop-filter: blur(12px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
        }

        nav[role="navigation"] a,
        nav[role="navigation"] div[role="link"],
        nav[role="navigation"] button,
        [data-testid="AppTabBar"] a,
        [data-testid="AppTabBar"] div[role="link"],
        [data-testid="AppTabBar"] button {
          background: transparent !important;
          background-color: transparent !important;
        }

        [data-testid="tweetTextarea_0"],
        [data-testid="toolBar"],
        [data-testid="cellInnerDiv"] {
          background: transparent !important;
        }
      `;
    } else if (settings.xCustomMode === 'color' && settings.xCustomColor) {
      css = `
        body {
          background-color: ${settings.xCustomColor} !important;
        }
        #react-root,
        #react-root > div {
          background: transparent !important;
        }
      `;
    }

    style.textContent = css;
    document.documentElement.appendChild(style);
    customStyle = style;

    startObserver();
  }

  function removeCustomization() {
    removeStyle();
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  function removeStyle() {
    if (customStyle) {
      customStyle.remove();
      customStyle = null;
    }
    const existing = document.getElementById('x-background-customizer');
    if (existing) existing.remove();
  }

  function startObserver() {
    if (observer) observer.disconnect();

    observer = new MutationObserver(() => {
      if (!document.getElementById('x-background-customizer') && customStyle) {
        document.documentElement.appendChild(customStyle);
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }
})();