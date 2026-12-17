import { HEIGHT, WIDTH, clamp, shuffled } from './public/catalog.js';

const distance = (p, x, y) => Math.hypot(p.x - x, p.y - y);
const random = items => items[Math.floor(Math.random() * items.length)];
const berth = side => side ? WIDTH - 80 : 80;
const indexAt = (p, cols, rows) => Math.floor(p.y * rows / HEIGHT) * cols + Math.floor(p.x * cols / WIDTH);
const center = (index, cols, rows) => [
  (index % cols + 0.5) * WIDTH / cols, (Math.floor(index / cols) + 0.5) * HEIGHT / rows
];

function teamAward(r, team, value) {
  for (const p of r.actors) if (p.team === team) r.award(p, value);
}

function tideTiles() {
  return shuffled(Array.from({ length: 45 }, (_, i) => i < 18 ? 2 : 1));
}

function startBall(r) {
  r.field.ball = [WIDTH / 2, HEIGHT / 2];
  r.ballSpeed = [0, 0];
  r.flight = 0;
  r.onEdge = 0;
  for (const p of r.actors) {
    p.x = p.team ? 840 : 240;
    p.y = p.startY;
  }
}

export function startArena(r) {
  const field = r.field = {};
  const b = r.clue;
  r.check = 0;
  for (const [i, p] of r.actors.entries()) {
    p.slot = i;
    p.startY = p.y;
    p.target = 0;
    p.pushX = p.pushY = 0;
    p.slow = 0;
  }
  switch (r.id) {
    case 'regatta':
      field.course = [[196, 133], [534, 86], [898, 157], [890, 423], [510, 363], [206, 441]];
      if (Math.random() < 0.5) field.course.reverse();
      break;
    case 'reef':
      field.gates = [200, 370, 540, 710, 880].map((x, i) => [x, (i % 2 ? 377 : 134) + Math.round(Math.random() * 60 - 30)]);
      r.actors.forEach((p, i) => {
        p.x = 78;
        p.y = 64 + i * 430 / (r.actors.length - 1);
        p.dir = 1;
      });
      break;
    case 'vortex':
      field.center = [540, 270];
      break;
    case 'spark':
      b.owner = random(r.actors).id;
      b.next = 5;
      break;
    case 'tide':
      field.cells = tideTiles();
      b.next = 2.5;
      break;
    case 'masks':
      field.spots = shuffled([[157, 155], [878, 295], [520, 410], [165, 411], [480, 146], [895, 130], [475, 281]]);
      field.focus = field.spots[0];
      break;
    case 'trail':
      field.ribbons = r.actors.map(() => []);
      break;
    case 'paint':
      field.cells = Array(18 * 9).fill(-1);
      for (const p of r.actors) p.target = Math.floor(Math.random() * field.cells.length);
      break;
    case 'ports':
      field.beacons = [[239, 320], [540, 149], [841, 320]];
      field.owners = [-1, -1, -1];
      b.next = 2;
      break;
    case 'flag':
      field.flags = [null, null];
      break;
    case 'polo':
      startBall(r);
      break;
  }
}

function paint(r, p, tile) {
  const owner = r.field.cells[tile];
  if (owner === p.slot) return;
  if (owner !== -1) r.actors[owner].raw--;
  r.field.cells[tile] = p.slot;
  p.raw++;
}

function closest(actors, p) {
  return actors.filter(q => q !== p).reduce((best, q) =>
    !best || distance(p, q.x, q.y) < distance(p, best.x, best.y) ? q : best, null);
}

