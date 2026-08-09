document.addEventListener('DOMContentLoaded', async () => {
  const modeToggle = document.getElementById('mode-toggle');
  const imagePanel = document.getElementById('image-panel');
  const colorPanel = document.getElementById('color-panel');
  const uploadTrigger = document.getElementById('upload-trigger');
  const imageUpload = document.getElementById('image-upload');
  const imagePreview = document.getElementById('image-preview');
  const previewImg = document.getElementById('preview-img');
  const removeImage = document.getElementById('remove-image');
  const colorPicker = document.getElementById('color-picker');
  const resetBtn = document.getElementById('reset-btn');
  const presets = document.querySelectorAll('.preset');

  const data = await chrome.storage.local.get([
    'xCustomMode',
    'xCustomImage',
    'xCustomColor'
  ]);

  if (data.xCustomMode === 'color') {
    modeToggle.checked = true;
    showColorMode();
    if (data.xCustomColor) colorPicker.value = data.xCustomColor;
  } else {
    modeToggle.checked = false;
    showImageMode();
    if (data.xCustomImage) {
      previewImg.src = data.xCustomImage;
      imagePreview.hidden = false;
    }
  }

  modeToggle.addEventListener('change', async () => {
    if (modeToggle.checked) {
      showColorMode();
      await applyColor();
    } else {
      showImageMode();
      const stored = await chrome.storage.local.get('xCustomImage');
      if (stored.xCustomImage) {
        await applyImage(stored.xCustomImage);
      }
    }
  });

  function showImageMode() {
    imagePanel.classList.remove('hidden');
    colorPanel.classList.add('hidden');
  }

  function showColorMode() {
    imagePanel.classList.add('hidden');
    colorPanel.classList.remove('hidden');
  }

  uploadTrigger.addEventListener('click', () => imageUpload.click());
  
  imageUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const imageData = event.target.result;
      previewImg.src = imageData;
      imagePreview.hidden = false;
      await applyImage(imageData);
    };
    reader.readAsDataURL(file);
  });

  removeImage.addEventListener('click', async () => {
    previewImg.src = '';
    imagePreview.hidden = true;
    imageUpload.value = '';
    await chrome.storage.local.remove('xCustomImage');
    const tabs = await chrome.tabs.query({
      url: ['https://x.com/*', 'https://twitter.com/*']
    });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, { action: 'resetBackground' }).catch(() => {});
    }
  });

  colorPicker.addEventListener('input', debounce(applyColor, 150));

  presets.forEach(btn => {
    btn.addEventListener('click', async () => {
      colorPicker.value = btn.dataset.color;
      await applyColor();
    });
  });

  resetBtn.addEventListener('click', async () => {
    await chrome.storage.local.remove([
      'xCustomMode',
      'xCustomImage',
      'xCustomColor'
    ]);

    previewImg.src = '';
    imagePreview.hidden = true;
    imageUpload.value = '';
    colorPicker.value = '#0f0f23';
    modeToggle.checked = false;
    showImageMode();

    const tabs = await chrome.tabs.query({
      url: ['https://x.com/*', 'https://twitter.com/*']
    });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, { action: 'resetBackground' }).catch(() => {});
    }
  });

  async function applyImage(imageData) {
    const settings = {
      xCustomMode: 'image',
      xCustomImage: imageData
    };
    await chrome.storage.local.set(settings);
    await sendToTabs({ action: 'applyBackground', settings: settings });
  }

  async function applyColor() {
    const color = colorPicker.value;
    const settings = {
      xCustomMode: 'color',
      xCustomColor: color
    };
    await chrome.storage.local.set(settings);
    await sendToTabs({ action: 'applyBackground', settings: settings });
  }

  async function sendToTabs(message) {
    const tabs = await chrome.tabs.query({
      url: ['https://x.com/*', 'https://twitter.com/*']
    });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, message).catch(() => {});
    }
  }

  function debounce(fn, wait) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => fn.apply(this, args), wait);
    };
  }
});