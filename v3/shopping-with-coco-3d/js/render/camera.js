export const HORIZON_FRAC = 0.42;
export const CAM_HEIGHT = 130;
export const CAM_BACK = 170;
export const CAM_EASE = 0.16;
export const NEAR_CLIP = 60;

export function computeFocal(W, turboFrac = 0) {
  const base = Math.max(220, Math.min(340, W * 0.62));
  // Subtle wide-angle FOV kick during Espresso Turbo / Sprint!
  return base * (1 - Math.min(0.12, turboFrac * 0.09));
}

export function project(ox, oy, d, W, H, focal) {
  const safeD = Math.max(1, d);
  const scale = focal / safeD;
  return {
    x: W / 2 + ox * scale,
    y: H * HORIZON_FRAC + oy * scale,
    scale,
  };
}

export function projWorld(wx, wy, wz, camera, W, H, focal) {
  const d = wz - camera.z;
  const ox = wx - camera.x;
  const oy = camera.y - wy;
  return project(ox, oy, d, W, H, focal);
}
