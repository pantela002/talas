import { BEAT, clamp, shuffled } from './public/catalog.js';

const TAU = Math.PI * 2;
const ms = value => Math.round(value * 1000);
const towerBase = () => [[0, 185]];

function signals(deck) {
  const tasks = [];
  const sums = shuffled(Array.from({ length: 15 }, (_, i) => i + 5));
  const counts = shuffled([3, 4, 5, 6, 7, 8, 9]);
  const wordCards = deck.words(10).map(item => item.word.toUpperCase());
  for (let i = 0; i < 2; i++) {
    const values = [sums[i], ...shuffled(sums.filter(n => n !== sums[i])).slice(0, 4)];
    const cards = values.map(n => {
      const a = 1 + Math.floor(Math.random() * (n - 1));
      return `${a} + ${n - a}`;
    });
    tasks.push({ title: `Zbir: ${sums[i]}`, cards });
    const dots = [counts[i], ...shuffled(counts.filter(n => n !== counts[i])).slice(0, 4)];
    tasks.push({ title: `Broj tačaka: ${counts[i]}`, cards: dots.map(n => '●'.repeat(n)) });
    const words = wordCards.splice(0, 5);
    tasks.push({ title: `Unazad: ${[...words[0]].reverse().join('')}`, cards: words });
  }
  return shuffled(tasks);
}

function nextPull(r) {
  const b = r.clue;
  b.force = [0, 0];
  for (const p of r.actors) {
    p.pull = null;
    p.botDelay = BEAT * (0.19 + Math.random() * 0.62);
  }
}

export function startArcade(r) {
  const b = r.clue;
  switch (r.id) {
    case 'signal': {
      r.signals ??= signals(r.deck);
      const { title, cards } = r.signals.pop();
      b.title = title;
      b.card = '';
      r.correct = cards[0];
      r.cards = shuffled(cards);
      const at = 1 + r.cards.indexOf(r.correct);
      r.signalAt = r.turnStart + at;
      for (const p of r.actors) p.botDelay = at + 0.26 + Math.random() * 0.92;
      break;
    }
    case 'tug':
      b.balance = b.beat = b.progress = 0;
      b.edge = r.actors.length * 1.5;
      nextPull(r);
      break;
    case 'hurdles':
      b.waveAt = 2;
      b.high = false;
      b.number = 0;
      for (const p of r.actors) p.height = p.vy = p.jumps = 0;
      break;
    case 'orbit':
      b.fallAt = 3;
      b.angle = Math.random() * TAU;
      for (const p of r.actors) {
        p.angle = -Math.PI / 2;
        p.dir = 1;
      }
      break;
    case 'sand':
      for (const p of r.actors) {
        p.stack = towerBase();
        p.block = -124;
        p.since = 0;
      }
      break;
    case 'camera':
      r.centerAt = 1.42 + Math.random() * 1.16;
      r.arc = (Math.random() - 0.5) * 170;
      b.fish = [0, 0];
      for (const p of r.actors) p.botDelay = r.centerAt + Math.random() * 0.91 - 0.45;
      break;
    case 'flash':
      r.greenAt = 1 + Math.random() * 2.25;
      b.green = false;
      for (const p of r.actors) p.botDelay = r.greenAt + 0.21 + Math.random() * 0.65;
      break;
    case 'depth':
      r.goals ??= shuffled([2, 2.4, 2.9, 3.2, 3.7, 4.1, 4.5, 5.2]);
      b.goal = r.goals.pop();
      for (const p of r.actors) {
        p.botDelay = Math.random() * 0.9 + 0.2;
        p.botStop = b.goal + Math.random() * 1.6 - 0.8;
      }
      break;
    case 'paddle':
      b.distance = [0, 0];
      for (const p of r.actors) {
        p.side = 0;
        p.readyAt = 0;
        p.botDelay = 0.3 + Math.random() * 0.6;
      }
      break;
  }
}

function drop(r, p) {
  if (r.t - p.since < 0.28) return;
  const [center, width] = p.stack.at(-1);
  const gap = Math.abs(center - p.block);
  if (gap >= width) {
    p.stack = towerBase();
    r.award(p, 0);
  } else {
    const perfect = gap <= 10;
    p.stack.push(perfect ? [center, width] : [Math.round((center + p.block) / 2), Math.max(8, width - gap)]);
    if (p.stack.length > 10) p.stack.shift();
    r.award(p, perfect ? 3 : 1);
  }
  p.since = r.t;
}

export function arcadeAction(r, p, value) {
  if (r.game.pad === 'tap' && value !== 'tap') return;
  switch (r.id) {
    case 'signal':
      p.answer = r.clue.card === r.correct ? ms(r.t - r.signalAt) : -1;
      p.locked = true;
      break;
    case 'tug': {
      const b = r.clue;
      if (p.lastBeat === b.beat) return;
      p.lastBeat = b.beat;
      const miss = Math.abs(b.progress - 0.5);
      p.pull = miss <= 0.065 ? 3 : miss <= 0.14 ? 2 : miss <= 0.25 ? 1 : 0;
      b.force[p.team] += p.pull;
      if (p.pull) for (const q of r.actors) if (q.team === p.team) r.award(q, 1);
      break;
    }
    case 'hurdles':
      if (p.jumps < 2) {
        p.jumps++;
        p.vy = 330;
      }
      break;
    case 'orbit':
      p.dir *= -1;
      break;
    case 'sand':
      drop(r, p);
      break;
    case 'camera':
      p.answer = [...r.clue.fish];
      p.locked = true;
      break;
    case 'flash':
      p.answer = r.clue.green ? ms(r.t - r.signalAt) : -1;
      p.locked = true;
      break;
    case 'depth':
      if (value === 'down' && !p.holding) {
        p.diveAt = r.t;
        p.holding = true;
      } else if (value === 'up' && p.holding) {
        p.holding = false;
        p.answer = ms(r.t - p.diveAt);
        p.locked = true;
      }
      break;
    case 'paddle':
      if (value !== p.side || r.t < p.readyAt) return;
      p.side = 1 - value;
      p.readyAt = r.t + 0.21;
      r.clue.distance[p.team]++;
      for (const q of r.actors) if (q.team === p.team) r.award(q, 1);
      break;
  }
}

