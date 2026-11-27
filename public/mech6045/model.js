'use strict';

// Teaching model: coherent, scalar projection through an ideal circular pupil.
// Pixel coordinates refer to the wafer plane. Grid and optical units are nm.
globalThis.NanoFab = (() => {
  const N = 128;
  const DX = 8;
  const CROP = 92;
  const OFFSET = (N - CROP) / 2;
  const defaults = { wavelength: 193, na: 0.85, dose: 1, threshold: 0.34 };
  const patterns = {
    corner: { name: 'Elbow', mark: '└', description: 'Inspect corner rounding and line-end shortening.', rects: [[39, 34, 53, 87], [39, 73, 91, 87]] },
    lines: { name: 'Dense lines', mark: 'Ⅲ', description: 'Watch adjacent lines merge as their contrast falls.', rects: [[43, 38, 51, 90], [59, 38, 67, 90], [75, 38, 83, 90]] },
    ends: { name: 'Facing ends', mark: '⇥', description: 'Compare the gap with the ends of the two bars.', rects: [[31, 59, 58, 69], [69, 59, 97, 69]] },
    vias: { name: 'Contact array', mark: '⠿', description: 'See which small openings clear the resist threshold.', rects: [[48, 48, 57, 57], [65, 48, 74, 57], [48, 65, 57, 74], [65, 65, 74, 74]] }
  };
  const zero = () => new Uint8Array(N * N);
  const bounds = [[-4, 5], [-4, 6], [0, 5]];

  function rect(a, x0, y0, x1, y1, value = 1) {
    const left = Math.max(0, x0);
    const right = Math.min(N, x1);
    if (left >= right || y0 >= y1) return;
    for (let y = Math.max(0, y0); y < Math.min(N, y1); y++) {
      a.fill(value, y * N + left, y * N + right);
    }
  }

  function paint(a, x, y, radius, value) {
    rect(a, x - radius, y - radius, x + radius + 1, y + radius + 1, value);
  }

  function buildMask(key, [bias, end, serif]) {
    const mask = zero();
    const rectangles = patterns[key].rects;
    for (const [x0, y0, x1, y1] of rectangles) {
      const vertical = y1 - y0 > x1 - x0;
      const square = y1 - y0 === x1 - x0;
      const bx = bias + (square || !vertical ? end : 0);
      const by = bias + (square || vertical ? end : 0);
      const [left, top, right, bottom] = [x0 - bx, y0 - by, x1 + bx, y1 + by];
      if (left >= right || top >= bottom) continue;
      rect(mask, left, top, right, bottom);
      if (serif > 0) {
        for (const x of [left, right]) {
          for (const y of [top, bottom]) rect(mask, x - serif, y - serif, x + serif, y + serif);
        }
      }
    }
    return mask;
  }

  const rev = Array.from({ length: N }, (_, i) => {
    let j = 0;
    for (let k = 1; k < N; k *= 2) { j = 2 * j + (i & 1); i >>= 1; }
    return j;
  });
  const cos = Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N));
  const sin = Array.from({ length: N / 2 }, (_, i) => Math.sin(2 * Math.PI * i / N));

  function transformLine(re, im, start, stride, inverse) {
    for (let i = 0; i < N; i++) {
      if (i >= rev[i]) continue;
      const a = start + i * stride, b = start + rev[i] * stride;
      const r = re[a], s = im[a];
      re[a] = re[b]; im[a] = im[b]; re[b] = r; im[b] = s;
    }
    for (let length = 2; length <= N; length *= 2) {
      const half = length / 2;
      for (let group = 0; group < N; group += length) {
        for (let j = 0; j < half; j++) {
          const k = j * N / length;
          const a = start + (group + j) * stride, b = a + half * stride;
          const s = inverse ? sin[k] : -sin[k];
          const tr = re[b] * cos[k] - im[b] * s, ti = re[b] * s + im[b] * cos[k];
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
        }
      }
    }
    if (inverse) {
      for (let i = start, j = 0; j < N; i += stride, j++) { re[i] /= N; im[i] /= N; }
    }
  }

  function fft2(re, im, inverse) {
    for (let i = 0; i < N; i++) transformLine(re, im, i * N, 1, inverse);
    for (let i = 0; i < N; i++) transformLine(re, im, i, N, inverse);
  }

  function aerial(mask, { wavelength, na }) {
    const re = Float64Array.from(mask), im = new Float64Array(mask.length);
    fft2(re, im, false);
    const cutoffSquared = (na * N * DX / wavelength) ** 2;
    for (let y = 0; y < N; y++) {
      const fy = Math.min(y, N - y);
      for (let x = 0; x < N; x++) {
        const fx = Math.min(x, N - x);
        if (fx * fx + fy * fy > cutoffSquared) re[y * N + x] = im[y * N + x] = 0;
      }
    }
    fft2(re, im, true);
    return re.map((r, i) => r * r + im[i] * im[i]);
  }

  function develop(intensity, dose, threshold) {
    const cutoff = threshold / dose;
    return Uint8Array.from(intensity, value => Number(value >= cutoff));
  }

  function metrics(target, intensity, dose, threshold) {
    const cutoff = threshold / dose;
    let hit = 0, extra = 0, missed = 0;
    for (let i = 0; i < target.length; i++) {
      if (intensity[i] >= cutoff) {
        if (target[i]) hit++;
        else extra++;
      } else if (target[i]) missed++;
    }
    const union = hit + extra + missed;
    return {
      iou: union ? hit / union : 1,
      extra, missed,
      areaError: hit + missed ? (extra - missed) / (hit + missed) : null
    };
  }

  const doses = (center, span, intervals) =>
    Array.from({ length: intervals + 1 }, (_, i) => center * (1 + span * (2 * i / intervals - 1)));

  function createSearch(key, optics, mode, span) {
    const target = buildMask(key, [0, 0, 0]);
    const train = mode === 'robust' ? doses(optics.dose, span, 4) : [optics.dose];
    const queue = [[0, 0, 0], [1, 1, 2], [-1, 2, 3]];
    const cache = new Map();
    let best, local, scale = 2;
    let batch = queue.length;
    const history = [];
    function evaluate(params) {
      const tag = params.join('/');
      if (cache.has(tag)) return cache.get(tag);
      const field = aerial(buildMask(key, params), optics);
      const values = train.map(dose => metrics(target, field, dose, optics.threshold).iou);
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const score = mode === 'robust' ? 0.5 * (mean + Math.min(...values)) : mean;
      const item = { params, score };
      cache.set(tag, item);
      return item;
    }
    function next() {
      if (!queue.length) return { done: true, value: { ...best, evaluated: cache.size, history } };
      for (let i = 0; i < 4 && queue.length; i++) {
        const item = evaluate(queue.shift());
        if (!best || item.score > best.score + 1e-8) best = item;
        if (!--batch) {
          if (local === best) scale--;
          if (!scale) return { done: true, value: { ...best, evaluated: cache.size, history: [...history, best.score] } };
          local = best;
          for (let axis = 0; axis < bounds.length; axis++) {
            for (const direction of [-1, 1]) {
              const p = [...best.params];
              p[axis] += direction * scale;
              if (p[axis] >= bounds[axis][0] && p[axis] <= bounds[axis][1]) queue.push(p);
            }
          }
          batch = queue.length;
        }
      }
      history.push(best.score);
      return { done: false, value: { evaluated: cache.size, score: best.score } };
    }
    return { next };
  }

  function search(key, optics, mode, span) {
    const iterator = createSearch(key, optics, mode, span);
    let result;
    do { result = iterator.next(); } while (!result.done);
    return result.value;
  }
  return { N, DX, CROP, OFFSET, defaults, patterns, bounds, buildMask, paint, aerial, develop, metrics, doses, createSearch, search };
})();
