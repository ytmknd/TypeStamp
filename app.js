(function () {
  const textInput = document.getElementById('text-input');
  const layoutButtons = document.querySelectorAll('.seg-btn');
  const textColor = document.getElementById('text-color');
  const textColorHex = document.getElementById('text-color-hex');
  const bgColor = document.getElementById('bg-color');
  const bgColorHex = document.getElementById('bg-color-hex');
  const bgTransparent = document.getElementById('bg-transparent');
  const fontSelect = document.getElementById('font-select');
  const sizeSelect = document.getElementById('size-select');
  const paddingRange = document.getElementById('padding-range');
  const paddingValue = document.getElementById('padding-value');
  const spacingRange = document.getElementById('spacing-range');
  const spacingValue = document.getElementById('spacing-value');
  const downloadBtn = document.getElementById('download-btn');
  const canvas = document.getElementById('stamp-canvas');
  const ctx = canvas.getContext('2d');

  const scrollEnabled = document.getElementById('scroll-enabled');
  const scrollOptions = document.getElementById('scroll-options');
  const scrollDirection = document.getElementById('scroll-direction');
  const scrollSpeedRange = document.getElementById('scroll-speed-range');
  const scrollSpeedValue = document.getElementById('scroll-speed-value');

  const TEXT_SWATCHES = ['#22b14c', '#ff5c5c', '#2d6cdf', '#f2a900', '#8a4fff', '#00b8a9', '#1c1f26', '#ffffff'];

  let layoutMode = 'auto';
  let previewAnimHandle = null;
  let previewPosition = 0;

  function buildSwatches() {
    const wrap = document.getElementById('text-swatches');
    TEXT_SWATCHES.forEach((color) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch';
      btn.style.background = color;
      btn.title = color;
      btn.addEventListener('click', () => {
        textColor.value = color;
        textColorHex.value = color.toUpperCase();
        render();
      });
      wrap.appendChild(btn);
    });
  }

  function isValidHex(value) {
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());
  }

  function syncColorPair(colorInput, hexInput) {
    colorInput.addEventListener('input', () => {
      hexInput.value = colorInput.value.toUpperCase();
      render();
    });
    hexInput.addEventListener('input', () => {
      if (isValidHex(hexInput.value)) {
        colorInput.value = hexInput.value;
        render();
      }
    });
  }

  function hexToRgb(hex) {
    const m = hex.replace('#', '');
    const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
    const num = parseInt(full, 16);
    return { r: (num >> 16) & 0xff, g: (num >> 8) & 0xff, b: num & 0xff };
  }

  function rgbToInt(rgb) {
    return (rgb.r << 16) | (rgb.g << 8) | rgb.b;
  }

  function lerpRgb(a, b, t) {
    return {
      r: Math.round(a.r + (b.r - a.r) * t),
      g: Math.round(a.g + (b.g - a.g) * t),
      b: Math.round(a.b + (b.b - a.b) * t),
    };
  }

  // ---- grid (static) layout ----

  function getGridFromText() {
    const raw = textInput.value;
    if (layoutMode === 'manual') {
      const lines = raw.split('\n');
      const cols = Math.max(1, ...lines.map((l) => l.length));
      const rows = Math.max(1, lines.length);
      return { rows, cols, cells: lines.map((l) => l.split('')) };
    }

    const chars = raw.replace(/\n/g, '').split('').filter((c) => c !== ' ');
    const n = Math.max(1, chars.length);
    const cols = Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / cols);
    const cells = [];
    for (let r = 0; r < rows; r++) {
      cells.push(chars.slice(r * cols, (r + 1) * cols));
    }
    return { rows, cols, cells };
  }

  function applyCanvasSize() {
    const size = parseInt(sizeSelect.value, 10);
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
  }

  // Draws the arranged text (grid) into a size x size box with no background
  // fill of its own, so it can be composited either directly (static) or
  // translated for the scrolling presentation.
  function drawGridContent(targetCtx, size) {
    const { rows, cols, cells } = getGridFromText();
    const paddingPct = parseInt(paddingRange.value, 10) / 100;
    const padding = size * paddingPct;
    const usableW = size - padding * 2;
    const usableH = size - padding * 2;
    const cellW = usableW / cols;
    const cellH = usableH / rows;
    const fontSize = Math.floor(Math.min(cellW, cellH) * 0.9);

    const spacing = parseInt(spacingRange.value, 10) / 100;
    const pitchW = cellW * spacing;
    const pitchH = cellH * spacing;
    const gridW = pitchW * cols;
    const gridH = pitchH * rows;
    const offsetX = (size - gridW) / 2;
    const offsetY = (size - gridH) / 2;

    targetCtx.fillStyle = textColor.value;
    targetCtx.font = `900 ${fontSize}px ${fontSelect.value}`;
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';

    cells.forEach((rowChars, r) => {
      rowChars.forEach((ch, c) => {
        if (!ch) return;
        const x = offsetX + pitchW * (c + 0.5);
        const y = offsetY + pitchH * (r + 0.5);
        targetCtx.fillText(ch, x, y);
      });
    });
  }

  function drawStaticFrame(targetCtx, size) {
    targetCtx.clearRect(0, 0, size, size);
    if (!bgTransparent.checked) {
      targetCtx.fillStyle = bgColor.value;
      targetCtx.fillRect(0, 0, size, size);
    }
    drawGridContent(targetCtx, size);
  }

  // ---- scroll (animated) presentation ----
  // The grid content is the same square as the canvas. To make the scroll
  // wrap seamlessly (as if the top/bottom or left/right edges were joined),
  // two copies are drawn back-to-back: as one copy exits an edge, the other
  // is simultaneously entering from the opposite edge, so the canvas is
  // never empty and the loop has no visible seam. One cycle is therefore
  // exactly one canvas size, not two.

  function drawScrollingFrame(targetCtx, size, position) {
    targetCtx.clearRect(0, 0, size, size);
    if (!bgTransparent.checked) {
      targetCtx.fillStyle = bgColor.value;
      targetCtx.fillRect(0, 0, size, size);
    }

    let pairs;
    switch (scrollDirection.value) {
      case 'left': {
        const dx = -position;
        pairs = [[dx, 0], [dx + size, 0]];
        break;
      }
      case 'right': {
        const dx = position;
        pairs = [[dx, 0], [dx - size, 0]];
        break;
      }
      case 'up': {
        const dy = -position;
        pairs = [[0, dy], [0, dy + size]];
        break;
      }
      case 'down':
      default: {
        const dy = position;
        pairs = [[0, dy], [0, dy - size]];
        break;
      }
    }

    pairs.forEach(([dx, dy]) => {
      targetCtx.save();
      targetCtx.translate(dx, dy);
      drawGridContent(targetCtx, size);
      targetCtx.restore();
    });
  }

  function scrollPxPerFrame() {
    return 2 + parseInt(scrollSpeedRange.value, 10) * 1.1;
  }

  function startScrollPreview() {
    previewPosition = 0;
    function tick() {
      const size = canvas.width;
      previewPosition = (previewPosition + scrollPxPerFrame()) % size;
      drawScrollingFrame(ctx, size, previewPosition);
      previewAnimHandle = requestAnimationFrame(tick);
    }
    previewAnimHandle = requestAnimationFrame(tick);
  }

  function stopScrollPreview() {
    if (previewAnimHandle !== null) {
      cancelAnimationFrame(previewAnimHandle);
      previewAnimHandle = null;
    }
  }

  // ---- dispatcher ----

  function render() {
    applyCanvasSize();
    if (scrollEnabled.checked) {
      if (previewAnimHandle === null) startScrollPreview();
    } else {
      stopScrollPreview();
      drawStaticFrame(ctx, canvas.width);
    }
  }

  layoutButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      layoutButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      layoutMode = btn.dataset.layout;
      render();
    });
  });

  scrollEnabled.addEventListener('change', () => {
    scrollOptions.style.display = scrollEnabled.checked ? '' : 'none';
    downloadBtn.textContent = scrollEnabled.checked ? I18N.t('downloadGif') : I18N.t('downloadPng');
    render();
  });

  textInput.addEventListener('input', render);
  fontSelect.addEventListener('change', render);
  sizeSelect.addEventListener('change', render);
  bgTransparent.addEventListener('change', () => {
    bgColor.disabled = bgTransparent.checked;
    bgColorHex.disabled = bgTransparent.checked;
    render();
  });
  paddingRange.addEventListener('input', () => {
    paddingValue.textContent = `${paddingRange.value}%`;
    render();
  });
  spacingRange.addEventListener('input', () => {
    spacingValue.textContent = `${spacingRange.value}%`;
    render();
  });
  scrollDirection.addEventListener('change', render);
  scrollSpeedRange.addEventListener('input', () => {
    scrollSpeedValue.textContent = scrollSpeedRange.value;
    render();
  });

  syncColorPair(textColor, textColorHex);
  syncColorPair(bgColor, bgColorHex);

  // ---- export ----

  function exportPng() {
    const link = document.createElement('a');
    const name = (textInput.value.trim().replace(/\s+/g, '') || 'stamp').slice(0, 20);
    link.download = `typestamp-${name}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function quantizeToIndices(rgba, size, out, transparent, bgRgb, textRgb, paletteLength) {
    const n = size * size;
    if (transparent) {
      for (let i = 0; i < n; i++) {
        out[i] = rgba[i * 4 + 3] < 128 ? 0 : 1;
      }
      return;
    }

    const dr = textRgb.r - bgRgb.r;
    const dg = textRgb.g - bgRgb.g;
    const db = textRgb.b - bgRgb.b;
    let channel = 'r';
    if (Math.abs(dg) >= Math.abs(dr) && Math.abs(dg) >= Math.abs(db)) channel = 'g';
    else if (Math.abs(db) >= Math.abs(dr) && Math.abs(db) >= Math.abs(dg)) channel = 'b';
    const denom = channel === 'r' ? dr : channel === 'g' ? dg : db;
    const baseVal = channel === 'r' ? bgRgb.r : channel === 'g' ? bgRgb.g : bgRgb.b;
    const channelOffset = channel === 'r' ? 0 : channel === 'g' ? 1 : 2;

    for (let i = 0; i < n; i++) {
      let t = 0;
      if (denom !== 0) {
        const v = rgba[i * 4 + channelOffset];
        t = (v - baseVal) / denom;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
      }
      out[i] = Math.round(t * (paletteLength - 1));
    }
  }

  function exportGif() {
    const size = canvas.width;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = size;
    exportCanvas.height = size;
    const exportCtx = exportCanvas.getContext('2d', { willReadFrequently: true });

    const totalDistance = size;
    let pxPerFrame = scrollPxPerFrame();
    const maxFrames = Math.max(40, Math.min(200, Math.round(200 * (128 / size))));
    let frameCount = Math.max(2, Math.ceil(totalDistance / pxPerFrame));
    if (frameCount > maxFrames) {
      frameCount = maxFrames;
      pxPerFrame = totalDistance / frameCount;
    }

    const transparent = bgTransparent.checked;
    const bgRgb = hexToRgb(bgColor.value || '#ffffff');
    const textRgb = hexToRgb(textColor.value);

    let palette;
    if (transparent) {
      palette = [rgbToInt(bgRgb), rgbToInt(textRgb)];
    } else {
      const steps = 32;
      palette = [];
      for (let i = 0; i < steps; i++) {
        palette.push(rgbToInt(lerpRgb(bgRgb, textRgb, i / (steps - 1))));
      }
    }

    const buf = new Uint8Array(size * size * frameCount + frameCount * 64 + 1024);
    const gifWriter = new GifWriter(buf, size, size, { loop: 0, palette });
    const indexed = new Uint8Array(size * size);

    for (let f = 0; f < frameCount; f++) {
      const position = f * pxPerFrame;
      drawScrollingFrame(exportCtx, size, position);
      const imgData = exportCtx.getImageData(0, 0, size, size).data;
      quantizeToIndices(imgData, size, indexed, transparent, bgRgb, textRgb, palette.length);
      const opts = { delay: 4, disposal: transparent ? 2 : 0 };
      if (transparent) opts.transparent = 0;
      gifWriter.addFrame(0, 0, size, size, indexed, opts);
    }

    const end = gifWriter.end();
    const blob = new Blob([buf.subarray(0, end)], { type: 'image/gif' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const name = (textInput.value.trim().replace(/\s+/g, '') || 'stamp').slice(0, 20);
    link.download = `typestamp-${name}.gif`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  downloadBtn.addEventListener('click', () => {
    if (!scrollEnabled.checked) {
      exportPng();
      return;
    }
    downloadBtn.disabled = true;
    downloadBtn.textContent = I18N.t('generatingGif');
    setTimeout(() => {
      try {
        exportGif();
      } finally {
        downloadBtn.disabled = false;
        downloadBtn.textContent = I18N.t('downloadGif');
      }
    }, 30);
  });

  buildSwatches();
  bgColor.disabled = bgTransparent.checked;
  bgColorHex.disabled = bgTransparent.checked;
  render();
})();
