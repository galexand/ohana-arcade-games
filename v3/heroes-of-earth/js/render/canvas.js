// HiDPI viewport camera with smooth pan/zoom, bounds clamping, and tile projection.

export const BASE_TILE_SIZE = 54;

export class ViewportCamera {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cssWidth = 800;
    this.cssHeight = 600;
    this.dpr = 1;
    this.zoom = 1.0;
    this.minZoom = 0.6;
    this.maxZoom = 1.8;
    // Camera center in world pixels
    this.x = 0;
    this.y = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.mapWidth = 28;
    this.mapHeight = 28;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.cssWidth = Math.max(1, Math.round(rect.width || window.innerWidth));
    this.cssHeight = Math.max(1, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.cssWidth * this.dpr);
    this.canvas.height = Math.round(this.cssHeight * this.dpr);
    this.clamp();
  }

  setMapSize(w, h) {
    this.mapWidth = w;
    this.mapHeight = h;
    this.clamp();
  }

  get tileSize() {
    return BASE_TILE_SIZE * this.zoom;
  }

  worldWidth() {
    return this.mapWidth * this.tileSize;
  }

  worldHeight() {
    return this.mapHeight * this.tileSize;
  }

  clamp() {
    const ww = this.mapWidth * BASE_TILE_SIZE;
    const wh = this.mapHeight * BASE_TILE_SIZE;
    const padX = Math.min(ww * 0.45, (this.cssWidth / this.zoom) * 0.25);
    const padY = Math.min(wh * 0.45, (this.cssHeight / this.zoom) * 0.25);
    this.x = Math.max(-padX, Math.min(ww + padX, this.x));
    this.y = Math.max(-padY, Math.min(wh + padY, this.y));
    this.targetX = Math.max(-padX, Math.min(ww + padX, this.targetX));
    this.targetY = Math.max(-padY, Math.min(wh + padY, this.targetY));
  }

  centerOnTile(tx, ty, smooth = true) {
    const wx = (tx + 0.5) * BASE_TILE_SIZE;
    const wy = (ty + 0.5) * BASE_TILE_SIZE;
    this.targetX = wx;
    this.targetY = wy;
    if (!smooth) {
      this.x = wx;
      this.y = wy;
    }
    this.clamp();
  }

  panByScreen(dx, dy) {
    const wx = dx / this.zoom;
    const wy = dy / this.zoom;
    this.x -= wx;
    this.y -= wy;
    this.targetX = this.x;
    this.targetY = this.y;
    this.clamp();
  }

  setZoom(nextZoom) {
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, nextZoom));
    this.clamp();
  }

  update(dt) {
    const k = Math.min(1, dt * 8);
    this.x += (this.targetX - this.x) * k;
    this.y += (this.targetY - this.y) * k;
  }

  screenToTile(sx, sy) {
    const wx = (sx - this.cssWidth * 0.5) / this.zoom + this.x;
    const wy = (sy - this.cssHeight * 0.5) / this.zoom + this.y;
    const tx = Math.floor(wx / BASE_TILE_SIZE);
    const ty = Math.floor(wy / BASE_TILE_SIZE);
    return { tx, ty, wx, wy };
  }

  worldToScreen(wx, wy) {
    return {
      sx: (wx - this.x) * this.zoom + this.cssWidth * 0.5,
      sy: (wy - this.y) * this.zoom + this.cssHeight * 0.5,
    };
  }

  getVisibleTileBounds() {
    const halfW = (this.cssWidth * 0.5) / this.zoom;
    const halfH = (this.cssHeight * 0.5) / this.zoom;
    return {
      minX: Math.max(0, Math.floor((this.x - halfW) / BASE_TILE_SIZE) - 1),
      maxX: Math.min(this.mapWidth - 1, Math.ceil((this.x + halfW) / BASE_TILE_SIZE) + 1),
      minY: Math.max(0, Math.floor((this.y - halfH) / BASE_TILE_SIZE) - 1),
      maxY: Math.min(this.mapHeight - 1, Math.ceil((this.y + halfH) / BASE_TILE_SIZE) + 1),
    };
  }
}
