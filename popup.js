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
        await requestSave({ xCustomMode: 'image', xCustomImage: stored.xCustomImage });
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

  imageUpload.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const imageData = await readFileAsDataURL(file);
      previewImg.src = imageData;
      imagePreview.hidden = false;
      requestSave({ xCustomMode: 'image', xCustomImage: imageData }).catch(() => {});
    } catch (err) {
      alert('画像のアップロードに失敗しました: ' + err.message);
    }
  });

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => resolve(event.target.result);
      reader.onerror = () => reject(new Error('ファイルの読み込みに失敗しました'));
      reader.readAsDataURL(file);
    });
  }

  removeImage.addEventListener('click', () => {
    previewImg.src = '';
    imagePreview.hidden = true;
    imageUpload.value = '';
    requestRemove(['xCustomImage', 'xCustomMode']).catch(() => {});
  });

  colorPicker.addEventListener('input', debounce(applyColor, 150));

  presets.forEach(btn => {
    btn.addEventListener('click', async () => {
      colorPicker.value = btn.dataset.color;
      await applyColor();
    });
  });

  resetBtn.addEventListener('click', () => {
    previewImg.src = '';
    imagePreview.hidden = true;
    imageUpload.value = '';
    colorPicker.value = '#0f0f23';
    modeToggle.checked = false;
    showImageMode();
    requestRemove(['xCustomMode', 'xCustomImage', 'xCustomColor']).catch(() => {});
  });

  async function applyColor() {
    const color = colorPicker.value;
    try {
      await requestSave({ xCustomMode: 'color', xCustomColor: color });
    } catch (err) {
      alert('色の保存に失敗しました: ' + err.message);
    }
  }

  function requestSave(settings) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ action: 'saveSettings', settings }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        if (!response || !response.success) {
          reject(new Error(response && response.error ? response.error : '保存に失敗しました'));
          return;
        }
        resolve();
      });
    });
  }

  function requestRemove(keys) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ action: 'removeSettings', keys }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  }

  function debounce(fn, wait) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => fn.apply(this, args), wait);
    };
  }
});