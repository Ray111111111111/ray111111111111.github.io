'use strict';

const lab = globalThis.NanoFab;
const byId = id => document.getElementById(id);
const percent = value => (100 * value).toFixed(1) + '%';
const signed = value => (value > 0 ? '+' : '') + value;
const geometry = values => values.map(value => signed(value * lab.DX)).join(' / ') + ' nm';
const settings = { ...lab.defaults };
const original = [0, 0, 0];
const state = {
  key: 'corner', params: [...original], source: 'Original', view: 'print', brush: null,
  cursor: [Math.floor(lab.N / 2), Math.floor(lab.N / 2)], drawn: null, undo: [], span: .15,
  target: null, mask: null, field: null, opticalDirty: true, maskDirty: true, scheduled: false,
  busy: false, study: null, chartFocus: null
};
const channels = [
  { name: 'Original', color: '#596899', dash: [5, 4] },
  { name: 'Nominal optimization', color: '#a05a2f', dash: [2, 3] },
  { name: 'Robust optimization', color: '#6a3baa', dash: [] }
];
const colors = {
  target: [174, 172, 255], mask: [104, 221, 206], wafer: [255, 189, 135],
  extra: [255, 140, 83], matched: [92, 76, 123]
};
const canvases = [byId('targetCanvas'), byId('maskCanvas'), byId('waferCanvas')];
const inputs = new Map();
const makeContext = element => element.getContext('2d');
const plots = canvases.map(makeContext);
const stageBuffer = document.createElement('canvas');
stageBuffer.width = stageBuffer.height = lab.CROP;
const buffer = makeContext(stageBuffer);
const pixels = buffer.createImageData(lab.CROP, lab.CROP);
const imageScale = canvases[0].width / lab.CROP;

function range(container, label, key, min, max, step, initial, display, onChange) {
  const field = byId(container);
  const name = document.createElement('label');
  const output = document.createElement('output');
  const input = document.createElement('input');
  Object.assign(input, { id: key, type: 'range', min, max, step, value: initial });
  name.htmlFor = key;
  output.setAttribute('for', key);
  name.append(label, output);
  field.append(name, input);
  function update(value) {
    input.value = value;
    output.value = display(Number(input.value));
    input.setAttribute('aria-valuetext', output.value);
  }
  inputs.set(key, { input, update });
  update(initial);
  input.addEventListener('input', () => {
    const value = Number(input.value);
    update(value);
    onChange(value);
  });
}

function changeOptics(key, value) {
  settings[key] = value;
  if (key === 'wavelength' || key === 'na') state.opticalDirty = true;
  if (state.source.includes('optimized')) state.source = 'Previous optimization';
  byId('searchStatus').textContent = 'Searches width, end and corner corrections.';
  updateStudySettings();
  schedule();
}

range('controlWavelength', 'Wavelength λ', 'wavelength', 193, 435, 1, settings.wavelength, v => v + ' nm', v => changeOptics('wavelength', v));
range('controlNa', 'Numerical aperture', 'na', .4, 1.35, .01, settings.na, v => v.toFixed(2), v => changeOptics('na', v));
range('controlDose', 'Relative dose', 'dose', .6, 1.4, .01, settings.dose, v => v.toFixed(2) + '×', v => changeOptics('dose', v));
range('controlThreshold', 'Resist threshold', 'threshold', .2, .65, .01, settings.threshold, v => v.toFixed(2), v => changeOptics('threshold', v));
const labels = ['Width bias', 'End bias', 'Corner serif'];
['Bias', 'End', 'Serif'].forEach((name, i) => {
  range('control' + name, labels[i], name.toLowerCase(), ...lab.bounds[i], 1, 0, v => signed(v * lab.DX) + ' nm', v => {
    state.params[i] = v;
    setGeometry(state.params, 'Manual correction');
  });
});
range('controlSpan', 'Dose variation', 'span', .05, .3, .01, state.span, v => '±' + Math.round(v * 100) + '%', v => {
  state.span = v;
  updateStudySettings();
});

