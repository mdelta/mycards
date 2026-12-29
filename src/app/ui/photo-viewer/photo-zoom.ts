import type { Size } from '../../domain/model/photo';

/** Scale and offset (px) of a photo, scaled around the center of the view (F-26, ADR-0024). */
export interface Zoom {
  scale: number;
  x: number;
  y: number;
}

/** A point in px, relative to the center of the view. */
export interface Point {
  x: number;
  y: number;
}

export const NO_ZOOM: Zoom = { scale: 1, x: 0, y: 0 };
export const MAX_SCALE = 5;
export const DOUBLE_TAP_SCALE = 2.5;

/** Size of a photo shown with `object-fit: contain` in the view. */
export function fittedSize(natural: Size, view: Size): Size {
  if (!natural.width || !natural.height) {
    return view;
  }
  const ratio = Math.min(view.width / natural.width, view.height / natural.height);
  return { width: natural.width * ratio, height: natural.height * ratio };
}

/** Keeps the scale between 1 and `MAX_SCALE` and the photo's edges at or beyond the view's edges. */
export function clampZoom(zoom: Zoom, view: Size, photo: Size): Zoom {
  const scale = Math.min(MAX_SCALE, Math.max(1, zoom.scale));
  const limit = (photoEdge: number, viewEdge: number, offset: number): number => {
    const max = Math.max(0, (photoEdge * scale - viewEdge) / 2);
    return Math.min(max, Math.max(-max, offset)) || 0;
  };
  return { scale, x: limit(photo.width, view.width, zoom.x), y: limit(photo.height, view.height, zoom.y) };
}

/** Scales `start` to `scale` so that the photo point under `from` moves to `to` (pinch). */
export function zoomAround(start: Zoom, scale: number, from: Point, to: Point, view: Size, photo: Size): Zoom {
  const target = Math.min(MAX_SCALE, Math.max(1, scale));
  const factor = target / start.scale;
  return clampZoom(
    { scale: target, x: to.x - (from.x - start.x) * factor, y: to.y - (from.y - start.y) * factor },
    view,
    photo,
  );
}

/** Moves a zoomed photo by one finger. */
export function panBy(zoom: Zoom, dx: number, dy: number, view: Size, photo: Size): Zoom {
  return clampZoom({ ...zoom, x: zoom.x + dx, y: zoom.y + dy }, view, photo);
}

/** Double tap: zooms in at `at`, or back out when already zoomed. */
export function toggleZoom(zoom: Zoom, at: Point, view: Size, photo: Size): Zoom {
  return zoom.scale > 1 ? NO_ZOOM : zoomAround(zoom, DOUBLE_TAP_SCALE, at, at, view, photo);
}
