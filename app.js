(() => {
const {
  PALETTES,
  SHAPE_LABELS,
  TEXT_SUGGESTIONS,
  createDefaultSlides,
  createShape,
  createTextNode,
  nextId,
  ASPECT_RATIOS,
  exportSlideToPng,
  renderBackgroundToCanvas,
} = window.WrappedStudio;

const state = {
  ratio: '9:16',
  interactionMode: 'auto', // 'auto' | 'shape' | 'text'
  showShapeHandles: true,
  slides: createDefaultSlides(),
  activeSlideIndex: 0,
  selectedKind: 'text', // 'shape' | 'text'
  selectedId: null,
  suggestionCategory: 'all',
  history: [],
  artboardScale: 0.35,
};

// Select initial text on first slide
state.selectedId = state.slides[0].texts[1]?.id || null;

// DOM Refs
const el = {
  aspectRatioControl: document.getElementById('aspectRatioControl'),
  interactionModeControl: document.getElementById('interactionModeControl'),
  btnUndo: document.getElementById('btnUndo'),
  btnRandomize: document.getElementById('btnRandomize'),
  btnExportCurrent: document.getElementById('btnExportCurrent'),
  btnExportAll: document.getElementById('btnExportAll'),
  btnAddSlide: document.getElementById('btnAddSlide'),
  slidesList: document.getElementById('slidesList'),
  suggestionFilters: document.getElementById('suggestionFilters'),
  suggestionsList: document.getElementById('suggestionsList'),
  suggestionsCount: document.getElementById('suggestionsCount'),
  stageStatus: document.getElementById('stageStatus'),
  btnToggleHandles: document.getElementById('btnToggleHandles'),
  btnAddCustomText: document.getElementById('btnAddCustomText'),
  canvasViewport: document.getElementById('canvasViewport'),
  artboardWrapper: document.getElementById('artboardWrapper'),
  bgCanvas: document.getElementById('bgCanvas'),
  overlayLayer: document.getElementById('overlayLayer'),
  snapX: document.getElementById('snapX'),
  snapY: document.getElementById('snapY'),
  inspectorTabs: document.getElementById('inspectorTabs'),
  tabBg: document.getElementById('tabBg'),
  tabText: document.getElementById('tabText'),
  // Background controls
  paletteGrid: document.getElementById('paletteGrid'),
  baseColorInput: document.getElementById('baseColorInput'),
  baseColorHex: document.getElementById('baseColorHex'),
  blurRange: document.getElementById('blurRange'),
  blurValueLabel: document.getElementById('blurValueLabel'),
  grainRange: document.getElementById('grainRange'),
  grainValueLabel: document.getElementById('grainValueLabel'),
  grainSizeRange: document.getElementById('grainSizeRange'),
  grainSizeLabel: document.getElementById('grainSizeLabel'),
  vignetteRange: document.getElementById('vignetteRange'),
  vignetteLabel: document.getElementById('vignetteLabel'),
  grainMonoCheck: document.getElementById('grainMonoCheck'),
  shapeAddBar: document.getElementById('shapeAddBar'),
  shapesList: document.getElementById('shapesList'),
  shapePropsFields: document.getElementById('shapePropsFields'),
  shapeEmptyHint: document.getElementById('shapeEmptyHint'),
  btnShapeUp: document.getElementById('btnShapeUp'),
  btnShapeDown: document.getElementById('btnShapeDown'),
  btnShapeDup: document.getElementById('btnShapeDup'),
  btnShapeDel: document.getElementById('btnShapeDel'),
  shapeTypeSelect: document.getElementById('shapeTypeSelect'),
  shapeColorInput: document.getElementById('shapeColorInput'),
  shapeColorHex: document.getElementById('shapeColorHex'),
  shapeBlendSelect: document.getElementById('shapeBlendSelect'),
  shapeSizeRange: document.getElementById('shapeSizeRange'),
  shapeSizeLabel: document.getElementById('shapeSizeLabel'),
  shapeScaleXRange: document.getElementById('shapeScaleXRange'),
  shapeScaleXLabel: document.getElementById('shapeScaleXLabel'),
  shapeScaleYRange: document.getElementById('shapeScaleYRange'),
  shapeScaleYLabel: document.getElementById('shapeScaleYLabel'),
  shapeRotRange: document.getElementById('shapeRotRange'),
  shapeRotLabel: document.getElementById('shapeRotLabel'),
  shapeOpacityRange: document.getElementById('shapeOpacityRange'),
  shapeOpacityLabel: document.getElementById('shapeOpacityLabel'),
  shapeExtraBlurRange: document.getElementById('shapeExtraBlurRange'),
  shapeExtraBlurLabel: document.getElementById('shapeExtraBlurLabel'),
  // Text controls
  btnAddTextRight: document.getElementById('btnAddTextRight'),
  textLayersList: document.getElementById('textLayersList'),
  textPropsFields: document.getElementById('textPropsFields'),
  textEmptyHint: document.getElementById('textEmptyHint'),
  btnTextCenter: document.getElementById('btnTextCenter'),
  btnTextDup: document.getElementById('btnTextDup'),
  btnTextDel: document.getElementById('btnTextDel'),
  textContentInput: document.getElementById('textContentInput'),
  textFontSelect: document.getElementById('textFontSelect'),
  textSizeNumber: document.getElementById('textSizeNumber'),
  textSizeRange: document.getElementById('textSizeRange'),
  textWeightSelect: document.getElementById('textWeightSelect'),
  textAlignGroup: document.getElementById('textAlignGroup'),
  textLineHeightRange: document.getElementById('textLineHeightRange'),
  textLineHeightLabel: document.getElementById('textLineHeightLabel'),
  textTrackingRange: document.getElementById('textTrackingRange'),
  textTrackingLabel: document.getElementById('textTrackingLabel'),
  textWidthRange: document.getElementById('textWidthRange'),
  textWidthLabel: document.getElementById('textWidthLabel'),
  textRotRange: document.getElementById('textRotRange'),
  textRotLabel: document.getElementById('textRotLabel'),
  textColorInput: document.getElementById('textColorInput'),
  textColorHex: document.getElementById('textColorHex'),
  textPillCheck: document.getElementById('textPillCheck'),
  textPillColorWrap: document.getElementById('textPillColorWrap'),
  textPillColorInput: document.getElementById('textPillColorInput'),
  textPillColorHex: document.getElementById('textPillColorHex'),
  textUpperCheck: document.getElementById('textUpperCheck'),
};

function activeSlide() {
  return state.slides[state.activeSlideIndex] || state.slides[0];
}

function getSelectedShape() {
  if (state.selectedKind !== 'shape') return null;
  return activeSlide().bg.shapes.find((s) => s.id === state.selectedId) || null;
}

function getSelectedText() {
  if (state.selectedKind !== 'text') return null;
  return activeSlide().texts.find((t) => t.id === state.selectedId) || null;
}

function pushHistory() {
  const snapshot = JSON.stringify({
    slides: state.slides,
    activeSlideIndex: state.activeSlideIndex,
    selectedKind: state.selectedKind,
    selectedId: state.selectedId,
  });
  state.history.push(snapshot);
  if (state.history.length > 30) state.history.shift();
  el.btnUndo.disabled = state.history.length === 0;
}

function undo() {
  const raw = state.history.pop();
  if (!raw) return;
  const parsed = JSON.parse(raw);
  state.slides = parsed.slides;
  state.activeSlideIndex = Math.min(parsed.activeSlideIndex, state.slides.length - 1);
  state.selectedKind = parsed.selectedKind;
  state.selectedId = parsed.selectedId;
  el.btnUndo.disabled = state.history.length === 0;
  renderAll();
}

function switchInspectorTab(tab) {
  el.inspectorTabs.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  el.tabBg.classList.toggle('active', tab === 'bg');
  el.tabText.classList.toggle('active', tab === 'text');
}

// ARTBOARD SIZING
function fitArtboard() {
  const rect = el.canvasViewport.getBoundingClientRect();
  const ratio = ASPECT_RATIOS[state.ratio];
  const pad = 44;
  const maxW = Math.max(180, rect.width - pad);
  const maxH = Math.max(240, rect.height - pad);
  const scale = Math.min(maxW / ratio.width, maxH / ratio.height);
  state.artboardScale = scale;

  el.artboardWrapper.style.width = `${Math.round(ratio.width * scale)}px`;
  el.artboardWrapper.style.height = `${Math.round(ratio.height * scale)}px`;
  renderOverlay();
}

// RENDER CANVAS + OVERLAY
let thumbTimer = null;
function scheduleThumbsRender() {
  clearTimeout(thumbTimer);
  thumbTimer = setTimeout(() => {
    renderSlidesList();
  }, 180);
}

let bgRafId = null;
let pendingBgQuality = 'preview';
function scheduleLiveCanvasRender(quality = 'drag') {
  if (quality === 'preview') pendingBgQuality = 'preview';
  else if (!bgRafId) pendingBgQuality = quality;

  if (bgRafId) return;
  bgRafId = requestAnimationFrame(() => {
    bgRafId = null;
    const q = pendingBgQuality;
    pendingBgQuality = 'drag';
    renderBackgroundToCanvas(el.bgCanvas, activeSlide(), state.ratio, { quality: q });
  });
}

function renderCanvas() {
  if (bgRafId) {
    cancelAnimationFrame(bgRafId);
    bgRafId = null;
  }
  renderBackgroundToCanvas(el.bgCanvas, activeSlide(), state.ratio, { quality: 'preview' });
  scheduleThumbsRender();
}

function applyShapeHandleStyles(handle, shape, scale) {
  const visualSize = Math.max(52, Math.min(210, shape.size * scale * 0.46));
  handle.style.width = `${visualSize}px`;
  handle.style.height = `${visualSize}px`;
  handle.style.left = `${shape.x * 100}%`;
  handle.style.top = `${shape.y * 100}%`;
  const dot = handle.querySelector('.shape-handle-dot');
  if (dot) dot.style.background = shape.color;
  const label = handle.querySelector('.shape-handle-label');
  if (label) label.textContent = SHAPE_LABELS[shape.type] || shape.type;
}

function applyTextNodeStyles(node, inner, item, scale) {
  node.style.left = `${(item.x ?? 0.5) * 100}%`;
  node.style.top = `${(item.y ?? 0.5) * 100}%`;
  node.style.width = `${item.maxWidth ?? 86}%`;
  node.style.transform = `translate(-50%, -50%) rotate(${item.rotation || 0}deg)`;
  node.style.fontFamily = item.fontFamily;
  node.style.fontSize = `${(item.fontSize || 64) * scale}px`;
  node.style.fontWeight = item.fontWeight || '700';
  node.style.lineHeight = String(item.lineHeight ?? 1.08);
  node.style.letterSpacing = `${(item.letterSpacing || 0) * scale}px`;
  node.style.color = item.color || '#ffffff';
  node.style.textAlign = item.align || 'center';
  node.style.textTransform = item.uppercase ? 'uppercase' : 'none';

  inner.className = item.pill ? 'text-node-inner text-node-pill' : 'text-node-inner';
  inner.style.background = item.pill ? item.pillColor || '#1ed760' : 'transparent';
  if (!node.classList.contains('editing') && inner.textContent !== item.text) {
    inner.textContent = item.text;
  }
}

function updateOverlaySelection() {
  el.overlayLayer.querySelectorAll('[data-kind]').forEach((node) => {
    const match =
      node.dataset.kind === state.selectedKind && node.dataset.id === state.selectedId;
    node.classList.toggle('selected', match);
  });
}

function updateActiveNodeInPlace(kind, id) {
  const node = el.overlayLayer.querySelector(`[data-kind="${kind}"][data-id="${id}"]`);
  if (!node) return false;
  const scale = state.artboardScale;
  if (kind === 'shape') {
    const shape = activeSlide().bg.shapes.find((s) => s.id === id);
    if (!shape) return false;
    applyShapeHandleStyles(node, shape, scale);
    return true;
  }
  const item = activeSlide().texts.find((t) => t.id === id);
  if (!item) return false;
  const inner = node.querySelector('.text-node-inner');
  if (!inner) return false;
  applyTextNodeStyles(node, inner, item, scale);
  return true;
}

function renderOverlay() {
  const slide = activeSlide();
  const scale = state.artboardScale;
  const ratio = ASPECT_RATIOS[state.ratio];
  const wPx = ratio.width * scale;
  const hPx = ratio.height * scale;

  el.overlayLayer.innerHTML = '';

  // 1. Shape drag handles (when visible or shape mode)
  const handlesVisible = state.showShapeHandles || state.interactionMode === 'shape';
  if (handlesVisible && state.interactionMode !== 'text') {
    slide.bg.shapes.forEach((shape, idx) => {
      const handle = document.createElement('div');
      handle.className = 'shape-handle';
      handle.dataset.kind = 'shape';
      handle.dataset.id = shape.id;
      if (state.selectedKind === 'shape' && state.selectedId === shape.id) {
        handle.classList.add('selected');
      }
      handle.style.zIndex = state.interactionMode === 'shape' ? 20 + idx : 5 + idx;

      const dot = document.createElement('div');
      dot.className = 'shape-handle-dot';

      const label = document.createElement('span');
      label.className = 'shape-handle-label';

      handle.appendChild(dot);
      handle.appendChild(label);
      applyShapeHandleStyles(handle, shape, scale);

      handle.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0) return;
        ev.stopPropagation();
        selectItem('shape', shape.id, true, { preserveDom: true });
        startDrag(ev, shape, 'shape', wPx, hPx, handle);
      });

      el.overlayLayer.appendChild(handle);
    });
  }

  // 2. Text zones
  slide.texts.forEach((item, idx) => {
    const node = document.createElement('div');
    node.className = 'text-node';
    node.dataset.kind = 'text';
    node.dataset.id = item.id;
    if (state.selectedKind === 'text' && state.selectedId === item.id) {
      node.classList.add('selected');
    }
    if (state.interactionMode === 'shape') {
      node.style.pointerEvents = 'none';
      node.style.opacity = '0.72';
    }
    node.style.zIndex = 12 + idx;

    const inner = document.createElement('span');
    inner.textContent = item.text;
    node.appendChild(inner);
    applyTextNodeStyles(node, inner, item, scale);

    node.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 || node.classList.contains('editing')) return;
      ev.stopPropagation();
      selectItem('text', item.id, true, { preserveDom: true });
      startDrag(ev, item, 'text', wPx, hPx, node);
    });

    node.addEventListener('dblclick', (ev) => {
      ev.stopPropagation();
      selectItem('text', item.id, true, { preserveDom: true });
      enableInlineTextEdit(node, inner, item);
    });

    el.overlayLayer.appendChild(node);
  });
}