function patternThumbnail(key) {
  const thumb = document.createElement('canvas');
  thumb.width = thumb.height = 22;
  const context = makeContext(thumb), mask = lab.buildMask(key, original);
  context.fillStyle = '#7651a0';
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 22; x++) {
      const py = 30 + Math.floor(y * 68 / 22), px = 30 + Math.floor(x * 68 / 22);
      if (mask[py * lab.N + px]) context.fillRect(x, y, 1, 1);
    }
  }
  return thumb;
}

for (const [key, item] of Object.entries(lab.patterns)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sample';
  button.dataset.key = key;
  const glyph = document.createElement('span');
  glyph.className = 'sample-glyph';
  glyph.setAttribute('aria-hidden', 'true');
  glyph.append(patternThumbnail(key));
  button.append(glyph, item.name);
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => selectPattern(key));
  byId('samples').append(button);
  const option = document.createElement('option');
  option.value = key;
  option.textContent = item.name;
  byId('studyPattern').append(option);
}

function selectPattern(key) {
  state.key = key;
  state.target = lab.buildMask(key, original);
  for (const button of byId('samples').children) button.setAttribute('aria-pressed', String(button.dataset.key === key));
  byId('hintTitle').textContent = lab.patterns[key].name;
  byId('hintText').textContent = lab.patterns[key].description;
  byId('studyPattern').value = key;
  setGeometry(original, 'Original');
  updateStudySettings();
}

function setGeometry(values, source) {
  state.params = [...values];
  state.source = source;
  state.drawn = null;
  state.undo = [];
  ['bias', 'end', 'serif'].forEach((key, i) => inputs.get(key).update(values[i]));
  byId('searchStatus').textContent = 'Searches width, end and corner corrections.';
  state.maskDirty = true;
  schedule();
}

function updateFields() {
  if (state.maskDirty) {
    state.mask = state.drawn || lab.buildMask(state.key, state.params);
    state.maskDirty = false;
    state.opticalDirty = true;
  }
  if (state.opticalDirty) {
    state.field = lab.aerial(state.mask, settings);
    state.opticalDirty = false;
  }
}

function schedule() {
  if (state.scheduled) return;
  state.scheduled = true;
  requestAnimationFrame(() => {
    updateFields();
    redraw();
    state.scheduled = false;
  });
}

