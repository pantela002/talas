import { WIDTH, HEIGHT, COVES, SHAPES, COLORS, CREWS, LIGHT_ROWS, TRACK } from './catalog.js';
import { avatar, esc, icon, shapes } from './art.js';

const TAU = Math.PI * 2;
const navy = '#102451';
const photo = svg => {
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return image;
};
export const faces = COLORS.map((_, skin) => photo(avatar(skin)));
const signs = SHAPES.map(name => photo(icon(name, 64).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replaceAll('currentColor', navy)));

export function circle(ctx, x, y, radius, fill, outline = '', width = 3) {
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

export function label(ctx, value, x, y, color = '#fff', size = 21, max = 155) {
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
  const night = ['beam', 'trail', 'regatta', 'ports', 'bubbles', 'beacons'].includes(mode);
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

export function arenaLabel(state, f, mine, person) {
  const b = f.clue;
  const time = Math.max(0, Math.ceil(b.next - f.t));
  const team = person ? `${CREWS[person.team]} · ` : '';
  switch (state.game) {
    case 'circuit': return mine ? `Krug ${1 + Math.floor(mine.target / 4)} · kapija ${1 + mine.target % 4}` : 'Kroz kapije 1 → 2 → 3 → 4 · prati strelice';
    case 'bubbles': return mine?.slow ? 'U mehuru!' : 'Usmeri strelicu · odbij mehur';
    case 'floe': return mine?.slow ? 'Vraćaš se na led…' : `Nova santa za ${10 - Math.floor(f.t % 10)} s`;
    case 'shoal': return mine?.slow ? 'Pazi na repove!' : 'Skupljaj zlatne ribice';
    case 'beacons': {
      const lights = side => b.lit[side].map(on => on ? '●' : '○').join(' ');
      return mine ? `${team}${person.team ? '←' : '→'} ${lights(1 - person.team)}` : `Koral ${lights(0)}    ·    ${lights(1)} Laguna`;
    }
    case 'regatta': return mine ? `Lampion ${mine.target + 1} · prati svoj obruč` : 'Prati svoj obruč · obiđi lampione redom';
    case 'reef': return mine ? (mine.dir > 0 ? 'Ka desnoj obali →' : '← Ka levoj obali') : 'Prođi kroz korale · tamo i nazad';
    case 'vortex': return 'Ostani u zlatnom krugu';
    case 'spark':
      if (mine?.id === b.owner) return `Kod tebe je! Predaj · ${time} s`;
      return `Iskra: ${esc(state.people.find(p => p.id === b.owner).name)} · ${time} s`;
    case 'tide': return `Na zelenu ploču · ${time} s`;
    case 'masks': return 'Uđi u kadar i snimi fotku';
    case 'trail': return mine?.slow ? 'Usporenje!' : 'Izbegni tuđe svetleće tragove';
    case 'paint': return 'Oboji što više pločica';
    case 'ports': return `${team}Zauzmi krugove · ${time} s`;
    case 'flag': return `${team}${mine?.carrying ? 'Vrati barjak kući!' : 'Osvoji protivnički barjak'}`;
    case 'polo': return person ? `${team}${person.team ? '← Gol levo' : 'Gol desno →'}` : 'Koral →   ·   ← Laguna';
  }
}

export function line(ctx, points, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}

function pennant(ctx, x, y, team) {
  line(ctx, [[x, y + 24], [x, y - 31]], navy, 7);
  ctx.fillStyle = COLORS[team];
  ctx.beginPath();
  ctx.moveTo(x, y - 31);
  ctx.lineTo(x + (team ? -41 : 41), y - 17);
  ctx.lineTo(x, y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function oval(ctx, x, y, rx, ry, fill, stroke, width = 4) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function track(ctx) {
  const { x, y, rx, ry, inner, outer } = TRACK;
  oval(ctx, x, y, rx * outer, ry * outer, '#184891', '#b6f7ff', 6);
  oval(ctx, x, y, rx * inner, ry * inner, '#4ed7aa', '#ffdf88', 12);
  oval(ctx, x, y, rx * 0.56, ry * 0.49, '#2cbd96');
  label(ctx, '↻', x, y - 20, '#fff', 74);
  label(ctx, 'KRUG +4', x, y + 40, '#ffeb87', 24);
  ctx.setLineDash([16, 11]);
  oval(ctx, x, y, rx * 0.95, ry * 0.95, 'transparent', '#a6ecff70', 3);
  ctx.setLineDash([]);
  for (let i = 0; i < 4; i++) {
    const a = (i - 1) * Math.PI / 2;
    const point = radius => [x + radius * rx * Math.cos(a), y + radius * ry * Math.sin(a)];
    const inside = point(inner), outside = point(outer);
    line(ctx, [inside, outside], '#fffcee', 6);
    circle(ctx, ...outside, 12, '#ff8572', navy);
    circle(ctx, ...inside, 22, '#ffd456', navy);
    label(ctx, i + 1, ...inside, 'white', 25);
    const bend = a + Math.PI / 4;
    ctx.save();
    ctx.translate(x + 0.95 * rx * Math.cos(bend), y + 0.95 * ry * Math.sin(bend));
    ctx.rotate(Math.atan2(ry * Math.cos(bend), -rx * Math.sin(bend)));
    line(ctx, [[-11, -12], [6, 0], [-11, 12]], '#9fe8ff', 7);
    ctx.restore();
  }
}

function speedboat(ctx, x, y, p, person) {
  const color = COLORS[person.skin];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.angle);
  if (p.boost) line(ctx, [[-60, -17], [-17, 0], [-60, 17]], '#aaf6ffbc', 7);
  ctx.beginPath();
  ctx.moveTo(-24, -18);
  ctx.quadraticCurveTo(17, -23, 34, 0);
  ctx.quadraticCurveTo(17, 23, -24, 18);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  if (faces[person.skin].naturalWidth) ctx.drawImage(faces[person.skin], x - 22, y - 25, 44, 44);
  label(ctx, person.name, x, y - 42, '#fff', 16, 57);
  if (p.gain) label(ctx, `+${p.gain}`, x, y + 35, '#ffdf71', 20);
}

function ice(ctx, size) {
  ctx.save();
  ctx.translate(540, 280);
  ctx.scale(size, size);
  oval(ctx, 0, 11, 435, 216, '#459dd9', navy);
  oval(ctx, 0, 0, 435, 216, '#a6eaff', '#ffffff', 9);
  oval(ctx, 0, 0, 414, 197, '#cbf3ff', '#65c9ed');
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.scale(2, 1);
    ctx.rotate(i * TAU / 8 + 0.3);
    line(ctx, [[213, 0], [178, 11], [165, -4], [127, 10]], '#66c4eb', 3);
    ctx.restore();
  }
  ctx.restore();
}

function littleFish(ctx, x, y, color, dir) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  line(ctx, [[-18, -7], [-10, 0], [-18, 7]], color, 6);
  oval(ctx, 0, 0, 14, 10, color, navy, 2);
  circle(ctx, 6, -2, 2.5, navy);
  ctx.restore();
}

function field(ctx, state, f) {
  const map = f.field;
  const color = i => COLORS[state.people[i].skin];
  const wave = Math.sin(f.t * 4);
  switch (state.game) {
    case 'circuit':
      track(ctx);
      break;
    case 'floe':
      ice(ctx, map.size);
      break;
    case 'shoal':
      map.tails.forEach((tail, i) => {
        if (tail.length < 2) return;
        line(ctx, tail, color(i) + '72', 16);
        tail.forEach(([x, y], j) => {
          if (j) littleFish(ctx, x, y, color(i), x > tail[j - 1][0] ? -0.82 : 0.82);
        });
      });
      for (const [x, y] of map.food) {
        circle(ctx, x, y, 22 + wave * 2, '#ffec8240', '#ffe99185');
        littleFish(ctx, x, y, '#ffdd50', 1);
      }
      break;
    case 'bubbles':
      for (const [x, y, w, h] of map.walls) {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 11);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#9ff6ff';
        ctx.stroke();
        ctx.fillStyle = '#567dd3';
        ctx.fill();
        line(ctx, [[x + 9, y + h - 10], [x + 9, y + 9], [x + w - 9, y + 9]], '#85b8ff', 5);
      }
      break;
    case 'beacons':
      line(ctx, [[540, 0], [540, HEIGHT]], '#ffffff70', 4);
      LIGHT_ROWS.forEach((y, i) => {
        line(ctx, [[80, y], [1000, y]], '#ffffff16', 106);
        for (const team of [0, 1]) {
          const x = team ? 1000 : 80;
          const lit = f.clue.lit[team][i];
          circle(ctx, x, y, 53, lit ? COLORS[team] + '72' : navy, COLORS[team], 5);
          circle(ctx, x, y, 32 + wave, lit ? '#fff4b9' : '#314479', navy);
          label(ctx, lit ? '✦' : '×', x, y, lit ? '#ffd752' : '#abb8df', 38);
        }
      });
      break;
    case 'regatta':
      ctx.setLineDash([13, 15]);
      line(ctx, [...map.course, map.course[0]], '#8deada88', 5);
      ctx.setLineDash([]);
      map.course.forEach(([x, y], n) => {
        circle(ctx, x, y, 61, '#ffd34929', '#fff2bb88');
        circle(ctx, x, y, 35 + wave, '#ffad4a', '#fff6b9', 5);
        label(ctx, n + 1, x, y + 1, '#fff', 30);
        const active = f.actors.filter(p => p.target === n);
        active.forEach((p, j) => {
          ctx.strokeStyle = color(f.actors.indexOf(p));
          ctx.lineWidth = 12;
          ctx.beginPath();
          ctx.arc(x, y, 61, TAU * j / active.length + .04, TAU * (j + 1) / active.length - .04);
          ctx.stroke();
        });
      });
      break;
    case 'reef':
      map.gates.forEach(([x, y]) => {
        for (const [start, end] of [[0, y - 82], [y + 82, HEIGHT]]) {
          line(ctx, [[x, start], [x, end]], '#692f68', 33);
          for (let dy = start; dy <= end; dy += 22) {
            circle(ctx, x + 4 * Math.cos(dy), dy, 14, '#ff7e77', '#f75771');
            circle(ctx, x - 5, dy - 5, 4, '#ffd4a2');
          }
        }
        circle(ctx, x, y, 42, '#93ffee35', '#8cffe4af');
        label(ctx, '↔', x, y, '#99ffdb', 35);
      });
      break;
    case 'vortex': {
      const [x, y] = map.center;
      circle(ctx, x, y, 127, '#ffe68155', '#ffe383', 6);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(x, y, 24 + 24 * i, f.t * 2 + i, f.t * 2 + i + 4);
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#fff9acaa';
        ctx.stroke();
      }
      break;
    }
    case 'spark': {
      const p = f.actors.find(a => a.id === f.clue.owner);
      circle(ctx, p.x, p.y, 156, '#ffa43130', '#ffd362bb');
      circle(ctx, p.x, p.y, 46 + wave * 5, '#ff983f', '#ffed7d', 5);
      break;
    }
    case 'paint':
    case 'tide': {
      const paint = state.game === 'paint';
      const cols = paint ? 18 : 9;
      const w = WIDTH / cols, h = HEIGHT / (paint ? 9 : 5);
      map.cells.forEach((v, i) => {
        const x = i % cols * w, y = Math.floor(i / cols) * h;
        ctx.fillStyle = paint ? (v === -1 ? '#a7e5ff49' : color(v)) : ['#14339077', '#ffc753', '#4ae7ae'][v];
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 9);
        ctx.fill();
        if (!paint) label(ctx, ['≈', '!', '✓'][v], x + w/2, y + h/2, '#fff', 24);
      });
      break;
    }
    case 'masks': {
      for (let j = 0; j < 17; j++) {
        const x = 542 + 487 * Math.sin(f.t * 0.34 + j * 3.8);
        const y = 282 + 195 * Math.cos(f.t * 0.66 + j * 2.3);
        if (faces[3].naturalWidth) ctx.drawImage(faces[3], x - 33, y - 36, 66, 66);
      }
      const [x, y] = map.focus;
      circle(ctx, x, y, 98, '#ffffe63d', '#ffd95b', 5);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        line(ctx, [[x+a*65,y+b*101], [x+a*101,y+b*101], [x+a*101,y+b*65]], '#fff', 7);
      }
      break;
    }
    case 'trail':
      map.ribbons.forEach((points, i) => {
        line(ctx, points, `${color(i)}66`, 21);
        line(ctx, points, color(i), 10);
      });
      break;
    case 'ports':
      map.beacons.forEach(([x, y], i) => {
        const fill = COLORS[map.owners[i]] ?? '#dceeff';
        circle(ctx, x, y, 115, fill + '44', fill, 6);
        circle(ctx, x, y, 42 + wave * 4, fill, navy);
        label(ctx, 'ABC'[i], x, y, '#fff', 30);
      });
      break;
    case 'flag':
      line(ctx, [[540, 0], [540, HEIGHT]], '#d5f3ff70', 5);
      for (const team of [0, 1]) {
        const x = team ? WIDTH - 80 : 80;
        circle(ctx, x, 270, 78, COLORS[team] + '77', COLORS[team], 5);
        if (!map.flags[team]) pennant(ctx, x, 270, team);
      }
      break;
    case 'polo':
      circle(ctx, 540, 270, 94, '#ffffff11', '#ddfffd99', 5);
      line(ctx, [[540, 0], [540, HEIGHT]], '#d5f3ff70', 5);
      for (const team of [0, 1]) {
        const x = team ? WIDTH - 5 : 5;
        line(ctx, [[x, 172], [x, 368]], COLORS[team], 26);
        for (const y of [172, 368]) circle(ctx, x, y, 20, '#fff8d5', navy);
      }
      break;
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
      if (frame.field) field(ctx, state, frame);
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
          if (state.game === 'masks' && !p.boost) {
            if (faces[3].naturalWidth) ctx.drawImage(faces[3], x - 33, y - 36, 66, 66);
            return;
          }
          if (state.game === 'floe' && p.slow) {
            oval(ctx, x, y, 31 + 6 * Math.sin(frame.t * 7), 16, '#ffffff25', color, 5);
            return;
          }
          if (state.game === 'circuit') {
            speedboat(ctx, x, y, p, person);
            return;
          }
          if (state.game === 'bubbles') {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(p.angle);
            line(ctx, [[39, -10], [52, 0], [39, 10]], navy, 10);
            line(ctx, [[39, -10], [52, 0], [39, 10]], color, 5);
            ctx.restore();
          }
          circle(ctx, x, y + 8, 30, '#0f275580');
          if (p.slow) circle(ctx, x, y, 39, '#ff6a7744', '#ff736f', 5);
          if (p.boost && ['vortex', 'flag', 'paint'].includes(state.game)) {
            circle(ctx, x, y, 158, color + '25', color, 4);
          }
          if (p.boost) circle(ctx, x, y, 40, '#94fffa55', '#aafff3', 4);
          if (p.lit) circle(ctx, x, y, 36, '#ff778242', '#ff736f', 5);
          if (person.team !== null) circle(ctx, x, y, 34, COLORS[person.team], '#fff', 3);
          if (faces[person.skin].naturalWidth) ctx.drawImage(faces[person.skin], x - 33, y - 36, 66, 66);
          if (p.carrying && state.game === 'flag') pennant(ctx, x, y - 12, 1 - person.team);
          else if (p.carrying) parcel(ctx, x + 22, y + 13, 31);
          const nameX = Math.max(81, Math.min(WIDTH - 81, x));
          label(ctx, person.name, nameX, y - 46, '#fff', 19, state.game === 'cove' ? 95 : 155);
          if (p.gain > 0) label(ctx, `+${p.gain}`, Math.min(x + 40, WIDTH - 23), y - 16, '#fff68b', 23);
          if (state.game === 'trail' && p.slow) label(ctx, '!', x, y, '#ffb894', 34);
          if (state.me === p.id) circle(ctx, x, y + 34, 6, color, '#fff', 2);
        });
      }
      for (const [x, y, slot] of frame.field?.bubbles ?? []) {
        const c = state.game === 'beacons' ? COLORS[state.people[slot].team] : COLORS[state.people[slot].skin];
        circle(ctx, x, y, 13, c + '99', c, 4);
        circle(ctx, x - 4, y - 4, 4, '#fff');
      }
      if (frame.field?.ball) {
        const [x,y] = frame.field.ball;
        circle(ctx, x, y, 22, '#fff', navy, 4);
        circle(ctx, x + 2, y - 4, 10, '#ffb02c', '#fa7b43');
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