function enableInlineTextEdit(node, inner, item) {
  node.classList.add('editing');
  inner.contentEditable = 'true';
  inner.focus();

  const finish = () => {
    inner.contentEditable = 'false';
    node.classList.remove('editing');
    const updated = inner.innerText.replace(/\r/g, '');
    if (updated !== item.text) {
      pushHistory();
      item.text = updated;
      syncTextInspector();
      renderTextLayersList();
    }
    inner.removeEventListener('blur', finish);
    inner.removeEventListener('keydown', onKey);
  };

  const onKey = (e) => {
    if (e.key === 'Escape') {
      inner.textContent = item.text;
      finish();
    }
  };

  inner.addEventListener('blur', finish);
  inner.addEventListener('keydown', onKey);
}

function startDrag(ev, targetObj, kind, wPx, hPx, domEl) {
  ev.preventDefault();
  const startX = ev.clientX;
  const startY = ev.clientY;
  const origX = targetObj.x;
  const origY = targetObj.y;
  let moved = false;

  if (domEl) {
    domEl.classList.add('dragging');
    try {
      domEl.setPointerCapture(ev.pointerId);
    } catch (_) {
      // Ignore if pointer capture is unavailable
    }
  }

  const onMove = (moveEv) => {
    const dx = moveEv.clientX - startX;
    const dy = moveEv.clientY - startY;
    if (!moved && (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5)) {
      pushHistory();
      moved = true;
    }
    if (!moved) return;

    let nx = origX + dx / wPx;
    let ny = origY + dy / hPx;

    // Gentle snap to center X / center Y
    const snapDist = 0.015;
    const snappedX = Math.abs(nx - 0.5) < snapDist;
    const snappedY = Math.abs(ny - 0.5) < snapDist;
    if (snappedX) nx = 0.5;
    if (snappedY) ny = 0.5;

    el.snapX.classList.toggle('visible', snappedX);
    el.snapY.classList.toggle('visible', snappedY);

    targetObj.x = Math.max(-0.2, Math.min(1.2, nx));
    targetObj.y = Math.max(-0.2, Math.min(1.2, ny));

    if (domEl) {
      domEl.style.left = `${targetObj.x * 100}%`;
      domEl.style.top = `${targetObj.y * 100}%`;
    }

    if (kind === 'shape') {
      scheduleLiveCanvasRender('drag');
    }
  };

  const onUp = () => {
    if (domEl) {
      domEl.classList.remove('dragging');
    }
    el.snapX.classList.remove('visible');
    el.snapY.classList.remove('visible');
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    if (moved) {
      if (kind === 'shape') {
        renderCanvas();
      } else {
        scheduleThumbsRender();
      }
    }
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function selectItem(kind, id, switchTab = false, options = {}) {
  state.selectedKind = kind;
  state.selectedId = id;
  if (switchTab) {
    switchInspectorTab(kind === 'shape' ? 'bg' : 'text');
  }
  if (options.preserveDom) {
    updateOverlaySelection();
  } else {
    renderOverlay();
  }
  renderShapesList();
  renderTextLayersList();
  syncShapeInspector();
  syncTextInspector();
}

// PALETTES & SUGGESTIONS
function renderPalettes() {
  el.paletteGrid.innerHTML = '';
  PALETTES.forEach((pal) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'palette-btn';
    btn.title = `Appliquer la palette ${pal.name}`;

    const swatches = document.createElement('div');
    swatches.className = 'palette-swatches';
    [pal.baseColor, ...pal.colors].forEach((c) => {
      const s = document.createElement('span');
      s.style.background = c;
      swatches.appendChild(s);
    });

    const label = document.createElement('small');
    label.textContent = pal.name;

    btn.appendChild(swatches);
    btn.appendChild(label);
    btn.addEventListener('click', () => applyPalette(pal));
    el.paletteGrid.appendChild(btn);
  });
}

function applyPalette(pal) {
  pushHistory();
  const slide = activeSlide();
  slide.bg.baseColor = pal.baseColor;
  slide.bg.shapes.forEach((shape, i) => {
    shape.color = pal.colors[i % pal.colors.length];
  });
  renderCanvas();
  renderOverlay();
  renderShapesList();
  syncBgInspector();
  syncShapeInspector();
}

function renderSuggestions() {
  const filtered = TEXT_SUGGESTIONS.filter(
    (s) => state.suggestionCategory === 'all' || s.category === state.suggestionCategory
  );
  el.suggestionsCount.textContent = String(filtered.length);
  el.suggestionsList.innerHTML = '';

  filtered.forEach((sug) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'suggestion-card';
    card.innerHTML = `
      <div class="suggestion-top">
        <span class="suggestion-tag">${sug.tag}</span>
        <span class="suggestion-font">${sug.fontFamily.split(',')[0].replace(/'/g, '')}</span>
      </div>
      <div class="suggestion-preview"></div>
    `;
    const preview = card.querySelector('.suggestion-preview');
    preview.textContent = sug.label;
    preview.style.fontFamily = sug.fontFamily;

    card.addEventListener('click', () => {
      pushHistory();
      const slide = activeSlide();
      // Stagger vertical position slightly if multiple texts exist
      const offsetY = 0.25 + ((slide.texts.length * 0.14) % 0.55);
      const node = createTextNode({
        text: sug.text,
        x: 0.5,
        y: offsetY,
        fontFamily: sug.fontFamily,
        fontSize: sug.fontSize,
        fontWeight: sug.fontWeight,
        lineHeight: sug.lineHeight,
        letterSpacing: sug.letterSpacing,
        color: sug.color,
        align: sug.align,
        uppercase: sug.uppercase,
        pill: sug.pill,
        pillColor: sug.pillColor,
        maxWidth: sug.maxWidth,
      });
      slide.texts.push(node);
      selectItem('text', node.id, true);
      scheduleThumbsRender();
    });

    el.suggestionsList.appendChild(card);
  });
}