function drawCanvas(ctx, image, color, mode) {
  const data = pixels.data;
  for (let y = 0; y < lab.CROP; y++) {
    for (let x = 0; x < lab.CROP; x++) {
      const source = (y + lab.OFFSET) * lab.N + x + lab.OFFSET;
      const index = 4 * (y * lab.CROP + x);
      const grid = Number((x + lab.OFFSET) % 8 === 0 || (y + lab.OFFSET) % 8 === 0);
      let r = 23 + grid * 10, g = 19 + grid * 8, b = 35 + grid * 13;
      if (mode === 'intensity') {
        const t = Math.min(1, Math.sqrt(image[source] * settings.dose));
        r += 232 * t ** 1.45; g += 173 * t ** 2.5;
        b += 89 * t + 51 * Math.sin(Math.PI * t);
      } else if (mode === 'error') {
        const desired = state.target[source];
        if (image[source] && desired) [r, g, b] = colors.matched;
        if (image[source] && !desired) [r, g, b] = colors.extra;
        if (!image[source] && desired) [r, g, b] = colors.target;
      } else if (image[source]) [r, g, b] = color;
      data[index] = r; data[index + 1] = g; data[index + 2] = b; data[index + 3] = 255;
    }
  }
  buffer.putImageData(pixels, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(stageBuffer, 0, 0, ctx.canvas.width, ctx.canvas.height);
}

function redraw() {
  const printed = lab.develop(state.field, settings.dose, settings.threshold);
  const values = lab.metrics(state.target, state.field, settings.dose, settings.threshold);
  drawCanvas(plots[0], state.target, colors.target);
  drawCanvas(plots[1], state.mask, colors.mask);
  drawCanvas(plots[2], state.view === 'intensity' ? state.field : printed, colors.wafer, state.view);
  if (state.brush && document.activeElement === canvases[1]) {
    const [x, y] = state.cursor.map(v => (v - lab.OFFSET) * imageScale);
    plots[1].strokeStyle = state.brush === 'draw' ? '#fff' : '#ffab79';
    plots[1].lineWidth = 1.5;
    plots[1].strokeRect(x - 3 * imageScale, y - 3 * imageScale, 7 * imageScale, 7 * imageScale);
  }
  byId('iouValue').textContent = percent(values.iou);
  byId('areaValue').textContent = values.areaError === null ? '—' : signed(Number((100 * values.areaError).toFixed(1))) + '%';
  byId('cutoffValue').textContent = (1000 * settings.na / settings.wavelength).toFixed(2);
  byId('maskState').textContent = state.source.toUpperCase();
  byId('maskCaption').textContent = state.drawn ? 'Brush-edited mask' : 'Binary mask transmission';
  byId('undo').disabled = state.busy || !state.undo.length;
}

function showPanel(panel) {
  byId('panelImages').dataset.panel = panel;
  for (const button of byId('panelSwitcher').children) {
    button.setAttribute('aria-pressed', String(button.dataset.panel === panel));
  }
}

byId('panelSwitcher').addEventListener('click', event => {
  const button = event.target.closest('[data-panel]');
  if (button) showPanel(button.dataset.panel);
});

byId('viewModes').addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (!button) return;
  state.view = button.dataset.view;
  for (const current of byId('viewModes').children) current.setAttribute('aria-pressed', String(current === button));
  const views = {
    print: ['<i class="dot wafer-color"></i> Cleared resist', 'Regions cleared in positive resist'],
    error: ['<i class="dot target-color"></i> Missing <i class="dot extra-color"></i> Excess', 'Blue and orange mark disagreement'],
    intensity: ['Dose × intensity · scale 0–1', 'Aerial exposure before development']
  };
  byId('legend').innerHTML = views[state.view][0];
  byId('waferCaption').textContent = views[state.view][1];
  showPanel('wafer');
  schedule();
});

function brushMode(mode) {
  state.brush = state.brush === mode ? null : mode;
  for (const key of ['draw', 'erase']) byId(key).setAttribute('aria-pressed', String(state.brush === key));
  byId('brushHelp').hidden = !state.brush;
  canvases[1].tabIndex = state.brush ? 0 : -1;
  canvases[1].classList.toggle('drawing', Boolean(state.brush));
  if (state.brush) {
    showPanel('mask');
    if (window.matchMedia?.('(max-width: 520px)').matches) {
      canvases[1].scrollIntoView({ block: 'center' });
    }
  }
  schedule();
}

for (const key of ['draw', 'erase']) byId(key).addEventListener('click', () => brushMode(key));
byId('undo').addEventListener('click', () => {
  const previous = state.undo.pop();
  if (!previous) return;
  state.drawn = previous.drawn;
  state.source = previous.source;
  state.maskDirty = true;
  schedule();
});
function startStroke() {
  updateFields();
  state.undo.push({ drawn: state.drawn?.slice() || null, source: state.source });
  if (state.undo.length > 25) state.undo.shift();
  state.drawn = state.mask.slice();
  state.source = 'Brush edit';
}
function stamp(x, y) {
  const min = lab.OFFSET + 3, max = lab.OFFSET + lab.CROP - 4;
  state.cursor = [x, y].map(v => Math.max(min, Math.min(max, v)));
  lab.paint(state.drawn, ...state.cursor, 3, state.brush === 'draw' ? 1 : 0);
  state.maskDirty = true;
  schedule();
}
function pointerPosition(event) {
  const rect = canvases[1].getBoundingClientRect();
  return [event.clientX - rect.left, event.clientY - rect.top].map((v, i) =>
    Math.floor(v * lab.CROP / (i === 0 ? rect.width : rect.height)) + lab.OFFSET
  ).map(v => Math.max(lab.OFFSET + 3, Math.min(lab.OFFSET + lab.CROP - 4, v)));
}
canvases[1].addEventListener('pointerdown', event => {
  if (!state.brush || state.busy || event.button !== 0 || !event.isPrimary) return;
  canvases[1].focus();
  canvases[1].setPointerCapture(event.pointerId);
  startStroke();
  stamp(...pointerPosition(event));
});
canvases[1].addEventListener('pointermove', event => {
  if (!state.brush || state.busy || !canvases[1].hasPointerCapture(event.pointerId)) return;
  const [x, y] = pointerPosition(event), [px, py] = state.cursor;
  const steps = Math.max(Math.abs(x - px), Math.abs(y - py), 1);
  for (let step = 1; step <= steps; step++) stamp(Math.round(px + (x - px) * step / steps), Math.round(py + (y - py) * step / steps));
});
canvases[1].addEventListener('keydown', event => {
  if (!state.brush || state.busy) return;
  const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (event.key === ' ') {
    event.preventDefault();
    startStroke();
    stamp(...state.cursor);
  } else if (moves[event.key]) {
    event.preventDefault();
    state.cursor = state.cursor.map((v, i) => Math.max(lab.OFFSET + 3, Math.min(lab.OFFSET + lab.CROP - 4, v + moves[event.key][i])));
    schedule();
  }
});
canvases[1].addEventListener('focus', schedule);
canvases[1].addEventListener('blur', schedule);

