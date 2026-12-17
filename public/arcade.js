import { COLORS, CREWS, clamp, gameById } from './catalog.js';
import { icon } from './art.js';
import { faces, label, line, circle } from './water.js';

const ink = '#111d4b';
const yellow = '#ffdc61';
const mint = '#71f0d9';
const tau = Math.PI * 2;

export function pairButtons() {
  return `<div class="paddle-buttons">
    <button class="btn action" data-oar="0">${icon('back')} Levo</button>
    <button class="btn action" data-oar="1">Desno ${icon('right')}</button></div>`;
}

export function arcadePanel(s, f) {
  const g = gameById[s.game];
  const hint = s.game === 'depth' ? `Cilj: ${f.clue.goal.toFixed(1)} s` : {
    orbit: 'Preseci putanju zvezde', sand: 'Poravnaj spratove', hurdles: 'Visok talas? Skoči dvaput!',
    camera: 'Uhvati ribu u krugu', flash: 'Čekaj zelenu zvezdu', paddle: 'Naizmenično levo i desno',
    signal: f.clue.title, tug: 'Povuci u žutom pojasu'
  }[s.game];
  const controls = g.pad === 'pair' ? pairButtons() :
    `<button class="btn action" data-press>${g.action}</button>`;
  return `<div class="arcade-title">${hint}</div>
    <div class="arcade-board"><canvas id="board" width="1080" height="540" aria-label="${g.name}"></canvas></div>
    ${s.me && f.phase === 'go' ? controls : ''}`;
}

function box(ctx, x, y, width, height, bg, border, radius = 18) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = border;
    ctx.stroke();
  }
}

function star(ctx, x, y, radius, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2;
    const r = i % 2 ? radius * 0.48 : radius;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;
  ctx.stroke();
}

function drawLane(ctx, s, f, p, person) {
  const c = COLORS[person.skin];
  box(ctx, 4, 4, 412, 232, '#17285d', c);
  label(ctx, person.name, 210, 30, c, 27, 242);
  if (s.game === 'sand') {
    const drawBlock = ([x, width], i, fill) => {
      const y = 207 - i * 15;
      box(ctx, 210 + x - width / 2, y, width, 15, fill, ink, 5);
      if (width > 24) line(ctx, [[218 + x - width/2, y+5], [202 + x + width/2, y+5]], '#ffffff7a', 3);
    };
    p.stack.forEach((block, i) => drawBlock(block, i, i % 2 ? '#ffac61' : yellow));
    drawBlock([p.block, p.stack.at(-1)[1]], p.stack.length + 1, c);
  } else if (s.game === 'hurdles') {
    box(ctx, 15, 196, 390, 24, '#2b9fc9', null, 11);
    const x = 89 + (f.clue.waveAt - f.t) * 177;
    const h = f.clue.high ? 88 : 33;
    if (x < 388) {
      box(ctx, x - 13, 196 - h, 29, h + 10, f.clue.high ? '#ff8874' : yellow, ink, 9);
      if (f.clue.high) label(ctx, '2×', x, 91, '#fff', 20);
    }
    line(ctx, [[89, 201], [89, 213]], '#fff', 5);
    const face = faces[person.skin];
    if (face.naturalWidth) ctx.drawImage(face, 62, 145 - p.height, 54, 54);
  } else {
    const a = f.clue.angle;
    const d = 53 + (f.clue.fallAt - f.t) * 20;
    circle(ctx, 210, 140, 53, '#114b85', '#596ec6', 3);
    circle(ctx, 210, 140, 28, '#ffcd65', '#c07d47');
    line(ctx, [[210 + Math.cos(a)*55, 140 + Math.sin(a)*55], [210 + Math.cos(a)*d, 140 + Math.sin(a)*d]], '#f9feff4d', 3);
    ctx.beginPath();
    ctx.arc(210, 140, 53, p.angle - 0.53, p.angle + 0.53);
    ctx.strokeStyle = c;
    ctx.lineWidth = 13;
    ctx.stroke();
    star(ctx, 210 + Math.cos(a)*d, 140 + Math.sin(a)*d, 16, yellow);
    label(ctx, p.dir === 1 ? '↻' : '↺', 210, 140, '#fff', 32);
  }
  if (p.gain !== undefined) label(ctx, p.gain ? `+${p.gain}` : '×', 364, 34, p.gain ? mint : '#ff9889', 29);
}

function race(ctx, b) {
  const top = Math.max(28, ...b.distance);
  const gap = Math.abs(b.distance[0] - b.distance[1]);
  for (const [i, total] of b.distance.entries()) {
    const y = 75 + i * 118;
    const x = 77 + total / top * 322 - (total < top && top > 28 ? Math.min(gap * 1.1, 18) : 0);
    box(ctx, 12, y - 58, 456, 108, '#235095');
    line(ctx, [[27, y+11], [451, y+11]], '#7cf6e171', 6);
    label(ctx, `${CREWS[i]} · ${total}`, 104, y - 43, COLORS[i], 18);
    box(ctx, x - 31, y-6, 62, 23, COLORS[i], ink, 13);
    line(ctx, [[x, y - 27], [x,y - 6]], ink, 4);
    ctx.beginPath();
    ctx.moveTo(x+2,y-27);
    ctx.lineTo(x+22,y-12);
    ctx.lineTo(x+2,y-12);
    ctx.fillStyle = '#fff5ce';
    ctx.fill();
  }
}