// SLIDES LIST
function renderSlidesList() {
  el.slidesList.innerHTML = '';
  state.slides.forEach((slide, idx) => {
    const card = document.createElement('div');
    card.className = 'slide-card' + (idx === state.activeSlideIndex ? ' active' : '');

    const thumb = document.createElement('div');
    thumb.className = 'slide-thumb';
    const thumbCanvas = document.createElement('canvas');
    renderBackgroundToCanvas(thumbCanvas, slide, '9:16', { quality: 'preview' });
    thumb.appendChild(thumbCanvas);

    const meta = document.createElement('div');
    meta.className = 'slide-meta';

    const name = document.createElement('span');
    name.className = 'slide-name';
    name.textContent = slide.name;

    const actions = document.createElement('div');
    actions.className = 'slide-actions';

    const dupBtn = document.createElement('button');
    dupBtn.type = 'button';
    dupBtn.title = 'Dupliquer la slide';
    dupBtn.textContent = '⧉';
    dupBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      pushHistory();
      const clone = JSON.parse(JSON.stringify(slide));
      clone.id = nextId('slide');
      clone.name = `${slide.name} (copie)`;
      clone.bg.shapes.forEach((s) => (s.id = nextId('shape')));
      clone.texts.forEach((t) => (t.id = nextId('txt')));
      state.slides.splice(idx + 1, 0, clone);
      state.activeSlideIndex = idx + 1;
      state.selectedId = clone.texts[0]?.id || clone.bg.shapes[0]?.id || null;
      state.selectedKind = clone.texts[0] ? 'text' : 'shape';
      renderAll();
    });

    actions.appendChild(dupBtn);

    if (state.slides.length > 1) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'del';
      delBtn.title = 'Supprimer la slide';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        pushHistory();
        state.slides.splice(idx, 1);
        state.activeSlideIndex = Math.max(0, Math.min(state.activeSlideIndex, state.slides.length - 1));
        const curr = activeSlide();
        state.selectedKind = curr.texts.length ? 'text' : 'shape';
        state.selectedId = curr.texts[0]?.id || curr.bg.shapes[0]?.id || null;
        renderAll();
      });
      actions.appendChild(delBtn);
    }

    meta.appendChild(name);
    meta.appendChild(actions);

    card.appendChild(thumb);
    card.appendChild(meta);
    card.addEventListener('click', () => {
      state.activeSlideIndex = idx;
      const curr = activeSlide();
      state.selectedKind = curr.texts.length ? 'text' : 'shape';
      state.selectedId = curr.texts[0]?.id || curr.bg.shapes[0]?.id || null;
      renderAll();
    });

    el.slidesList.appendChild(card);
  });
}

