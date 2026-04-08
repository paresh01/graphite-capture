document.getElementById("captureBtn").addEventListener("click", () => {
  // Hide the button and reveal the loading dots
  document.getElementById("defaultView").style.display = "none";
  document.getElementById("progressView").style.display = "flex";

  // Tell the background script to start the engine
  chrome.runtime.sendMessage({ action: "START_CAPTURE" });
});

// Listen for progress updates from the background
chrome.runtime.onMessage.addListener((request) => {
  if (request.action === "UPDATE_PROGRESS") {
    const dots = document.querySelectorAll('.dot');
    
    // Calculate how many of the 10 dots should be lit up based on the percentage
    const activeCount = Math.ceil((request.progress / 100) * dots.length);

    dots.forEach((dot, index) => {
      if (index < activeCount) {
        dot.classList.add('active'); // Illuminate the dot
      }
    });
  }
});