function automatic(r, p, dt) {
  if (p.locked || (p.botDelay -= dt) > 0) return;
  p.botDelay = 0.12;
  switch (r.id) {
    case 'hurdles': {
      const time = r.clue.waveAt - r.t;
      if (p.jumps === 0 && time < p.jumpAt || p.jumps === 1 && r.clue.high && time < 0.15) arcadeAction(r, p, 'tap');
      break;
    }
    case 'orbit': {
      const aim = p.angle + p.dir * 2.15 * (r.clue.fallAt - r.t);
      if (Math.cos(aim - r.clue.angle) < 0.82 && Math.random() < 0.55) arcadeAction(r, p, 'tap');
      p.botDelay = 0.23;
      break;
    }
    case 'sand':
      if (Math.abs(p.stack.at(-1)[0] - p.block) < 27) arcadeAction(r, p, 'tap');
      p.botDelay = 0.085 + Math.random() * 0.08;
      break;
    case 'paddle':
      arcadeAction(r, p, p.side);
      p.botDelay = 0.34 + Math.random() * 0.27;
      break;
    case 'tug':
      arcadeAction(r, p, 'tap');
      p.botDelay = BEAT;
      break;
    case 'depth':
      arcadeAction(r, p, p.holding ? 'up' : 'down');
      p.botDelay = p.botStop;
      break;
    default:
      arcadeAction(r, p, 'tap');
  }
}

export function tickArcade(r, dt) {
  const b = r.clue;
  const elapsed = r.t - r.turnStart;
  if (r.id === 'signal') b.card = r.cards[Math.floor(elapsed) - 1] ?? '';
  if (r.id === 'tug') {
    const beat = Math.floor(elapsed / BEAT);
    if (beat !== b.beat || !r.left) {
      // Resolve both teams together so the first message cannot win a tied pull.
      b.balance += b.force[1] - b.force[0];
      b.won = null;
      if (Math.abs(b.balance) >= b.edge) {
        b.won = b.balance < 0 ? 0 : 1;
        for (const p of r.actors) if (p.team === b.won) r.award(p, 4);
        b.balance = 0;
      }
      b.beat = beat;
      nextPull(r);
    }
    b.progress = elapsed / BEAT - beat;
  }
  if (r.id === 'camera') {
    const offset = elapsed - r.centerAt;
    b.fish = [Math.round(offset * 257 * (r.turn % 2 ? 1 : -1)), Math.round(r.arc * Math.sin(offset * 3.2))];
  }
  if (r.id === 'flash') {
    r.signalAt = r.turnStart + r.greenAt;
    b.green = r.t >= r.signalAt;
  }
  for (const p of r.actors) {
    switch (r.id) {
      case 'hurdles':
        if (p.jumpAt === undefined) {
          p.jumpAt = 0.18 + Math.random() * 0.53;
          p.botDelay = 0;
        }
        p.vy -= 750 * dt;
        p.height = clamp(p.height + p.vy * dt, 0, 128);
        if (p.height === 0) p.vy = p.jumps = 0;
        if (r.t >= b.waveAt) {
          r.award(p, p.height >= (b.high ? 87 : 33) ? 2 : 0);
          p.jumpAt = undefined;
        }
        break;
      case 'orbit':
        p.angle = (p.angle + p.dir * dt * 2.15) % TAU;
        if (r.t >= b.fallAt) r.award(p, Math.cos(p.angle - b.angle) > 0.86 ? 3 : 0);
        break;
      case 'sand':
        p.block = Math.round(-124 * Math.cos((r.t - p.since) * (2.2 + 0.04 * r.t)));
        break;
    }
    if (p.bot) automatic(r, p, dt);
  }
  if (r.id === 'hurdles' && r.t >= b.waveAt) {
    b.number++;
    b.waveAt += 1.45 + Math.random() * 0.56;
    b.high = b.number % 3 === 2;
  }
  if (r.id === 'orbit' && r.t >= b.fallAt) {
    b.fallAt += 2.65;
    b.angle = Math.random() * TAU;
  }
}

export function arcadeScore(r, p) {
  if (p.answer === null) return 0;
  if (r.id === 'camera') return Math.max(0, 5 - Math.floor(Math.hypot(...p.answer) / 26));
  if (r.id === 'flash' || r.id === 'signal') return p.answer < 0 ? 0 : Math.max(1, 5 - Math.floor(p.answer / 185));
  const error = Math.abs(ms(r.clue.goal) - p.answer);
  return error <= 130 ? 5 : error <= 350 ? 3 : error <= 750 ? 1 : 0;
}
