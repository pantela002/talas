import { WIDTH, HEIGHT, COVES, SHAPES, COLORS } from './catalog.js';
import { avatar, icon, shapes } from './art.js';

const TAU = Math.PI * 2;
const navy = '#102451';
const photo = svg => {
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return image;
};
const faces = COLORS.map((_, skin) => photo(avatar(skin)));
const signs = SHAPES.map(name => photo(icon(name, 64).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replaceAll('currentColor', navy)));

function circle(ctx, x, y, radius, fill, outline = '', width = 3) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function label(ctx, value, x, y, color = '#fff', size = 21, max = 155) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px Nunito, sans-serif`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = navy;
  ctx.strokeText(value, x, y, max);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y, max);
}

function background(mode) {
  const surface = document.createElement('canvas');
  surface.width = WIDTH;
  surface.height = HEIGHT;
  const ctx = surface.getContext('2d');
  const night = mode === 'beam';
  const sea = ctx.createLinearGradient(0, 0, WIDTH * 0.18, HEIGHT);
  sea.addColorStop(0, night ? '#2e3c86' : '#1196c6');
  sea.addColorStop(1, night ? '#142458' : '#1755ac');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 85; i++) {
    const x = (i * 421) % WIDTH;
    const y = (i * 177 + (i % 4) * 19) % HEIGHT;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 9, y + 9, x + 18, y);
    ctx.quadraticCurveTo(x + 27, y + 9, x + 36, y);
    ctx.strokeStyle = i % 2 ? '#8effed27' : '#a1fffe18';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 14; j++) {
      const x = i ? WIDTH - 7 : 7;
      const y = j * 44;
      circle(ctx, x, y, 21 + j % 3 * 8, '#89ffff15');
      circle(ctx, x, y, 12 + j % 3 * 6, '#15356c5f');
    }
  }
  return surface;
}

function islands(ctx, f) {
  COVES.forEach(([x, y], i) => {
    const active = f.clue.island === i;
    circle(ctx, x, y, 113 + (active ? 6 * Math.sin(f.t * 6) : 0), active ? '#ffffff80' : '#ffffff20');
    circle(ctx, x, y + 6, 108, navy);
    circle(ctx, x, y, 107, shapes[i], active ? '#ffffff' : navy, active ? 7 : 4);
    circle(ctx, x, y, 94, '#ffffff13', '#ffffff80', 3);
    if (signs[i].naturalWidth) ctx.drawImage(signs[i], x - 36, y - 36, 72, 72);
  });
  label(ctx, f.phase === 'show' ? 'CILJ!' : Math.ceil(f.left), 540, 55, '#fff', 46);
}

function harbor(ctx, f) {
  for (const team of [0, 1]) {
    const x = team ? WIDTH - 120 : 0;
    ctx.fillStyle = team ? COLORS[1] : COLORS[0];
    ctx.fillRect(x, 0, 120, HEIGHT);
    ctx.fillStyle = navy;
    for (let j = 0; j < 14; j++) ctx.fillRect(x + (team ? 0 : 115), j * 40, 5, 23);
    label(ctx, team ? 'LAGUNA' : 'KORAL', x + 60, 36);
  }
  circle(ctx, 540, 270, 98, '#042d7780', '#c6fcff', 5);
  circle(ctx, 540, 270, 66 + 3 * Math.sin(f.t * 5), '#ffe584', navy, 4);
  parcel(ctx, 540, 270, 72);
}

function parcel(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 50, size / 50);
  ctx.fillStyle = '#ff984e';
  ctx.strokeStyle = navy;
  ctx.lineWidth = 4;
  ctx.fillRect(-22, -18, 44, 36);
  ctx.strokeRect(-22, -18, 44, 36);
  ctx.fillStyle = '#fff7b8';
  ctx.fillRect(-6, -16, 12, 32);
  ctx.fillRect(-20, -4, 40, 8);
  ctx.restore();
}

function beam(ctx, angle) {
  ctx.save();
  ctx.translate(WIDTH / 2, HEIGHT / 2);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 710, -0.45, 0.45);
  ctx.closePath();
  ctx.fillStyle = '#ffe89688';
  ctx.fill();
  ctx.strokeStyle = '#fff2a0';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  circle(ctx, 540, 270, 64, '#ff7066', navy, 5);
  circle(ctx, 540, 270, 43, '#fff7ce', navy, 4);
  circle(ctx, 540, 270, 25, '#ffd449', navy, 4);
}

function school(ctx, count, time, turn) {
  const cols = 7;
  const rows = Math.ceil(count / cols);
  for (let i = 0; i < count; i++) {
    const cell = (i * 17 + turn * 13) % (cols * rows);
    const x = (cell % cols + 0.5) * WIDTH / cols;
    const y = (Math.floor(cell / cols) + 0.5) * HEIGHT / rows;
    ctx.save();
    ctx.translate(x + 24 * Math.sin(time * 2.3 + i * 14), y + 22 * Math.cos(time * 2.6 + i * 9));
    ctx.rotate(0.16 * Math.cos(time * 2 + i));
    if (i % 2) ctx.scale(-1, 1);
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.bezierCurveTo(-20, -33, 11, -27, 23, -8);
    ctx.lineTo(44, -24);
    ctx.lineTo(44, 24);
    ctx.lineTo(23, 8);
    ctx.bezierCurveTo(11, 27, -20, 33, -34, 0);
    ctx.fillStyle = COLORS[(i + turn) % COLORS.length];
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = navy;
    ctx.stroke();
    circle(ctx, -16, -2, 8, 'white');
    circle(ctx, -18, -2, 5, navy);
    ctx.restore();
  }
}

export function waterScene(canvas, state) {
  const ctx = canvas.getContext('2d');
  const bg = background(state.game);
  let previous, frame, stamp, anim;
  function render(now) {
    if (!canvas.isConnected) return;
    if (frame) {
      const mix = Math.min(1, Math.max(0, now - stamp) / 33);
      ctx.drawImage(bg, 0, 0);
      if (state.game === 'cove') islands(ctx, frame);
      if (state.game === 'post') harbor(ctx, frame);
      if (state.game === 'beam') beam(ctx, frame.clue.angle);
      if (frame.fish) school(ctx, frame.fish, frame.t, frame.turn);
      for (const [x, y, type] of frame.pearls ?? []) {
        const size = type === 3 ? 15 : 11;
        const py = y + 2 * Math.sin(now / 250 + x);
        circle(ctx, x, py, size + 5, '#ffffff33');
        circle(ctx, x, py, size, type === 3 ? '#ffce36' : '#dbffff', type === 3 ? '#f88a38' : '#72dbff');
        circle(ctx, x - 3, py - 4, 4, 'white');
      }
      if (!frame.fish) {
        frame.actors.forEach((p, i) => {
          const person = state.people[i];
          const color = COLORS[person.skin];
          const last = previous?.actors[i] ?? p;
          const x = last.x * (1 - mix) + p.x * mix;
          const y = last.y * (1 - mix) + p.y * mix;
          circle(ctx, x, y + 8, 30, '#0f275580');
          if (p.boost) circle(ctx, x, y, 40, '#94fffa55', '#aafff3', 4);
          if (p.lit) circle(ctx, x, y, 36, '#ff778242', '#ff736f', 5);
          if (person.team !== null) circle(ctx, x, y, 34, COLORS[person.team], '#fff', 3);
          if (faces[person.skin].naturalWidth) ctx.drawImage(faces[person.skin], x - 33, y - 36, 66, 66);
          if (p.carrying) parcel(ctx, x + 22, y + 13, 31);
          const nameX = Math.max(81, Math.min(WIDTH - 81, x));
          label(ctx, person.name, nameX, y - 46, '#fff', 19, state.game === 'cove' ? 95 : 155);
          if (p.gain > 0) label(ctx, `+${p.gain}`, Math.min(x + 40, WIDTH - 23), y - 16, '#fff68b', 23);
          if (state.me === p.id) circle(ctx, x, y + 34, 6, color, '#fff', 2);
        });
      }
    }
    anim = requestAnimationFrame(render);
  }
  anim = requestAnimationFrame(render);
  return {
    update(next) {
      previous = frame;
      frame = next;
      stamp = performance.now();
    },
    stop() { cancelAnimationFrame(anim); }
  };
}
