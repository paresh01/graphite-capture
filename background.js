chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "START_CAPTURE") {
    captureFullPage();
  }
});

async function captureFullPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  const dims = await chrome.tabs.sendMessage(tab.id, { action: "PREPARE_PAGE" });
  
  let capturedParts = [];
  let currentY = 0;

  while (currentY < dims.totalHeight) {
    // Calculate progress and send it to the popup UI (safely ignore if popup is closed)
    let progress = Math.min(100, Math.round((currentY / dims.totalHeight) * 100));
    chrome.runtime.sendMessage({ action: "UPDATE_PROGRESS", progress: progress }).catch(() => {});

    // Scroll and capture
    const scrollResponse = await chrome.tabs.sendMessage(tab.id, { action: "SCROLL_PAGE", y: currentY });
    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: "png" });
    
    capturedParts.push({ y: scrollResponse.actualY, dataUrl: dataUrl });
    currentY += dims.viewportHeight;
  }

  // Finalize progress
  chrome.runtime.sendMessage({ action: "UPDATE_PROGRESS", progress: 100 }).catch(() => {});
  await chrome.tabs.sendMessage(tab.id, { action: "CLEANUP_PAGE" });

  chrome.storage.local.set({ 
    captureData: { parts: capturedParts, dimensions: dims } 
  }, () => {
    chrome.tabs.create({ url: "result.html" });
  });
}