export function useAbility(r, p) {
  if (p.cooldown > 0 || p.slow > 0) return;
  const f = r.field;
  switch (r.id) {
    case 'vortex':
      for (const q of r.actors) {
        const d = distance(p, q.x, q.y);
        if (p === q || d > 168) continue;
        const angle = d === 0 ? q.slot : Math.atan2(q.y - p.y, q.x - p.x);
        q.pushX = Math.cos(angle) * 850;
        q.pushY = Math.sin(angle) * 850;
      }
      p.boost = 0.36;
      p.cooldown = 2.6;
      break;
    case 'spark': {
      if (r.clue.owner !== p.id) return;
      const q = closest(r.actors, p);
      if (distance(p, q.x, q.y) > 156) return;
      r.clue.owner = q.id;
      q.cooldown = 1.05;
      break;
    }
    case 'masks':
      p.boost = 0.85;
      p.cooldown = 1.4;
      if (p.shot !== r.check && distance(p, ...f.focus) <= 98) {
        p.shot = r.check;
        r.award(p, 3);
      }
      break;
    case 'paint': {
      const tile = indexAt(p, 18, 9);
      for (let i = 0; i < f.cells.length; i++) {
        if (Math.abs(tile % 18 - i % 18) + Math.abs(Math.floor(tile / 18) - Math.floor(i / 18)) <= 2) paint(r, p, i);
      }
      p.boost = 0.26;
      p.cooldown = 3.5;
      break;
    }
    case 'flag': {
      p.boost = 0.35;
      p.cooldown = 1.6;
      const thief = r.actors.find(q => q.id === f.flags[p.team]);
      if (thief && (thief.x < WIDTH / 2 ? 0 : 1) === p.team && distance(p, thief.x, thief.y) <= 158) {
        thief.carrying = false;
        thief.x = berth(thief.team);
        thief.y = thief.startY;
        f.flags[p.team] = null;
      }
      break;
    }
    case 'polo': {
      const [x, y] = f.ball;
      if (r.flight > 0 || distance(p, x, y) > 113) return;
      const angle = Math.atan2(HEIGHT / 2 - y, (p.team ? 0 : WIDTH) - x);
      r.ballSpeed = [Math.cos(angle) * 775, Math.sin(angle) * 775];
      r.flight = 0.33;
      p.boost = 0.24;
      p.cooldown = 1.15;
      break;
    }
    default:
      p.boost = r.id === 'tide' ? 1.3 : r.id === 'trail' ? 1.15 : r.id === 'reef' ? 0.8 : 0.45;
      p.cooldown = r.id === 'tide' ? 5 : r.id === 'reef' ? 4 : 2.7;
  }
}

function pilot(r, p, dt) {
  const f = r.field;
  const b = r.clue;
  let target;
  switch (r.id) {
    case 'regatta':
      target = f.course[p.target];
      break;
    case 'reef': {
      const [x, y] = f.gates[p.target];
      target = [x + 62 * p.dir, y];
      break;
    }
    case 'vortex':
      target = [f.center[0] + 47 * Math.cos(p.id * 2.2), f.center[1] + 47 * Math.sin(p.id * 2.2)];
      break;
    case 'spark': {
      const carrier = r.actors.find(q => q.id === b.owner);
      if (carrier === p) {
        const q = closest(r.actors, p);
        target = [q.x, q.y];
        if (distance(p, ...target) < 139) useAbility(r, p);
      } else {
        const a = Math.atan2(p.y - carrier.y, p.x - carrier.x) + Math.sin(2 * r.t + p.slot);
        target = [540 + 475 * Math.cos(a), 270 + 212 * Math.sin(a)];
      }
      break;
    }
    case 'tide': {
      if (p.planned !== r.check) {
        p.planned = r.check;
        const dry = f.cells.flatMap((v, i) => v === 2 ? [center(i, 9, 5)] : []);
        dry.sort((a, b) => distance(p, ...a) - distance(p, ...b));
        p.safe = dry[p.slot % 4];
      }
      target = p.safe;
      if (b.next < 0.45 && f.cells[indexAt(p, 9, 5)] !== 2) useAbility(r, p);
      break;
    }
    case 'masks':
      target = f.focus;
      if (p.shot !== r.check && distance(p, ...target) < 91) useAbility(r, p);
      break;
    case 'trail': {
      const a = 0.82 * r.t + p.id * 2;
      target = [540 + 425 * Math.cos(a), 270 + 215 * Math.sin(a * (1 + p.slot / 9))];
      break;
    }
    case 'paint':
      if (f.cells[p.target] === p.slot || distance(p, ...center(p.target, 18, 9)) < 35) {
        p.target = Math.floor(Math.random() * f.cells.length);
      }
      target = center(p.target, 18, 9);
      break;
    case 'ports':
      target = f.beacons[(p.slot + Math.floor(r.t / 6)) % 3];
      break;
    case 'flag': {
      const thief = r.actors.find(q => q.id === f.flags[p.team]);
      if (thief && !p.carrying && p.slot % 3 !== 0) {
        target = [thief.x, thief.y];
        if (distance(p, ...target) < 120 && Math.random() < dt * 0.7) useAbility(r, p);
      } else target = [berth(p.carrying ? p.team : 1 - p.team), 270];
      break;
    }
    case 'polo': {
      const [x, y] = f.ball;
      const dir = p.team ? 1 : -1;
      const nearer = r.actors.filter(q => q.team === p.team && q.bot && distance(q, x, y) < distance(p, x, y)).length;
      target = nearer === 0 ? [x + 32 * dir, y + Math.sin(p.id * 4) * 30] :
        [clamp(x + (100 + nearer * 77) * dir, 120, 960), 0.62 * p.startY + 0.38 * y];
      if (distance(p, x, y) < 90 && Math.random() < 1.1 * dt) useAbility(r, p);
      break;
    }
  }
  const amount = (0.63 + (p.slot % 4) * 0.05) / Math.max(16, distance(p, ...target));
  p.dx = (target[0] - p.x) * amount;
  p.dy = (target[1] - p.y) * amount;
  if (['regatta', 'reef', 'vortex', 'trail', 'paint', 'ports'].includes(r.id) && Math.random() < dt * 0.34) useAbility(r, p);
}

