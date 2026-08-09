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
      // 画像モード：背景画像 + 左サイドバーを半透明ガラス
      css = `
        /* X全体の背景を画像に */
        body {
          background-image: url('${settings.xCustomImage}') !important;
          background-size: cover !important;
          background-position: center !important;
          background-attachment: fixed !important;
          background-repeat: no-repeat !important;
        }

        /* メインコンテンツエリアの背景を透過 */
        #react-root,
        #react-root > div,
        [data-testid="primaryColumn"],
        [data-testid="sidebarColumn"] {
          background: transparent !important;
        }

        /* タイムラインカラムの背景を少し透過 */
        [data-testid="primaryColumn"] > div:first-child {
          background: rgba(0, 0, 0, 0.4) !important;
          backdrop-filter: blur(2px) !important;
        }

        /* 左サイドバーを半透明ガラス風に */
        header[role="banner"],
        nav[role="navigation"],
        [data-testid="AppTabBar"] {
          background: rgba(22, 24, 28, 0.65) !important;
          backdrop-filter: blur(12px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
          border-right: 1px solid rgba(255, 255, 255, 0.08) !important;
        }

        /* 右サイドバーも合わせて透過 */
        [data-testid="sidebarColumn"] > div > div {
          background: rgba(0, 0, 0, 0.3) !important;
          backdrop-filter: blur(4px) !important;
        }

        /* 投稿入力エリアなど主要UIの背景調整 */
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