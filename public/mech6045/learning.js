'use strict';

globalThis.NanoLessons = (() => {
  const lab = globalThis.NanoFab;
  const model = globalThis.NanoLearning;
  const el = id => document.getElementById(id);
  const bounded = (value, min, max) => Math.max(min, Math.min(max, value));
  const plot = id => {
    const canvas = el(id);
    return { canvas, ctx: canvas.getContext('2d'), width: canvas.width, height: canvas.height };
  };
  const color = { purple: '#6c409e', grey: '#635871', line: '#e8dfeb', sage: '#2a7970', warm: '#c16a3b', ink: '#20182e' };

  const samples = model.compareSamples(lab);
  let caseStage = 0;
  function casePath(heights) {
    // Crop to the first bar at the same lateral scale for both panels.
    const first = 19, last = 62;
    const x = index => (8 + (index - first) * 268 / (last - first)).toFixed(2);
    const y = height => (76 - 1.6 * height).toFixed(2);
    return Array.from(heights.slice(first, last + 1), (height, i) =>
      (i ? 'L' : 'M') + x(first + i) + ' ' + y(height)).join(' ');
  }
  function showCase(stage) {
    caseStage = stage;
    const keys = ['first', 'retest', 'print'];
    const key = keys[stage];
    for (const [index, letter] of ['A', 'B'].entries()) {
      const result = samples[index];
      el('caseWidth' + letter).textContent = result[key].width + ' nm';
      el('caseTrace' + letter).setAttribute('d', casePath(result[key].heights));
      el('caseComparison' + letter).setAttribute('d', stage === 2 ? casePath(result.retest.heights) : '');
    }
    el('caseStage').textContent = ['First scan', 'Same-probe retest', 'Simulated print'][stage];
    el('caseLegend').textContent = stage === 2
      ? 'Solid shows the simulated print. Dashed shows the 16 nm tip scan. Both use the same axes.'
      : 'Height profiles on identical axes. Dotted line marks half height (20 nm).';
    el('caseNext').textContent = ['Scan both with a 16 nm tip', 'Reveal the printed shapes', 'Restart the comparison'][stage];
    el('caseRepeat').hidden = stage !== 0;
    const a = samples[0], b = samples[1];
    el('caseFeedback').textContent = ['', 'The same probe reads ' + a.retest.width + ' and ' + b.retest.width + ' nm. Is either reading the width of the print?',
      'The prints are ' + a.print.width + ' and ' + b.print.width + ' nm wide. The retest still adds ' + (a.retest.width - a.print.width) + ' nm to each. The first scans used tip radii of ' +
        a.radius + ' and ' + b.radius + ' nm. Exposure doses were ' + a.dose.toFixed(2) + ' and ' + b.dose.toFixed(2) + '.'][stage];
  }
  el('caseNext').addEventListener('click', () => showCase((caseStage + 1) % 3));
  el('caseRepeat').addEventListener('click', () => {
    showCase(0);
    el('caseFeedback').textContent = 'Both still read ' + samples[0].first.width + ' nm. Repeating an unchanged scan preserves its probe bias. Try one shared tip.';
  });
  showCase(0);

  function control(rootId, id, title, min, max, step, initial, display, changed) {
    const label = document.createElement('label');
    label.htmlFor = id;
    const output = document.createElement('output');
    output.setAttribute('for', id);
    label.append(title, output);
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', id, min, max, step });
    el(rootId).append(label, input);
    const update = value => {
      input.value = value;
      output.value = display(value);
      input.setAttribute('aria-valuetext', output.value);
    };
    input.addEventListener('input', () => {
      const value = Number(input.value);
      update(value);
      changed(value);
    });
    update(initial);
    return update;
  }

  function trace(ctx, points, stroke, width = 2, dash = []) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function point(ctx, x, y, radius, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  }

  function label(ctx, text, x, y, fill = color.grey, align = 'left') {
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.font = '13px "IBM Plex Mono", Consolas, monospace';
    ctx.fillText(text, x, y);
  }

  function axes({ ctx, width, height }, { left, top, bottom, right }, yLevels, footer) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#fcfaf8';
    ctx.fillRect(0, 0, width, height);
    const x0 = left, x1 = width - right, y0 = top, y1 = height - bottom;
    for (const [fraction, text] of yLevels) {
      const y = y1 - fraction * (y1 - y0);
      trace(ctx, [[x0, y], [x1, y]], color.line, 1);
      if (text) label(ctx, text, x0 - 7, y + 4, color.grey, 'right');
    }
    if (footer) label(ctx, footer, (x0 + x1) / 2, height - 9, color.grey, 'center');
    return { x0, x1, y0, y1 };
  }

  let active = '';
  const opticDefaults = { spacing: 260, wavelength: 550, na: .85, zoom: 1 };
  const optic = { ...opticDefaults, step: 0, trial: false };
  const field = plot('opticsField'), profile = plot('opticsProfile');
  const camera = document.createElement('canvas');
  camera.width = 140;
  camera.height = 92;
  const cameraContext = camera.getContext('2d');
  const cameraPixels = cameraContext.createImageData(camera.width, camera.height);
  const opticControls = {};
  for (const [key, title, min, max, increment, print] of [
    ['spacing', 'Emitter spacing', 80, 800, 10, v => v + ' nm'],
    ['wavelength', 'Wavelength', 450, 650, 10, v => v + ' nm'],
    ['na', 'Numerical aperture', .45, 1.35, .01, v => v.toFixed(2)],
    ['zoom', 'Display zoom', 1, 2.5, .1, v => v.toFixed(1) + '×']
  ]) {
    const cap = key[0].toUpperCase() + key.slice(1);
    opticControls[key] = control('optic' + cap + 'Control', 'optic' + cap, title, min, max, increment, optic[key], print, value => {
      optic[key] = value;
      renderOptics();
    });
  }

  const opticSteps = [
    ['Specimen plane', 'Two equal emitters are physically separate. The markers show where their centres lie.'],
    ['Each emitter forms a spot', 'The aperture spreads light from each point into an Airy pattern. The dashed curves show the two contributions.'],
    ['Simulated camera image', 'The two intensity patterns add. Compare the resulting profile with the original spacing and the Rayleigh distance.']
  ];
  function chooseStep(step) {
    optic.step = step;
    for (const button of el('opticsSteps').children) button.setAttribute('aria-pressed', String(Number(button.dataset.step) === step));
    el('opticNext').disabled = step === 2;
    el('opticNext').textContent = step === 2 ? 'Image formation complete' : 'Next step';
    el('opticsImageLabel').textContent = opticSteps[step][0];
    el('opticsStepText').textContent = opticSteps[step][1];
    renderOptics();
  }
  el('opticsSteps').addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (button) chooseStep(Number(button.dataset.step));
  });
  el('opticNext').addEventListener('click', () => chooseStep(Math.min(2, optic.step + 1)));
  function resetOptics(trial) {
    Object.assign(optic, opticDefaults, { trial });
    for (const [key, update] of Object.entries(opticControls)) update(optic[key]);
    chooseStep(trial ? 1 : 0);
  }
  el('resetOptics').addEventListener('click', () => resetOptics(false));
  el('opticZoomTrial').addEventListener('click', () => resetOptics(true));

  function renderOptics() {
    if (active !== 'optics') return;
    const limit = model.rayleigh(optic.wavelength, optic.na);
    const resolved = optic.spacing >= limit;
    el('opticSpacingResult').textContent = optic.spacing + ' nm';
    el('opticLimitResult').textContent = Math.round(limit) + ' nm';
    el('opticDecision').textContent = optic.step !== 2 ? 'Check in step 3' : resolved ? 'Meets criterion' : 'Below criterion';
    el('opticFeedback').textContent = optic.trial && optic.step === 2
      ? 'At 550 nm and NA 0.85 the limit is about 395 nm. Zoom changes the view; wavelength or NA changes the limit.'
      : '';
    const range = 1120 / optic.zoom;
    renderCamera(range);
    const { ctx } = profile;
    const { x0, x1, y0, y1 } = axes(profile, { left: 44, right: 16, top: 17, bottom: 47 },
      [[0, '0'], [.25, '0.5'], [.5, '1.0'], [.75, '1.5'], [1, '2.0']], 'Position in specimen plane · nm');
    const xMap = x => x0 + (x + range) * (x1 - x0) / (2 * range);
    const yMap = z => y1 - z * (y1 - y0) / 2;
    for (const ticks of [-1, -.5, 0, .5, 1]) label(ctx, String(Math.round(range * ticks)), xMap(range * ticks), y1 + 19, color.grey, 'center');
    if (!optic.step) {
      for (const x of [-optic.spacing / 2, optic.spacing / 2]) trace(ctx, [[xMap(x), y1], [xMap(x), yMap(1)]], color.purple, 2);
      return;
    }
    const points = [[], [], []];
    for (let i = 0; i <= 256; i++) {
      const x = range * (i / 128 - 1);
      model.optical(x, 0, optic).forEach((z, c) => points[c].push([xMap(x), yMap(z)]));
    }
    trace(ctx, points[0], '#8b5cb1', 2, [5, 4]);
    trace(ctx, points[1], '#bc7448', 2, [5, 4]);
    if (optic.step === 2) trace(ctx, points[2], '#52317b', 3);
  }

  function renderCamera(range) {
    const { ctx, width, height } = field;
    const xMap = x => width * (x + range) / (2 * range);
    if (optic.step === 0) {
      ctx.fillStyle = '#20182e';
      ctx.fillRect(0, 0, width, height);
      point(ctx, xMap(-optic.spacing / 2), height / 2, 5, '#d9bcff');
      point(ctx, xMap(optic.spacing / 2), height / 2, 5, '#ffcb9c');
    } else {
      const { width: w, height: h } = camera;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const wx = range * (2 * x / (w - 1) - 1);
          const wy = range * (2 * y / (h - 1) - 1) * height / width;
          const [left, right, sum] = model.optical(wx, wy, optic);
          const i = (y * w + x) * 4;
          const a = Math.sqrt(left), b = Math.sqrt(right);
          const t = Math.min(1, Math.sqrt(sum));
          const channels = optic.step === 1
            ? [24 + 139 * a + 183 * b, 17 + 108 * a + 138 * b, 39 + 184 * a + 90 * b]
            : [24 + 222 * t, 17 + 172 * t ** 1.75, 39 + 135 * t];
          cameraPixels.data.set([...channels, 255], i);
        }
      }
      cameraContext.putImageData(cameraPixels, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(camera, 0, 0, width, height);
    }
    trace(ctx, [[0, height / 2], [width, height / 2]], '#fff8ef80', 1, [5, 5]);
    label(ctx, '±' + Math.round(range) + ' nm field', width - 11, height - 12, '#ffecff', 'right');
  }

  const afmMap = plot('afmMap'), afmPlot = plot('afmProfile'), cal = plot('calibrationChart');
  const afm = { sample: model.trainingSample(lab), row: 64, position: 0, feature: 1, radius: 16, timer: null };
  el('afmRowControl').dataset.affectsScan = 'true';
  const updateRow = control('afmRowControl', 'afmRow', 'Scan row', 0, lab.N - 1, 1, afm.row, v => String(v + 1), setRow);
  const updatePosition = control('afmPositionControl', 'afmPosition', 'Scan position', 0, lab.N - 1, 1, 0,
    v => v * lab.DX + ' nm', v => { pause(); position(v); });
  const updateRadius = control('afmRadiusControl', 'afmRadius', 'Tip radius', 8, 128, 4, afm.radius, v => v + ' nm', setRadius);

  function pause() {
    if (afm.timer !== null) clearInterval(afm.timer);
    afm.timer = null;
    el('afmPlay').textContent = afm.position === lab.N - 1 ? 'Replay scan' : 'Play scan';
  }

  function position(index) {
    afm.position = bounded(index, 0, lab.N - 1);
    updatePosition(afm.position);
    if (afm.position === lab.N - 1) pause();
    renderAfm();
  }
  function setRow(row) {
    afm.row = row;
    updateRow(row);
    afm.position = 0;
    pause();
    updatePosition(0);
    updateProfile();
  }
  function setRadius(radius) {
    afm.radius = radius;
    updateRadius(radius);
    // Restart the trace after changing probes, so readings belong to one tip.
    afm.position = 0;
    pause();
    updatePosition(0);
    updateProfile();
  }
  function updateProfile() {
    const { target, printed, relief } = afm.sample;
    afm.design = model.section(target, lab.N, afm.row, relief);
    afm.surface = model.section(printed, lab.N, afm.row, relief);
    afm.scan = model.scan(afm.surface, lab.DX, afm.radius);
    afm.runs = model.intervals(afm.design, relief / 2);
    afm.feature = bounded(afm.feature, 0, Math.max(afm.runs.length - 1, 0));
    const select = el('afmFeature');
    select.replaceChildren();
    afm.runs.forEach(([start, end], i) => {
      const option = document.createElement('option');
      option.value = i;
      option.textContent = 'Feature ' + (i + 1) + ' · x ≈ ' + Math.round((start + end - 1) * lab.DX / 2) + ' nm';
      select.append(option);
    });
    select.value = afm.feature;
    select.disabled = !afm.runs.length;
    renderAfm();
  }
  el('afmFeature').addEventListener('change', () => { afm.feature = Number(el('afmFeature').value); renderAfm(); });
  el('afmSharp').addEventListener('click', () => setRadius(16));
  el('afmBlunt').addEventListener('click', () => setRadius(96));
  el('afmMap').addEventListener('click', event => {
    const rect = afmMap.canvas.getBoundingClientRect();
    setRow(bounded(Math.floor((event.clientY - rect.top) * lab.N / rect.height), 0, lab.N - 1));
  });
  el('afmStep').addEventListener('click', () => { pause(); position(afm.position + 1); });
  el('afmInspectEdge').addEventListener('click', () => {
    const run = afm.runs[afm.feature];
    if (!run) return;
    const reach = Math.max(1, Math.floor(.4 * afm.radius / lab.DX));
    pause();
    position(run[0] - reach);
  });
  el('afmFinish').addEventListener('click', () => { pause(); position(lab.N - 1); });
  el('afmRestart').addEventListener('click', () => { position(0); pause(); });
  el('afmPlay').addEventListener('click', () => {
    if (afm.timer !== null) { pause(); return; }
    if (afm.position === lab.N - 1) position(0);
    afm.timer = setInterval(() => position(afm.position + 1), 29);
    el('afmPlay').textContent = 'Pause scan';
  });
  el('afmCalibration').addEventListener('toggle', renderCalibration);
  el('afmPractice').addEventListener('click', () => loadSample(model.trainingSample(lab)));

  function loadSample(sample) {
    afm.sample = sample;
    afm.feature = sample.optics ? 0 : 1;
    el('afmSampleName').textContent = sample.label;
    el('afmSource').textContent = sample.origin;
    const centre = Math.floor(lab.N / 2);
    let row = centre;
    for (let offset = 0; offset < lab.N; offset++) {
      const nearest = [centre + offset, centre - offset].find(candidate =>
        candidate >= 0 && candidate < lab.N && sample.target.subarray(candidate * lab.N, (candidate + 1) * lab.N).some(Boolean));
      if (nearest !== undefined) { row = nearest; break; }
    }
    setRow(row);
  }

  function drawMap() {
    const { ctx, width, height } = afmMap;
    const dx = width / lab.N, dy = height / lab.N;
    ctx.fillStyle = '#21192e';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#c1a8ea';
    afm.sample.printed.forEach((value, i) => {
      if (value) ctx.fillRect(Math.floor(i % lab.N * dx), Math.floor(Math.floor(i / lab.N) * dy), Math.ceil(dx), Math.ceil(dy));
    });
    trace(ctx, [[0, (afm.row + .5) * dy], [width, (afm.row + .5) * dy]], '#ffc196', 2, [4, 3]);
    point(ctx, (afm.position + .5) * dx, (afm.row + .5) * dy, 3, '#fff4ea');
  }

  function drawScan() {
    const { ctx, width, height } = afmPlot;
    const { radius, sample, surface, scan, position: i } = afm;
    const zMax = sample.relief + radius * .63 + 8;
    const { x0, x1, y0, y1 } = axes(afmPlot, { left: 44, right: 13, top: 12, bottom: 37 },
      [[0, '0'], [sample.relief / 2 / zMax, '½H'], [sample.relief / zMax, 'H']], 'Distance along scan · nm');
    const xMap = cell => x0 + (cell + .5) * (x1 - x0) / lab.N;
    const zMap = value => y1 - value * (y1 - y0) / zMax;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0 + 1);
    ctx.clip();
    ctx.fillStyle = '#dbc9ee';
    for (let cell = 0; cell < surface.length; cell++) {
      const z = zMap(surface[cell]);
      ctx.fillRect(xMap(cell - .5), z, (x1 - x0) / lab.N + .2, y1 - z);
    }
    const half = zMap(sample.relief / 2);
    trace(ctx, [[x0, half], [x1, half]], '#8b7799', 1, [5, 4]);
    const feature = afm.runs[afm.feature];
    if (feature) {
      const centre = xMap(Math.floor((feature[0] + feature[1] - 1) / 2));
      trace(ctx, [[centre, y0], [centre, y1]], '#a999b6', 1, [3, 5]);
    }
    const live = [];
    for (let cell = 0; cell <= i; cell++) live.push([xMap(cell), zMap(scan.height[cell])]);
    trace(ctx, live, color.sage, 2.3);
    const tip = [];
    for (let j = -20; j <= 20; j++) {
      const dxNm = radius * j / 20;
      const sag = radius - Math.sqrt(Math.max(0, radius ** 2 - dxNm ** 2));
      tip.push([xMap(i + dxNm / lab.DX), zMap(scan.height[i] + sag)]);
    }
    trace(ctx, tip, '#b66435', 2.4);
    const contact = scan.contact[i];
    point(ctx, xMap(contact), zMap(surface[contact]), 4, '#b66435');
    if (i === lab.N - 1) {
      const [, printed, apparent] = measurements();
      for (const [reading, stroke] of [[printed, color.purple], [apparent, color.sage]]) {
        if (!reading.crossing) continue;
        const y = half + (stroke === color.sage ? -6 : 6);
        const [a, b] = reading.crossing.map(cell => xMap(cell - .5));
        trace(ctx, [[a, y - 3], [a, y + 3]], stroke, 2);
        trace(ctx, [[a, y], [b, y]], stroke, 2);
        trace(ctx, [[b, y - 3], [b, y + 3]], stroke, 2);
      }
    }
    ctx.restore();
    for (const fraction of [0, .25, .5, .75, 1]) {
      label(ctx, String(Math.round((lab.N - 1) * lab.DX * fraction)), x0 + fraction * (x1 - x0), height - 21, color.grey, 'center');
    }
    label(ctx, 'H = ' + sample.relief + ' nm', width - 18, y0 + 18, color.grey, 'right');
  }

  function measurements() {
    const threshold = afm.sample.relief / 2;
    return [afm.design, afm.surface, afm.scan.height].map(part => model.width(part, afm.runs, afm.feature, threshold, lab.DX));
  }

  const widthText = item => item.nm === undefined ? item.status : item.nm + ' nm';
  function renderAfm() {
    if (active !== 'afm' || !afm.scan) return;
    drawMap();
    drawScan();
    const contact = afm.scan.contact[afm.position];
    const offset = (contact - afm.position) * lab.DX;
    el('afmContact').textContent = offset
      ? 'The side of the tip touches ' + Math.abs(offset) + ' nm ' + (offset < 0 ? 'left' : 'right') + ' of the probe centre.'
      : 'The probe apex touches directly beneath its centre.';
    const finished = afm.position === lab.N - 1;
    el('afmInspectEdge').disabled = !afm.runs.length;
    el('afmStep').disabled = finished;
    el('afmFinish').disabled = finished;
    const [design, printed, apparent] = measurements();
    el('afmDesignWidth').textContent = widthText(design);
    el('afmPrintWidth').textContent = widthText(printed);
    el('afmMeasuredWidth').textContent = finished ? widthText(apparent) : 'Finish scan to read';
    el('afmCsv').disabled = el('afmAnalyse').disabled = !finished;
    let observation = afm.runs.length ? 'Watch how the contact point moves when the tip reaches an edge.' : 'This row misses the intended geometry. Pick a row that crosses a feature.';
    if (finished && afm.runs.length) {
      if ([design, printed, apparent].every(item => item.nm !== undefined)) {
        const signed = n => (n > 0 ? '+' : '') + n + ' nm';
        observation = (afm.sample.optics ? 'Manufacturing difference ' + signed(printed.nm - design.nm) + ' · ' : '')
          + 'Probe measurement difference ' + signed(apparent.nm - printed.nm) + '. Compare a second tip before drawing a conclusion.';
      } else {
        observation = 'A width could not be assigned at this location. Check the profile for missing, merged or clipped features.';
      }
    }
    if (el('afmObservation').textContent !== observation) el('afmObservation').textContent = observation;
    renderCalibration();
  }

  function renderCalibration() {
    if (active !== 'afm' || !el('afmCalibration').open) return;
    const r = model.calibration(afm.radius);
    const { ctx } = cal;
    const { x0, x1, y0, y1 } = axes(cal, { left: 10, top: 10, right: 10, bottom: 22 },
      [[0, ''], [1, '']], 'Known trenches · 4 nm steps');
    const path = samples => Array.from(samples, (z, i) => [x0 + i * (x1 - x0) / (samples.length - 1), y1 - z * (y1 - y0) / 48]);
    trace(ctx, path(r.surface), '#a69bb0', 1);
    trace(ctx, path(r.reference), color.sage, 2.5);
    trace(ctx, path(r.prediction), color.warm, 2, [4, 3]);
    el('calibrationResult').textContent = 'Green reference · orange prediction · RMS ' + r.rms.toFixed(2) + ' nm'
      + (r.rms < .005 ? ' · Reference matched.' : '');
  }

  el('afmAnalyse').addEventListener('click', () => {
    if(afm.position !== lab.N - 1) return;
    const title=afm.sample.label+' (simulated)';
    const info='Simulated AFM scan, row '+(afm.row+1)+', tip radius '+afm.radius+' nm, nominal relief '+afm.sample.relief+' nm.';
    const x=Float64Array.from({length:lab.N},(_,i)=>i*lab.DX);
    globalThis.NanoMetrology.acceptScan(x, afm.scan.height.slice(), title, info, afm.sample.relief);
    location.hash='#measure';
  });
  el('afmCsv').addEventListener('click', () => {
    if (afm.position !== lab.N - 1) return;
    const { sample, row, radius, design, surface, scan } = afm;
    const optics = sample.optics || {};
    const metadata = [sample.label, sample.origin, row + 1, radius, sample.relief, optics.wavelength ?? '', optics.na ?? '', optics.dose ?? '', optics.threshold ?? ''];
    const cells = values => values.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(',');
    const header = 'sample,source,row,tip_radius_nm,ideal_relief_nm,wavelength_nm,na,relative_dose,resist_threshold,x_nm,design_z_nm,simulated_z_nm,afm_z_nm,tip_contact_x_nm';
    const rows = Array.from(scan.height, (value, i) => cells([...metadata, i * lab.DX, design[i], surface[i], value.toFixed(4), scan.contact[i] * lab.DX]));
    const url = URL.createObjectURL(new Blob([[header, ...rows].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nanofab-afm-scan.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  loadSample(afm.sample);
  chooseStep(0);
  return {
    show(page) {
      active = page;
      if (page === 'optics') renderOptics();
      if (page === 'afm') renderAfm();
      else pause();
    },
    acceptPrint(sample) { loadSample(sample); }
  };
})();