// LAYERS LISTS
function renderShapesList() {
  const shapes = activeSlide().bg.shapes;
  el.shapesList.innerHTML = '';

  if (shapes.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-hint';
    empty.textContent = 'Aucune forme. Ajoutez-en une ci-dessus.';
    el.shapesList.appendChild(empty);
    return;
  }

  [...shapes].reverse().forEach((shape) => {
    const item = document.createElement('div');
    item.className =
      'layer-item' +
      (state.selectedKind === 'shape' && state.selectedId === shape.id ? ' selected' : '');
    item.innerHTML = `
      <div class="layer-left">
        <span class="layer-dot" style="background:${shape.color}"></span>
        <span class="layer-title">${SHAPE_LABELS[shape.type] || shape.type}</span>
      </div>
      <span class="layer-sub">${Math.round(shape.size)}px</span>
    `;
    item.addEventListener('click', () => selectItem('shape', shape.id, true));
    el.shapesList.appendChild(item);
  });
}

function renderTextLayersList() {
  const texts = activeSlide().texts;
  el.textLayersList.innerHTML = '';

  if (texts.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-hint';
    empty.textContent = 'Aucun texte sur cette image.';
    el.textLayersList.appendChild(empty);
    return;
  }

  [...texts].reverse().forEach((txt) => {
    const item = document.createElement('div');
    item.className =
      'layer-item' +
      (state.selectedKind === 'text' && state.selectedId === txt.id ? ' selected' : '');
    const previewLine = (txt.text || 'Texte vide').split('\n')[0];
    item.innerHTML = `
      <div class="layer-left">
        <span class="layer-dot" style="background:${txt.pill ? txt.pillColor : txt.color}"></span>
        <span class="layer-title"></span>
      </div>
      <span class="layer-sub">${txt.fontSize}px</span>
    `;
    item.querySelector('.layer-title').textContent = previewLine;
    item.addEventListener('click', () => selectItem('text', txt.id, true));
    el.textLayersList.appendChild(item);
  });
}

