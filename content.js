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
    if ((settings.xCustomMode === 'image' && !settings.xCustomImage) ||
        (settings.xCustomMode === 'color' && !settings.xCustomColor)) {
      removeCustomization();
      return;
    }

    removeStyle();

    const style = document.createElement('style');
    style.id = 'x-background-customizer';

    let css = '';

    if (settings.xCustomMode === 'image' && settings.xCustomImage) {
      css = `
        html {
          background-color: transparent !important;
        }

        body {
          background-image: url('${settings.xCustomImage}') !important;
          background-size: cover !important;
          background-position: center !important;
          background-attachment: fixed !important;
          background-repeat: no-repeat !important;
        }

        #react-root,
        #react-root > div,
        #react-root > div > div,
        #react-root > div > div > div,
        #react-root > div > div > div > div,
        [data-testid="primaryColumn"],
        [data-testid="sidebarColumn"] {
          background: transparent !important;
          background-color: transparent !important;
        }

        [style*="background-color: rgb(0, 0, 0)"],
        [style*="background-color:rgb(0,0,0)"],
        [style*="background-color: rgb(21, 32, 43)"],
        [style*="background-color:rgb(21,32,43)"] {
          background-color: rgba(10, 10, 14, 0.45) !important;
          backdrop-filter: blur(20px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
        }

        header[role="banner"] {
          background-color: rgba(10, 10, 14, 0.45) !important;
          backdrop-filter: blur(20px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
        }

        header[role="banner"] * {
          background: transparent !important;
          background-color: transparent !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }

        nav[role="navigation"] a,
        nav[role="navigation"] div[role="link"],
        nav[role="navigation"] button,
        [data-testid="AppTabBar"] a,
        [data-testid="AppTabBar"] div[role="link"],
        [data-testid="AppTabBar"] button {
          background: transparent !important;
          background-color: transparent !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }

        [data-testid="sidebarColumn"] div:has(input) {
          background: transparent !important;
          background-color: transparent !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }

        [data-testid="sidebarColumn"] div:has(> input) {
          background-color: rgba(0, 0, 0, 0.6) !important;
          backdrop-filter: blur(12px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
        }

        .css-g5y9jx.r-1awozwy.r-aqfbo4.r-kemksi.r-18u37iz.r-1h3ijdo.r-6gpygo.r-15ysp7h.r-1xcajam.r-s5r7i3.r-136ojw6.r-1hycxz {
          background-color: rgba(0, 0, 0, 0.55) !important;
          backdrop-filter: blur(12px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
        }

        .css-g5y9jx r-15zivkp r-1bymd8e r-13qz1uu {
          background-color: rgba(10, 10, 14, 0.45) !important;
          backdrop-filter: blur(20px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
        }

        .css-g5y9jx r-15zivkp r-1bymd8e r-13qz1uu * {
          background: transparent !important;
          background-color: transparent !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }

        [data-testid="tweetTextarea_0"],
        [data-testid="toolBar"],
        [data-testid="cellInnerDiv"] {
          background: transparent !important;
          background-color: transparent !important;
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