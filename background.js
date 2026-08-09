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