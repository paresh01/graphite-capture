let fabricCanvas;
let currentMode = 'select';
let currentColor = '#ff0000';
let currentWidth = 5;

document.addEventListener('DOMContentLoaded', () => {
  initializeCanvas();
  setupToolbarListeners();
  setupExportListeners();
});

// ===========================
// CANVAS INITIALIZATION & SPA CROPPING
// ===========================
function initializeCanvas() {
  chrome.storage.local.get("captureData", (data) => {
    if (!data.captureData) {
        alert("No image data found. Please try capturing again.");
        return;
    }
    
    const { parts, dimensions } = data.captureData;
    const dpr = dimensions.devicePixelRatio || 1;
    const rect = dimensions.rect; 

    // Calculate dynamic canvas height to accommodate the SPA scrolling frame
    const logicalHeight = Math.max(dimensions.viewportHeight, rect.y + dimensions.totalHeight);
    const physicalWidth = dimensions.viewportWidth * dpr;
    const physicalHeight = logicalHeight * dpr;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = physicalWidth;
    tempCanvas.height = physicalHeight;
    const tempCtx = tempCanvas.getContext('2d');

    // Lay down the base background color
    tempCtx.fillStyle = dimensions.bgColor;
    tempCtx.fillRect(0, 0, physicalWidth, physicalHeight);

    let imagesLoaded = 0;
    
    parts.forEach((part, index) => {
      const img = new Image();
      img.onload = () => {
        
        // --- THE GRAPHITE CROPPING ENGINE ---
        if (index === 0) {
            // Slice 0: Draw the entire visible screen to establish the UI frame (sidebars, navs)
            tempCtx.drawImage(img, 0, 0, img.width, img.height);
        } else {
            // Subsequent Slices: Crop ONLY the inner scrolling container area
            // 1. Where to cut from the raw screenshot (Source)
            const sx = rect.x * dpr;
            const sy = rect.y * dpr;
            const sWidth = rect.width * dpr;
            const sHeight = rect.height * dpr;

            // 2. Where to paste it on our master canvas (Destination)
            const dx = rect.x * dpr;
            const dy = (rect.y + part.y) * dpr; // Shift down by the scroll amount
            const dWidth = rect.width * dpr;
            const dHeight = rect.height * dpr;

            tempCtx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
        }

        imagesLoaded++;

        if (imagesLoaded === parts.length) {
          initFabric(tempCanvas, dimensions, logicalHeight);
          
          const placeholder = document.getElementById('graphitePlaceholder');
          if (placeholder) {
            placeholder.style.opacity = '0';
            setTimeout(() => placeholder.remove(), 300); 
          }
        }
      };
      img.onerror = () => console.error("Project Graphite: Slice failed to load.");
      img.src = part.dataUrl;
    });
  });
}

function initFabric(stitchedCanvas, dimensions, logicalHeight) {
  const dpr = dimensions.devicePixelRatio || 1;

  fabricCanvas = new fabric.Canvas('editorCanvas', {
    width: dimensions.viewportWidth,
    height: logicalHeight, 
    selection: true 
  });

  const bgImg = new fabric.Image(stitchedCanvas);
  
  fabricCanvas.setBackgroundImage(bgImg, fabricCanvas.renderAll.bind(fabricCanvas), {
    scaleX: 1 / dpr,
    scaleY: 1 / dpr
  });
  
  document.getElementById('canvasWrapper').style.visibility = 'visible';

  fabricCanvas.freeDrawingBrush.color = currentColor;
  fabricCanvas.freeDrawingBrush.width = currentWidth;

  fabricCanvas.on('mouse:down', (options) => {
    if (currentMode === 'eraser' && options.target) {
        fabricCanvas.remove(options.target);
        return;
    }
    if (options.target || currentMode === 'select' || currentMode === 'draw' || currentMode === 'eraser') return;
    
    const pointer = fabricCanvas.getPointer(options.e);
    addShapeOnCanvas(pointer.x, pointer.y);
  });
}

