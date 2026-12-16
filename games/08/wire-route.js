const LEAD = 18;
const EDGE = 8;
const CLEARANCE = 6;
const HANDLE_INSET = 24;

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function outgoing(contact, size) {
  const { x, y, dx = 0, dy = 0, box } = contact;
  const axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
  const direction = Math.sign(axis === 'x' ? dx : dy);
  if (!direction) return { x, y, axis, direction };

  const boundary = axis === 'x'
    ? direction > 0 ? box?.right : box?.left
    : direction > 0 ? box?.bottom : box?.top;
  const distance = boundary === undefined ? LEAD : Math.max(LEAD, (boundary - contact[axis]) * direction + CLEARANCE);
  const limit = axis === 'x' ? size.width : size.height;
  const coordinate = clamp(contact[axis] + distance * direction, EDGE, limit - EDGE);
  return { x, y, [axis]: coordinate, axis, direction };
}

function simplify(points) {
  const result = [];
  for (const next of points) {
    const last = result.at(-1);
    if (last && next.x === last.x && next.y === last.y) continue;
    const before = result.at(-2);
    if (before && (
      (before.x === last.x && last.x === next.x && (last.y - before.y) * (next.y - last.y) >= 0) ||
      (before.y === last.y && last.y === next.y && (last.x - before.x) * (next.x - last.x) >= 0)
    )) result.pop();
    result.push(next);
  }
  return result;
}

const overlaps = (a, b, low, high) => Math.max(a, b) > low && Math.min(a, b) < high;
function crosses(a, b, box) {
  if (a.x === b.x) return a.x > box.left && a.x < box.right && overlaps(a.y, b.y, box.top, box.bottom);
  return a.y > box.top && a.y < box.bottom && overlaps(a.x, b.x, box.left, box.right);
}

function candidate(a, b, start, end, axis, track, obstacles) {
  const firstCorner = { x: start.x, y: start.y, [axis]: track };
  const lastCorner = { x: end.x, y: end.y, [axis]: track };
  const middle = simplify([start, firstCorner, lastCorner, end]);
  let blocked = 0;
  for (let i = 1; i < middle.length; i += 1) {
    for (const box of obstacles) {
      if (crosses(middle[i - 1], middle[i], box)) blocked += 1;
    }
  }
  const reverse = (lead, next) => next && (next[lead.axis] - lead[lead.axis]) * lead.direction < 0;
  if (reverse(start, middle[1])) blocked += 1;
  if (reverse(end, middle.at(-2))) blocked += 1;

  const points = simplify([a, ...middle, b]);
  const length = points.slice(1).reduce((sum, point, i) =>
    sum + Math.abs(point.x - points[i].x) + Math.abs(point.y - points[i].y), 0);
  const span = Math.abs(firstCorner.x - lastCorner.x) + Math.abs(firstCorner.y - lastCorner.y);
  return {
    points, blocked,
    score: length + points.length * 16 + (span < 12 ? 80 : 0),
    handle: { x: (firstCorner.x + lastCorner.x) / 2, y: (firstCorner.y + lastCorner.y) / 2 }
  };
}

function routeWire(a, b, size, obstacles) {
  const start = outgoing(a, size);
  const end = outgoing(b, size);
  let best = null;
  let lowest = Infinity;
  for (const axis of ['x', 'y']) {
    const limit = axis === 'x' ? size.width : size.height;
    const target = (start[axis] + end[axis]) / 2;
    const tracks = new Set([target, start[axis], end[axis], EDGE, limit - EDGE]);
    for (const box of obstacles) {
      tracks.add((axis === 'x' ? box.left : box.top) - CLEARANCE);
      tracks.add((axis === 'x' ? box.right : box.bottom) + CLEARANCE);
    }
    for (const value of tracks) {
      const track = clamp(value, EDGE, limit - EDGE);
      const route = candidate(a, b, start, end, axis, track, obstacles);
      const distance = Math.abs(track - target);
      const score = route.blocked * 1e6 + route.score + distance * 0.12;
      if (score < lowest) {
        lowest = score;
        best = route;
      }
    }
  }
  return best;
}

function boundHandle(guide, size) {
  const xMargin = Math.min(HANDLE_INSET, size.width / 2);
  const yMargin = Math.min(HANDLE_INSET, size.height / 2);
  return {
    x: clamp(guide.x, xMargin, size.width - xMargin),
    y: clamp(guide.y, yMargin, size.height - yMargin)
  };
}

function routeSquare(a, b, size, obstacles, waypoint = null) {
  if (!waypoint) {
    const automatic = routeWire(a, b, size, obstacles);
    const bounded = boundHandle(automatic.handle, size);
    if (automatic.handle.x === bounded.x && automatic.handle.y === bounded.y) return automatic;
    waypoint = bounded;
  }

  // Choose an approach to each side of the handle. The handle stays under the pointer
  // while each leg can route around components, and opposite leads prevent folding back there.
  const handle = boundHandle(waypoint, size);
  let best = null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const first = routeWire(a, { ...handle, dx, dy }, size, obstacles);
    const last = routeWire({ ...handle, dx: -dx, dy: -dy }, b, size, obstacles);
    const score = (first.blocked + last.blocked) * 1e6 + first.score + last.score;
    if (!best || score < best.score) {
      best = { points: simplify([...first.points, ...last.points.slice(1)]), handle, score };
    }
  }
  return best;
}

function appendCurve(points, a, controlA, controlB, b) {
  // Sampling also gives hit testing the same path the player sees.
  for (let step = 1; step <= 24; step += 1) {
    const t = step / 24;
    const rest = 1 - t;
    const blend = (axis) => rest ** 3 * a[axis] + 3 * rest ** 2 * t * controlA[axis]
      + 3 * rest * t ** 2 * controlB[axis] + t ** 3 * b[axis];
    points.push({ x: blend('x'), y: blend('y') });
  }
}

function routeCurve(a, b, size, obstacles = [], waypoint = null) {
  const guide = waypoint ?? routeWire(a, b, size, obstacles).handle;
  const bounded = (x, y) => ({
    x: clamp(x, EDGE, size.width - EDGE),
    y: clamp(y, EDGE, size.height - EDGE)
  });
  const handle = boundHandle(guide, size);
  const chord = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const tangent = { x: (b.x - a.x) / chord, y: (b.y - a.y) / chord };
  const startLength = Math.hypot(handle.x - a.x, handle.y - a.y);
  const endLength = Math.hypot(handle.x - b.x, handle.y - b.y);
  const reach = Math.min(90, startLength * 0.4, endLength * 0.4);
  const curveControl = (end, length) => {
    const lead = clamp(length * 0.65, LEAD, 110);
    return bounded(end.x + (end.dx ?? 0) * lead, end.y + (end.dy ?? 0) * lead);
  };
  const before = bounded(handle.x - tangent.x * reach, handle.y - tangent.y * reach);
  const after = bounded(handle.x + tangent.x * reach, handle.y + tangent.y * reach);
  const points = [a];
  appendCurve(points, a, curveControl(a, startLength), before, handle);
  appendCurve(points, handle, after, curveControl(b, endLength), b);
  return { points, handle };
}

function distanceToWire(point, points) {
  let distance = Infinity;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const squareLength = dx ** 2 + dy ** 2;
    const t = squareLength ? clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / squareLength, 0, 1) : 0;
    distance = Math.min(distance, Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy));
  }
  return distance;
}

export { distanceToWire, routeSquare, routeCurve, boundHandle };
