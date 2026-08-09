let settingsWindowId = null;

chrome.action.onClicked.addListener(async () => {
  if (settingsWindowId !== null) {
    try {
      await chrome.windows.update(settingsWindowId, { focused: true });
      return;
    } catch (err) {
      settingsWindowId = null;
    }
  }

  const win = await chrome.windows.create({
    url: chrome.runtime.getURL('popup.html'),
    type: 'popup',
    width: 420,
    height: 560
  });

  settingsWindowId = win.id;
});

chrome.windows.onRemoved.addListener((windowId) => {
  if (windowId === settingsWindowId) {
    settingsWindowId = null;
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveSettings') {
    saveSettings(request.settings)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (request.action === 'removeSettings') {
    removeSettings(request.keys)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  return false;
});

async function saveSettings(settings) {
  await chrome.storage.local.set(settings);
  await broadcast({ action: 'applyBackground', settings });
}

async function removeSettings(keys) {
  await chrome.storage.local.remove(keys);
  await broadcast({ action: 'resetBackground' });
}

async function broadcast(message) {
  const tabs = await chrome.tabs.query({
    url: ['https://x.com/*', 'https://twitter.com/*']
  });
  for (const tab of tabs) {
    chrome.tabs.sendMessage(tab.id, message).catch(() => {});
  }
}