(() => {
const ASPECT_RATIOS = {
  '9:16': { width: 1080, height: 1920, label: '9:16 Story' },
  '4:5': { width: 1080, height: 1350, label: '4:5 Post' },
  '1:1': { width: 1080, height: 1080, label: '1:1 Carré' },
};

const grainCache = new Map();
let blurBufferCanvas = null;

function getBlurBuffer(w, h) {
  if (!blurBufferCanvas) {
    blurBufferCanvas = document.createElement('canvas');
  }
  if (blurBufferCanvas.width !== w || blurBufferCanvas.height !== h) {
    blurBufferCanvas.width = w;
    blurBufferCanvas.height = h;
  }
  return blurBufferCanvas;
}

function getGrainPattern(ctx, grainSize, mono) {
  const key = `${grainSize}-${mono ? 'm' : 'c'}`;
  let tile = grainCache.get(key);
  if (!tile) {
    const size = 256;
    tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tctx = tile.getContext('2d');
    const img = tctx.createImageData(size, size);
    const data = img.data;

    for (let i = 0; i < data.length; i += 4) {
      if (mono) {
        const v = Math.floor(Math.random() * 256);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
      } else {
        data[i] = Math.floor(Math.random() * 256);
        data[i + 1] = Math.floor(Math.random() * 256);
        data[i + 2] = Math.floor(Math.random() * 256);
      }
      data[i + 3] = 255;
    }
    tctx.putImageData(img, 0, 0);
    grainCache.set(key, tile);
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  if (pattern && typeof DOMMatrix !== 'undefined' && pattern.setTransform) {
    pattern.setTransform(new DOMMatrix().scale(grainSize, grainSize));
  }
  return pattern;
}

function drawShapePath(ctx, type, size) {
  const r = size / 2;
  ctx.beginPath();

  switch (type) {
    case 'circle': {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      break;
    }
    case 'roundedRect': {
      const side = size * 0.92;
      const corner = side * 0.24;
      const x = -side / 2;
      const y = -side / 2;
      ctx.roundRect(x, y, side, side, corner);
      break;
    }
    case 'pill': {
      const w = size * 1.25;
      const h = size * 0.56;
      ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
      break;
    }
    case 'triangle': {
      const h = size * 0.95;
      ctx.moveTo(0, -h * 0.56);
      ctx.lineTo(size * 0.52, h * 0.44);
      ctx.lineTo(-size * 0.52, h * 0.44);
      ctx.closePath();
      break;
    }
    case 'star': {
      // 4-point futuristic sparkle star
      const outer = r * 1.08;
      const inner = r * 0.28;
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? outer : inner;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'ring': {
      ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
      break;
    }
    default: {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    }
  }
}

function renderBackgroundToCanvas(targetCanvas, slide, ratioKey, options = {}) {
  const ratio = ASPECT_RATIOS[ratioKey] || ASPECT_RATIOS['9:16'];
  const scaleFactor =
    options.quality === 'export' ? 1 : options.quality === 'drag' ? 0.28 : 0.45;
  const w = Math.round(ratio.width * scaleFactor);
  const h = Math.round(ratio.height * scaleFactor);

  if (targetCanvas.width !== w || targetCanvas.height !== h) {
    targetCanvas.width = w;
    targetCanvas.height = h;
  }

  const ctx = targetCanvas.getContext('2d');
  const { bg } = slide;

  // 1. Base color
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = bg.baseColor || '#07080c';
  ctx.fillRect(0, 0, w, h);

  // 2. Render shapes onto low-res blur buffer for silky-smooth diffusion
  const blurScale = options.quality === 'export' ? 0.5 : 0.55;
  const bw = Math.max(120, Math.round(w * blurScale));
  const bh = Math.max(120, Math.round(h * blurScale));
  const buf = getBlurBuffer(bw, bh);
  const bctx = buf.getContext('2d');

  bctx.clearRect(0, 0, bw, bh);
  bctx.fillStyle = bg.baseColor || '#07080c';
  bctx.fillRect(0, 0, bw, bh);

  const totalScaleToBuf = bw / ratio.width;

  for (const shape of bg.shapes) {
    const cx = shape.x * bw;
    const cy = shape.y * bh;
    const size = shape.size * totalScaleToBuf;
    const blurPx = Math.max(0, ((bg.blur || 0) + (shape.extraBlur || 0)) * totalScaleToBuf);

    bctx.save();
    bctx.globalCompositeOperation = shape.blend || 'screen';
    bctx.globalAlpha = shape.opacity ?? 0.85;
    bctx.filter = blurPx > 0.5 ? `blur(${blurPx.toFixed(1)}px)` : 'none';

    bctx.translate(cx, cy);
    bctx.rotate(((shape.rotation || 0) * Math.PI) / 180);
    bctx.scale(shape.scaleX ?? 1, shape.scaleY ?? 1);

    drawShapePath(bctx, shape.type, size);

    if (shape.type === 'ring') {
      bctx.strokeStyle = shape.color || '#1ed760';
      bctx.lineWidth = Math.max(8, size * 0.22);
      bctx.stroke();
    } else {
      bctx.fillStyle = shape.color || '#1ed760';
      bctx.fill();
    }
    bctx.restore();
  }

  // Draw blurred composition onto target canvas
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = options.quality === 'drag' ? 'medium' : 'high';
  ctx.drawImage(buf, 0, 0, w, h);

  // 3. Soft vignette
  if (bg.vignette > 0) {
    const vigAlpha = Math.min(0.92, (bg.vignette / 100) * 0.85);
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.45,
      Math.min(w, h) * 0.22,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${vigAlpha.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // 4. Tactile film grain overlay
  if (bg.grain > 0) {
    const grainFactor = (bg.grain / 100) * 0.28;
    const effectiveGrainSize = (bg.grainSize || 1.5) * (options.quality === 'export' ? 1.15 : 0.75);
    const pattern = getGrainPattern(ctx, effectiveGrainSize, bg.grainMono !== false);
    if (pattern) {
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = Math.min(0.65, grainFactor * 1.45);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = Math.min(0.45, grainFactor * 0.9);
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  ctx.restore();
}

function wrapParagraphLines(ctx, text, maxWidthPx, letterSpacingPx) {
  const paragraphs = text.split('\n');
  const lines = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      const width = measureWithSpacing(ctx, candidate, letterSpacingPx);
      if (width > maxWidthPx && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    lines.push(current);
  }
  return lines;
}

function measureWithSpacing(ctx, str, spacing) {
  if (!str) return 0;
  const base = ctx.measureText(str).width;
  return base + Math.max(0, str.length - 1) * spacing;
}

function fillTextWithSpacing(ctx, str, x, y, align, spacing) {
  if (!spacing || Math.abs(spacing) < 0.05) {
    ctx.textAlign = align;
    ctx.fillText(str, x, y);
    return;
  }

  const totalW = measureWithSpacing(ctx, str, spacing);
  let cursorX = x;
  if (align === 'center') cursorX = x - totalW / 2;
  else if (align === 'right') cursorX = x - totalW;

  ctx.textAlign = 'left';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + spacing;
  }
}

async function exportSlideToPng(slide, ratioKey) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const ratio = ASPECT_RATIOS[ratioKey] || ASPECT_RATIOS['9:16'];
  const canvas = document.createElement('canvas');
  renderBackgroundToCanvas(canvas, slide, ratioKey, { quality: 'export' });

  const ctx = canvas.getContext('2d');
  const w = ratio.width;
  const h = ratio.height;

  for (const item of slide.texts) {
    const content = item.uppercase ? (item.text || '').toUpperCase() : item.text || '';
    if (!content.trim()) continue;

    const fontSize = item.fontSize || 64;
    const fontWeight = item.fontWeight || '700';
    const fontFamily = item.fontFamily || "'Plus Jakarta Sans', sans-serif";
    const lineHeight = fontSize * (item.lineHeight || 1.1);
    const letterSpacing = item.letterSpacing || 0;
    const maxWidthPx = ((item.maxWidth || 86) / 100) * w;

    ctx.save();
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = 'middle';

    const lines = wrapParagraphLines(ctx, content, maxWidthPx, letterSpacing);
    const totalHeight = lines.length * lineHeight;

    const cx = (item.x ?? 0.5) * w;
    const cy = (item.y ?? 0.5) * h;

    ctx.translate(cx, cy);
    ctx.rotate(((item.rotation || 0) * Math.PI) / 180);

    // Optional pill background behind text
    if (item.pill) {
      let maxLineW = 0;
      for (const line of lines) {
        maxLineW = Math.max(maxLineW, measureWithSpacing(ctx, line, letterSpacing));
      }
      const padX = fontSize * 0.72;
      const padY = fontSize * 0.36;
      const boxW = Math.min(maxWidthPx + padX * 2, maxLineW + padX * 2);
      const boxH = totalHeight + padY * 2;
      let boxX = -boxW / 2;
      if (item.align === 'left') boxX = -maxWidthPx / 2 - padX * 0.5;
      else if (item.align === 'right') boxX = maxWidthPx / 2 - boxW + padX * 0.5;

      ctx.fillStyle = item.pillColor || '#1ed760';
      ctx.beginPath();
      ctx.roundRect(boxX, -boxH / 2, boxW, boxH, Math.min(boxH / 2, 999));
      ctx.fill();
    }

    ctx.fillStyle = item.color || '#ffffff';
    let textX = 0;
    if (item.align === 'left') textX = -maxWidthPx / 2;
    else if (item.align === 'right') textX = maxWidthPx / 2;

    const startY = -totalHeight / 2 + lineHeight / 2;
    lines.forEach((line, idx) => {
      fillTextWithSpacing(
        ctx,
        line,
        textX,
        startY + idx * lineHeight,
        item.align || 'center',
        letterSpacing
      );
    });

    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}

window.WrappedStudio = window.WrappedStudio || {};
Object.assign(window.WrappedStudio, {
  ASPECT_RATIOS,
  renderBackgroundToCanvas,
  exportSlideToPng,
});
})();
