export const CAM_BACK = 195;
export const CAM_HEIGHT = 152;
export const CAM_EASE_XZ = 0.14;
export const CAM_EASE_Y = 0.085;
export const NEAR_CLIP = 28;
export const HORIZON_FRAC = 0.34;

export function computeFocal(W, speedBoost = 0) {
  const base = Math.max(255, Math.min(360, W * 0.56));
  return base - Math.min(48, speedBoost * 6.5);
}

export function projWorld(wx, wy, wz, cam, W, H, focal = 340) {
  const d = wz - cam.z;
  const safeD = Math.max(1, d);
  const scale = focal / safeD;
  return {
    x: W / 2 + (wx - cam.x) * scale,
    y: H * HORIZON_FRAC + (cam.y - wy) * scale,
    scale,
    d,
  };
}

export function platformTopAt(p, x, z) {
  let top = p.h;
  if (p.slopeZ) top += p.slopeZ * (z - p.z);
  if (p.slopeX) top += p.slopeX * (x - p.x);
  return top;
}

/**
 * Clips a platform's near Z edge against camera.z + NEAR_CLIP and returns
 * exact linearly interpolated corner heights so near slabs never invert.
 */
export function clipPlatformNear(p, cam) {
  const minZ = cam.z + NEAR_CLIP;
  const rawNear = p.z - p.hz;
  const farZ = p.z + p.hz;
  if (farZ <= minZ) return null;
  const nearZ = Math.max(rawNear, minZ);
  const xL = p.x - p.hx;
  const xR = p.x + p.hx;
  return {
    nearZ,
    farZ,
    xL,
    xR,
    topNL: platformTopAt(p, xL, nearZ),
    topNR: platformTopAt(p, xR, nearZ),
    topFL: platformTopAt(p, xL, farZ),
    topFR: platformTopAt(p, xR, farZ),
  };
}
