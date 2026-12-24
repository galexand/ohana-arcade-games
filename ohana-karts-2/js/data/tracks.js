// 2 Cups × 3 Tracks = 6 deterministic looping pseudo-3D circuits.

export const SEGMENT_LENGTH = 200;
export const TOTAL_LAPS = 3;

export const CUPS = [
  { id: 'aloha', tracks: ['beach', 'island', 'house'], music: 'aloha', color: '#22c55e' },
  { id: 'galactic', tracks: ['planet', 'space', 'rainbow'], music: 'galactic', color: '#a855f7' },
];

export const TRACK_DEFS = {
  beach: {
    id: 'beach',
    cupId: 'aloha',
    music: 'aloha',
    segCount: 360,
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyHorizon: '#fef3c7',
    horizonType: 'beach',
    roadLight: '#64748b',
    roadDark: '#475569',
    rumbleLight: '#ef4444',
    rumbleDark: '#ffffff',
    offLight: '#fde68a',
    offDark: '#f5cb5c',
    laneColor: '#fef9c3',
    props: ['palm', 'umbrella', 'surfboard'],
    curves: [
      { start: 25, len: 55, c: 2.2 },
      { start: 105, len: 45, c: -2.8 },
      { start: 185, len: 65, c: 1.9 },
      { start: 275, len: 55, c: -2.1 },
    ],
    hills: [
      { start: 50, len: 60, h: 1200 },
      { start: 160, len: 70, h: -900 },
      { start: 260, len: 60, h: 1000 },
    ],
  },
  island: {
    id: 'island',
    cupId: 'aloha',
    music: 'aloha',
    segCount: 380,
    skyTop: '#065f46',
    skyMid: '#10b981',
    skyHorizon: '#fef08a',
    horizonType: 'island',
    roadLight: '#78716c',
    roadDark: '#57534e',
    rumbleLight: '#f59e0b',
    rumbleDark: '#fef3c7',
    offLight: '#16a34a',
    offDark: '#15803d',
    laneColor: '#fde68a',
    props: ['fern', 'tiki', 'palm'],
    curves: [
      { start: 20, len: 50, c: -3.0 },
      { start: 95, len: 60, c: 3.4 },
      { start: 185, len: 50, c: -3.6 },
      { start: 265, len: 60, c: 2.5 },
    ],
    hills: [
      { start: 40, len: 65, h: 1900 },
      { start: 135, len: 65, h: -1300 },
      { start: 225, len: 70, h: 2100 },
      { start: 315, len: 45, h: -900 },
    ],
  },
  house: {
    id: 'house',
    cupId: 'aloha',
    music: 'aloha',
    segCount: 360,
    skyTop: '#7c2d12',
    skyMid: '#ea580c',
    skyHorizon: '#ffedd5',
    horizonType: 'house',
    roadLight: '#b45309',
    roadDark: '#92400e',
    rumbleLight: '#facc15',
    rumbleDark: '#ef4444',
    offLight: '#0ea5e9',
    offDark: '#0284c7',
    laneColor: '#fef9c3',
    props: ['lamp', 'bookshelf', 'plant'],
    curves: [
      { start: 30, len: 40, c: 3.8 },
      { start: 95, len: 40, c: -3.8 },
      { start: 165, len: 55, c: 3.0 },
      { start: 245, len: 50, c: -3.5 },
    ],
    hills: [
      { start: 70, len: 50, h: 900 },
      { start: 210, len: 50, h: -700 },
    ],
  },
  planet: {
    id: 'planet',
    cupId: 'galactic',
    music: 'galactic',
    segCount: 400,
    skyTop: '#1e1b4b',
    skyMid: '#6b21a8',
    skyHorizon: '#f472b6',
    horizonType: 'planet',
    roadLight: '#4c1d95',
    roadDark: '#3b0764',
    rumbleLight: '#22d3ee',
    rumbleDark: '#f472b6',
    offLight: '#581c87',
    offDark: '#3b0764',
    laneColor: '#67e8f9',
    props: ['crystal', 'crystalTeal', 'alienTree'],
    curves: [
      { start: 25, len: 55, c: 3.2 },
      { start: 105, len: 65, c: -3.9 },
      { start: 205, len: 60, c: 4.1 },
      { start: 295, len: 55, c: -2.9 },
    ],
    hills: [
      { start: 35, len: 70, h: 2400 },
      { start: 145, len: 70, h: -1700 },
      { start: 255, len: 70, h: 2200 },
    ],
  },
  space: {
    id: 'space',
    cupId: 'galactic',
    music: 'galactic',
    segCount: 420,
    skyTop: '#020617',
    skyMid: '#0f172a',
    skyHorizon: '#312e81',
    horizonType: 'space',
    roadLight: '#334155',
    roadDark: '#1e293b',
    rumbleLight: '#38bdf8',
    rumbleDark: '#a855f7',
    offLight: '#0f172a',
    offDark: '#020617',
    laneColor: '#38bdf8',
    props: ['asteroid', 'beacon', 'satRing'],
    curves: [
      { start: 20, len: 50, c: -3.8 },
      { start: 95, len: 70, c: 4.2 },
      { start: 195, len: 55, c: -4.4 },
      { start: 280, len: 75, c: 3.6 },
    ],
    hills: [
      { start: 40, len: 80, h: 2800 },
      { start: 165, len: 80, h: -2200 },
      { start: 295, len: 70, h: 2400 },
    ],
  },
  rainbow: {
    id: 'rainbow',
    cupId: 'galactic',
    music: 'galactic',
    segCount: 440,
    skyTop: '#09001f',
    skyMid: '#2e1065',
    skyHorizon: '#06b6d4',
    horizonType: 'rainbow',
    roadLight: '#ec4899',
    roadDark: '#8b5cf6',
    rumbleLight: '#fde047',
    rumbleDark: '#ffffff',
    offLight: 'rgba(15,23,42,0.01)',
    offDark: 'rgba(15,23,42,0.01)',
    laneColor: '#ffffff',
    rainbowRoad: true,
    props: ['starPost', 'beacon', 'satRing'],
    curves: [
      { start: 25, len: 60, c: 4.0 },
      { start: 110, len: 55, c: -4.3 },
      { start: 195, len: 65, c: 4.5 },
      { start: 295, len: 70, c: -3.9 },
    ],
    hills: [
      { start: 30, len: 80, h: 3000 },
      { start: 145, len: 80, h: -2400 },
      { start: 265, len: 80, h: 2800 },
    ],
  },
};