function reefs(r, p, before) {
  const gates = r.field.gates;
  if (!p.boost) {
    for (const [x, y] of gates) {
      if (Math.abs(p.x - x) < 36 && Math.abs(p.y - y) > 60) {
        if (Math.abs(before - x) >= 36) p.x = x + Math.sign(before - x) * 36;
        else p.y = clamp(p.y, y - 60, y + 60);
      }
    }
  }
  if ((p.x - gates[p.target][0]) * p.dir > 37) {
    r.award(p, 2);
    if (!gates[p.target + p.dir]) p.dir *= -1;
    else p.target += p.dir;
  }
}

function playBall(r, dt) {
  const ball = r.field.ball;
  const speed = r.ballSpeed;
  r.flight -= dt;
  for (const p of r.actors) {
    if (r.flight > 0) break;
    const d = distance(p, ...ball);
    if (d >= 53 || p.boost > 0) continue;
    const a = d === 0 ? p.team * Math.PI : Math.atan2(ball[1] - p.y, ball[0] - p.x);
    const nx = Math.cos(a), ny = Math.sin(a);
    const force = Math.max(0, 142 + (p.dx * nx + p.dy * ny) * 165 - (speed[0] * nx + speed[1] * ny));
    speed[0] += nx * force;
    speed[1] += ny * force;
    ball[0] = p.x + nx * 53;
    ball[1] = p.y + ny * 53;
  }
  for (let i = 0; i < 2; i++) {
    ball[i] += speed[i] * dt;
    speed[i] *= Math.exp(-0.9 * dt);
    const size = i ? HEIGHT : WIDTH;
    if (ball[i] >= 22 && ball[i] <= size - 22) continue;
    if (!i && Math.abs(ball[1] - 270) <= 98) {
      teamAward(r, ball[0] < 22 ? 1 : 0, 4);
      startBall(r);
      return;
    }
    ball[i] = clamp(ball[i], 22, size - 22);
    speed[i] *= -0.82;
  }
  // A ball pinned between several swimmers and the wall needs room to rebound.
  const edge = Math.min(ball[0], WIDTH - ball[0], ball[1], HEIGHT - ball[1]);
  r.onEdge = edge < 38 ? r.onEdge + dt : 0;
  if (r.onEdge > 0.6) {
    const angle = Math.atan2(HEIGHT / 2 - ball[1], WIDTH / 2 - ball[0]);
    r.ballSpeed = [Math.cos(angle) * 490, Math.sin(angle) * 490];
    r.flight = 0.34;
    r.onEdge = 0;
  }
}

