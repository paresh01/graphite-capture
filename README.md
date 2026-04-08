# 📷 Graphite Capture

A high-fidelity, privacy-first screen capture and annotation tool designed for modern professionals. 

Unlike standard screenshot tools that break or repeat UI elements on modern web apps, Graphite uses a smart-cropping bounding box engine to perfectly capture long, scrolling Single Page Applications (SPAs), dashboards, and complex layouts without artifacts.

## ✨ Features

* **Intelligent SPA Stitching:** Accurately calculates internal scrolling containers to capture apps like Linear, Gemini, and ChatGPT flawlessly.
* **Premium Editor Workshop:** A sleek, dark-mode canvas built with Fabric.js to review and markup your captures.
* **Professional Annotation:** Add text, arrows, highlight rectangles, and use a click-to-delete eraser.
* **High-Resolution Export:** Download your marked-up screens in crisp, retina-ready PNG or JPEG formats.
* **100% Local:** All processing happens directly on your machine. Zero data is sent to external servers.

## 🚀 Installation (Developer Mode)

To use Graphite Capture locally before it is available on the Chrome Web Store:

1. Clone or download this repository to your local machine.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Toggle on **Developer mode** in the top right corner.
4. Click the **Load unpacked** button in the top left.
5. Select the `Graphite Capture` folder.
6. Pin the extension to your toolbar and click to capture!

## 🛠️ Tech Stack

* **Core:** Vanilla JavaScript (ES6+), HTML5, CSS3
* **Canvas Manipulation:** [Fabric.js](http://fabricjs.com/) (Localized for Manifest V3 compliance)
* **Architecture:** Chrome Manifest V3 (Service Workers, Content Scripts)

## 🤝 Contributing

Contributions are welcome. If you find a bug or have a feature request regarding the cropping engine or editor workshop, please open an issue or submit a pull request.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
