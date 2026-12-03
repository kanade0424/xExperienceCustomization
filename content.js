(function() {
  'use strict';

  const styleId = 'x-background-customizer';
  const settingsKeys = ['xCustomMode', 'xCustomImage', 'xCustomColor'];
  const backdropColor = '#17141e';
  const sampleSize = 32;
  const themeBackgrounds = ['0, 0, 0', '21, 32, 43', '255, 255, 255'].flatMap(
    (rgb) => [
      `[style*="background-color: rgb(${rgb})"]`,
      `[style*="background-color:rgb(${rgb.replaceAll(' ', '')})"]`
    ]
  ).join(', ');

  let customStyle = null;
  let observer = null;
  let revision = 0;

  init();

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'applyBackground') {
      applyCustomization(request.settings).then(() => sendResponse({ success: true }));
      return true;
    }
    if (request.action === 'resetBackground') {
      revision++;
      removeCustomization();
      sendResponse({ success: true });
    }
    return false;
  });

  async function init() {
    const settings = await chrome.storage.local.get(settingsKeys);
    if (revision === 0 && settings.xCustomMode) {
      await applyCustomization(settings);
    }
  }

  async function applyCustomization(settings) {
    const currentRevision = ++revision;
    let css;
    if (settings.xCustomMode === 'image' && settings.xCustomImage) {
      const lightImage = await isLightImage(settings.xCustomImage);
      if (currentRevision !== revision) return;
      css = imageStyles(settings.xCustomImage, lightImage);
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
    } else {
      removeCustomization();
      return;
    }

    if (!customStyle) {
      customStyle = document.createElement('style');
      customStyle.id = styleId;
      customStyle.textContent = css;
      document.documentElement.appendChild(customStyle);
      startObserver();
    } else {
      customStyle.textContent = css;
    }
  }

  async function isLightImage(source) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = sampleSize;
      const context = canvas.getContext('2d');
      context.fillStyle = backdropColor;
      context.fillRect(0, 0, sampleSize, sampleSize);
      const blob = await fetch(source).then((response) => response.blob());
      if (blob.type === 'image/svg+xml') {
        const image = await new Promise((resolve, reject) => {
          const element = new Image();
          element.onload = () => resolve(element);
          element.onerror = reject;
          element.src = source;
        });
        context.drawImage(image, 0, 0, sampleSize, sampleSize);
      } else {
        const image = await createImageBitmap(blob);
        try {
          context.drawImage(image, 0, 0, sampleSize, sampleSize);
        } finally {
          image.close();
        }
      }

      const { data } = context.getImageData(0, 0, sampleSize, sampleSize);
      let luminance = 0;
      for (let index = 0; index < data.length; index += 4) {
        luminance += 0.2126 * linearChannel(data[index])
          + 0.7152 * linearChannel(data[index + 1])
          + 0.0722 * linearChannel(data[index + 2]);
      }
      // At this luminance, pure black and pure white have the same contrast.
      return luminance / (data.length / 4) >= 0.179;
    } catch {
      return false;
    }
  }

  function linearChannel(value) {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }

  function imageStyles(source, lightImage) {
    const textColor = lightImage ? '#000' : '#fff';
    const tint = lightImage ? '255 255 255' : '0 0 0';

    return `
      html {
        --x-custom-text: ${textColor};
        --x-custom-panel: rgb(${tint} / .48);
        --x-custom-toolbar: rgb(${tint} / .87);
        background: ${backdropColor} !important;
        isolation: isolate;
      }

      html::before {
        content: "";
        position: fixed;
        inset: -8px;
        z-index: -1;
        pointer-events: none;
        background: linear-gradient(rgb(${tint} / .22), rgb(${tint} / .22)),
          url(${JSON.stringify(source)}) center / cover no-repeat;
        filter: blur(4px);
      }

      body,
      #react-root,
      #react-root > div,
      #react-root > div > div,
      #react-root > div > div > div,
      #react-root > div > div > div > div {
        background: transparent !important;
      }

      :is(header[role="banner"], [data-testid="primaryColumn"], [data-testid="sidebarColumn"]) {
        color: var(--x-custom-text) !important;
        background-color: var(--x-custom-panel) !important;
      }

      :where(header[role="banner"], [data-testid="primaryColumn"], [data-testid="sidebarColumn"])
        :where(${themeBackgrounds}):not(:where(button, a, [role="button"], [role="link"], [role="dialog"] *)) {
        background-color: transparent !important;
      }

      :is([data-testid="sidebarColumn"] form[role="search"], [data-testid="TopNavBar"],
        [data-testid="primaryColumn"] > div > div:first-child > div[style*="position: sticky"]) {
        background-color: var(--x-custom-toolbar) !important;
      }

      :is(header[role="banner"], [data-testid="primaryColumn"], [data-testid="sidebarColumn"])
        :is([dir], p, h1, h2, h3, [role="heading"], input, textarea, [contenteditable="true"]):not(
          :is(a, a *, button, button *, [role="button"], [role="button"] *, [role="dialog"], [role="dialog"] *)
        ),
      header[role="banner"] nav :is(a, a [dir], a span, a svg) {
        color: var(--x-custom-text) !important;
      }

      :has(> [data-testid="primaryColumn"]) > [data-testid="sidebarColumn"] {
        position: sticky !important;
        top: 0 !important;
        align-self: flex-start !important;
        max-height: 100dvh;
        overflow-y: auto;
        scrollbar-width: thin;
      }

      :is([data-testid="sidebarColumn"] > div, [data-testid="sidebarColumn"] > div > div):is(
        [style*="top:"], [style*="bottom:"]
      ) {
        top: auto !important;
        bottom: auto !important;
        margin-block: 0 !important;
      }
    `;
  }

  function removeCustomization() {
    observer?.disconnect();
    observer = null;
    customStyle?.remove();
    customStyle = null;
  }

  function startObserver() {
    observer = new MutationObserver(() => {
      if (customStyle && !customStyle.isConnected) {
        document.documentElement.appendChild(customStyle);
      }
    });
    observer.observe(document.documentElement, { childList: true });
  }
})();