function visit(r, p, x, y, dt) {
  const f = r.field;
  switch (r.id) {
    case 'regatta':
      if (distance(p, ...f.course[p.target]) <= 62) {
        p.target = (p.target + 1) % f.course.length;
        r.award(p, p.target === 0 ? 6 : 2);
      }
      break;
    case 'reef': reefs(r, p, x); break;
    case 'vortex':
      if (distance(p, ...f.center) <= 127) p.streak += dt;
      if (p.streak >= 1) {
        p.streak--;
        r.award(p, 2);
      }
      break;
    case 'trail':
      if (!p.slow && !p.boost && f.ribbons.some((line, i) => i !== p.slot && line.some(point => distance(p, ...point) < 23))) {
        p.slow = 0.65;
        p.boost = 1.55;
      }
      if (!p.slow) p.streak += Math.hypot(x - p.x, y - p.y);
      if (p.streak >= 180) {
        p.streak -= 180;
        r.award(p, 1);
      }
      break;
    case 'paint': {
      const tile = indexAt(p, 18, 9);
      if (tile !== p.tile) paint(r, p, tile);
      p.tile = tile;
      break;
    }
    case 'flag': {
      const other = 1 - p.team;
      if (!f.flags[other] && distance(p, berth(other), 270) < 78) {
        f.flags[other] = p.id;
        p.carrying = true;
        teamAward(r, p.team, 1);
      }
      if (p.carrying && distance(p, berth(p.team), 270) < 78) {
        p.carrying = false;
        f.flags[other] = null;
        teamAward(r, p.team, 4);
      }
      break;
    }
  }
}

export function tickArena(r, dt) {
  const f = r.field, b = r.clue;
  if (r.id === 'vortex') f.center = [Math.round(540 + 214 * Math.sin(r.t * 0.6)), Math.round(270 + 95 * Math.cos(r.t * 0.93))];
  for (const p of r.actors) {
    if (p.bot) pilot(r, p, dt);
    else if (r.t - p.lastMove > 0.48) p.dx = p.dy = 0;
    p.cooldown = Math.max(0, p.cooldown - dt);
    p.boost = Math.max(0, p.boost - dt);
    p.slow = Math.max(0, p.slow - dt);
    const speed = p.slow ? 57 : p.boost && ['regatta', 'ports'].includes(r.id) ? 520 : 252;
    const { x, y } = p;
    p.x = clamp(x + (p.dx * speed + p.pushX) * dt, 34, WIDTH - 34);
    p.y = clamp(y + (p.dy * speed + p.pushY) * dt, 60, HEIGHT - 34);
    p.pushX *= 0.83;
    p.pushY *= 0.83;
    visit(r, p, x, y, dt);
  }
  if (r.id === 'polo') playBall(r, dt);
  if (r.id === 'masks') {
    r.check = Math.floor(r.t / 4);
    f.focus = f.spots[r.check % f.spots.length];
  }
  if (r.id === 'trail' && r.t >= r.check) {
    r.check += 0.12;
    for (const [i, p] of r.actors.entries()) {
      const line = f.ribbons[i];
      line.push([Math.round(p.x), Math.round(p.y)]);
      if (line.length > 19) line.shift();
    }
  }
  if (r.id === 'ports') {
    f.owners = f.beacons.map(point => {
      const balance = r.actors.reduce((total, p) => total + (distance(p, ...point) < 115 ? p.team ? -1 : 1 : 0), 0);
      return balance === 0 ? -1 : balance > 0 ? 0 : 1;
    });
  }
  if (r.id === 'tide' && f.recedeAt !== undefined && r.t >= f.recedeAt) {
    delete f.recedeAt;
    f.cells = tideTiles();
    r.check++;
  }
  if (b.next && r.t + 0.0001 >= b.next) {
    if (r.id === 'spark') {
      const others = r.actors.filter(p => p.id !== b.owner);
      for (const p of others) r.award(p, 2);
      b.owner = random(others).id;
      b.next += 5;
    } else if (r.id === 'tide') {
      for (const p of r.actors) if (p.boost || f.cells[indexAt(p, 9, 5)] === 2) r.award(p, 2);
      f.cells = f.cells.map(value => value === 2 ? 2 : 0);
      f.recedeAt = r.t + 0.58;
      b.next += 2.5;
    } else if (r.id === 'ports') {
      for (const team of f.owners) if (team !== -1) teamAward(r, team, 1);
      b.next += 2;
    }
  }
}
