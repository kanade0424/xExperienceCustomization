const settingsKeys = ['xCustomMode', 'xCustomImage', 'xCustomColor'];
const defaultColor = '#0f0f23';

const controls = document.getElementById('controls');
const modes = document.querySelectorAll('input[name="mode"]');
const imagePanel = document.getElementById('image-panel');
const colorPanel = document.getElementById('color-panel');
const preview = document.getElementById('preview');
const previewImage = document.getElementById('preview-image');
const previewLabel = document.getElementById('preview-label');
const imageUpload = document.getElementById('image-upload');
const uploadTrigger = document.getElementById('upload-trigger');
const removeImage = document.getElementById('remove-image');
const colorPicker = document.getElementById('color-picker');
const colorCode = document.getElementById('color-code');
const presets = document.querySelectorAll('.preset');
const resetButton = document.getElementById('reset-btn');
const status = document.getElementById('status');

let settings = {};

init();

async function init() {
  try {
    settings = await chrome.storage.local.get(settingsKeys);
    render();
    controls.disabled = false;
    showStatus('変更は X のタブに自動で反映されます');
  } catch {
    showStatus('設定を読み込めませんでした。開き直してください。', true);
  }
}

function render() {
  const colorMode = settings.xCustomMode === 'color';
  const image = settings.xCustomImage;
  const hasImage = !colorMode && Boolean(image);

  for (const mode of modes) {
    mode.checked = mode.value === (colorMode ? 'color' : 'image');
  }

  imagePanel.hidden = colorMode;
  colorPanel.hidden = !colorMode;
  if (image) {
    previewImage.src = image;
  } else {
    previewImage.removeAttribute('src');
  }
  previewImage.hidden = !hasImage;
  removeImage.hidden = !hasImage;
  uploadTrigger.textContent = hasImage ? '画像を変更' : '画像を選択';

  preview.dataset.state = colorMode ? 'color' : hasImage ? 'image' : 'empty';
  previewLabel.textContent = colorMode ? 'カラー' : hasImage ? '画像' : '未設定';

  colorPicker.value = settings.xCustomColor || defaultColor;
  renderColor(colorMode);
}

function renderColor(colorMode) {
  const color = colorPicker.value;
  colorCode.value = color.toUpperCase();
  preview.style.backgroundColor = colorMode ? color : '';
  for (const preset of presets) {
    preset.setAttribute('aria-pressed', String(preset.dataset.color === color));
  }
}

for (const mode of modes) {
  mode.addEventListener('change', () => {
    const next = { xCustomMode: mode.value };
    if (mode.value === 'color') {
      next.xCustomColor = colorPicker.value;
    }
    update(() => save(next), '背景の種類を切り替えました');
  });
}

uploadTrigger.addEventListener('click', () => imageUpload.click());

imageUpload.addEventListener('change', () => {
  const [file] = imageUpload.files;
  imageUpload.value = '';
  if (!file) return;

  update(async () => {
    const imageData = await readImage(file);
    await save({ xCustomMode: 'image', xCustomImage: imageData });
  }, '背景画像を保存しました', '画像を保存できませんでした。画像ファイルを確認してください。');
});

removeImage.addEventListener('click', () => {
  update(() => remove(['xCustomImage', 'xCustomMode']), '背景画像を削除しました', undefined, uploadTrigger);
});

colorPicker.addEventListener('input', () => renderColor(true));
colorPicker.addEventListener('change', () => setColor(colorPicker.value));

for (const preset of presets) {
  preset.addEventListener('click', () => setColor(preset.dataset.color));
}

resetButton.addEventListener('click', () => {
  update(() => remove(settingsKeys), '初期設定に戻しました');
});

function setColor(color) {
  update(() => save({ xCustomMode: 'color', xCustomColor: color }), '背景色を保存しました');
}

async function readImage(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  return dataUrl;
}

async function save(changes) {
  await request({ action: 'saveSettings', settings: changes });
  Object.assign(settings, changes);
}

async function remove(keys) {
  await request({ action: 'removeSettings', keys });
  for (const key of keys) {
    delete settings[key];
  }
}

async function request(message) {
  const response = await chrome.runtime.sendMessage(message);
  if (!response?.success) {
    throw new Error(response?.error || '設定の更新に失敗しました');
  }
}

async function update(operation, successMessage, errorMessage = '設定を保存できませんでした。もう一度お試しください。', focusTarget) {
  const previousFocus = document.activeElement;
  controls.disabled = true;
  showStatus('保存中…');

  try {
    await operation();
    showStatus(successMessage);
  } catch {
    showStatus(errorMessage, true);
  } finally {
    render();
    controls.disabled = false;
    if (document.activeElement === document.body && controls.contains(previousFocus)) {
      (focusTarget || previousFocus).focus();
    }
  }
}

function showStatus(message, isError = false) {
  status.textContent = message;
  status.toggleAttribute('data-error', isError);
}