export const TRACK_LIST = ['beach', 'island', 'house', 'planet', 'space', 'rainbow'];

function hash01(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function buildTrack(trackId) {
  const def = TRACK_DEFS[trackId] || TRACK_DEFS.beach;
  const n = def.segCount;
  const segments = [];

  for (let i = 0; i < n; i++) {
    segments.push({
      index: i,
      z: i * SEGMENT_LENGTH,
      curve: 0,
      y: 0,
      hasBoostPad: false,
      boostLane: 0,
      hasRamp: false,
      hasItemRow: false,
      props: [],
    });
  }

  // Smooth cosine-eased curves
  for (const cv of def.curves) {
    for (let j = 0; j < cv.len; j++) {
      const idx = (cv.start + j) % n;
      const t = j / cv.len;
      const w = Math.sin(t * Math.PI);
      segments[idx].curve += cv.c * w;
    }
  }

  // Smooth hills (seamless start/finish at y=0)
  for (const hl of def.hills) {
    for (let j = 0; j < hl.len; j++) {
      const idx = (hl.start + j) % n;
      const t = j / hl.len;
      segments[idx].y += hl.h * Math.sin(t * Math.PI);
    }
  }

  // Item box rows every ~70 segments
  for (let i = 36; i < n - 30; i += 72) {
    segments[i].hasItemRow = true;
  }

  // Boost pads & jump ramps
  for (let i = 55; i < n - 25; i += 64) {
    const lane = ((i / 64) | 0) % 3 - 1; // -1, 0, +1 -> map to -0.52, 0, 0.52
    segments[i].hasBoostPad = true;
    segments[i].boostLane = lane * 0.5;
  }
  for (let i = 95; i < n - 40; i += 120) {
    segments[i].hasRamp = true;
  }

  // Roadside scenery props (deterministic)
  for (let i = 4; i < n; i += 5) {
    const r = hash01(i + trackId.length * 19);
    const pType = def.props[Math.floor(r * def.props.length)];
    if (i % 10 === 4) {
      segments[i].props.push({ type: pType, side: -1, offset: 1.55 + hash01(i * 3.1) * 1.1 });
      segments[i].props.push({ type: def.props[(Math.floor(r * 7) + 1) % def.props.length], side: 1, offset: 1.55 + hash01(i * 5.7) * 1.1 });
    } else if (r > 0.38) {
      const side = r > 0.68 ? 1 : -1;
      segments[i].props.push({ type: pType, side, offset: 1.65 + hash01(i * 2.3) * 1.3 });
    }
  }

  // Derive closed 2D minimap loop polyline directly from segment curvature
  // Blend raw heading with gentle loop-closing target angle so start meets finish cleanly
  const rawPts = [];
  let px = 0, py = 0, heading = -Math.PI / 2;
  const curveScale = 0.0115;
  let totalCurve = 0;
  for (const s of segments) totalCurve += s.curve;
  // Normalize heading turn per segment so total loop closes near 2*PI
  const targetTurn = Math.PI * 2;
  const bias = (targetTurn - totalCurve * curveScale) / n;

  for (let i = 0; i < n; i += 3) {
    rawPts.push({ x: px, y: py });
    const stepC = (segments[i].curve * curveScale + bias) * 3;
    heading += stepC;
    px += Math.cos(heading) * 6;
    py += Math.sin(heading) * 6;
  }
  // Linearly spread closure residual so the polyline forms a crisp closed circuit
  const errX = rawPts[0].x - px;
  const errY = rawPts[0].y - py;
  const closed = rawPts.map((pt, idx) => {
    const f = idx / rawPts.length;
    return { x: pt.x + errX * f, y: pt.y + errY * f };
  });
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const pt of closed) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }
  const span = Math.max(1, maxX - minX, maxY - minY);
  const padX = (span - (maxX - minX)) / 2;
  const padY = (span - (maxY - minY)) / 2;
  const minimapPoints = closed.map(pt => ({
    x: (pt.x - minX + padX) / span,
    y: (pt.y - minY + padY) / span,
  }));

  return {
    ...def,
    segmentLength: SEGMENT_LENGTH,
    totalLength: n * SEGMENT_LENGTH,
    segments,
    minimapPoints,
  };
}

export function getSegmentAt(track, z) {
  const n = track.segments.length;
  const wrapped = ((z % track.totalLength) + track.totalLength) % track.totalLength;
  const idx = Math.floor(wrapped / track.segmentLength) % n;
  return track.segments[idx];
}

export function sampleMinimapPos(track, z) {
  const pts = track.minimapPoints;
  const wrapped = ((z % track.totalLength) + track.totalLength) % track.totalLength;
  const f = (wrapped / track.totalLength) * pts.length;
  const i0 = Math.floor(f) % pts.length;
  const i1 = (i0 + 1) % pts.length;
  const t = f - Math.floor(f);
  return {
    x: pts[i0].x + (pts[i1].x - pts[i0].x) * t,
    y: pts[i0].y + (pts[i1].y - pts[i0].y) * t,
  };
}
