import { ARROWS, BEAT, CHESTS, COVES, HEIGHT, WIDTH, clamp, shuffled } from './public/catalog.js';
import { startArena, tickArena, useAbility } from './arena.mjs';
import { arcadeAction, arcadeScore, startArcade, tickArcade } from './arcade.mjs';
import { partyAction, privateView, revealParty, startParty, tickParty } from './party.mjs';

const int = n => Math.floor(Math.random() * n);
const dist = (p, x, y) => Math.hypot(p.x - x, p.y - y);
const precise = n => Math.round(n * 100) / 100;
const symbols = [0, 1, 2, 3];
const TAU = Math.PI * 2;

function pearl() {
  return [55 + int(WIDTH - 110), 70 + int(HEIGHT - 115), Math.random() < 0.2 ? 3 : 1];
}

function startPosition(game, i, n, team) {
  if (game.teams) return [team ? WIDTH - 80 : 80, (i + 1) * HEIGHT / (n / 2 + 1)];
  if (game.id === 'cove') {
    const columns = n <= 4 ? n : Math.ceil(n / 2);
    const count = i < columns ? columns : n - columns;
    return [WIDTH / 2 + (i % columns - (count - 1) / 2) * 100, n <= 4 ? HEIGHT / 2 : i < columns ? 185 : 355];
  }
  const a = TAU * i / n;
  return [WIDTH / 2 + 245 * Math.cos(a), HEIGHT / 2 + 142 * Math.sin(a)];
}

export class Round {
  constructor(game, players, deck) {
    this.game = game;
    this.id = game.id;
    this.turns = game.pad === 'draw' ? players.length : game.turns;
    this.t = 0;
    this.turn = 0;
    this.done = false;
    this.deck = deck;
    const teamSlots = [0, 0];
    this.actors = players.map(({ id, bot, team }, i) => {
      const slot = game.teams ? teamSlots[team]++ : i;
      const [x, y] = startPosition(game, slot, players.length, team);
      return {
        id, team, bot, x, y, dx: 0, dy: 0, lastMove: 0, raw: 0, boost: 0,
        cooldown: 0, carrying: false, lit: false, streak: 0, until: 0, lastBeat: -1
      };
    });
    if (this.id === 'shell') {
      this.pearls = Array.from({ length: 9 + players.length * 2 }, () => {
        let point = pearl();
        while (this.actors.some(p => dist(p, point[0], point[1]) < 60)) point = pearl();
        return point;
      });
    }
    if (this.id === 'quiz') this.categories = deck.quizOrder();
    if (this.id === 'count') this.fishCounts = shuffled(Array.from({ length: 20 }, (_, i) => i + 7));
    if (this.id === 'cove') this.coves = [];
    this.next();
  }

  stage(name, seconds) {
    this.phase = name;
    this.span = seconds;
    this.left = seconds;
  }

  next() {
    this.turn++;
    this.turnStart = this.t;
    this.clue = {};
    this.stage('go', this.game.seconds);
    for (const p of this.actors) {
      p.locked = false;
      p.answer = null;
      p.gain = 0;
      p.step = 0;
      p.fill = 0;
      p.holding = false;
      p.botDelay = 0.55 + Math.random() * Math.min(this.game.seconds - 0.9, 3);
    }
    const b = this.clue;
    if (this.game.arena) startArena(this);
    if (this.game.arcade) startArcade(this);
    if (this.game.party) startParty(this);
    switch (this.id) {
      case 'quiz': {
        const q = this.deck.question(this.categories[this.turn - 1]);
        b.title = q.prompt;
        b.topic = q.category;
        b.options = q.options;
        this.correct = q.correctIndex;
        break;
      }
      case 'flip':
        b.arrow = int(ARROWS.length);
        b.opposite = Math.random() < 0.5;
        this.correct = (b.arrow + (b.opposite ? 2 : 0)) % 4;
        break;
      case 'echo':
        this.sequence = Array.from({ length: this.turn + 2 }, () => int(4));
        b.size = this.sequence.length;
        b.note = -1;
        this.stage('listen', b.size * 0.76 + 0.55);
        break;
      case 'count':
        this.correct = this.fishCounts.pop();
        this.stage('listen', 3.1);
        break;
      case 'letters': {
        const [item] = this.deck.words(1);
        this.correct = item.word.toUpperCase();
        b.topic = item.category;
        b.tiles = shuffled([...this.correct]);
        if (b.tiles.join('') === this.correct) b.tiles.push(b.tiles.shift());
        break;
      }
      case 'pour':
        b.goal = 36 + int(54);
        b.speed = 29 + int(24);
        for (const p of this.actors) p.botStop = b.goal + int(29) - 14;
        break;
      case 'cove':
        if (!this.coves.length) {
          this.coves = shuffled(symbols);
          if (this.coves.at(-1) === this.lastCove) this.coves.reverse();
        }
        b.island = this.coves.pop();
        this.lastCove = b.island;
        break;
      case 'beam':
        b.angle = 0;
        break;
      case 'pulse':
        b.progress = 0;
        break;
    }
  }