// ===========================
// TOOLBAR, UNDO & FORMATTING LOGIC
// ===========================
function setupToolbarListeners() {
  const modes = ['select', 'draw', 'rect', 'arrow', 'text', 'eraser'];
  
  modes.forEach(mode => {
    document.getElementById(`${mode}Btn`).addEventListener('click', (e) => {
      setActiveTool(mode, e.currentTarget);
    });
  });

  document.getElementById('undoBtn').addEventListener('click', () => {
    const objects = fabricCanvas.getObjects();
    if (objects.length > 0) {
        fabricCanvas.remove(objects[objects.length - 1]);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (fabricCanvas.getActiveObject()?.isEditing) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
        const activeObjects = fabricCanvas.getActiveObjects();
        if (activeObjects.length) {
            activeObjects.forEach(obj => fabricCanvas.remove(obj));
            fabricCanvas.discardActiveObject();
            fabricCanvas.requestRenderAll();
        }
    }
  });

  document.getElementById('colorPicker').addEventListener('input', (e) => {
    currentColor = e.target.value;
    fabricCanvas.freeDrawingBrush.color = currentColor;
    updateSelectedObjectStyle('stroke', currentColor);
    updateSelectedObjectStyle('fill', currentColor); 
  });

  document.getElementById('widthSlider').addEventListener('input', (e) => {
    currentWidth = parseInt(e.target.value, 10);
    fabricCanvas.freeDrawingBrush.width = currentWidth;
    updateSelectedObjectStyle('strokeWidth', currentWidth);
  });
}

function setActiveTool(mode, btnElement) {
  currentMode = mode;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
  btnElement.classList.add('active');
  fabricCanvas.isDrawingMode = (mode === 'draw');
  fabricCanvas.selection = (mode === 'select' || mode === 'eraser');
  if (mode !== 'select') {
    fabricCanvas.discardActiveObject();
    fabricCanvas.requestRenderAll();
  }
}

function updateSelectedObjectStyle(property, value) {
  const activeObj = fabricCanvas.getActiveObject();
  if (activeObj) {
    if (activeObj.type === 'i-text' && property === 'stroke') {
         activeObj.set('fill', value); 
    } else {
         activeObj.set(property, value);
    }
    fabricCanvas.renderAll();
  }
}

function addShapeOnCanvas(x, y) {
    let shape;
    const commonStyle = { left: x, top: y, stroke: currentColor, strokeWidth: currentWidth, fill: 'transparent', originX: 'center', originY: 'center' };

    switch (currentMode) {
        case 'rect':
            shape = new fabric.Rect({ ...commonStyle, width: 150, height: 100 });
            break;
        case 'arrow':
            const arrowPath = "M 0 0 L 100 0 M 85 -10 L 100 0 L 85 10";
            shape = new fabric.Path(arrowPath, { ...commonStyle, fill: 'transparent', strokeJoin: 'round', strokeCap: 'round' });
            break;
        case 'text':
            shape = new fabric.IText('Type layered feedback...', { left: x, top: y, fill: currentColor, fontSize: 28, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif' });
            break;
    }

    if (shape) {
        fabricCanvas.add(shape);
        fabricCanvas.setActiveObject(shape);
        setActiveTool('select', document.getElementById('selectBtn'));
    }
}

// ===========================
// HIGH-FIDELITY EXPORT LOGIC
// ===========================
function setupExportListeners() {
  document.getElementById('dlPng').addEventListener('click', () => downloadImage('png'));
  document.getElementById('dlJpeg').addEventListener('click', () => downloadImage('jpeg'));
  document.getElementById('dlPdf').addEventListener('click', downloadPdf);
}

function downloadImage(format) {
  fabricCanvas.discardActiveObject();
  fabricCanvas.requestRenderAll();
  const dpr = window.devicePixelRatio || 1;
  const dataUrl = fabricCanvas.toDataURL({ format: format, quality: 0.9, multiplier: dpr });
  triggerDownload(dataUrl, `screenshot-edited.${format}`);
}

function downloadPdf() {
    fabricCanvas.discardActiveObject();
    fabricCanvas.requestRenderAll();
    
    let jsPDF;
    if (window.jspdf && window.jspdf.jsPDF) {
        jsPDF = window.jspdf.jsPDF;
    } else if (window.jsPDF) {
        jsPDF = window.jsPDF;
    }
    
    if (!jsPDF) {
        alert("The high-fidelity PDF processor could not load. Please check your jspdf.umd.min.js file.");
        return;
    }

    const dpr = window.devicePixelRatio || 1;
    const imgData = fabricCanvas.toDataURL({ format: 'jpeg', quality: 0.7, multiplier: dpr });
    const pdfWidth = fabricCanvas.width;
    const pdfHeight = fabricCanvas.height;

    try {
        const pdf = new jsPDF('p', 'px', [pdfWidth, pdfHeight]);
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        pdf.save("screenshot-edited.pdf");
    } catch (error) {
        console.error("PDF Generation Error:", error);
        alert("This page is too massive to generate as a single PDF page. Please use the high-fidelity PNG or JPEG export instead.");
    }
}

function triggerDownload(url, filename) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
}