function setBusy(value) {
  state.busy = value;
  for (const id of ['reset', 'optimize', 'runStudy', 'studyPattern', 'draw', 'erase', 'sendToAfm', 'courseChallenge']) byId(id).disabled = value;
  for (const button of byId('samples').children) button.disabled = value;
  for (const { input } of inputs.values()) input.disabled = value;
  byId('applyRobust').disabled = value || !state.study;
  schedule();
}

async function runSearch(key, optics, mode, span, update) {
  const search = lab.createSearch(key, optics, mode, span);
  while (true) {
    await new Promise(resolve => requestAnimationFrame(resolve));
    const step = search.next();
    if (step.done) return step.value;
    update(step.value);
  }
}

byId('optimize').addEventListener('click', async () => {
  setBusy(true);
  try {
    const result = await runSearch(state.key, { ...settings }, 'nominal', 0, info => {
      byId('searchStatus').textContent = 'Evaluated ' + info.evaluated + ' masks · best ' + percent(info.score);
    });
    setGeometry(result.params, 'Nominal optimized');
    byId('searchStatus').textContent = 'Best overlap ' + percent(result.score) + ' · ' + result.evaluated + ' masks checked.';
  } catch (error) {
    console.error(error);
    byId('searchStatus').textContent = 'Search interrupted. Try again.';
  } finally {
    setBusy(false);
  }
});
function resetWorkbench() {
  Object.assign(settings, lab.defaults);
  for (const [key, value] of Object.entries(settings)) inputs.get(key).update(value);
  if (state.brush) brushMode(state.brush);
  setGeometry(original, 'Original');
  updateStudySettings();
}
byId('reset').addEventListener('click', resetWorkbench);
byId('courseChallenge').addEventListener('click', () => {
  resetWorkbench();
  selectPattern('ends');
  location.hash = '#lab';
});

function updateStudySettings() {
  const key = byId('studyPattern').value;
  const { wavelength, na, dose, threshold } = settings;
  const desc = wavelength + ' nm · NA ' + na.toFixed(2) + ' · dose ' + dose.toFixed(2) + '× · threshold ' + threshold.toFixed(2);
  if (byId('studyOptics')) byId('studyOptics').textContent = desc + ' (from workbench)';
  if (state.study) {
    const stale = state.study.key !== key || state.study.span !== state.span
      || Object.keys(settings).some(name => state.study.optics[name] !== settings[name]);
    byId('studySetup').textContent = state.study.label + (stale ? ' · Settings changed. Run again to update.' : '');
  }
}