// INSPECTOR SYNC
function syncBgInspector() {
  const { bg } = activeSlide();
  el.baseColorInput.value = bg.baseColor;
  el.baseColorHex.textContent = bg.baseColor;
  el.blurRange.value = bg.blur;
  el.blurValueLabel.textContent = `${bg.blur} px`;
  el.grainRange.value = bg.grain;
  el.grainValueLabel.textContent = `${bg.grain}%`;
  el.grainSizeRange.value = bg.grainSize;
  el.grainSizeLabel.textContent = `${bg.grainSize}x`;
  el.vignetteRange.value = bg.vignette;
  el.vignetteLabel.textContent = `${bg.vignette}%`;
  el.grainMonoCheck.checked = bg.grainMono !== false;
}

function syncShapeInspector() {
  const shape = getSelectedShape();
  el.shapePropsFields.hidden = !shape;
  el.shapeEmptyHint.hidden = !!shape;
  [el.btnShapeUp, el.btnShapeDown, el.btnShapeDup, el.btnShapeDel].forEach(
    (b) => (b.disabled = !shape)
  );
  if (!shape) return;

  el.shapeTypeSelect.value = shape.type;
  el.shapeColorInput.value = shape.color;
  el.shapeColorHex.textContent = shape.color;
  el.shapeBlendSelect.value = shape.blend || 'screen';
  el.shapeSizeRange.value = shape.size;
  el.shapeSizeLabel.textContent = `${shape.size} px`;
  el.shapeScaleXRange.value = shape.scaleX ?? 1;
  el.shapeScaleXLabel.textContent = Number(shape.scaleX ?? 1).toFixed(2);
  el.shapeScaleYRange.value = shape.scaleY ?? 1;
  el.shapeScaleYLabel.textContent = Number(shape.scaleY ?? 1).toFixed(2);
  el.shapeRotRange.value = shape.rotation ?? 0;
  el.shapeRotLabel.textContent = `${shape.rotation ?? 0}°`;
  el.shapeOpacityRange.value = Math.round((shape.opacity ?? 0.85) * 100);
  el.shapeOpacityLabel.textContent = `${Math.round((shape.opacity ?? 0.85) * 100)}%`;
  el.shapeExtraBlurRange.value = shape.extraBlur ?? 0;
  el.shapeExtraBlurLabel.textContent = `${shape.extraBlur ?? 0} px`;
}

function syncTextInspector() {
  const txt = getSelectedText();
  el.textPropsFields.hidden = !txt;
  el.textEmptyHint.hidden = !!txt;
  [el.btnTextCenter, el.btnTextDup, el.btnTextDel].forEach((b) => (b.disabled = !txt));
  if (!txt) return;

  el.textContentInput.value = txt.text;
  el.textFontSelect.value = txt.fontFamily;
  el.textSizeNumber.value = txt.fontSize;
  el.textSizeRange.value = Math.min(240, txt.fontSize);
  el.textWeightSelect.value = String(txt.fontWeight || '700');
  el.textLineHeightRange.value = txt.lineHeight ?? 1.08;
  el.textLineHeightLabel.textContent = Number(txt.lineHeight ?? 1.08).toFixed(2);
  el.textTrackingRange.value = txt.letterSpacing ?? 0;
  el.textTrackingLabel.textContent = `${txt.letterSpacing ?? 0} px`;
  el.textWidthRange.value = txt.maxWidth ?? 86;
  el.textWidthLabel.textContent = `${txt.maxWidth ?? 86}%`;
  el.textRotRange.value = txt.rotation ?? 0;
  el.textRotLabel.textContent = `${txt.rotation ?? 0}°`;
  el.textColorInput.value = txt.color || '#ffffff';
  el.textColorHex.textContent = txt.color || '#ffffff';
  el.textPillCheck.checked = !!txt.pill;
  el.textPillColorWrap.style.opacity = txt.pill ? '1' : '0.4';
  el.textPillColorInput.value = txt.pillColor || '#1ed760';
  el.textPillColorHex.textContent = txt.pillColor || '#1ed760';
  el.textUpperCheck.checked = !!txt.uppercase;

  el.textAlignGroup.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.align === (txt.align || 'center'));
  });
}

