'use strict';

// Pointer lighting is separate from the preview controls and respects motion preferences.
const coursePointer = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
if (coursePointer.matches) {
  for (const surface of document.querySelectorAll('#course [data-luminous]')) {
    let frame = 0, x = 0, y = 0;
    surface.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !coursePointer.matches) return;
      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        const bounds = surface.getBoundingClientRect();
        surface.style.setProperty('--light-x', x - bounds.left + 'px');
        surface.style.setProperty('--light-y', y - bounds.top + 'px');
        frame = 0;
      });
    });
  }
}

(() => {
  const cards = document.querySelectorAll('#course [data-experiment]');
  if (!cards.length) return;
  const fab = globalThis.NanoFab;
  const learning = globalThis.NanoLearning;
  const lavender = '#c5aff7', mint = '#8ce2d0', peach = '#ffbe91';
  const soft = '#c4b8d4', grid = '#4a3b59', dark = '#1e172d';
  const hover = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const clamp = (number, min, max) => Math.max(min, Math.min(max, number));
  const pct = value => (100 * value).toFixed(2) + '%';

  function line(ctx, points, colour, width = 2, dash = []) {
    ctx.beginPath();
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function label(ctx, value, x, y, colour = soft) {
    ctx.fillStyle = colour;
    ctx.font = '15px "IBM Plex Sans", sans-serif';
    ctx.fillText(value, x, y);
  }

  function box(ctx, x, y, width, height) {
    ctx.fillStyle = '#161024';
    ctx.fillRect(x, y, width, height);
    for (let i = 0; i <= 4; i++) {
      line(ctx, [[x, y + height * i / 4], [x + width, y + height * i / 4]], grid, 1);
      line(ctx, [[x + width * i / 4, y], [x + width * i / 4, y + height]], grid, 1);
    }
  }

  function profile(ctx, values, x, y, width, height, lower, upper, colour) {
    line(ctx, Array.from(values, (v, i) => [
      x + width * i / (values.length - 1), y + height * (1 - (v - lower) / (upper - lower))
    ]), colour, 2.6);
  }

  function dot(ctx, x, y, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function raster(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(width, height);
    return (target, x, y, w, h, colour) => {
      for (let py = 0; py < height; py++) {
        for (let px = 0; px < width; px++) {
          pixels.data.set(colour(px, py), (py * width + px) * 4);
        }
      }
      ctx.putImageData(pixels, 0, 0);
      target.drawImage(canvas, x, y, w, h);
    };
  }

  function optics() {
    const image = raster(96, 64);
    return (ctx, n) => {
      const settings = { spacing: 260, wavelength: 550, na: (85 + n) / 100 };
      image(ctx, 22, 39, 240, 145, (x, y) => {
        const total = learning.optical((x / 95 - .5) * 920, (y / 63 - .5) * 556, settings)[2];
        const v = Math.min(1, (total / 1.24) ** .57);
        return [24 + 224 * v, 16 + 171 * v, 37 + 208 * v, 255];
      });
      line(ctx, [[22, 111.5], [262, 111.5]], '#fff5', 1, [5, 5]);
      box(ctx, 275, 55, 244, 111);
      const values = Array.from({length: 96}, (_, x) => learning.optical((x / 95 - .5) * 920, 0, settings)[2]);
      profile(ctx, values, 275, 55, 244, 111, 0, 1.4, lavender);
      const limit = learning.rayleigh(settings.wavelength, settings.na);
      label(ctx, settings.spacing >= limit ? 'Meets Rayleigh criterion' : 'Below Rayleigh criterion', 275, 185, mint);
      return 'NA ' + settings.na.toFixed(2) + '  ·  Rayleigh ' + Math.round(limit) + ' nm';
    };
  }

  function afm() {
    const sample = learning.trainingSample(fab);
    const surface = learning.section(sample.printed, fab.N, 64, 40);
    const features = learning.intervals(surface, 20);
    return (ctx, n) => {
      const radius = 16 + 4 * n;
      const scan = learning.scan(surface, fab.DX, radius);
      const trace = scan.height.slice(23, 103);
      const x = index => 23 + (index - 23) / 79 * 495;
      box(ctx, 23, 43, 495, 122);
      for (const [start, end] of features) {
        ctx.fillStyle = '#aa8bde68';
        ctx.fillRect(x(start - .5), 73.5, x(end) - x(start), 81.3);
      }
      line(ctx, [[23, 114.2], [518, 114.2]], soft, 1, [5, 5]);
      profile(ctx, trace, 23, 43, 495, 122, -5, 55, mint);
      const tip = 53, contact = scan.contact[tip];
      const y = value => 43 + 122 * (1 - (value + 5) / 60);
      line(ctx, [[x(tip), y(scan.height[tip])], [x(contact), y(surface[contact])]], peach, 1, [3, 3]);
      dot(ctx, x(contact), y(surface[contact]), peach);
      label(ctx, 'Ideal surface', 24, 187, lavender);
      label(ctx, 'Scanned profile', 130, 187, mint);
      label(ctx, 'Tip contact', 259, 187, peach);
      label(ctx, 'Half-height', 424, 187);
      const measured = learning.width(scan.height, features, 1, 20, fab.DX);
      return 'Tip ' + radius + ' nm  ·  ' + (measured.nm === undefined ? measured.status : 'width ' + measured.nm + ' nm');
    };
  }

  function measure() {
    const source = globalThis.NanoStaircase;
    const bytes = atob(source.encoded);
    const distances = Float64Array.from({length: source.size}, (_, i) => i * source.dx);
    const heights = distances.map((_, i) => {
      const k = 2 * (128 * source.size + i);
      return source.offset + source.quantum * (bytes.charCodeAt(k) + 256 * bytes.charCodeAt(k + 1));
    });
    const result = globalThis.NanoMetrology.analyse(distances, heights, 9, 25, 2, 1);
    return (ctx, n) => {
      const from = 1, to = 32, removal = result.slope * n / 20;
      const trace = heights.slice(from, to + 1).map((h, i) => h - result.u.mz - removal * (distances[from + i] - result.u.mx));
      const left = 25, width = 493, toX = k => left + width * (k - from) / (to - from);
      box(ctx, left, 44, width, 122);
      for (const [center, tone] of [[9, '#c5aff743'], [25, '#8ce2d044']]) {
        ctx.fillStyle = tone;
        ctx.fillRect(toX(center - 2), 44, toX(center + 2) - toX(center - 2), 122);
      }
      profile(ctx, trace, left, 44, width, 122, -1.5, 5, mint);
      label(ctx, 'Terrace A', toX(9) - 27, 186, lavender);
      label(ctx, 'Terrace B', toX(25) - 27, 186, mint);
      const rise = result.raw - (result.raw - result.height) * n / 20;
      return 'Tilt removed ' + (5 * n) + '%  ·  step ' + rise.toFixed(3) + ' nm';
    };
  }

  function litho() {
    const mask = fab.buildMask('corner', [0, 0, 0]);
    const aerial = fab.aerial(mask, fab.defaults);
    const developed = fab.develop(aerial, fab.defaults.dose, fab.defaults.threshold);
    const layer = raster(66, 66);
    const steps = ['1 / Mask geometry', '2 / Aerial intensity', '3 / Developed resist'];
    return (ctx, n) => {
      const draw = (dataset, x, palette) => layer(ctx, x, 37, 154, 154, (px, py) => {
        const g = dataset[(py + 32) * fab.N + (px + 32)];
        const t = Math.min(1, Math.sqrt(g));
        return [25 + palette[0] * t, 18 + palette[1] * t, 37 + palette[2] * t, 255];
      });
      draw(mask, 41, [162, 145, 203]);
      draw([mask, aerial, developed][n], 341, [[145, 188, 165], [229, 102, 169], [228, 172, 108]][n]);
      label(ctx, 'DESIGN', 202, 111);
      line(ctx, [[272, 106], [320, 106], [312, 100]], peach, 1.8);
      line(ctx, [[320, 106], [312, 112]], peach, 1.8);
      return steps[n];
    };
  }

  function dose() {
    const target = fab.buildMask('lines', [0, 0, 0]);
    const settings = fab.defaults;
    const doses = fab.doses(1, .15, 20);
    // Dense-lines nominal and robust geometries from the bundled benchmark.
    const lines = [[3, -1, 2], [3, -1, 1]].map(params => {
      const aerial = fab.aerial(fab.buildMask('lines', params), settings);
      return doses.map(d => fab.metrics(target, aerial, d, settings.threshold).iou);
    });
    return (ctx, n) => {
      const x = 55 + n * 22.8, y = value => 56 + 100 * (1 - (value - .50) / .06);
      box(ctx, 55, 56, 456, 100);
      label(ctx, '56%', 17, 63);
      label(ctx, '50%', 17, 160);
      label(ctx, 'Nominal ' + pct(lines[0][n]), 55, 181, peach);
      label(ctx, 'Robust ' + pct(lines[1][n]), 287, 181, mint);
      line(ctx, [[x, 56], [x, 156]], soft, 1, [4, 4]);
      for (const [i, colour] of [[0, peach], [1, mint]]) {
        profile(ctx, lines[i], 55, 56, 456, 100, .50, .56, colour);
        dot(ctx, x, y(lines[i][n]), colour);
      }
      return 'Relative dose ' + doses[n].toFixed(3) + '×  ·  shape overlap';
    };
  }

  function compare() {
    const samples = learning.compareSamples(fab);
    const keys = ['first', 'retest', 'print'];
    return (ctx, n) => {
      for (const [i, sample] of samples.entries()) {
        const x = 22 + 259 * i, tone = i === 0 ? lavender : mint, result = sample[keys[n]];
        box(ctx, x, 49, 237, 106);
        profile(ctx, result.heights.slice(19, 63), x, 49, 237, 106, -5, 55, tone);
        line(ctx, [[x, 110.7], [x + 237, 110.7]], soft, 1, [4, 4]);
        label(ctx, 'Sample ' + (i === 0 ? 'A' : 'B') + '   ' + result.width + ' nm', x, 179, tone);
      }
      return ['1 / Original scans', '2 / Shared 16 nm probe', '3 / Simulated print'][n];
    };
  }

  const previews = { optics, afm, measure, litho, dose, compare };
  for (const card of cards) {
    const media = card.querySelector('.gallery-media');
    const toggle = media.querySelector('.gallery-toggle');
    const live = media.querySelector('.gallery-live');
    const control = live.querySelector('input');
    const readout = live.querySelector('output');
    const canvas = live.querySelector('canvas');
    const context = canvas.getContext('2d');
    const title = card.querySelector('h3').textContent;
    let draw, last = -1, pending = 0, pinned = false;

    function display(value) {
      if (value === last) return;
      last = value;
      draw ??= previews[card.dataset.experiment]();
      context.fillStyle = dark;
      context.fillRect(0, 0, canvas.width, canvas.height);
      const description = draw(context, value);
      readout.textContent = description;
      control.setAttribute('aria-valuetext', description);
    }

    function show(visible) {
      live.hidden = !visible;
      media.dataset.active = String(visible);
      media.dataset.pinned = String(pinned);
      toggle.setAttribute('aria-expanded', String(visible));
      toggle.firstElementChild.textContent = pinned ? 'Close' : 'Try preview';
      toggle.lastElementChild.textContent = pinned ? '×' : '+';
      toggle.setAttribute('aria-label', (pinned ? 'Close preview: ' : 'Try preview: ') + title);
      if (visible) display(Number(control.value));
    }

    media.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && hover.matches && !pinned) show(true);
    });
    media.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !hover.matches || pinned || live.hidden || toggle.contains(event.target) || event.target === control) return;
      const box = media.getBoundingClientRect();
      control.value = Math.round(clamp((event.clientX - box.left) / box.width, 0, 1) * Number(control.max));
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        if (!live.hidden) display(Number(control.value));
      });
    });
    media.addEventListener('pointerleave', () => {
      if (!pinned) show(false);
    });
    toggle.addEventListener('click', () => {
      pinned = !pinned;
      show(pinned);
      if (pinned) control.focus();
    });
    media.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || live.hidden) return;
      pinned = false;
      show(false);
      toggle.focus();
    });
    control.addEventListener('input', () => display(Number(control.value)));
  }
})();