byId('studyPattern').addEventListener('change', updateStudySettings);
byId('runStudy').addEventListener('click', async () => {
  const key = byId('studyPattern').value, optics = { ...settings }, span = state.span;
  const status = byId('studyStatus');
  setBusy(true);
  byId('exportCsv').disabled = true;
  try {
    status.textContent = 'Searching nominal mask…';
    const nominal = await runSearch(key, optics, 'nominal', span, v => { status.textContent = 'Nominal search · ' + v.evaluated + ' masks'; });
    status.textContent = 'Searching robust mask…';
    const robust = await runSearch(key, optics, 'robust', span, v => { status.textContent = 'Robust search · ' + v.evaluated + ' masks'; });
    const target = lab.buildMask(key, original);
    const sweep = lab.doses(optics.dose, span, 20);
    const series = [original, nominal.params, robust.params].map((params, i) => {
      const field = lab.aerial(lab.buildMask(key, params), optics);
      const points = sweep.map(dose => {
        const { iou, areaError } = lab.metrics(target, field, dose, optics.threshold);
        return { dose, iou, areaError };
      });
      return { ...channels[i], params, points, centre: points[10].iou,
        mean: points.reduce((sum, p) => sum + p.iou, 0) / 21, worst: Math.min(...points.map(p => p.iou)) };
    });
    state.study = { key, optics, span, sweep, series,
      label: lab.patterns[key].name + ' · ' + optics.wavelength + ' nm · NA ' + optics.na.toFixed(2) + ' · ±' + Math.round(span * 100) + '% dose' };
    state.chartFocus = null;
    renderStudy();
    status.textContent = 'Complete · ' + (nominal.evaluated + robust.evaluated) + ' evaluations across the two searches.';
  } catch (error) {
    console.error(error);
    status.textContent = 'Comparison interrupted. Try again.';
  } finally {
    byId('exportCsv').disabled = !state.study;
    setBusy(false);
  }
});

function renderStudy() {
  updateStudySettings();
  const { series } = state.study, [, nominal, robust] = series;
  byId('studyRows').replaceChildren(...series.map(item => {
    const row = document.createElement('tr');
    for (const cell of [item.name, percent(item.centre), percent(item.mean), percent(item.worst), geometry(item.params)]) {
      const td = document.createElement('td');
      td.textContent = cell;
      row.append(td);
    }
    return row;
  }));
  byId('chartLegend').replaceChildren(...series.map(item => {
    const mark = document.createElement('span');
    const dot = document.createElement('i');
    dot.className = 'dot';
    dot.style.background = item.color;
    mark.append(dot, item.name);
    return mark;
  }));
  const delta = v => signed(Number((v * 100).toFixed(2))) + ' pp';
  const same = nominal.params.every((v, index) => v === robust.params[index]);
  byId('finding').textContent = same
    ? 'The two searches selected the same mask. Try a different pattern or dose range.'
    : 'Robust minus nominal: ' + delta(robust.worst - nominal.worst) + ' worst-case IoU and ' + delta(robust.centre - nominal.centre) + ' centre-dose IoU.';
  drawChart();
}

