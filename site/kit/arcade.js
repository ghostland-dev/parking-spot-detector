/*
 * Arcade kit: shared top bar, XP, levels, badges and toasts for the ghostland-dev demos.
 * Every demo lives on ghostland-dev.github.io, so progress is shared between them through localStorage.
 * Everything still works when storage is blocked; progress just isn't remembered.
 *
 * Usage: <script src="kit/arcade.js"></script>
 *        Arcade.init({ project: "parking", title: "Parking Spot Detector", accent: "#2563eb" });
 *        Arcade.xp(20, "First scan"); Arcade.badge("park-first");
 *        Icons: Arcade.icon("car") returns an inline SVG; <i data-i="car"></i> anywhere in the page is filled in automatically.
 */
(function () {
  "use strict";
  var KEY = "ghostland.arcade.v1";
  var HOME = "https://ghostland-dev.github.io/opencv-projects/";
  var AUTHOR = {
    name: "Ismail Mouyahada", role: "Software engineer · DevOps",
    links: [
      { i: "linkedin", t: "LinkedIn", url: "https://www.linkedin.com/in/ismail-mouyahada" },
      { i: "github", t: "GitHub", url: "https://github.com/ghostland-dev" },
      { i: "globe", t: "ismail-mouyahada.com", url: "https://www.ismail-mouyahada.com" }
    ]
  };

  // Icons: Lucide v0.460.0 (ISC license, https://lucide.dev)
  var ICONS = {
    "timer": "<line x1=\"10\" x2=\"14\" y1=\"2\" y2=\"2\"/><line x1=\"12\" x2=\"15\" y1=\"14\" y2=\"11\"/><circle cx=\"12\" cy=\"14\" r=\"8\"/>",
    "hourglass": "<path d=\"M5 22h14\"/><path d=\"M5 2h14\"/><path d=\"M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22\"/><path d=\"M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2\"/>",
    "award": "<path d=\"m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526\"/><circle cx=\"12\" cy=\"8\" r=\"6\"/>",
    "square-parking": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M9 17V7h4a3 3 0 0 1 0 6H9\"/>",
    "scan-text": "<path d=\"M3 7V5a2 2 0 0 1 2-2h2\"/><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"/><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"/><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"/><path d=\"M7 8h8\"/><path d=\"M7 12h10\"/><path d=\"M7 16h6\"/>",
    "pickaxe": "<path d=\"M14.531 12.469 6.619 20.38a1 1 0 1 1-3-3l7.912-7.912\"/><path d=\"M15.686 4.314A12.5 12.5 0 0 0 5.461 2.958 1 1 0 0 0 5.58 4.71a22 22 0 0 1 6.318 3.393\"/><path d=\"M17.7 3.7a1 1 0 0 0-1.4 0l-4.6 4.6a1 1 0 0 0 0 1.4l2.6 2.6a1 1 0 0 0 1.4 0l4.6-4.6a1 1 0 0 0 0-1.4z\"/><path d=\"M19.686 8.314a12.501 12.501 0 0 1 1.356 10.225 1 1 0 0 1-1.751-.119 22 22 0 0 0-3.393-6.319\"/>",
    "brain": "<path d=\"M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z\"/><path d=\"M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z\"/><path d=\"M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4\"/><path d=\"M17.599 6.5a3 3 0 0 0 .399-1.375\"/><path d=\"M6.003 5.125A3 3 0 0 0 6.401 6.5\"/><path d=\"M3.477 10.896a4 4 0 0 1 .585-.396\"/><path d=\"M19.938 10.5a4 4 0 0 1 .585.396\"/><path d=\"M6 18a4 4 0 0 1-1.967-.516\"/><path d=\"M19.967 17.484A4 4 0 0 1 18 18\"/>",
    "video": "<path d=\"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5\"/><rect x=\"2\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\"/>",
    "scan-eye": "<path d=\"M3 7V5a2 2 0 0 1 2-2h2\"/><path d=\"M17 3h2a2 2 0 0 1 2 2v2\"/><path d=\"M21 17v2a2 2 0 0 1-2 2h-2\"/><path d=\"M7 21H5a2 2 0 0 1-2-2v-2\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><path d=\"M18.944 12.33a1 1 0 0 0 0-.66 7.5 7.5 0 0 0-13.888 0 1 1 0 0 0 0 .66 7.5 7.5 0 0 0 13.888 0\"/>",
    "footprints": "<path d=\"M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z\"/><path d=\"M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z\"/><path d=\"M16 17h4\"/><path d=\"M4 13h4\"/>",
    "compass": "<path d=\"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z\"/><circle cx=\"12\" cy=\"12\" r=\"10\"/>",
    "trophy": "<path d=\"M6 9H4.5a2.5 2.5 0 0 1 0-5H6\"/><path d=\"M18 9h1.5a2.5 2.5 0 0 0 0-5H18\"/><path d=\"M4 22h16\"/><path d=\"M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22\"/><path d=\"M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22\"/><path d=\"M18 2H6v7a6 6 0 0 0 12 0V2Z\"/>",
    "car": "<path d=\"M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2\"/><circle cx=\"7\" cy=\"17\" r=\"2\"/><path d=\"M9 17h6\"/><circle cx=\"17\" cy=\"17\" r=\"2\"/>",
    "eye": "<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
    "flame": "<path d=\"M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z\"/>",
    "pencil-ruler": "<path d=\"M13 7 8.7 2.7a2.41 2.41 0 0 0-3.4 0L2.7 5.3a2.41 2.41 0 0 0 0 3.4L7 13\"/><path d=\"m8 6 2-2\"/><path d=\"m18 16 2-2\"/><path d=\"m17 11 4.3 4.3c.94.94.94 2.46 0 3.4l-2.6 2.6c-.94.94-2.46.94-3.4 0L11 17\"/><path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/><path d=\"m15 5 4 4\"/>",
    "satellite": "<path d=\"M13 7 9 3 5 7l4 4\"/><path d=\"m17 11 4 4-4 4-4-4\"/><path d=\"m8 12 4 4 6-6-4-4Z\"/><path d=\"m16 8 3-3\"/><path d=\"M9 21a6 6 0 0 0-6-6\"/>",
    "shield-check": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/><path d=\"m9 12 2 2 4-4\"/>",
    "search-check": "<path d=\"m8 11 2 2 4-4\"/><circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>",
    "zap": "<path d=\"M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z\"/>",
    "camera": "<path d=\"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z\"/><circle cx=\"12\" cy=\"13\" r=\"3\"/>",
    "mountain": "<path d=\"m8 3 4 8 5-5 5 15H2L8 3z\"/>",
    "box": "<path d=\"M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z\"/><path d=\"m3.3 7 8.7 5 8.7-5\"/><path d=\"M12 22V12\"/>",
    "drill": "<path d=\"M10 18a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H5a3 3 0 0 1-3-3 1 1 0 0 1 1-1z\"/><path d=\"M13 10H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1l-.81 3.242a1 1 0 0 1-.97.758H8\"/><path d=\"M14 4h3a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-3\"/><path d=\"M18 6h4\"/><path d=\"m5 10-2 8\"/><path d=\"m7 18 2-8\"/>",
    "medal": "<path d=\"M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15\"/><path d=\"M11 12 5.12 2.2\"/><path d=\"m13 12 5.88-9.8\"/><path d=\"M8 7h8\"/><circle cx=\"12\" cy=\"17\" r=\"5\"/><path d=\"M12 18v-2h-.5\"/>",
    "sparkles": "<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"/><path d=\"M20 3v4\"/><path d=\"M22 5h-4\"/><path d=\"M4 17v2\"/><path d=\"M5 18H3\"/>",
    "layers": "<path d=\"m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z\"/><path d=\"m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65\"/><path d=\"m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65\"/>",
    "wand-sparkles": "<path d=\"m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72\"/><path d=\"m14 7 3 3\"/><path d=\"M5 6v4\"/><path d=\"M19 14v4\"/><path d=\"M10 2v2\"/><path d=\"M7 8H3\"/><path d=\"M21 16h-4\"/><path d=\"M11 3H9\"/>",
    "clapperboard": "<path d=\"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z\"/><path d=\"m6.2 5.3 3.1 3.9\"/><path d=\"m12.4 3.4 3.1 4\"/><path d=\"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z\"/>",
    "monitor-down": "<path d=\"M12 13V7\"/><path d=\"m15 10-3 3-3-3\"/><rect width=\"20\" height=\"14\" x=\"2\" y=\"3\" rx=\"2\"/><path d=\"M12 17v4\"/><path d=\"M8 21h8\"/>",
    "trending-up": "<polyline points=\"22 7 13.5 15.5 8.5 10.5 2 17\"/><polyline points=\"16 7 22 7 22 13\"/>",
    "lightbulb": "<path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\"/><path d=\"M9 18h6\"/><path d=\"M10 22h4\"/>",
    "x": "<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>",
    "check": "<path d=\"M20 6 9 17l-5-5\"/>",
    "arrow-left": "<path d=\"m12 19-7-7 7-7\"/><path d=\"M19 12H5\"/>",
    "external-link": "<path d=\"M15 3h6v6\"/><path d=\"M10 14 21 3\"/><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"/>",
    "play": "<polygon points=\"6 3 20 12 6 21 6 3\"/>",
    "download": "<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><polyline points=\"7 10 12 15 17 10\"/><line x1=\"12\" x2=\"12\" y1=\"15\" y2=\"3\"/>",
    "refresh-cw": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M8 16H3v5\"/>",
    "lock": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>",
    "image-up": "<path d=\"M10.3 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10l-3.1-3.1a2 2 0 0 0-2.814.014L6 21\"/><path d=\"m14 19.5 3-3 3 3\"/><path d=\"M17 22v-5.5\"/><circle cx=\"9\" cy=\"9\" r=\"2\"/>",
    "sliders-horizontal": "<line x1=\"21\" x2=\"14\" y1=\"4\" y2=\"4\"/><line x1=\"10\" x2=\"3\" y1=\"4\" y2=\"4\"/><line x1=\"21\" x2=\"12\" y1=\"12\" y2=\"12\"/><line x1=\"8\" x2=\"3\" y1=\"12\" y2=\"12\"/><line x1=\"21\" x2=\"16\" y1=\"20\" y2=\"20\"/><line x1=\"12\" x2=\"3\" y1=\"20\" y2=\"20\"/><line x1=\"14\" x2=\"14\" y1=\"2\" y2=\"6\"/><line x1=\"8\" x2=\"8\" y1=\"10\" y2=\"14\"/><line x1=\"16\" x2=\"16\" y1=\"18\" y2=\"22\"/>",
    "target": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>",
    "chart-column": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>",
    "pencil": "<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/><path d=\"m15 5 4 4\"/>",
    "grid-3x3": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M3 9h18\"/><path d=\"M3 15h18\"/><path d=\"M9 3v18\"/><path d=\"M15 3v18\"/>",
    "gamepad-2": "<line x1=\"6\" x2=\"10\" y1=\"11\" y2=\"11\"/><line x1=\"8\" x2=\"8\" y1=\"9\" y2=\"13\"/><line x1=\"15\" x2=\"15.01\" y1=\"12\" y2=\"12\"/><line x1=\"18\" x2=\"18.01\" y1=\"10\" y2=\"10\"/><path d=\"M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z\"/>",
    "thumbs-up": "<path d=\"M7 10v12\"/><path d=\"M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z\"/>",
    "eye-off": "<path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49\"/><path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\"/><path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\"/><path d=\"m2 2 20 20\"/>",
    "monitor": "<rect width=\"20\" height=\"14\" x=\"2\" y=\"3\" rx=\"2\"/><line x1=\"8\" x2=\"16\" y1=\"21\" y2=\"21\"/><line x1=\"12\" x2=\"12\" y1=\"17\" y2=\"21\"/>",
    "mail": "<rect width=\"20\" height=\"16\" x=\"2\" y=\"4\" rx=\"2\"/><path d=\"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7\"/>",
    "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\"/><path d=\"M2 12h20\"/>",
    "phone": "<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z\"/>",
    "hash": "<line x1=\"4\" x2=\"20\" y1=\"9\" y2=\"9\"/><line x1=\"4\" x2=\"20\" y1=\"15\" y2=\"15\"/><line x1=\"10\" x2=\"8\" y1=\"3\" y2=\"21\"/><line x1=\"16\" x2=\"14\" y1=\"3\" y2=\"21\"/>",
    "house": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"/><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/>",
    "key-round": "<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\"/><circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/>",
    "landmark": "<line x1=\"3\" x2=\"21\" y1=\"22\" y2=\"22\"/><line x1=\"6\" x2=\"6\" y1=\"18\" y2=\"11\"/><line x1=\"10\" x2=\"10\" y1=\"18\" y2=\"11\"/><line x1=\"14\" x2=\"14\" y1=\"18\" y2=\"11\"/><line x1=\"18\" x2=\"18\" y1=\"18\" y2=\"11\"/><polygon points=\"12 2 20 7 4 7\"/>",
    "credit-card": "<rect width=\"20\" height=\"14\" x=\"2\" y=\"5\" rx=\"2\"/><line x1=\"2\" x2=\"22\" y1=\"10\" y2=\"10\"/>",
    "fingerprint": "<path d=\"M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4\"/><path d=\"M14 13.12c0 2.38 0 6.38-1 8.88\"/><path d=\"M17.29 21.02c.12-.6.43-2.3.5-3.02\"/><path d=\"M2 12a10 10 0 0 1 18-6\"/><path d=\"M2 16h.01\"/><path d=\"M21.8 16c.2-2 .131-5.354 0-6\"/><path d=\"M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2\"/><path d=\"M8.65 22c.21-.66.45-1.32.57-2\"/><path d=\"M9 6.8a6 6 0 0 1 9 5.2v2\"/>",
    "link": "<path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"/><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"/>",
    "cake": "<path d=\"M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8\"/><path d=\"M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1\"/><path d=\"M2 21h20\"/><path d=\"M7 8v3\"/><path d=\"M12 8v3\"/><path d=\"M17 8v3\"/><path d=\"M7 4h.01\"/><path d=\"M12 4h.01\"/><path d=\"M17 4h.01\"/>",
    "type": "<polyline points=\"4 7 4 4 20 4 20 7\"/><line x1=\"9\" x2=\"15\" y1=\"20\" y2=\"20\"/><line x1=\"12\" x2=\"12\" y1=\"4\" y2=\"20\"/>",
    "droplet": "<path d=\"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z\"/>",
    "grid-2x2": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M3 12h18\"/><path d=\"M12 3v18\"/>",
    "square": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/>",
    "swords": "<polyline points=\"14.5 17.5 3 6 3 3 6 3 17.5 14.5\"/><line x1=\"13\" x2=\"19\" y1=\"19\" y2=\"13\"/><line x1=\"16\" x2=\"20\" y1=\"16\" y2=\"20\"/><line x1=\"19\" x2=\"21\" y1=\"21\" y2=\"19\"/><polyline points=\"14.5 6.5 18 3 21 3 21 6 17.5 9.5\"/><line x1=\"5\" x2=\"9\" y1=\"14\" y2=\"18\"/><line x1=\"7\" x2=\"4\" y1=\"17\" y2=\"20\"/><line x1=\"3\" x2=\"5\" y1=\"19\" y2=\"21\"/>",
    "sun-moon": "<path d=\"M12 8a2.83 2.83 0 0 0 4 4 4 4 0 1 1-4-4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.9 4.9 1.4 1.4\"/><path d=\"m17.7 17.7 1.4 1.4\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.3 17.7-1.4 1.4\"/><path d=\"m19.1 4.9-1.4 1.4\"/>",
    "flask-conical": "<path d=\"M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2\"/><path d=\"M8.5 2h7\"/><path d=\"M7 16h10\"/>",
    "dices": "<rect width=\"12\" height=\"12\" x=\"2\" y=\"10\" rx=\"2\" ry=\"2\"/><path d=\"m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6\"/><path d=\"M6 18h.01\"/><path d=\"M10 14h.01\"/><path d=\"M15 6h.01\"/><path d=\"M18 9h.01\"/>",
    "palette": "<circle cx=\"13.5\" cy=\"6.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"17.5\" cy=\"10.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"8.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\"/><circle cx=\"6.5\" cy=\"12.5\" r=\".5\" fill=\"currentColor\"/><path d=\"M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z\"/>",
    "pen-line": "<path d=\"M12 20h9\"/><path d=\"M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z\"/>",
    "music": "<path d=\"M9 18V5l12-2v13\"/><circle cx=\"6\" cy=\"18\" r=\"3\"/><circle cx=\"18\" cy=\"16\" r=\"3\"/>",
    "microscope": "<path d=\"M6 18h8\"/><path d=\"M3 22h18\"/><path d=\"M14 22a7 7 0 1 0 0-14h-1\"/><path d=\"M9 14h2\"/><path d=\"M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z\"/><path d=\"M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3\"/>",
    "star": "<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\"/>",
    "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"/><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"/>",
    "rocket": "<path d=\"M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z\"/><path d=\"m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z\"/><path d=\"M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0\"/><path d=\"M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5\"/>",
    "triangle-alert": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/>",
    "server-off": "<path d=\"M7 2h13a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-5\"/><path d=\"M10 10 2.5 2.5C2 2 2 2.5 2 5v3a2 2 0 0 0 2 2h6z\"/><path d=\"M22 17v-1a2 2 0 0 0-2-2h-1\"/><path d=\"M4 14a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h16.5l1-.5.5.5-8-8H4z\"/><path d=\"M6 18h.01\"/><path d=\"m2 2 20 20\"/>",
    "mic": "<path d=\"M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z\"/><path d=\"M19 10v2a7 7 0 0 1-14 0v-2\"/><line x1=\"12\" x2=\"12\" y1=\"19\" y2=\"22\"/>",
    "film": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M7 3v18\"/><path d=\"M3 7.5h4\"/><path d=\"M3 12h18\"/><path d=\"M3 16.5h4\"/><path d=\"M17 3v18\"/><path d=\"M17 7.5h4\"/><path d=\"M17 16.5h4\"/>",
    "circle": "<circle cx=\"12\" cy=\"12\" r=\"10\"/>",
    "save": "<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\"/><path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\"/><path d=\"M7 3v4a1 1 0 0 0 1 1h7\"/>",
    "smartphone": "<rect width=\"14\" height=\"20\" x=\"5\" y=\"2\" rx=\"2\" ry=\"2\"/><path d=\"M12 18h.01\"/>",
    "laptop": "<path d=\"M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16\"/>",
    "terminal": "<polyline points=\"4 17 10 11 4 5\"/><line x1=\"12\" x2=\"20\" y1=\"19\" y2=\"19\"/>",
    "telescope": "<path d=\"m10.065 12.493-6.18 1.318a.934.934 0 0 1-1.108-.702l-.537-2.15a1.07 1.07 0 0 1 .691-1.265l13.504-4.44\"/><path d=\"m13.56 11.747 4.332-.924\"/><path d=\"m16 21-3.105-6.21\"/><path d=\"M16.485 5.94a2 2 0 0 1 1.455-2.425l1.09-.272a1 1 0 0 1 1.212.727l1.515 6.06a1 1 0 0 1-.727 1.213l-1.09.272a2 2 0 0 1-2.425-1.455z\"/><path d=\"m6.158 8.633 1.114 4.456\"/><path d=\"m8 21 3.105-6.21\"/><circle cx=\"12\" cy=\"13\" r=\"2\"/>",
    "rectangle-vertical": "<rect width=\"12\" height=\"20\" x=\"6\" y=\"2\" rx=\"2\"/>",
    "circle-check": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>",
    "circle-x": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m15 9-6 6\"/><path d=\"m9 9 6 6\"/>",
    "code": "<polyline points=\"16 18 22 12 16 6\"/><polyline points=\"8 6 2 12 8 18\"/>",
    "linkedin": "<path d=\"M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z\"/><rect width=\"4\" height=\"12\" x=\"2\" y=\"9\"/><circle cx=\"4\" cy=\"4\" r=\"2\"/>",
    "github": "<path d=\"M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4\"/><path d=\"M9 18c-4.51 2-5-2-7-2\"/>",
    "crosshair": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><line x1=\"22\" x2=\"18\" y1=\"12\" y2=\"12\"/><line x1=\"6\" x2=\"2\" y1=\"12\" y2=\"12\"/><line x1=\"12\" x2=\"12\" y1=\"6\" y2=\"2\"/><line x1=\"12\" x2=\"12\" y1=\"22\" y2=\"18\"/>",
    "badge-check": "<path d=\"M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z\"/><path d=\"m9 12 2 2 4-4\"/>",
    "folder-open": "<path d=\"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2\"/>",
    "map": "<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"/><path d=\"M15 5.764v15\"/><path d=\"M9 3.236v15\"/>",
    "file-text": "<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/><path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/><path d=\"M10 9H8\"/><path d=\"M16 13H8\"/><path d=\"M16 17H8\"/>",
    "cpu": "<rect width=\"16\" height=\"16\" x=\"4\" y=\"4\" rx=\"2\"/><rect width=\"6\" height=\"6\" x=\"9\" y=\"9\" rx=\"1\"/><path d=\"M15 2v2\"/><path d=\"M15 20v2\"/><path d=\"M2 15h2\"/><path d=\"M2 9h2\"/><path d=\"M20 15h2\"/><path d=\"M20 9h2\"/><path d=\"M9 2v2\"/><path d=\"M9 20v2\"/>",
    "shield": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"/>",
    "search": "<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>",
    "user": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/>"
  };

  function icon(name, cls) {
    var body = ICONS[name] || ICONS.sparkles;
    return '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
  }
  // Fill every <i data-i="name"></i> with its icon, now and whenever the page adds more.
  function hydrate(root) {
    if (!root || !root.querySelectorAll) return;
    var list = root.matches && root.matches("i[data-i]") ? [root] : root.querySelectorAll("i[data-i]:not([data-done])");
    Array.prototype.forEach.call(list, function (n) { if (n.dataset.done) return; n.dataset.done = 1; n.innerHTML = icon(n.dataset.i); n.classList.add("i"); });
  }

  var PROJECTS = {
    parking: { name: "Parking Spot Detector", icon: "square-parking", url: "https://ghostland-dev.github.io/parking-spot-detector/" },
    blur: { name: "Stream Text Blur", icon: "scan-text", url: "https://ghostland-dev.github.io/stream-text-blur/" },
    geo: { name: "Geo Exploration AI", icon: "pickaxe", url: "https://ghostland-dev.github.io/geo-exploration-ai/" },
    creative: { name: "Creative AI Engine", icon: "brain", url: "https://ghostland-dev.github.io/creative-ai-engine/" },
    recorder: { name: "Screen Recorder", icon: "video", url: "https://ghostland-dev.github.io/pyqt-screen-recorder/" }
  };

  var BADGES = {
    "first-steps": { p: "all", i: "footprints", t: "First steps", d: "Open your first demo" },
    "explorer": { p: "all", i: "compass", t: "Explorer", d: "Try 3 different demos" },
    "completionist": { p: "all", i: "trophy", t: "Completionist", d: "Try all 5 demos" },
    "park-first": { p: "parking", i: "car", t: "First scan", d: "Analyse a car park" },
    "park-eagle": { p: "parking", i: "crosshair", t: "Eagle eye", d: "Guess the exact number of free spots" },
    "park-streak": { p: "parking", i: "flame", t: "Hot streak", d: "3 close guesses in a row" },
    "park-architect": { p: "parking", i: "pencil-ruler", t: "Lot architect", d: "Draw or fix spots by hand" },
    "park-birdseye": { p: "parking", i: "satellite", t: "Bird's-eye view", d: "Scan an aerial photo" },
    "blur-first": { p: "blur", i: "shield-check", t: "Privacy shield", d: "Blur your first frame" },
    "blur-hunter": { p: "blur", i: "search-check", t: "Leak hunter", d: "Find every leak in a challenge" },
    "blur-speed": { p: "blur", i: "zap", t: "Speed runner", d: "Win a challenge in under 20 s" },
    "blur-own": { p: "blur", i: "camera", t: "Own footage", d: "Protect one of your own screenshots" },
    "geo-first": { p: "geo", i: "mountain", t: "Field geologist", d: "Run your first analysis" },
    "geo-3d": { p: "geo", i: "box", t: "Subsurface modeler", d: "Build a 3D model" },
    "geo-drill": { p: "geo", i: "drill", t: "Driller", d: "Optimise a drilling plan" },
    "geo-mission": { p: "geo", i: "medal", t: "Chief geologist", d: "Complete the whole mission" },
    "cre-first": { p: "creative", i: "sparkles", t: "Spark", d: "Generate your first idea" },
    "cre-polymath": { p: "creative", i: "layers", t: "Polymath", d: "Use all 5 generators" },
    "cre-muse": { p: "creative", i: "wand-sparkles", t: "Muse", d: "Generate 10 times" },
    "rec-first": { p: "recorder", i: "clapperboard", t: "Director", d: "Record a clip in your browser" },
    "rec-desktop": { p: "recorder", i: "monitor-down", t: "Desktop ready", d: "Download the desktop app" }
  };

  // XP needed to reach each level.
  var LEVELS = [0, 60, 150, 300, 500, 800, 1200, 1800, 2600];
  var TITLES = ["Rookie", "Apprentice", "Explorer", "Analyst", "Engineer", "Expert", "Master", "Grandmaster", "Legend"];

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === "object") return fill(s); } catch (e) {}
    return fill({});
  }
  function fill(s) { s.xp = s.xp || 0; s.badges = s.badges || {}; s.tried = s.tried || {}; s.stats = s.stats || {}; return s; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();

  function levelOf(xp) {
    var i = 0; while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1]) i++;
    var next = LEVELS[i + 1];
    return { n: i + 1, title: TITLES[i], from: LEVELS[i], to: next, pct: next ? (xp - LEVELS[i]) / (next - LEVELS[i]) : 1 };
  }

  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CSS = [
    ".ar-bar{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:12px;padding:10px 16px;",
    "background:color-mix(in srgb,var(--ar-bg) 82%,transparent);backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);",
    "border-bottom:1px solid var(--ar-line);font:500 14px/1.2 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--ar-text)}",
    ".ar-bar a{color:inherit;text-decoration:none}",
    ".ar-home{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:8px;color:var(--ar-muted)!important}",
    ".ar-home:hover{background:var(--ar-hover);color:var(--ar-text)!important}",
    ".ar-title{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
    ".ar-sp{flex:1}",
    ".ar-pill{display:inline-flex;align-items:center;gap:10px;padding:5px 12px 5px 5px;border-radius:999px;border:1px solid var(--ar-line);",
    "background:var(--ar-panel);cursor:pointer;color:var(--ar-text);font:inherit}",
    ".ar-pill:hover{border-color:var(--ar-accent)}",
    ".ar-pill:focus-visible,.ar-home:focus-visible,.ar-x:focus-visible{outline:2px solid var(--ar-accent);outline-offset:2px}",
    ".ar-ring{--p:0;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:750;",
    "background:conic-gradient(var(--ar-accent) calc(var(--p)*1turn),var(--ar-line) 0)}",
    ".ar-ring span{width:24px;height:24px;border-radius:50%;background:var(--ar-panel);display:grid;place-items:center}",
    ".ar-xp{font-variant-numeric:tabular-nums;white-space:nowrap}.ar-xp small{color:var(--ar-muted);font-weight:500}",
    ".ar-pop{animation:ar-pop .5s ease}@keyframes ar-pop{40%{transform:scale(1.12)}}",
    ".ar-toasts{position:fixed;right:16px;bottom:16px;z-index:100;display:flex;flex-direction:column;gap:10px;max-width:min(360px,calc(100vw - 32px))}",
    ".ar-toast{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:12px;background:var(--ar-panel);color:var(--ar-text);",
    "border:1px solid var(--ar-line);box-shadow:0 10px 30px rgba(0,0,0,.18);font:14px/1.35 Inter,system-ui,sans-serif;animation:ar-in .35s cubic-bezier(.2,.9,.3,1.3)}",
    ".ar-toast.badge{border-color:var(--ar-accent)}",
    ".ar-toast b{display:block}.ar-toast small{color:var(--ar-muted)}",
    ".ar-toast.out{opacity:0;transform:translateY(8px);transition:.3s}",
    "@keyframes ar-in{from{opacity:0;transform:translateY(16px) scale(.96)}}",
    ".ar-dlg{border:1px solid var(--ar-line);border-radius:16px;padding:0;width:min(560px,calc(100vw - 32px));max-height:min(80vh,720px);",
    "background:var(--ar-panel);color:var(--ar-text);font:14px/1.45 Inter,system-ui,sans-serif}",
    ".ar-dlg::backdrop{background:rgba(10,12,16,.55);backdrop-filter:blur(3px)}",
    ".ar-dh{display:flex;align-items:center;gap:14px;padding:18px 20px;border-bottom:1px solid var(--ar-line)}",
    ".ar-dh h2{margin:0;font-size:18px}.ar-dh p{margin:2px 0 0;color:var(--ar-muted);font-size:13px}",
    ".ar-x{margin-left:auto;border:1px solid var(--ar-line);background:transparent;color:var(--ar-text);border-radius:8px;width:34px;height:34px;cursor:pointer;display:grid;place-items:center}",
    ".ar-db{padding:16px 20px 20px;overflow:auto;max-height:calc(min(80vh,720px) - 80px)}",
    ".ar-bar2{height:8px;border-radius:99px;background:var(--ar-line);overflow:hidden;margin:6px 0 4px}",
    ".ar-bar2 i{display:block;height:100%;background:var(--ar-accent);border-radius:99px}",
    ".ar-grp{margin:18px 0 8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--ar-muted)}",
    ".ar-bg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}",
    ".ar-b{display:flex;gap:10px;align-items:center;padding:10px;border-radius:10px;border:1px solid var(--ar-line)}",
    ".ar-b b{display:block;font-size:13px}.ar-b small{color:var(--ar-muted);font-size:11.5px;line-height:1.3;display:block}",
    ".ar-b.lock{opacity:.6}",
    ".ar-tried{display:flex;flex-wrap:wrap;gap:6px}.ar-tried a{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;border:1px solid var(--ar-line);color:var(--ar-text);text-decoration:none;font-size:13px}",
    ".ar-tried a.on{border-color:var(--ar-accent);background:color-mix(in srgb,var(--ar-accent) 12%,transparent)}",
    ".ar-reset{margin-top:18px;border:0;background:none;color:var(--ar-muted);text-decoration:underline;cursor:pointer;font:inherit;font-size:12px;padding:0}",
    ".ar-confetti{position:fixed;inset:0;pointer-events:none;z-index:99}",
    ".ic{width:1.1em;height:1.1em;vertical-align:-.18em;flex:none}i.i{font-style:normal;display:inline-flex;vertical-align:-.18em}i.i .ic{vertical-align:0}",
    ".ar-ico{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;flex:none;color:var(--ar-accent);",
    "background:color-mix(in srgb,var(--ar-accent) 14%,transparent);border:1px solid color-mix(in srgb,var(--ar-accent) 30%,transparent)}",
    ".ar-ico .ic{width:20px;height:20px}",
    ".ar-b.lock .ar-ico{color:var(--ar-muted);background:var(--ar-hover);border-color:var(--ar-line)}",
    ".ar-me{display:inline-flex;align-items:center;gap:2px;padding-left:10px;border-left:1px solid var(--ar-line)}",
    ".ar-me .by{font-size:12.5px;color:var(--ar-muted);margin-right:6px;white-space:nowrap}.ar-me .by b{color:var(--ar-text);font-weight:600}",
    ".ar-me a{display:grid;place-items:center;width:32px;height:32px;border-radius:8px;color:var(--ar-muted)!important}",
    ".ar-me a:hover{background:var(--ar-hover);color:var(--ar-text)!important}.ar-me a:focus-visible{outline:2px solid var(--ar-accent);outline-offset:2px}",
    ".ar-me .ic{width:17px;height:17px}",
    ".ar-author{display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px;justify-content:space-between;max-width:1100px;margin:32px auto 24px;padding:18px 20px;",
    "border:1px solid var(--ar-line);border-radius:14px;background:var(--ar-panel);color:var(--ar-text);font:14px/1.45 Inter,system-ui,sans-serif;box-sizing:border-box;width:calc(100% - 32px)}",
    ".ar-author .who{display:flex;align-items:center;gap:12px}.ar-author .who b{display:block;font-size:15px}.ar-author .who small{color:var(--ar-muted)}",
    ".ar-author .av{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:#fff;background:linear-gradient(135deg,#1e3a8a,#4f46e5);flex:none}",
    ".ar-author nav{display:flex;flex-wrap:wrap;gap:8px}",
    ".ar-author nav a{display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border-radius:9px;border:1px solid var(--ar-line);color:var(--ar-text)!important;text-decoration:none;font-weight:550;font-size:13.5px}",
    ".ar-author nav a:hover{border-color:var(--ar-accent);color:var(--ar-accent)!important}",
    "@media (max-width:720px){.ar-me .by{display:none}}",
    "@media (max-width:520px){.ar-xp small,.ar-home .t{display:none}.ar-me{padding-left:4px}.ar-me a{width:28px}}"
  ].join("");

  var bar, pill, toasts, dlg, opts = {};

  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function renderPill(pop) {
    if (!pill) return;
    var L = levelOf(state.xp);
    pill.innerHTML = '<span class="ar-ring" style="--p:' + L.pct.toFixed(3) + '"><span>' + L.n + "</span></span>" +
      '<span class="ar-xp">' + state.xp + " XP <small>· " + L.title + "</small></span>";
    pill.setAttribute("aria-label", "Level " + L.n + " " + L.title + ", " + state.xp + " XP. Show badges");
    if (pop && !reduced) { pill.classList.remove("ar-pop"); void pill.offsetWidth; pill.classList.add("ar-pop"); }
  }

  function toast(html, cls, ms) {
    if (!toasts) return;
    var t = el("div", "ar-toast " + (cls || ""), html);
    t.setAttribute("role", "status");
    toasts.appendChild(t);
    while (toasts.children.length > 3) toasts.firstChild.remove();
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 320); }, ms || 3200);
  }

  function confetti() {
    if (reduced) return;
    var c = el("canvas", "ar-confetti"), ctx = c.getContext("2d"), dpr = window.devicePixelRatio || 1;
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; document.body.appendChild(c); ctx.scale(dpr, dpr);
    var colors = [opts.accent || "#6366f1", "#f59e0b", "#10b981", "#ef4444", "#3b82f6", "#ec4899"];
    var parts = [];
    for (var i = 0; i < 120; i++) parts.push({ x: innerWidth / 2, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: Math.random() * -12 - 3,
      s: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: colors[i % colors.length] });
    var t0 = performance.now();
    (function tick(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach(function (p) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= .99;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (t - t0 < 2200) requestAnimationFrame(tick); else c.remove();
    })(t0);
  }

  function openPanel() {
    if (!dlg) {
      dlg = el("dialog", "ar-dlg"); dlg.setAttribute("aria-label", "Your progress");
      document.body.appendChild(dlg);
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    }
    var L = levelOf(state.xp), got = Object.keys(state.badges).length, total = Object.keys(BADGES).length;
    var h = '<div class="ar-dh"><div class="ar-ring" style="--p:' + L.pct.toFixed(3) + ';width:46px;height:46px;font-size:16px"><span style="width:38px;height:38px">' + L.n + "</span></div>" +
      "<div><h2>Level " + L.n + " · " + L.title + "</h2><p>" + state.xp + " XP" + (L.to ? " · " + (L.to - state.xp) + " XP to level " + (L.n + 1) : " · max level") +
      " · " + got + "/" + total + ' badges</p></div><button class="ar-x" aria-label="Close">' + icon("x") + '</button></div><div class="ar-db">' +
      '<div class="ar-bar2"><i style="width:' + Math.round(L.pct * 100) + '%"></i></div>' +
      '<div class="ar-grp">Demos tried</div><div class="ar-tried">';
    Object.keys(PROJECTS).forEach(function (k) {
      var p = PROJECTS[k]; h += '<a class="' + (state.tried[k] ? "on" : "") + '" href="' + p.url + '">' + icon(p.icon) + esc(p.name) + (state.tried[k] ? icon("check") : "") + "</a>";
    });
    h += "</div>";
    var groups = [["all", "Across all demos"]].concat(Object.keys(PROJECTS).map(function (k) { return [k, PROJECTS[k].name]; }));
    if (opts.project) groups.sort(function (a, b) { return (b[0] === opts.project) - (a[0] === opts.project); });
    groups.forEach(function (g) {
      h += '<div class="ar-grp">' + esc(g[1]) + '</div><div class="ar-bg">';
      Object.keys(BADGES).forEach(function (id) {
        var b = BADGES[id]; if (b.p !== g[0]) return;
        var on = !!state.badges[id];
        h += '<div class="ar-b' + (on ? "" : " lock") + '" title="' + esc(b.d) + '"><span class="ar-ico">' + icon(b.i) + "</span><span><b>" + esc(b.t) + "</b><small>" + esc(b.d) + "</small></span></div>";
      });
      h += "</div>";
    });
    h += '<button class="ar-reset" type="button">Reset my progress</button></div>';
    dlg.innerHTML = h;
    dlg.querySelector(".ar-x").onclick = function () { dlg.close(); };
    dlg.querySelector(".ar-reset").onclick = function () {
      if (confirm("Reset your XP and badges in every demo?")) { state = fill({}); save(); renderPill(); dlg.close(); }
    };
    dlg.showModal();
  }

  var Arcade = {
    PROJECTS: PROJECTS, BADGES: BADGES,
    state: function () { return state; },
    level: function () { return levelOf(state.xp); },
    levelOf: levelOf,

    init: function (o) {
      opts = o || {};
      var st = el("style"); st.textContent = CSS; document.head.appendChild(st);
      var root = document.documentElement.style;
      if (opts.accent) root.setProperty("--ar-accent", opts.accent);
      // Favicon: the project's icon in its accent colour, unless the page has its own.
      if (opts.project && PROJECTS[opts.project] && !document.querySelector('link[rel~="icon"]')) {
        var fav = el("link"); fav.rel = "icon"; fav.type = "image/svg+xml";
        fav.href = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="' +
          (opts.accent || "#4f46e5") + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[PROJECTS[opts.project].icon] + "</svg>");
        document.head.appendChild(fav);
      }
      toasts = el("div", "ar-toasts"); toasts.setAttribute("aria-live", "polite"); document.body.appendChild(toasts);
      if (opts.bar !== false) {
        bar = el("header", "ar-bar");
        var home = el("a", "ar-home", icon("arrow-left") + '<span class="t">All projects</span>'); home.href = HOME;
        var title = el("span", "ar-title", esc(opts.title || ""));
        var me = el("span", "ar-me", '<span class="by">by <b>' + AUTHOR.name + "</b></span>" + AUTHOR.links.map(function (l) {
          return '<a href="' + l.url + '" target="_blank" rel="noopener" title="' + l.t + '" aria-label="' + AUTHOR.name + " on " + l.t + '">' + icon(l.i) + "</a>";
        }).join(""));
        pill = el("button", "ar-pill"); pill.type = "button"; pill.onclick = openPanel;
        bar.append(home, title, el("span", "ar-sp"), pill, me);
        document.body.insertBefore(bar, document.body.firstChild);
        renderPill();
      }
      if (opts.author !== false) {
        var card = el("aside", "ar-author", '<div class="who"><span class="av" aria-hidden="true">IM</span><span><b>Built by ' + AUTHOR.name + "</b><small>" + AUTHOR.role +
          " · open to DevOps, platform and software roles</small></span></div><nav>" + AUTHOR.links.map(function (l) {
            return '<a href="' + l.url + '" target="_blank" rel="noopener">' + icon(l.i) + l.t + "</a>"; }).join("") + "</nav>");
        var slot = document.getElementById("ar-author");
        if (slot) slot.replaceWith(card); else document.body.appendChild(card);
      }
      hydrate(document.body);
      if (window.MutationObserver) new MutationObserver(function (ms) {
        ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) hydrate(n); }); });
      }).observe(document.body, { childList: true, subtree: true });
      if (opts.project) Arcade.visit(opts.project);
      // Progress made in another tab or in an embedded demo (same origin) shows up here right away.
      window.addEventListener("storage", function (e) {
        if (e.key !== KEY) return;
        state = load(); renderPill();
        if (typeof opts.onChange === "function") opts.onChange(state);
      });
      return Arcade;
    },

    visit: function (p) {
      if (!PROJECTS[p] || state.tried[p]) return;
      state.tried[p] = Date.now(); save();
      var n = Object.keys(state.tried).length;
      Arcade.badge("first-steps");
      if (n >= 3) Arcade.badge("explorer");
      if (n >= 5) Arcade.badge("completionist");
    },

    xp: function (n, why) {
      var before = levelOf(state.xp).n;
      state.xp += n; save(); renderPill(true);
      var L = levelOf(state.xp);
      if (L.n > before) {
        toast('<span class="ar-ico">' + icon("trending-up") + '</span><span><b>Level ' + L.n + " · " + L.title + "</b><small>Keep going!</small></span>", "badge", 4000);
        confetti();
      } else if (why) {
        toast('<span class="ar-ico">' + icon("sparkles") + '</span><span><b>+' + n + " XP</b><small>" + esc(why) + "</small></span>", "", 2200);
      }
    },

    badge: function (id) {
      var b = BADGES[id];
      if (!b || state.badges[id]) return false;
      state.badges[id] = Date.now(); save();
      toast('<span class="ar-ico">' + icon(b.i) + '</span><span><b>Badge unlocked: ' + esc(b.t) + "</b><small>" + esc(b.d) + "</small></span>", "badge", 4200);
      confetti();
      Arcade.xp(40);
      return true;
    },

    has: function (id) { return !!state.badges[id]; },
    stat: function (k, inc) { state.stats[k] = (state.stats[k] || 0) + (inc == null ? 1 : inc); save(); return state.stats[k]; },
    get: function (k) { return state.stats[k] || 0; },
    toast: function (title, sub, name) {
      toast('<span class="ar-ico">' + icon(ICONS[name] ? name : "lightbulb") + "</span><span><b>" + esc(title) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</span>");
    },
    confetti: confetti,
    icon: icon, hydrate: hydrate, AUTHOR: AUTHOR,
    open: openPanel
  };
  window.Arcade = Arcade;
})();
