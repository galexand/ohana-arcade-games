// 2 Cups × 3 Tracks = 6 deterministic looping pseudo-3D circuits with curves,
// hills, turn chevrons, boost pads, ramps, 4-box item rows, coin arcs & obstacles.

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
    segCount: 380,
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
    dustColor: '#fde68a',
    laneColor: '#fef9c3',
    obstacleType: 'crab',
    props: ['palm', 'umbrella', 'surfboard'],
    curves: [
      { start: 20, len: 48, c: 2.5 },
      { start: 85, len: 42, c: -3.1 },
      { start: 145, len: 46, c: 2.8 },
      { start: 210, len: 50, c: -2.6 },
      { start: 278, len: 44, c: 3.0 },
      { start: 332, len: 34, c: -2.1 },
    ],
    hills: [
      { start: 40, len: 55, h: 1300 },
      { start: 120, len: 55, h: -950 },
      { start: 195, len: 60, h: 1450 },
      { start: 280, len: 55, h: -1050 },
    ],
  },
  island: {
    id: 'island',
    cupId: 'aloha',
    music: 'aloha',
    segCount: 400,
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
    dustColor: '#86efac',
    laneColor: '#fde68a',
    obstacleType: 'log',
    props: ['fern', 'tiki', 'palm'],
    curves: [
      { start: 18, len: 46, c: -3.2 },
      { start: 78, len: 48, c: 3.6 },
      { start: 142, len: 44, c: -3.8 },
      { start: 204, len: 52, c: 3.1 },
      { start: 274, len: 48, c: -3.5 },
      { start: 338, len: 42, c: 2.6 },
    ],
    hills: [
      { start: 30, len: 60, h: 2000 },
      { start: 112, len: 55, h: -1450 },
      { start: 190, len: 65, h: 2300 },
      { start: 275, len: 55, h: -1200 },
      { start: 340, len: 45, h: 1100 },
    ],
  },
  house: {
    id: 'house',
    cupId: 'aloha',
    music: 'aloha',
    segCount: 380,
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
    dustColor: '#fef08a',
    laneColor: '#fef9c3',
    obstacleType: 'blocks',
    props: ['lamp', 'bookshelf', 'plant'],
    curves: [
      { start: 24, len: 38, c: 3.9 },
      { start: 78, len: 38, c: -3.9 },
      { start: 136, len: 44, c: 3.3 },
      { start: 198, len: 42, c: -3.6 },
      { start: 262, len: 44, c: 3.5 },
      { start: 324, len: 36, c: -2.8 },
    ],
    hills: [
      { start: 55, len: 45, h: 1050 },
      { start: 155, len: 50, h: -850 },
      { start: 245, len: 50, h: 1150 },
    ],
  },
  planet: {
    id: 'planet',
    cupId: 'galactic',
    music: 'galactic',
    segCount: 420,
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
    dustColor: '#d8b4fe',
    laneColor: '#67e8f9',
    obstacleType: 'drone',
    props: ['crystal', 'crystalTeal', 'alienTree'],
    curves: [
      { start: 22, len: 48, c: 3.5 },
      { start: 88, len: 52, c: -4.1 },
      { start: 158, len: 48, c: 4.0 },
      { start: 226, len: 54, c: -3.6 },
      { start: 300, len: 50, c: 3.7 },
      { start: 364, len: 38, c: -2.9 },
    ],
    hills: [
      { start: 30, len: 65, h: 2500 },
      { start: 120, len: 65, h: -1800 },
      { start: 215, len: 65, h: 2400 },
      { start: 315, len: 60, h: -1600 },
    ],
  },
  space: {
    id: 'space',
    cupId: 'galactic',
    music: 'galactic',
    segCount: 440,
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
    dustColor: '#a5f3fc',
    laneColor: '#38bdf8',
    obstacleType: 'mine',
    props: ['asteroid', 'beacon', 'satRing'],
    curves: [
      { start: 20, len: 46, c: -4.0 },
      { start: 84, len: 56, c: 4.3 },
      { start: 162, len: 48, c: -4.4 },
      { start: 234, len: 58, c: 3.8 },
      { start: 314, len: 52, c: -4.0 },
      { start: 382, len: 40, c: 3.2 },
    ],
    hills: [
      { start: 36, len: 70, h: 2800 },
      { start: 145, len: 70, h: -2200 },
      { start: 255, len: 70, h: 2600 },
      { start: 355, len: 55, h: -1900 },
    ],
  },
  rainbow: {
    id: 'rainbow',
    cupId: 'galactic',
    music: 'rainbow',
    segCount: 460,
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
    dustColor: '#f472b6',
    laneColor: '#ffffff',
    rainbowRoad: true,
    obstacleType: 'comet',
    props: ['starPost', 'beacon', 'satRing'],
    curves: [
      { start: 22, len: 50, c: 4.1 },
      { start: 92, len: 48, c: -4.4 },
      { start: 164, len: 54, c: 4.5 },
      { start: 240, len: 52, c: -4.2 },
      { start: 318, len: 54, c: 4.1 },
      { start: 392, len: 46, c: -3.7 },
    ],
    hills: [
      { start: 28, len: 75, h: 3000 },
      { start: 135, len: 75, h: -2500 },
      { start: 245, len: 75, h: 2900 },
      { start: 355, len: 65, h: -2200 },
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
      turnSign: 0,
      coinArc: null,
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
    // Place golden coin arc along the inside apex of each curve
    const apexStart = (cv.start + Math.floor(cv.len * 0.25)) % n;
    const insideLane = cv.c > 0 ? 0.56 : -0.56;
    for (let c = 0; c < 4; c++) {
      const idx = (apexStart + c * 3) % n;
      segments[idx].coinArc = insideLane;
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

  // Mark sharp turn chevron signs along outer edges of bends
  for (let i = 0; i < n; i += 6) {
    const c = segments[i].curve;
    if (Math.abs(c) >= 2.1) {
      segments[i].turnSign = c > 0 ? 1 : -1;
    }
  }

  // 4-box item rows every ~56 segments
  for (let i = 28; i < n - 24; i += 56) {
    segments[i].hasItemRow = true;
  }

  // Denser boost pads & jump ramps for exhilarating pace
  for (let i = 38; i < n - 22; i += 42) {
    const lane = ((i / 42) | 0) % 3 - 1;
    segments[i].hasBoostPad = true;
    segments[i].boostLane = lane * 0.52;
  }
  for (let i = 72; i < n - 36; i += 88) {
    segments[i].hasRamp = true;
    // Reward ramp landings with bonus straight coin line
    for (let c = 1; c <= 3; c++) {
      const idx = (i + 4 + c * 3) % n;
      if (segments[idx].coinArc === null) segments[idx].coinArc = 0;
    }
  }

  // Roadside scenery props (deterministic)
  for (let i = 4; i < n; i += 4) {
    const r = hash01(i + trackId.length * 19);
    const pType = def.props[Math.floor(r * def.props.length)];
    if (i % 8 === 4) {
      segments[i].props.push({ type: pType, side: -1, offset: 1.55 + hash01(i * 3.1) * 1.05 });
      segments[i].props.push({ type: def.props[(Math.floor(r * 7) + 1) % def.props.length], side: 1, offset: 1.55 + hash01(i * 5.7) * 1.05 });
    } else if (r > 0.42) {
      const side = r > 0.7 ? 1 : -1;
      segments[i].props.push({ type: pType, side, offset: 1.65 + hash01(i * 2.3) * 1.25 });
    }
  }

  // Derive closed 2D minimap loop polyline directly from segment curvature
  const rawPts = [];
  let px = 0, py = 0, heading = -Math.PI / 2;
  const curveScale = 0.0115;
  let totalCurve = 0;
  for (const s of segments) totalCurve += s.curve;
  const bias = (Math.PI * 2 - totalCurve * curveScale) / n;

  for (let i = 0; i < n; i += 3) {
    rawPts.push({ x: px, y: py });
    heading += (segments[i].curve * curveScale + bias) * 3;
    px += Math.cos(heading) * 6;
    py += Math.sin(heading) * 6;
  }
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
