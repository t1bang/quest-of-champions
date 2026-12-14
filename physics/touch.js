// Keep finger tolerances in CSS pixels while physics remains in table units.
export function cueGesture(scale, touch) {
  if (!touch) return { radius: 24, threshold: 14, travel: 112 };
  return {
    radius: Math.max(24, 22 / scale),
    threshold: Math.max(14, 10 / scale),
    travel: Math.min(112, 74 / scale),
  };
}

export function pullShot(drag, x, y) {
  const dx = drag.x - x,
    dy = y - drag.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= drag.threshold) return null;
  return {
    aim: Math.atan2(dx, dy),
    power: Math.min(1, Math.max(0.03, (distance - drag.threshold) / drag.travel)),
  };
}

// A short thumb stroke should reach full power on both a small phone and a tablet.
// Scale both axes together so the projected line stays aligned with the swipe.
export function laneStroke(dx, up, height, units) {
  const full = Math.min(148, Math.max(84, (height * 307) / units));
  const start = Math.max(18, (full * 42) / 307);
  if (up <= start) return null;
  const travel = 42 + ((up - start) * 265) / (full - start);
  return [(dx * travel) / up, travel];
}

// Lift the mallet above the finger, tapering the offset near the back rail.
export function malletY(y, height) {
  const lift = Math.min(65, Math.max(33, (27 * 640) / height));
  return y - lift * Math.max(0, Math.min(1, (605 - y) / 94));
}

// Reduce fill cost on phone displays. Keep the full resolution for larger screens.
export function renderScale() {
  return matchMedia('(max-width: 520px), (max-height: 520px)').matches ? 1.5 : 2;
}
