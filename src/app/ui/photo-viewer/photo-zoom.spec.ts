import { NO_ZOOM, clampZoom, fittedSize, panBy, toggleZoom, zoomAround } from './photo-zoom';

describe('photo zoom', () => {
  const view = { width: 400, height: 800 };
  /** A landscape photo shown 400 × 200 in the view. */
  const photo = fittedSize({ width: 1600, height: 800 }, view);

  it('fits the photo into the view', () => {
    expect(photo).toEqual({ width: 400, height: 200 });
    expect(fittedSize({ width: 0, height: 0 }, view)).toEqual(view);
  });

  it('keeps the scale between 1 and 5', () => {
    expect(clampZoom({ scale: 0.5, x: 10, y: 10 }, view, photo)).toEqual(NO_ZOOM);
    expect(clampZoom({ scale: 9, x: 0, y: 0 }, view, photo).scale).toBe(5);
  });

  it('stops moving at the photo edges', () => {
    // 3× is 1200 × 600: 400 px to each side, but no room up or down in an 800 px high view.
    const zoom = { scale: 3, x: 0, y: 0 };
    expect(panBy(zoom, 1000, 1000, view, photo)).toEqual({ scale: 3, x: 400, y: 0 });
    expect(panBy(zoom, -50, 0, view, photo)).toEqual({ scale: 3, x: -50, y: 0 });
  });

  it('keeps the point between two fingers in place while pinching', () => {
    const zoom = zoomAround(NO_ZOOM, 2, { x: 100, y: 0 }, { x: 100, y: 0 }, view, photo);

    expect(zoom).toEqual({ scale: 2, x: -100, y: 0 });
    // The photo point at x = 100 is shown at 100 * 2 - 100 = 100 again.
    expect(100 * zoom.scale + zoom.x).toBe(100);
  });

  it('moves the photo with the fingers while pinching', () => {
    const start = { scale: 2, x: 0, y: 0 };
    expect(zoomAround(start, 2, { x: 0, y: 0 }, { x: 30, y: 0 }, view, photo)).toEqual({ scale: 2, x: 30, y: 0 });
  });

  it('zooms in at the tapped point on a double tap and back out on the next', () => {
    const zoomed = toggleZoom(NO_ZOOM, { x: 100, y: 50 }, view, photo);
    expect(zoomed).toEqual({ scale: 2.5, x: -150, y: 0 });

    expect(toggleZoom(zoomed, { x: 0, y: 0 }, view, photo)).toEqual(NO_ZOOM);
  });
});