const chart = byId('doseChart');
const chartContext = makeContext(chart);
const margin = { left: 47, right: 15, top: 22, bottom: 40 };
function drawChart() {
  if (byId('study').hidden) return;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = chart.clientWidth, height = chart.clientHeight;
  chart.width = Math.max(1, Math.round(width * ratio));
  chart.height = Math.max(1, Math.round(height * ratio));
  chartContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  byId('chartTip').hidden = state.chartFocus === null;
  const context = chartContext;
  if (!state.study) {
    context.fillStyle = '#615c72';
    context.font = '13px system-ui';
    context.textAlign = 'center';
    context.fillText('Run a comparison to plot the dose response.', width / 2, height / 2);
    return;
  }
  const plotWidth = width - margin.left - margin.right, plotHeight = height - margin.top - margin.bottom;
  const x = i => margin.left + i * plotWidth / 20;
  const y = v => margin.top + (1 - v) * plotHeight;
  context.font = '11px "IBM Plex Mono", Consolas, monospace';
  context.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const v = i / 5;
    context.strokeStyle = '#e5deea';
    context.beginPath();
    context.moveTo(x(0), y(v));
    context.lineTo(x(20), y(v));
    context.stroke();
    context.textAlign = 'right';
    context.fillStyle = '#615c72';
    context.fillText(Math.round(v * 100) + '%', x(0) - 7, y(v) + 4);
  }
  for (let i = 0; i <= 20; i += 5) {
    context.textAlign = 'center';
    context.fillText(state.study.sweep[i].toFixed(2), x(i), height - 23);
  }
  context.fillText('Relative exposure dose', x(10), height - 7);
  for (const s of [...state.study.series].reverse()) {
    context.strokeStyle = s.color;
    context.lineWidth = 2;
    context.setLineDash(s.dash);
    context.beginPath();
    s.points.forEach((p, i) => i ? context.lineTo(x(i), y(p.iou)) : context.moveTo(x(i), y(p.iou)));
    context.stroke();
  }
  context.setLineDash([]);
  if (state.chartFocus === null) return;
  const i = state.chartFocus;
  context.strokeStyle = '#8b809a';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(x(i), y(0));
  context.lineTo(x(i), y(1));
  context.stroke();
  for (const s of state.study.series) {
    context.fillStyle = s.color;
    context.beginPath();
    context.arc(x(i), y(s.points[i].iou), 3, 0, 2 * Math.PI);
    context.fill();
  }
  byId('chartTip').textContent = state.study.sweep[i].toFixed(2) + '× · ' + state.study.series.map(s => percent(s.points[i].iou)).join(' / ');
}
chart.addEventListener('pointermove', event => {
  if (!state.study) return;
  const rect = chart.getBoundingClientRect();
  state.chartFocus = Math.max(0, Math.min(20, Math.round(20 * (event.clientX - rect.left - margin.left) / (rect.width - margin.left - margin.right))));
  drawChart();
});
chart.addEventListener('pointerleave', () => { state.chartFocus = null; drawChart(); });
window.addEventListener('resize', drawChart);

byId('applyRobust').addEventListener('click', () => {
  if (!state.study) return;
  Object.assign(settings, state.study.optics);
  for (const [key, value] of Object.entries(settings)) inputs.get(key).update(value);
  selectPattern(state.study.key);
  setGeometry(state.study.series[2].params, 'Robust optimized');
  location.hash = '#lab';
});

byId('exportCsv').addEventListener('click', () => {
  if (!state.study) return;
  const { key, optics, span, series } = state.study;
  const header = 'pattern,strategy,wavelength_nm,na,centre_dose,span,threshold,width_bias_nm,end_bias_nm,serif_nm,dose,iou,cleared_area_error';
  const rows = series.flatMap(s => s.points.map(p =>
    [key, s.name, optics.wavelength, optics.na, optics.dose, span, optics.threshold,
      ...s.params.map(v => v * lab.DX), p.dose.toFixed(6), p.iou.toFixed(8), p.areaError?.toFixed(8) ?? ''].join(',')
  ));
  const url = URL.createObjectURL(new Blob([[header, ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nanofab-' + key + '-dose-study.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

byId('sendToAfm').addEventListener('click', () => {
  updateFields();
  const optics = { ...settings };
  globalThis.NanoLessons.acceptPrint({
    label: lab.patterns[state.key].name + ' · lithography sample',
    origin: state.source + ' · ' + optics.wavelength + ' nm · NA ' + optics.na.toFixed(2)
      + ' · dose ' + optics.dose.toFixed(2) + '× · simulated transfer',
    target: state.target.slice(),
    printed: lab.develop(state.field, optics.dose, optics.threshold),
    relief: 40,
    optics
  });
  location.hash = '#afm';
});

function route() {
  const requested = location.hash.slice(1);
  const pages = ['course', 'optics', 'afm', 'lab', 'study', 'notes', 'measure', 'compare'];
  const page = pages.includes(requested) ? requested : 'course';
  for (const id of pages) byId(id).hidden = id !== page;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
  if (page === 'study') { updateStudySettings(); drawChart(); }
  globalThis.NanoLessons.show(page);
  if (page === 'measure') globalThis.NanoMetrology.show();
}
window.addEventListener('hashchange', route);
byId('guideButton').addEventListener('click', () => byId('guide').showModal());
selectPattern('corner');
route();
