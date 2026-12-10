const EquationTowerRockEffects = (() => {
  const tau = Math.PI * 2;
  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const cubic = (a, b, c, d, t) => {
    const s = 1 - t;
    return s ** 3 * a + 3 * s ** 2 * t * b + 3 * s * t ** 2 * c + t ** 3 * d;
  };
  const palettes = {
    boulder: {light: "255,193,105", core: "255,240,196", stone: [177,111,66], size: 1.14},
    shower: {light: "255,139,73", core: "255,225,160", stone: [184,81,46], size: .78},
    rings: {light: "115,247,214", core: "231,255,227", stone: [88,159,147], size: 1.04}
  };
  const phi = (1 + Math.sqrt(5)) / 2;
  const mesh = [
    [-1,phi,0], [1,phi,0], [-1,-phi,0], [1,-phi,0],
    [0,-1,phi], [0,1,phi], [0,-1,-phi], [0,1,-phi],
    [phi,0,-1], [phi,0,1], [-phi,0,-1], [-phi,0,1]
  ].map(([x, y, z], i) => [x * (.53 + .06 * Math.sin(i * 8)), y * (.49 + .08 * Math.cos(i * 5)), z * (.47 + .10 * Math.sin(i * 3))]);
  const faces = [
    [0,11,5], [0,5,1], [0,1,7], [0,7,10], [0,10,11],
    [1,5,9], [5,11,4], [11,10,2], [10,7,6], [7,1,8],
    [3,9,4], [3,4,2], [3,2,6], [3,6,8], [3,8,9],
    [4,9,5], [2,4,11], [6,2,10], [8,6,7], [9,8,1]
  ];
  const rgba = (rgb, alpha) => "rgba(" + rgb + "," + clamp(alpha) + ")";

  function rock(ctx, x, y, size, turn, palette, alpha = 1) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const cx = Math.cos(turn * .64 + .65), sx = Math.sin(turn * .64 + .65);
    const points = mesh.map(([px, py, pz]) => {
      const xx = px * c + pz * s;
      const zz = -px * s + pz * c;
      return [xx, py * cx - zz * sx, py * sx + zz * cx];
    });
    const visible = faces.map(([i, j, k], index) => {
      const a = points[i], b = points[j], c = points[k];
      const u = b.map((value, axis) => value - a[axis]);
      const v = c.map((value, axis) => value - a[axis]);
      const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
      const light = (-.36 * nx - .61 * ny + .77 * nz) / Math.hypot(nx, ny, nz);
      return {a, b, c, front: nz > 0, light, index, depth: a[2] + b[2] + c[2]};
    }).filter(face => face.front).sort((a, b) => a.depth - b.depth);
    const project = ([px, py, pz]) => [x + px * size / (1 - pz * .22), y + py * size / (1 - pz * .22)];
    ctx.save();
    ctx.globalAlpha = alpha;
    for (const face of visible) {
      const [a, b, c] = [face.a, face.b, face.c].map(project);
      const shade = Math.max(.23, .5 + face.light * .5);
      const tint = .85 + (face.index % 4) * .12;
      const color = palette.stone.map(component => Math.min(255, Math.round(component * shade * tint + Math.max(0, shade - .55) * 70)));
      ctx.beginPath();
      ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.closePath();
      ctx.fillStyle = "rgb(" + color.join(",") + ")";
      ctx.fill();
      ctx.strokeStyle = rgba(palette.core, .12 + shade * .13);
      ctx.lineWidth = Math.max(.45, size * .021);
      ctx.stroke();
      if (size > 13 && (face.index % 3 === 1 || face.index % 7 === 0)) {
        const xx = (a[0] + b[0] + c[0]) / 3, yy = (a[1] + b[1] + c[1]) / 3;
        ctx.beginPath();
        ctx.moveTo(mix(a[0], b[0], .3), mix(a[1], b[1], .3));
        ctx.lineTo(xx, yy);
        ctx.lineTo(mix(b[0], c[0], .64), mix(b[1], c[1], .64));
        ctx.strokeStyle = rgba(palette.light, .75);
        ctx.lineWidth = Math.max(.7, size * .036);
        ctx.shadowBlur = size * .18;
        ctx.shadowColor = rgba(palette.light, .76);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
    ctx.restore();
  }

  function beam(ctx, a, b, size, palette, strength) {
    const glow = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    glow.addColorStop(0, rgba(palette.light, 0));
    glow.addColorStop(.63, rgba(palette.light, strength * .51));
    glow.addColorStop(1, rgba(palette.core, strength * .86));
    ctx.strokeStyle = glow;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1, size * .29);
    ctx.beginPath();
    ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
  }

  function ring(ctx, x, y, w, h, palette, strength) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(1, w), Math.max(1, h), .04, 0, tau);
    ctx.strokeStyle = rgba(palette.light, strength * .32);
    ctx.lineWidth = 13;
    ctx.stroke();
    ctx.strokeStyle = rgba(palette.core, strength);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }
  function borderGlow(ctx, w, h, palette, strength, reach) {
    ctx.save();
    for (const [y, scale] of [[0, 1], [h, -1]]) {
      ctx.save();
      ctx.translate(0, y); ctx.scale(1, scale);
      const glowDepth = Math.min(48, h * .085);
      const trail = ctx.createLinearGradient(0, 0, 0, glowDepth);
      trail.addColorStop(0, rgba(palette.light, strength * .7));
      trail.addColorStop(.3, rgba(palette.light, strength * .25));
      trail.addColorStop(1, rgba(palette.light, 0));
      ctx.fillStyle = trail;
      ctx.fillRect(0, 0, w, glowDepth);
      ctx.strokeStyle = rgba(palette.core, strength);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 4); ctx.lineTo(w * reach, 4);
      ctx.moveTo(w, 10); ctx.lineTo(w * (1 - reach), 10);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = rgba(palette.light, strength * .8);
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.restore();
  }

  const shards = Array.from({length: 18}, (_, i) => ({
    angle: i * 2.39996,
    speed: .55 + (i * 17 % 12) / 17,
    size: 2 + (i * 7 % 6),
    spin: i * .7
  }));

  function drawImpact(ctx, style, palette, w, spot, progress) {
    const spread = 1 - (1 - progress) ** 2;
    const range = style === "rings" ? Math.min(w * .67, 480) : Math.min(w * .49, 340);
    const rings = style === "rings" ? [0, .14, .29] : [0, .15];
    for (const delay of rings) {
      const pulse = clamp((progress - delay) / (1 - delay));
      if (pulse === 0 || pulse === 1) continue;
      ring(ctx, spot.x, spot.y, 12 + pulse * range, 5 + pulse * range * .33, palette, (1 - pulse) ** 1.7);
    }
    const fragments = style === "shower" ? shards : shards.slice(0, style === "boulder" ? 12 : 8);
    for (const piece of fragments) {
      const dx = Math.cos(piece.angle) * range * piece.speed;
      const dy = Math.sin(piece.angle) * range * .45 * piece.speed;
      const ending = [spot.x + dx * spread, spot.y + dy * spread + progress ** 2 * 13];
      const start = [ending[0] - dx * .1, ending[1] - dy * .13];
      beam(ctx, start, ending, piece.size * .65, palette, (1 - progress) * .68);
      rock(ctx, ...ending, piece.size * (1 - .68 * progress), piece.spin + progress * 3, palette, (1 - progress) * .87);
    }
  }
  function drawDescent(ctx, style, palette, w, h, from, spot, progress, landing, direction) {
    const distance = Math.max(8, Math.min(w * .123, h * .25, landing ? 120 : 112));
    const bend = landing ? .22 : .12;
    const nearPass = landing ? 0 : Math.min(h * .11, distance * .64);
    const path = (p, offset = 0) => [
      cubic(from.x + offset, from.x + w * bend * direction + offset, spot.x + w * .11 * direction + offset * .48, spot.x + offset * .37, p),
      cubic(from.y, from.y - (landing ? 8 : 12), spot.y * (landing ? .48 : .42), spot.y, p) + Math.sin(Math.PI * p) * nearPass
    ];
    const p = progress ** 1.24;
    const approach = Math.sin(clamp(progress / .94) * Math.PI * .92);
    const viewScale = mix(.32 + approach * .77, .22, clamp((progress - .63) / .37) ** 2);
    if (style === "rings") {
      for (const delay of [.12, .3]) {
        const follow = clamp(p - delay);
        const [x,y] = path(follow);
        ring(ctx, x, y, 16 + follow * 24, 7 + follow * 13, palette, Math.sin(progress * Math.PI) * .73);
      }
    }
    if (style === "shower") {
      for (const [i, scale] of [[-3,.35],[-2,.43],[-1,.58],[1,.47],[2,.37],[3,.25]]) {
        const position = clamp(p * (1.03 - Math.abs(i) * .06));
        const offset = i * Math.min(w * .095, 80);
        const dest = path(position, offset), trail = path(clamp(position - .19), offset);
        const strength = Math.sin(progress * Math.PI) * .84;
        beam(ctx, trail, dest, distance * scale, palette, strength);
        rock(ctx, ...dest, distance * scale * viewScale, progress * 4 + i, palette, strength);
      }
    }
    const at = path(p);
    const tail = path(clamp(p - .3));
    const size = distance * palette.size * viewScale;
    beam(ctx, tail, at, size * 1.46, palette, .8);
    rock(ctx, ...at, size, progress * 4.6 + .36, palette, Math.min(1, .62 + progress * 2.4));
    if (progress > .58) {
      ring(ctx, spot.x, spot.y, 10 + (1 - progress) * 62, 4 + (1 - progress) * 20, palette, progress * .7);
    }
  }

  const timings = {
    send: {strike: 955, duration: 1720},
    land: {strike: 1030, duration: 1900}
  };

  function mount(canvas) {
    const ctx = canvas.getContext("2d");
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let scenes = [];
    let frame = 0;

    function clear() {
      cancelAnimationFrame(frame);
      frame = 0;
      scenes = [];
      ctx?.setTransform(1, 0, 0, 1, 0, 0);
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    function position(anchor, fallback, bounds) {
      if (!anchor?.isConnected) {
        return {x: fallback.x - window.scrollX - bounds.left, y: fallback.y - window.scrollY - bounds.top};
      }
      const r = anchor.getBoundingClientRect();
      return {x: r.left + r.width / 2 - bounds.left, y: r.top + r.height / 2 - bounds.top};
    }

    function paint(now) {
      frame = 0;
      if (reducedMotion.matches) {
        clear();
        return;
      }
      const bounds = canvas.getBoundingClientRect();
      const w = bounds.width, h = bounds.height;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const pixelsWide = Math.round(w * density), pixelsHigh = Math.round(h * density);
      if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
        canvas.width = pixelsWide;
        canvas.height = pixelsHigh;
      }
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.clearRect(0, 0, w, h);
      scenes = scenes.filter(scene => now - scene.start < scene.timing.duration);
      let edge = null;
      for (const scene of scenes) {
        const {landing, direction, start, timing, style, palette} = scene;
        const elapsed = Math.max(0, now - start);
        const point = position(scene.anchor, scene.fallback, bounds);
        const spot = {x: Math.max(12, Math.min(w - 12, point.x)), y: Math.max(12, Math.min(h - 12, point.y))};
        let strength, reach;
        if (elapsed < timing.strike) {
          const progress = elapsed / timing.strike;
          const origin = landing
            ? {x: w * (direction === 1 ? .72 : .28), y: 26}
            : {...position(scene.source, scene.sourceFallback, bounds), y: 33};
          drawDescent(ctx, style, palette, w, h, origin, spot, progress, landing, direction);
          strength = .16 + Math.sin(progress * Math.PI) * .25;
          reach = progress * .45;
        } else {
          const progress = (elapsed - timing.strike) / (timing.duration - timing.strike);
          drawImpact(ctx, style, palette, w, spot, progress);
          strength = Math.sin(Math.PI * Math.min(.5, progress * 5)) * (1 - progress) * (style === "rings" ? .94 : .7);
          reach = .3 + (1 - (1 - progress) ** 2) * .27;
        }
        // Simultaneous effects share a single screen border instead of adding brightness.
        if (!edge || strength > edge.strength) edge = {palette, strength, reach};
      }
      if (edge) borderGlow(ctx, w, h, edge.palette, edge.strength, edge.reach);
      if (scenes.length) frame = requestAnimationFrame(paint);
    }

    function play({phase, style, side, anchor, source}) {
      if (!ctx || reducedMotion.matches || !anchor?.isConnected) return null;
      const pointOnPage = node => {
        const r = node.getBoundingClientRect();
        return {x: r.left + r.width / 2 + window.scrollX, y: r.top + r.height / 2 + window.scrollY};
      };
      const landing = phase === "land";
      const timing = timings[phase];
      const direction = (landing ? side === 1 : side === 0) ? 1 : -1;
      scenes.push({
        landing, direction, start: performance.now(), timing, style, palette: palettes[style],
        anchor, fallback: pointOnPage(anchor), source, sourceFallback: source && pointOnPage(source)
      });
      if (!frame) frame = requestAnimationFrame(paint);
      return timing;
    }

    return {clear, play};
  }

  return {mount, styles: Object.keys(palettes)};
})();
