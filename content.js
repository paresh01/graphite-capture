let scrollNode = null;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "PREPARE_PAGE") {
    document.body.style.overflow = "hidden";

    scrollNode = window;
    let totalHeight = document.documentElement.scrollHeight;
    let viewportHeight = window.innerHeight;
    
    // Default bounding box is the whole window
    let rect = { x: 0, y: 0, width: document.documentElement.clientWidth, height: window.innerHeight };

    // SPA Check: Find the internal scrolling container
    if (totalHeight <= window.innerHeight) {
        let maxScroll = 0;
        const elements = document.querySelectorAll('*');
        for (let el of elements) {
            if (el.scrollHeight > el.clientHeight) {
                const style = window.getComputedStyle(el);
                if (style.overflowY === 'auto' || style.overflowY === 'scroll' || style.overflowY === 'overlay') {
                    if (el.scrollHeight > maxScroll) {
                        maxScroll = el.scrollHeight;
                        scrollNode = el;
                    }
                }
            }
        }
        
        if (scrollNode !== window) {
            totalHeight = scrollNode.scrollHeight;
            viewportHeight = scrollNode.clientHeight;
            scrollNode.style.overflow = "hidden";
            
            // MEASURE THE BOUNDING BOX for the new cropping engine
            const r = scrollNode.getBoundingClientRect();
            rect = { x: r.left, y: r.top, width: r.width, height: r.height };
        }
    }

    // Capture the page background to prevent dark voids
    let bgColor = window.getComputedStyle(document.body).backgroundColor;
    if (bgColor === 'rgba(0, 0, 0, 0)' || bgColor === 'transparent') {
        bgColor = '#101114'; // Fallback to Project Graphite dark theme
    }

    sendResponse({
      totalHeight: totalHeight,
      viewportHeight: viewportHeight,
      viewportWidth: document.documentElement.clientWidth,
      devicePixelRatio: window.devicePixelRatio || 1,
      rect: rect,
      bgColor: bgColor
    });
  } 
  else if (request.action === "SCROLL_PAGE") {
    if (scrollNode === window) {
        window.scrollTo(0, request.y);
    } else {
        scrollNode.scrollTo(0, request.y);
    }
    
    setTimeout(() => {
      let actualY = (scrollNode === window) ? window.scrollY : scrollNode.scrollTop;
      sendResponse({ actualY: actualY }); 
    }, 500);
    
    return true; 
  } 
  else if (request.action === "CLEANUP_PAGE") {
    document.body.style.overflow = "";
    if (scrollNode !== window) {
        scrollNode.style.overflow = ""; 
    }
    sendResponse({ success: true });
  }
});