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
  const applyBtn = document.getElementById('apply-btn');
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

  
  modeToggle.addEventListener('change', () => {
    if (modeToggle.checked) {
      showColorMode();
    } else {
      showImageMode();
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
    reader.onload = (event) => {
      previewImg.src = event.target.result;
      imagePreview.hidden = false;
    };
    reader.readAsDataURL(file);
  });

  removeImage.addEventListener('click', () => {
    previewImg.src = '';
    imagePreview.hidden = true;
    imageUpload.value = '';
  });

  
  presets.forEach(btn => {
    btn.addEventListener('click', () => {
      colorPicker.value = btn.dataset.color;
    });
  });

  applyBtn.addEventListener('click', async () => {
    const mode = modeToggle.checked ? 'color' : 'image';
    const settings = { xCustomMode: mode };

    if (mode === 'image') {
      if (previewImg.src && !imagePreview.hidden) {
        settings.xCustomImage = previewImg.src;
      } else if (!previewImg.src) {
        alert('画像をアップロードしてください');
        return;
      }
    } else {
      settings.xCustomColor = colorPicker.value;
    }

    await chrome.storage.local.set(settings);

    const tabs = await chrome.tabs.query({
      url: ['https://x.com/*', 'https://twitter.com/*']
    });

    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, {
        action: 'applyBackground',
        settings: settings
      }).catch(() => {});
    }

    applyBtn.textContent = '適用済み ✓';
    setTimeout(() => applyBtn.textContent = '適用', 1500);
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
      chrome.tabs.sendMessage(tab.id, {
        action: 'resetBackground'
      }).catch(() => {});
    }
  });
});