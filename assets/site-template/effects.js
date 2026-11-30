const defaultColors = [[255, 233, 166], [151, 223, 255], [222, 187, 255], [255, 255, 242], [255, 188, 150]];
const rgba = (color, alpha) => `rgba(${color[0]},${color[1]},${color[2]},${Math.max(0, Math.min(1, alpha))})`;
function createEffects(element, packet, getState, options = {}) {
  options = options && typeof options === "object" ? options : {};
  const unit = value => typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1;
  const intensity = unit(options.intensity), shake = unit(options.shake);
  const palette = Array.isArray(options.palette) ? options.palette.filter(color => typeof color === "string" && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color)).map(color => {
    const hex = color.length === 4 ? color.slice(1).split("").map(char => char + char).join("") : color.slice(1);
    return hex.match(/../g).map(channel => parseInt(channel, 16));
  }) : [];
  // Fixed effect roles use up to five colors; short palettes repeat safely.
  const colors = palette.length ? Array.from({ length: Math.max(5, palette.length) }, (_, index) => palette[index % palette.length]) : defaultColors;
  const canvas = document.createElement("canvas"), frontCanvas = document.createElement("canvas");
  for (const [target, z] of [[canvas, 2], [frontCanvas, 8]]) {
    target.className = "opening-effects";
    target.setAttribute("aria-hidden", "true");
    target.style.cssText = `position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z}`;
    element.append(target);
  }
  const back = canvas.getContext("2d"), front = frontCanvas.getContext("2d");
  if (!back || !front) return { wake() {
  }, destroy() {
    canvas.remove();
    frontCanvas.remove();
  } };
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let width = innerWidth, height = innerHeight, dpr = 1, frame = 0, last = 0, clock = 0;
  let lastImpact = 0, lastAnticipation = -1, chargeTime = 0, tearEmission = 0, chargeEmission = 0;
  let chargeCenter = { x: width * 0.5, y: height * 0.46, width: 200, height: 300 };
  let shakeTime = 9, shakeStrength = 0, wasActive = false;
  let seed = 912367;
  const random = () => {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
  let particles = [];
  let shocks = [];
  const glowSprites = colors.map((color) => {
    const image = document.createElement("canvas");
    image.width = 64;
    image.height = 64;
    const context = image.getContext("2d");
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,248,1)");
    gradient.addColorStop(0.13, rgba(color, 0.95));
    gradient.addColorStop(0.4, rgba(color, 0.3));
    gradient.addColorStop(1, rgba(color, 0));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    return image;
  });
  const resize = () => {
    width = innerWidth;
    height = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    for (const target of [canvas, frontCanvas]) {
      target.width = Math.round(width * dpr);
      target.height = Math.round(height * dpr);
    }
    back.setTransform(dpr, 0, 0, dpr, 0, 0);
    front.setTransform(dpr, 0, 0, dpr, 0, 0);
    wake();
  };
  const centerFor = (card) => {
    const target = element.querySelectorAll(".opening-pack__card")[card];
    const rect = target?.getBoundingClientRect();
    return rect ? { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, width: rect.width, height: rect.height } : { x: width * 0.5, y: height * 0.46, width: 190, height: 285 };
  };
  const mouth = () => {
    const rect = packet?.getBoundingClientRect();
    return rect ? { x: rect.x + rect.width * 0.5, y: rect.y + rect.height * 0.08, width: rect.width } : { x: width * 0.5, y: height * 0.46 - 170, width: 235 };
  };
  const addParticle = (x, y, angle, speed, type, duration, size, color, attraction) => {
    particles.push({ x, y, px: x, py: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: duration, duration, size, rotation: random() * Math.PI * 2, spin: (random() - 0.5) * 12, color, type, attraction });
  };
  const burst = (event) => {
    const pack = event.kind === "pack", ordinary = event.kind === "card", exiting = event.kind === "exit";
    const center = pack ? mouth() : centerFor(event.card);
    const base = Math.min(width, height);
    const strength = ordinary ? 0.22 : pack ? 0.88 : exiting ? 1.1 : 1.35;
    const count = Math.round((ordinary ? 32 : pack ? 190 : exiting ? 160 : 285) * (width < 600 ? 0.72 : 1) * intensity);
    for (let index = 0; index < count; index++) {
      const angle = random() * Math.PI * 2;
      const distance = ordinary ? random() * 26 : random() * 14;
      const velocity = base * (ordinary ? 0.12 + random() * 0.42 : 0.2 + random() * 1.15) * strength;
      const type = index % 7 === 0 ? "foil" : index % 3 === 0 ? "spark" : "streak";
      addParticle(
        center.x + Math.cos(angle) * distance,
        center.y + Math.sin(angle) * distance,
        angle,
        velocity,
        type,
        (ordinary ? 0.45 : 0.75) + random() * (ordinary ? 0.4 : 1.1),
        type === "foil" ? 4 + random() * 7 : 1 + random() * 2.3,
        index % colors.length
      );
    }
    const rayCount = ordinary ? 8 : pack ? 24 : 38;
    shocks.push({
      x: center.x,
      y: center.y,
      life: 0,
      duration: ordinary ? 0.55 : exiting ? 1.1 : 1.65,
      strength,
      kind: event.kind,
      rays: Array.from({ length: rayCount }, (_, index) => ({
        angle: index / rayCount * Math.PI * 2 + (random() - 0.5) * 0.17,
        width: 9e-3 + random() * 0.045,
        length: base * (0.45 + random() * 0.9) * (ordinary ? 0.23 : 1),
        color: index % colors.length
      }))
    });
    shakeTime = 0;
    shakeStrength = (ordinary ? 4 : pack ? 13 : exiting ? 11 : 16) * shake;
  };
  const glow = (context, x, y, radius, color, opacity) => {
    if (opacity <= 2e-3 || radius < 1) return;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(255,255,248,${Math.min(1, opacity)})`);
    gradient.addColorStop(0.18, rgba(color, opacity * 0.7));
    gradient.addColorStop(0.55, rgba(color, opacity * 0.2));
    gradient.addColorStop(1, rgba(color, 0));
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  const drawShock = (shock) => {
    const progress = shock.life / shock.duration;
    const attack = Math.min(1, shock.life / 0.038);
    const fade = Math.pow(1 - progress, 2.1) * attack * intensity;
    const growth = 1 - Math.exp(-shock.life * 10);
    back.save();
    back.globalCompositeOperation = "lighter";
    for (const ray of shock.rays) {
      const length = ray.length * (0.2 + growth * 0.8);
      const angle = ray.angle + shock.life * 0.07;
      const ax = Math.cos(angle), ay = Math.sin(angle);
      const gradient = back.createLinearGradient(shock.x, shock.y, shock.x + ax * length, shock.y + ay * length);
      gradient.addColorStop(0, `rgba(255,255,249,${fade * 0.92})`);
      gradient.addColorStop(0.1, rgba(colors[ray.color], fade * 0.72));
      gradient.addColorStop(0.55, rgba(colors[ray.color], fade * 0.16));
      gradient.addColorStop(1, rgba(colors[ray.color], 0));
      back.fillStyle = gradient;
      back.beginPath();
      back.moveTo(shock.x - ay * 1.5, shock.y + ax * 1.5);
      back.lineTo(shock.x + Math.cos(angle - ray.width) * length, shock.y + Math.sin(angle - ray.width) * length);
      back.lineTo(shock.x + Math.cos(angle + ray.width) * length, shock.y + Math.sin(angle + ray.width) * length);
      back.closePath();
      back.fill();
    }
    const core = (shock.kind === "card" ? 85 : Math.min(width, height) * 0.31) * shock.strength;
    glow(back, shock.x, shock.y, core * (1 + growth * 0.8), colors[0], fade * 0.9);
    const radius = 12 + Math.min(width, height) * growth * (shock.kind === "card" ? 0.1 : 0.73);
    back.strokeStyle = rgba(colors[1], fade * 0.57);
    back.lineWidth = 1.3 + (1 - progress) * 2;
    back.beginPath();
    back.ellipse(shock.x, shock.y, radius, radius * 0.69, -0.12, 0, Math.PI * 2);
    back.stroke();
    back.strokeStyle = rgba(colors[0], fade * 0.75);
    back.lineWidth = 1;
    back.beginPath();
    back.ellipse(shock.x, shock.y, radius * 0.91, radius * 0.72, -0.12, 0, Math.PI * 2);
    back.stroke();
    back.restore();
    const flare = Math.max(0, 1 - shock.life / (shock.kind === "ur" ? 0.3 : 0.18)) * intensity;
    if (flare > 0) {
      front.save();
      front.globalCompositeOperation = "lighter";
      glow(front, shock.x, shock.y, core * 0.5, colors[3], flare * 0.87);
      const streak = front.createLinearGradient(shock.x - width * 0.43, 0, shock.x + width * 0.43, 0);
      const leftColor = palette.length ? colors[1] : [160, 220, 255], rightColor = palette.length ? colors[0] : [255, 222, 169];
      streak.addColorStop(0, rgba(leftColor, 0));
      streak.addColorStop(0.4, rgba(leftColor, flare * 0.55));
      streak.addColorStop(0.5, `rgba(255,255,248,${flare})`);
      streak.addColorStop(0.6, rgba(rightColor, flare * 0.55));
      streak.addColorStop(1, rgba(rightColor, 0));
      front.fillStyle = streak;
      front.fillRect(shock.x - width * 0.43, shock.y - 1, width * 0.86, 2 + flare * 2);
      front.restore();
    }
  };
  const render = (timestamp) => {
    const dt = Math.min(0.04, last ? (timestamp - last) / 1e3 : 0.016);
    last = timestamp;
    clock += dt;
    const state = getState();
    const still = state.reduced || preference.matches;
    if (state.impact.id !== lastImpact) {
      lastImpact = state.impact.id;
      if (!still && state.impact.kind !== "none") burst(state.impact);
    }
    if (state.anticipationCard !== lastAnticipation) {
      lastAnticipation = state.anticipationCard;
      chargeTime = 0;
      chargeEmission = 0;
      if (lastAnticipation >= 0) chargeCenter = centerFor(lastAnticipation);
    }
    const isTearing = !still && state.phase === "sealed" && state.dragging && state.tear > 5e-3;
    const charging = !still && state.anticipationCard >= 0;
    if (still) {
      particles = [];
      shocks = [];
      shakeStrength = 0;
    }
    const active = isTearing || charging || particles.length > 0 || shocks.length > 0 || shakeTime < 1.4;
    if (active || wasActive) {
      back.clearRect(0, 0, width, height);
      front.clearRect(0, 0, width, height);
    }
    if (isTearing) {
      const point = mouth();
      const tipX = point.x - point.width / 2 + point.width * state.tear;
      glow(front, tipX, point.y, 16 + state.tear * 30, colors[0], (0.26 + state.tear * 0.5) * intensity);
      tearEmission += dt * (18 + state.tear * 75) * intensity;
      while (tearEmission >= 1) {
        tearEmission--;
        addParticle(
          tipX + (random() - 0.5) * 9,
          point.y,
          -Math.PI * (0.1 + random() * 0.8),
          38 + random() * 105,
          random() > 0.82 ? "foil" : "spark",
          0.24 + random() * 0.45,
          1 + random() * 2.3,
          random() > 0.7 ? 1 : 0
        );
      }
    } else tearEmission = 0;
    if (charging) {
      chargeCenter = centerFor(state.anticipationCard);
      chargeTime += dt;
      const rare = state.anticipationCard === getState().rareIndex, span = rare ? 0.65 : 0.28;
      const power = Math.min(1, chargeTime / span);
      const center = chargeCenter;
      glow(back, center.x, center.y, center.width * (rare ? 1.5 : 1.1), colors[rare ? 0 : 1], (0.06 + power * (rare ? 0.42 : 0.19)) * intensity);
      chargeEmission += dt * (rare ? 90 : 42) * (0.4 + power) * intensity;
      while (chargeEmission >= 1) {
        chargeEmission--;
        const angle = random() * Math.PI * 2, distance = center.width * (0.7 + random() * 0.65);
        const x = center.x + Math.cos(angle) * distance, y = center.y + Math.sin(angle) * distance;
        addParticle(x, y, angle + Math.PI, 85 + power * 200, "spark", 0.2 + random() * 0.26, 0.7 + random() * 1.3, rare ? Math.floor(random() * colors.length) : 1, { x: center.x, y: center.y });
      }
    }
    for (const shock of shocks) {
      shock.life += dt;
      if (shock.life < shock.duration) drawShock(shock);
    }
    shocks = shocks.filter((shock) => shock.life < shock.duration);
    front.save();
    front.globalCompositeOperation = "lighter";
    for (const particle of particles) {
      particle.life -= dt;
      if (particle.life <= 0) continue;
      particle.px = particle.x;
      particle.py = particle.y;
      const drag = Math.exp(-dt * (particle.type === "foil" ? 1.5 : 1.15));
      particle.vx *= drag;
      particle.vy *= drag;
      if (particle.attraction) {
        particle.vx += (particle.attraction.x - particle.x) * dt * 13;
        particle.vy += (particle.attraction.y - particle.y) * dt * 13;
      } else particle.vy += dt * (particle.type === "foil" ? 92 : 28);
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.rotation += particle.spin * dt;
      const remaining = particle.life / particle.duration;
      const opacity = Math.min(1, (1 - remaining) * 20) * Math.pow(remaining, 0.65);
      const color = colors[particle.color];
      front.globalAlpha = opacity;
      if (particle.type === "foil") {
        const shimmer = 0.3 + Math.abs(Math.sin(particle.rotation * 1.4)) * 0.7;
        front.save();
        front.translate(particle.x, particle.y);
        front.rotate(particle.rotation);
        front.scale(1, 0.22 + Math.abs(Math.sin(particle.rotation)) * 0.8);
        front.fillStyle = rgba(color, shimmer);
        front.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size * 0.68);
        front.fillStyle = "rgba(255,255,249,.85)";
        front.fillRect(-particle.size / 2, -particle.size / 3, particle.size, 0.8);
        front.restore();
      } else {
        const trail = particle.type === "streak" ? 2.9 : 0.65;
        front.strokeStyle = rgba(color, opacity * 0.78);
        front.lineWidth = particle.size * (particle.type === "streak" ? 0.63 : 0.45);
        front.beginPath();
        front.moveTo(particle.x, particle.y);
        front.lineTo(particle.x - (particle.x - particle.px) * trail, particle.y - (particle.y - particle.py) * trail);
        front.stroke();
        const halo = particle.size * (particle.type === "spark" ? 8 : 5);
        front.drawImage(glowSprites[particle.color], particle.x - halo / 2, particle.y - halo / 2, halo, halo);
      }
    }
    front.restore();
    particles = particles.filter((particle) => particle.life > 0 && particle.x > -150 && particle.x < width + 150 && particle.y > -150 && particle.y < height + 200).slice(-700);
    shakeTime += dt;
    const decay = shakeStrength * Math.exp(-shakeTime * 7.5);
    const camera = !still && shakeTime < 1.4 ? decay : 0;
    element.style.setProperty("--shake-x", `${(Math.sin(shakeTime * 97) * camera).toFixed(3)}px`);
    element.style.setProperty("--shake-y", `${(Math.cos(shakeTime * 131) * camera * 0.72).toFixed(3)}px`);
    element.style.setProperty("--shake-roll", `${(Math.sin(shakeTime * 83) * camera * 0.018).toFixed(4)}deg`);
    const vibration = isTearing ? state.tear * state.tear * 7 * shake : 0;
    element.style.setProperty("--packet-shake-x", `${(Math.sin(clock * 119) * vibration).toFixed(3)}px`);
    element.style.setProperty("--packet-shake-y", `${(Math.cos(clock * 143) * vibration * 0.45).toFixed(3)}px`);
    element.style.setProperty("--packet-shake-roll", `${(Math.sin(clock * 97) * vibration * 0.08).toFixed(4)}deg`);
    wasActive = active;
    const continuing = isTearing || charging || particles.length > 0 || shocks.length > 0 || shakeTime < 1.4;
    frame = continuing ? requestAnimationFrame(render) : 0;
    if (!continuing) last = 0;
  };
  const wake = () => {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  };
  const visibility = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    wake();
  };
  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", visibility);
  preference.addEventListener("change", wake);
  wake();
  return { wake, destroy() {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", visibility);
    preference.removeEventListener("change", wake);
    canvas.remove();
    frontCanvas.remove();
  } };
}
export {
  createEffects
};