function focus(ctx, f, people) {
  for (const radius of [107, 68, 29]) circle(ctx, 240, 130, radius, '#87e5ff1f', radius === 29 ? yellow : '#89d5fe', 3);
  const [dx, dy] = f.clue.fish;
  const x = 240 + dx, y = 130 + dy;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(f.turn % 2 ? 1 : -1, 1);
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-39,-20);
  ctx.lineTo(-39,20);
  ctx.fillStyle = '#ff9c4e';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, 27, 17, 0, 0, tau);
  ctx.fillStyle = yellow;
  ctx.fill();
  circle(ctx, 11, -3, 6, ink, '#fff', 3);
  ctx.restore();
  if (f.phase === 'show') {
    for (const [i,p] of f.actors.entries()) {
      if (p.answer) circle(ctx, 240 + clamp(p.answer[0], -219, 219), 130 + p.answer[1], 9, COLORS[people[i].skin], ink);
    }
  }
}

function signal(ctx, f, mine) {
  const result = f.phase === 'show';
  const text = result ? f.clue.correct : f.clue.card || '…';
  box(ctx, 25, 22, 430, 149, '#233d80', result ? mint : '#7bb8f7');
  label(ctx, text, 240, 99, result ? mint : '#fff', 66, 386);
  const answer = mine?.answer;
  const info = answer === -1 ? 'Pogrešna kartica' : answer != null ? `${answer} ms` : 'Rešenje';
  label(ctx, result ? info : mine?.locked ? 'Izabrano!' : 'Čekaj svoju karticu', 240, 214, yellow, 27, 420);
}

function tug(ctx, b, mine) {
  for (const i of [0, 1]) {
    const x = i ? 402 : 78;
    label(ctx, `${CREWS[i]} · ${b.force[i]}`, x, 36, COLORS[i], 23, 143);
    line(ctx, [[x, 72], [x, 129]], COLORS[i], 11);
  }
  line(ctx, [[43, 99], [437, 99]], '#ffc88a', 11);
  const x = 240 + b.balance / b.edge * 162;
  circle(ctx, x, 99, 30, '#ff805b', '#fff9d7', 7);
  circle(ctx, x, 99, 14, ink, '#fff9d7', 4);
  if (b.won != null) label(ctx, `${CREWS[b.won]} +4`, 240, 36, yellow, 24);
  box(ctx, 30, 157, 420, 38, '#0e1c4f');
  box(ctx, 135, 157, 210, 38, yellow);
  box(ctx, 212, 157, 56, 38, '#fff8cb');
  circle(ctx, 30 + b.progress * 420, 176, 19, mint, ink, 5);
  const text = mine?.pull == null ? 'Uhvati sredinu' : mine.pull ? `Snaga +${mine.pull}` : 'Van pojasa';
  label(ctx, text, 240, 232, '#fff', 24, 390);
}

function timed(ctx, s, f, mine) {
  const response = mine?.answer;
  const result = f.phase === 'show';
  if (s.game === 'flash') {
    if (f.clue.green) star(ctx, 240, 104, 79, '#7dff89');
    else {
      circle(ctx, 240, 104, 68, '#fa706a', ink, 6);
      line(ctx, [[214, 104], [266, 104]], '#fff', 14);
    }
    const info = response === -1 ? 'Prerano!' : response != null ? `${response} ms` : 'Kraj!';
    label(ctx, result ? info : f.clue.green ? 'SADA!' : 'ČEKAJ', 240, 202, '#fff', 33);
  } else {
    const wave = Math.cos(f.t * 4);
    const y = mine?.holding ? 123 + 8 * wave : 67;
    box(ctx, 10, 89, 460, 168, '#106998', '#6ef4db', 24);
    for (let j = 0; j < 13; j++) circle(ctx, 29+j*34, 141+36*Math.sin(j*4+f.t*2), 3 + j%4, '#c3fff37d');
    circle(ctx, 240, y, 44, mine?.holding ? mint : yellow, ink, 6);
    box(ctx, 204, y-19, 72, 32, '#4895ca', ink);
    circle(ctx, 225, y-3, 7, '#fff', ink);
    circle(ctx, 255, y-3, 7, '#fff', ink);
    const info = response != null ? `${(response/1000).toFixed(2)} s` : 'Kraj!';
    label(ctx, result ? info : mine?.holding ? 'Zaron…' : mine?.locked ? 'Izmereno!' : 'Spremi se', 240, 207, '#fff', 29, 312);
  }
}

export function drawArcade(root, s, f, mine) {
  const canvas = root.querySelector('#board');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,1080,540);
  const lanes = ['orbit', 'sand', 'hurdles'].includes(s.game);
  const actors = mine ? [mine] : f.actors;
  if (lanes) {
    const cols = actors.length <= 4 ? Math.ceil(Math.sqrt(actors.length)) : Math.ceil(actors.length / 2);
    const rows = Math.ceil(actors.length / cols);
    const scale = Math.min(1080 / cols / 420, 540 / rows / 240);
    actors.forEach((p, i) => {
      ctx.save();
      ctx.translate(540 + (i % cols - cols / 2) * 420 * scale, 270 + (Math.floor(i / cols) - rows / 2) * 240 * scale);
      ctx.scale(scale,scale);
      drawLane(ctx, s, f, p, s.people.find(person => person.id === p.id));
      ctx.restore();
    });
    return;
  }
  ctx.save();
  ctx.scale(2.25,2);
  box(ctx, 0, 0, 480, 270, '#17285d');
  if (s.game === 'camera') focus(ctx, f, s.people);
  else if (s.game === 'signal') signal(ctx, f, mine);
  else if (s.game === 'tug') tug(ctx, f.clue, mine);
  else if (s.game === 'paddle') {
    race(ctx, f.clue);
    if (mine) {
      for (const btn of root.querySelectorAll('[data-oar]')) btn.classList.toggle('active', +btn.dataset.oar === mine.side);
    }
  } else timed(ctx, s, f, mine);
  ctx.restore();
}
