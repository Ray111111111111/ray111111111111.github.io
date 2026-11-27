'use strict';

globalThis.NanoLearning = (() => {
  const rayleigh = (wavelength, na) => 0.6098349456 * wavelength / na;

  // Bounded to the teaching canvas. Beyond x = 12 use the large-x
  // approximation for the very dim outer rings.
  function airy(radius, wavelength, na) {
    const x = 2 * Math.PI * na * Math.abs(radius) / wavelength;
    if (x === 0) return 1;
    if (x > 12) {
      const phase = x - 3 * Math.PI / 4;
      const j1 = Math.sqrt(2 / (Math.PI * x)) * (Math.cos(phase) - 3 * Math.sin(phase) / (8 * x));
      return (2 * j1 / x) ** 2;
    }
    let term = 1, sum = 1;
    for (let k = 1; k <= 28; k++) {
      term *= -x * x / (4 * k * (k + 1));
      sum += term;
      if (Math.abs(term) < 1e-15) break;
    }
    return sum * sum;
  }

  function optical(x, y, { spacing, wavelength, na }) {
    const left = airy(Math.hypot(x + spacing / 2, y), wavelength, na);
    const right = airy(Math.hypot(x - spacing / 2, y), wavelength, na);
    return [left, right, left + right];
  }

  // Minimum collision-free apex height for a rigid circular tip on a 1D
  // section. The argmax records the sample cell supporting the tip.
  function scan(profile, pixelNm, radius) {
    const height = new Float64Array(profile.length);
    const contact = new Uint16Array(profile.length);
    const reach = Math.floor(radius / pixelNm);
    for (let i = 0; i < profile.length; i++) {
      let z = profile[i], support = i;
      for (let j = Math.max(0, i - reach); j <= Math.min(profile.length - 1, i + reach); j++) {
        const distance = Math.abs(i - j) * pixelNm;
        const sag = radius - Math.sqrt(Math.max(0, radius ** 2 - distance ** 2));
        if (profile[j] - sag > z + 1e-9) {
          z = profile[j] - sag;
          support = j;
        }
      }
      height[i] = z;
      contact[i] = support;
    }
    return { height, contact };
  }

  function intervals(trace, threshold) {
    const runs = [];
    let start = -1;
    for (let i = 0; i <= trace.length; i++) {
      if (i < trace.length && trace[i] >= threshold) {
        if (start === -1) start = i;
      } else if (start !== -1) {
        runs.push([start, i]);
        start = -1;
      }
    }
    return runs;
  }

  const mid = ([start, end]) => Math.floor((start + end - 1) / 2);
  const contains = ([start, end], i) => i >= start && i < end;

  function width(trace, targetRuns, feature, threshold, pixelNm) {
    if (!targetRuns[feature]) return { status: 'No design feature' };
    const crossing = intervals(trace, threshold).find(run => contains(run, mid(targetRuns[feature])));
    if (!crossing) return { status: 'No width at target centre' };
    if (targetRuns.some((run, index) => index !== feature && contains(crossing, mid(run)))) {
      return { status: 'Merged features' };
    }
    if (crossing[0] === 0 || crossing[1] === trace.length) return { status: 'Outside scan window' };
    return { status: 'Measured', nm: (crossing[1] - crossing[0]) * pixelNm, crossing };
  }

  function section(mask, size, y, relief) {
    return Float64Array.from(mask.subarray(y * size, (y + 1) * size), bit => bit * relief);
  }

  function trainingSample(lab) {
    const mask = new Uint8Array(lab.N ** 2);
    for (let y = 35; y < 93; y++) {
      for (const x of [35, 58, 81]) mask.fill(1, y * lab.N + x, y * lab.N + x + 11);
    }
    return { label: 'Practice line grating', origin: 'Built-in teaching sample', target: mask, printed: mask.slice(), relief: 40 };
  }

  const calibrationPitch = 4;
  const calibrationSurface = Float64Array.from({ length: 96 }, (_, i) =>
    (i >= 19 && i < 26 || i >= 43 && i < 55 || i >= 69 && i < 86) ? 0 : 44);
  const calibrationTrace = scan(calibrationSurface, calibrationPitch, 48).height;

  function calibration(radius) {
    const prediction = scan(calibrationSurface, calibrationPitch, radius).height;
    const rms = Math.sqrt(prediction.reduce((sum, z, i) => sum + (z - calibrationTrace[i]) ** 2, 0) / prediction.length);
    return { surface: calibrationSurface, reference: calibrationTrace, prediction, rms };
  }

  // Both scans cross the left bar of the same target on displayed row 65.
  function compareSamples(lab) {
    const target = lab.buildMask('ends', [0, 0, 0]);
    const image = lab.aerial(target, lab.defaults);
    const design = section(target, lab.N, 64, 40);
    const features = intervals(design, 20);
    const read = heights => ({ heights, width: width(heights, features, 0, 20, lab.DX).nm });
    return [[1, 96], [1.30, 52]].map(([dose, radius]) => {
      const print = section(lab.develop(image, dose, lab.defaults.threshold), lab.N, 64, 40);
      return { dose, radius, design: read(design), print: read(print),
        first: read(scan(print, lab.DX, radius).height),
        retest: read(scan(print, lab.DX, 16).height) };
    });
  }

  return { rayleigh, airy, optical, scan, intervals, width, section, trainingSample, calibration, calibrationPitch, compareSamples };
})();