  clearInput() {
    for (const p of this.actors) {
      p.dx = p.dy = 0;
      if (p.holding && (this.id === 'depth' || this.id === 'voyage')) this.action(p.id, 'up');
      if (p.holding) p.locked = true;
      p.holding = false;
    }
  }

  move(id, x, y) {
    if (this.game.pad !== 'stick' || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const p = this.actors.find(a => a.id === id);
    if (!p) return;
    const d = Math.max(Math.hypot(x, y), 1);
    p.dx = x / d;
    p.dy = y / d;
    p.lastMove = this.t;
  }

  action(id, value) {
    const p = this.actors.find(a => a.id === id);
    if (!p || p.locked || this.phase !== 'go') return;
    if (this.game.arcade) return arcadeAction(this, p, value);
    if (this.game.party) return partyAction(this, p, value);
    if (this.game.arena) {
      if (value === 'use') useAbility(this, p);
      return;
    }
    if (this.game.pad === 'stick') {
      if (p.cooldown <= 0 && value === 'use') {
        p.boost = this.id === 'beam' ? 1.35 : 0.4;
        p.cooldown = this.id === 'beam' ? 4.8 : 2.5;
      }
      return;
    }
    if (this.id === 'pulse') {
      const beat = Math.floor(this.t / BEAT);
      if (p.lastBeat === beat || value !== 'tap') return;
      const error = Math.abs(this.t % BEAT - BEAT / 2);
      p.lastBeat = beat;
      this.award(p, error < 0.13 ? 3 : error < 0.27 ? 1 : 0);
      return;
    }
    if (this.id === 'pour') {
      if (value === 'down') p.holding = true;
      if (value === 'up' && p.holding) {
        p.holding = false;
        p.locked = true;
      }
      return;
    }
    if (this.id === 'letters') {
      if (value === this.correct) p.locked = true;
      return;
    }
    if (!Number.isInteger(value) || value < 0 || value > (this.id === 'count' ? 32 : 3)) return;
    if (this.id === 'echo') {
      if (value !== this.sequence[p.step]) p.locked = true;
      else if (++p.step === this.sequence.length) p.locked = true;
      return;
    }
    p.answer = value;
    p.locked = true;
  }

  award(p, points) {
    p.raw += points;
    p.gain = points;
    p.until = this.t + 0.56;
  }

  reveal() {
    if (this.game.party) {
      revealParty(this);
      this.stage('show', this.id === 'odd' ? 3.5 : 2.1);
      return;
    }
    if (this.id === 'split') {
      this.clue.votes = CHESTS.map((_, i) => this.actors.filter(p => p.answer === i).length);
    }
    if (this.correct !== undefined) this.clue.correct = this.correct;
    for (const p of this.actors) {
      let points = this.game.arcade ? arcadeScore(this, p) : 0;
      switch (this.id) {
        case 'quiz':
        case 'flip':
          if (p.answer === this.correct) points = this.id === 'flip' ? 2 : 3;
          break;
        case 'cove':
          if (dist(p, ...COVES[this.clue.island]) <= 109) points = 3;
          break;
        case 'letters':
          if (p.locked) points = 4;
          break;
        case 'echo':
          points = p.step;
          break;
        case 'split':
          if (p.answer !== null) points = Math.floor(CHESTS[p.answer] / this.clue.votes[p.answer]);
          break;
        case 'count': {
          const d = p.answer === null ? Infinity : Math.abs(p.answer - this.correct);
          points = d === 0 ? 5 : d <= 2 ? 3 : d <= 4 ? 1 : 0;
          break;
        }
        case 'pour': {
          const d = Math.abs(this.clue.goal - p.fill);
          points = d <= 3 ? 5 : d <= 8 ? 3 : d <= 15 ? 1 : 0;
          break;
        }
      }
      this.award(p, points);
    }
    this.stage('show', { flip: 0.8, cove: 1, quiz: 2.6 }[this.id] ?? 1.9);
  }

  autopilot(p, dt) {
    const b = this.clue;
    if (this.game.pad === 'stick') {
      let target;
      if (this.id === 'post') target = p.carrying ? [p.team ? WIDTH : 0, 270] : [540, 270];
      if (this.id === 'cove') target = COVES[b.island];
      if (this.id === 'shell') {
        target = this.pearls.reduce((a, v) => dist(p, v[0], v[1]) < dist(p, a[0], a[1]) ? v : a);
      }
      if (this.id === 'beam') {
        const a = this.t * 0.87 + p.id;
        target = [540 + Math.cos(a) * 230, 270 + Math.sin(a) * 180];
      }
      const d = Math.max(10, dist(p, ...target));
      p.dx = (target[0] - p.x) / d * 0.7;
      p.dy = (target[1] - p.y) / d * 0.7;
      if (Math.random() < dt * 0.27) this.action(p.id, 'use');
      return;
    }
    if (this.id === 'pour' && p.holding) {
      if (p.fill >= p.botStop) this.action(p.id, 'up');
      return;
    }
    if (p.locked || (p.botDelay -= dt) > 0) return;
    p.botDelay = 0.35 + Math.random() * 0.42;
    switch (this.id) {
      case 'quiz':
      case 'flip':
        this.action(p.id, Math.random() < (this.id === 'quiz' ? 0.38 : 0.64) ? this.correct : int(4));
        break;
      case 'echo': this.action(p.id, Math.random() < 0.82 ? this.sequence[p.step] : int(4)); break;
      case 'count': this.action(p.id, this.correct + int(11) - 5); break;
      case 'letters':
        if (Math.random() < 0.09) this.action(p.id, this.correct);
        break;
      case 'split': this.action(p.id, int(4)); break;
      case 'pour': this.action(p.id, 'down'); break;
      case 'pulse': this.action(p.id, 'tap'); break;
    }
  }

  swim(p, dt) {
    if (!p.bot && this.t - p.lastMove > 0.48) p.dx = p.dy = 0;
    p.boost = Math.max(0, p.boost - dt);
    p.cooldown = Math.max(0, p.cooldown - dt);
    const speed = p.boost > 0 && this.id !== 'beam' ? 525 : 252;
    p.x = clamp(p.x + p.dx * speed * dt, 34, WIDTH - 34);
    p.y = clamp(p.y + p.dy * speed * dt, 60, HEIGHT - 34);
    if (this.id === 'shell') {
      for (let i = 0; i < this.pearls.length; i++) {
        const [x, y, price] = this.pearls[i];
        if (dist(p, x, y) < 40) {
          this.award(p, price);
          this.pearls[i] = pearl();
        }
      }
    }
    if (this.id === 'post') {
      if (dist(p, WIDTH / 2, HEIGHT / 2) < 98) p.carrying = true;
      if (p.carrying && (p.team === 0 ? p.x < 120 : p.x > WIDTH - 120)) {
        p.carrying = false;
        for (const a of this.actors) if (a.team === p.team) this.award(a, 2);
      }
    }
    if (this.id === 'beam') {
      const a = Math.atan2(p.y - HEIGHT / 2, p.x - WIDTH / 2);
      p.lit = p.boost <= 0 && (Math.cos(a - this.clue.angle) > Math.cos(0.45) || dist(p, WIDTH / 2, HEIGHT / 2) < 64);
      if (!p.lit) p.streak += dt;
      if (p.streak >= 1) {
        p.streak--;
        this.award(p, 1);
      }
    }
  }

  tick(dt) {
    if (this.done) return;
    this.t += dt;
    this.left = Math.max(0, this.left - dt);
    if (this.game.arena) {
      tickArena(this, dt);
      if (!this.left) this.done = true;
      return;
    }
    if (this.phase === 'listen') {
      if (this.id === 'echo') {
        const beat = (this.span - this.left - 0.3) / 0.76;
        this.clue.note = beat >= 0 && beat < this.sequence.length && beat % 1 < 0.76 ? this.sequence[Math.floor(beat)] : -1;
      }
      if (!this.left) this.stage('go', this.game.seconds);
      return;
    }
    if (this.phase === 'show') {
      if (!this.left) {
        if (this.turn === this.turns) this.done = true;
        else this.next();
      }
      return;
    }
    if (this.id === 'beam') this.clue.angle = precise(this.t * (1 + this.t * 0.018));
    if (this.id === 'pulse') this.clue.progress = precise(this.t % BEAT / BEAT);
    if (this.game.arcade) tickArcade(this, dt);
    else if (this.game.party) tickParty(this, dt);
    else for (const p of this.actors) {
      if (p.bot) this.autopilot(p, dt);
      if (this.game.pad === 'stick') this.swim(p, dt);
      if (p.holding) {
        p.fill = Math.min(100, p.fill + this.clue.speed * dt);
        if (p.fill === 100) {
          p.locked = true;
          p.holding = false;
        }
      }
    }
    if (this.turns && this.actors.every(p => p.locked)) this.left = Math.min(this.left, 0.3);
    if (!this.left) {
      if (this.turns) this.reveal();
      else this.done = true;
    }
  }

  frame(tv, id) {
    const actors = this.actors.map(p => {
      const view = { id: p.id, raw: p.raw, locked: p.locked };
      if (p.until > this.t || this.phase === 'show') view.gain = p.gain;
      if (this.game.pad === 'stick') {
        if (tv) Object.assign(view, { x: Math.round(p.x), y: Math.round(p.y), boost: p.boost > 0 });
        view.cooldown = precise(p.cooldown);
        if (this.id === 'post' || this.id === 'flag') view.carrying = p.carrying;
        if (this.id === 'regatta' || this.id === 'circuit') view.target = p.target;
        if (tv && (this.id === 'circuit' || this.id === 'bubbles')) view.angle = precise(p.angle);
        if (this.id === 'reef') view.dir = p.dir;
        if (p.slow > 0) view.slow = true;
        if (this.id === 'beam') view.lit = p.lit;
      }
      if (this.id === 'echo') view.step = p.step;
      if (this.id === 'pour') view.fill = Math.round(p.fill);
      if (this.id === 'hurdles') view.height = Math.round(p.height);
      if (this.id === 'orbit') Object.assign(view, { angle: precise(p.angle), dir: p.dir });
      if (this.id === 'sand') Object.assign(view, { stack: p.stack, block: p.block });
      if (this.id === 'paddle') view.side = p.side;
      if (this.id === 'tug') view.pull = p.pull;
      if (this.id === 'depth') view.holding = p.holding;
      if (this.id === 'voyage') Object.assign(view, {
        job: p.job, fill: Math.round(p.fill), step: p.step, holding: p.holding
      });
      if (this.phase === 'show') view.answer = p.answer;
      return view;
    });
    return {
      phase: this.phase, turn: this.turn, turns: this.turns, left: precise(this.left), span: this.span, t: precise(this.t),
      field: tv ? this.field : undefined,
      ...privateView(this, id),
      clue: this.clue, actors, pearls: tv ? this.pearls : undefined,
      fish: tv && this.id === 'count' && this.phase === 'listen' ? this.correct : undefined
    };
  }
}