function renderAll() {
  renderCanvas();
  renderOverlay();
  renderSlidesList();
  renderShapesList();
  renderTextLayersList();
  syncBgInspector();
  syncShapeInspector();
  syncTextInspector();
}

// BIND EVENTS
function bindEvents() {
  // Aspect ratio
  el.aspectRatioControl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-ratio]');
    if (!btn) return;
    state.ratio = btn.dataset.ratio;
    el.aspectRatioControl.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    fitArtboard();
    renderCanvas();
  });

  // Interaction mode
  el.interactionModeControl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    state.interactionMode = btn.dataset.mode;
    el.interactionModeControl.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    if (state.interactionMode === 'shape') {
      el.stageStatus.textContent = 'Mode Formes : glissez directement les orbes et formes floutées.';
    } else if (state.interactionMode === 'text') {
      el.stageStatus.textContent = 'Mode Textes : glissez ou double-cliquez sur les zones de texte.';
    } else {
      el.stageStatus.textContent = 'Glissez les formes géométriques ou les zones de texte directement sur l’image.';
    }
    renderOverlay();
  });

  el.btnToggleHandles.classList.toggle('active', state.showShapeHandles);
  el.btnToggleHandles.addEventListener('click', () => {
    state.showShapeHandles = !state.showShapeHandles;
    el.btnToggleHandles.classList.toggle('active', state.showShapeHandles);
    renderOverlay();
  });

  // Undo & Keyboard Ctrl+Z
  el.btnUndo.addEventListener('click', undo);
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      undo();
    }
  });

  // Randomize background
  el.btnRandomize.addEventListener('click', () => {
    pushHistory();
    const slide = activeSlide();
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const types = ['circle', 'roundedRect', 'pill', 'triangle', 'star', 'ring'];
    const count = 3 + Math.floor(Math.random() * 3);
    slide.bg.baseColor = pal.baseColor;
    slide.bg.blur = 72 + Math.floor(Math.random() * 56);
    slide.bg.grain = 30 + Math.floor(Math.random() * 32);
    slide.bg.shapes = Array.from({ length: count }, (_, idx) =>
      createShape(types[Math.floor(Math.random() * types.length)], {
        x: 0.12 + Math.random() * 0.76,
        y: 0.12 + Math.random() * 0.76,
        size: 380 + Math.round(Math.random() * 440),
        scaleX: Number((0.75 + Math.random() * 0.85).toFixed(2)),
        scaleY: Number((0.75 + Math.random() * 0.85).toFixed(2)),
        rotation: Math.floor(Math.random() * 180) - 90,
        color: pal.colors[idx % pal.colors.length],
        opacity: Number((0.6 + Math.random() * 0.35).toFixed(2)),
        blend: 'screen',
      })
    );
    state.selectedKind = 'shape';
    state.selectedId = slide.bg.shapes[0].id;
    renderAll();
  });

  // Add Slide
  el.btnAddSlide.addEventListener('click', () => {
    pushHistory();
    const pal = PALETTES[state.slides.length % PALETTES.length];
    const newSlide = {
      id: nextId('slide'),
      name: `Slide ${state.slides.length + 1}`,
      bg: {
        baseColor: pal.baseColor,
        blur: 90,
        grain: 40,
        grainSize: 1.5,
        grainMono: true,
        vignette: 30,
        shapes: [
          createShape('circle', { x: 0.25, y: 0.3, size: 600, color: pal.colors[0] }),
          createShape('pill', { x: 0.72, y: 0.68, size: 580, rotation: -22, color: pal.colors[1] }),
        ],
      },
      texts: [
        createTextNode({
          text: 'TON TITRE\nWRAPPED 2027',
          x: 0.5,
          y: 0.45,
          fontFamily: "'Unbounded', sans-serif",
          fontSize: 78,
          fontWeight: '800',
          color: '#ffffff',
        }),
      ],
    };
    state.slides.push(newSlide);
    state.activeSlideIndex = state.slides.length - 1;
    state.selectedKind = 'text';
    state.selectedId = newSlide.texts[0].id;
    renderAll();
  });

  // Suggestions filter
  el.suggestionFilters.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    state.suggestionCategory = chip.dataset.cat;
    el.suggestionFilters.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
    renderSuggestions();
  });

  // Inspector Tabs
  el.inspectorTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    switchInspectorTab(btn.dataset.tab);
  });

  // Background property listeners
  const bindBgInput = (inputEl, handler, needsHistoryOnChange = true) => {
    if (needsHistoryOnChange) {
      inputEl.addEventListener('pointerdown', pushHistory);
    }
    inputEl.addEventListener('input', () => {
      handler(inputEl);
      scheduleLiveCanvasRender('drag');
      syncBgInspector();
    });
    inputEl.addEventListener('change', () => {
      renderCanvas();
    });
  };

  bindBgInput(el.baseColorInput, (inp) => {
    activeSlide().bg.baseColor = inp.value;
  });
  bindBgInput(el.blurRange, (inp) => {
    activeSlide().bg.blur = Number(inp.value);
  });
  bindBgInput(el.grainRange, (inp) => {
    activeSlide().bg.grain = Number(inp.value);
  });
  bindBgInput(el.grainSizeRange, (inp) => {
    activeSlide().bg.grainSize = Number(inp.value);
  });
  bindBgInput(el.vignetteRange, (inp) => {
    activeSlide().bg.vignette = Number(inp.value);
  });
  el.grainMonoCheck.addEventListener('change', () => {
    pushHistory();
    activeSlide().bg.grainMono = el.grainMonoCheck.checked;
    renderCanvas();
  });

  // Add Shape buttons
  el.shapeAddBar.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-shape]');
    if (!btn) return;
    pushHistory();
    const slide = activeSlide();
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const color = pal.colors[slide.bg.shapes.length % pal.colors.length];
    const shape = createShape(btn.dataset.shape, {
      x: 0.3 + Math.random() * 0.4,
      y: 0.3 + Math.random() * 0.4,
      color,
    });
    slide.bg.shapes.push(shape);
    selectItem('shape', shape.id, true);
    renderCanvas();
  });

  // Shape property listeners
  const bindShapeInput = (inputEl, handler) => {
    inputEl.addEventListener('pointerdown', pushHistory);
    inputEl.addEventListener('input', () => {
      const shape = getSelectedShape();
      if (!shape) return;
      handler(shape, inputEl);
      scheduleLiveCanvasRender('drag');
      if (!updateActiveNodeInPlace('shape', shape.id)) {
        renderOverlay();
      }
      renderShapesList();
      syncShapeInspector();
    });
    inputEl.addEventListener('change', () => {
      renderCanvas();
    });
  };

  el.shapeTypeSelect.addEventListener('change', () => {
    const shape = getSelectedShape();
    if (!shape) return;
    pushHistory();
    shape.type = el.shapeTypeSelect.value;
    renderCanvas();
    renderOverlay();
    renderShapesList();
  });

  el.shapeBlendSelect.addEventListener('change', () => {
    const shape = getSelectedShape();
    if (!shape) return;
    pushHistory();
    shape.blend = el.shapeBlendSelect.value;
    renderCanvas();
  });

  bindShapeInput(el.shapeColorInput, (s, inp) => (s.color = inp.value));
  bindShapeInput(el.shapeSizeRange, (s, inp) => (s.size = Number(inp.value)));
  bindShapeInput(el.shapeScaleXRange, (s, inp) => (s.scaleX = Number(inp.value)));
  bindShapeInput(el.shapeScaleYRange, (s, inp) => (s.scaleY = Number(inp.value)));
  bindShapeInput(el.shapeRotRange, (s, inp) => (s.rotation = Number(inp.value)));
  bindShapeInput(el.shapeOpacityRange, (s, inp) => (s.opacity = Number(inp.value) / 100));
  bindShapeInput(el.shapeExtraBlurRange, (s, inp) => (s.extraBlur = Number(inp.value)));

  // Shape layer actions
  const moveShape = (dir) => {
    const shapes = activeSlide().bg.shapes;
    const idx = shapes.findIndex((s) => s.id === state.selectedId);
    if (idx < 0) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= shapes.length) return;
    pushHistory();
    const [moved] = shapes.splice(idx, 1);
    shapes.splice(targetIdx, 0, moved);
    renderCanvas();
    renderOverlay();
    renderShapesList();
  };

  el.btnShapeUp.addEventListener('click', () => moveShape(1));
  el.btnShapeDown.addEventListener('click', () => moveShape(-1));
  el.btnShapeDup.addEventListener('click', () => {
    const shape = getSelectedShape();
    if (!shape) return;
    pushHistory();
    const clone = { ...shape, id: nextId('shape'), x: Math.min(0.95, shape.x + 0.06), y: Math.min(0.95, shape.y + 0.06) };
    activeSlide().bg.shapes.push(clone);
    selectItem('shape', clone.id, true);
    renderCanvas();
  });
  el.btnShapeDel.addEventListener('click', () => {
    const shapes = activeSlide().bg.shapes;
    const idx = shapes.findIndex((s) => s.id === state.selectedId);
    if (idx < 0) return;
    pushHistory();
    shapes.splice(idx, 1);
    state.selectedId = shapes[shapes.length - 1]?.id || null;
    renderAll();
  });

  // Add Text button
  const addCustomText = () => {
    pushHistory();
    const node = createTextNode({
      text: 'TON TEXTE ICI',
      x: 0.5,
      y: 0.5,
    });
    activeSlide().texts.push(node);
    selectItem('text', node.id, true);
    scheduleThumbsRender();
  };
  el.btnAddCustomText.addEventListener('click', addCustomText);
  el.btnAddTextRight.addEventListener('click', addCustomText);

  // Text property listeners
  let textHistoryTimeout = null;
  el.textContentInput.addEventListener('input', () => {
    const txt = getSelectedText();
    if (!txt) return;
    if (!textHistoryTimeout) pushHistory();
    clearTimeout(textHistoryTimeout);
    textHistoryTimeout = setTimeout(() => (textHistoryTimeout = null), 600);
    txt.text = el.textContentInput.value;
    if (!updateActiveNodeInPlace('text', txt.id)) {
      renderOverlay();
    }
    renderTextLayersList();
  });

  el.textFontSelect.addEventListener('change', () => {
    const txt = getSelectedText();
    if (!txt) return;
    pushHistory();
    txt.fontFamily = el.textFontSelect.value;
    if (!updateActiveNodeInPlace('text', txt.id)) {
      renderOverlay();
    }
  });

  el.textWeightSelect.addEventListener('change', () => {
    const txt = getSelectedText();
    if (!txt) return;
    pushHistory();
    txt.fontWeight = el.textWeightSelect.value;
    if (!updateActiveNodeInPlace('text', txt.id)) {
      renderOverlay();
    }
  });

  const bindTextRange = (inputEl, handler) => {
    inputEl.addEventListener('pointerdown', pushHistory);
    inputEl.addEventListener('input', () => {
      const txt = getSelectedText();
      if (!txt) return;
      handler(txt, inputEl);
      if (!updateActiveNodeInPlace('text', txt.id)) {
        renderOverlay();
      }
      renderTextLayersList();
      syncTextInspector();
    });
  };

  bindTextRange(el.textSizeRange, (t, inp) => (t.fontSize = Number(inp.value)));
  el.textSizeNumber.addEventListener('change', () => {
    const txt = getSelectedText();
    if (!txt) return;
    pushHistory();
    txt.fontSize = Math.max(12, Math.min(300, Number(el.textSizeNumber.value) || 48));
    renderOverlay();
    renderTextLayersList();
    syncTextInspector();
  });

  bindTextRange(el.textLineHeightRange, (t, inp) => (t.lineHeight = Number(inp.value)));
  bindTextRange(el.textTrackingRange, (t, inp) => (t.letterSpacing = Number(inp.value)));
  bindTextRange(el.textWidthRange, (t, inp) => (t.maxWidth = Number(inp.value)));
  bindTextRange(el.textRotRange, (t, inp) => (t.rotation = Number(inp.value)));
  bindTextRange(el.textColorInput, (t, inp) => (t.color = inp.value));
  bindTextRange(el.textPillColorInput, (t, inp) => (t.pillColor = inp.value));

  el.textPillCheck.addEventListener('change', () => {
    const txt = getSelectedText();
    if (!txt) return;
    pushHistory();
    txt.pill = el.textPillCheck.checked;
    renderOverlay();
    renderTextLayersList();
    syncTextInspector();
  });

  el.textUpperCheck.addEventListener('change', () => {
    const txt = getSelectedText();
    if (!txt) return;
    pushHistory();
    txt.uppercase = el.textUpperCheck.checked;
    renderOverlay();
  });

  el.textAlignGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-align]');
    if (!btn) return;
    const txt = getSelectedText();
    if (!txt) return;
    pushHistory();
    txt.align = btn.dataset.align;
    renderOverlay();
    syncTextInspector();
  });

  el.btnTextCenter.addEventListener('click', () => {
    const txt = getSelectedText();
    if (!txt) return;
    pushHistory();
    txt.x = 0.5;
    renderOverlay();
  });

  el.btnTextDup.addEventListener('click', () => {
    const txt = getSelectedText();
    if (!txt) return;
    pushHistory();
    const clone = { ...txt, id: nextId('txt'), y: Math.min(0.92, txt.y + 0.08) };
    activeSlide().texts.push(clone);
    selectItem('text', clone.id, true);
  });

  el.btnTextDel.addEventListener('click', () => {
    const texts = activeSlide().texts;
    const idx = texts.findIndex((t) => t.id === state.selectedId);
    if (idx < 0) return;
    pushHistory();
    texts.splice(idx, 1);
    state.selectedId = texts[texts.length - 1]?.id || null;
    renderAll();
  });

  // Export Current & All
  el.btnExportCurrent.addEventListener('click', async () => {
    const prevText = el.btnExportCurrent.textContent;
    el.btnExportCurrent.textContent = 'Exportation...';
    el.btnExportCurrent.disabled = true;
    try {
      const slide = activeSlide();
      const dataUrl = await exportSlideToPng(slide, state.ratio);
      downloadDataUrl(dataUrl, `wrapped-2027-${state.activeSlideIndex + 1}.png`);
    } finally {
      el.btnExportCurrent.textContent = prevText;
      el.btnExportCurrent.disabled = false;
    }
  });

  el.btnExportAll.addEventListener('click', async () => {
    const prevText = el.btnExportAll.textContent;
    el.btnExportAll.textContent = 'Exportation...';
    el.btnExportAll.disabled = true;
    try {
      for (let i = 0; i < state.slides.length; i++) {
        const dataUrl = await exportSlideToPng(state.slides[i], state.ratio);
        downloadDataUrl(dataUrl, `wrapped-2027-slide-${i + 1}.png`);
        await new Promise((r) => setTimeout(r, 180));
      }
    } finally {
      el.btnExportAll.textContent = prevText;
      el.btnExportAll.disabled = false;
    }
  });

  // Direct background click-and-drag for blurred shapes anywhere on the artboard
  el.overlayLayer.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || state.interactionMode === 'text') return;
    if (ev.target !== el.overlayLayer) return;

    const shapes = activeSlide().bg.shapes;
    if (!shapes.length) return;

    const rect = el.overlayLayer.getBoundingClientRect();
    const nx = (ev.clientX - rect.left) / rect.width;
    const ny = (ev.clientY - rect.top) / rect.height;

    let bestShape = null;
    let bestScore = Infinity;
    for (let i = shapes.length - 1; i >= 0; i--) {
      const s = shapes[i];
      const d = Math.hypot(nx - s.x, ny - s.y);
      if (d < bestScore) {
        bestScore = d;
        bestShape = s;
      }
    }

    if (bestShape && (state.interactionMode === 'shape' || bestScore < 0.42)) {
      selectItem('shape', bestShape.id, true, { preserveDom: true });
      const handleEl = el.overlayLayer.querySelector(
        `[data-kind="shape"][data-id="${bestShape.id}"]`
      );
      startDrag(ev, bestShape, 'shape', rect.width, rect.height, handleEl);
    }
  });

  // Resize observer
  const ro = new ResizeObserver(() => fitArtboard());
  ro.observe(el.canvasViewport);
}

function downloadDataUrl(dataUrl, filename) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// INIT
renderPalettes();
renderSuggestions();
bindEvents();
fitArtboard();
renderAll();
})();
