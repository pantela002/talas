import { clamp, fold, shuffled } from './public/catalog.js';
import { destinations, estimates, sketches } from './prompts.mjs';

const randomIndex = count => Math.floor(Math.random() * count);
const stations = ['helm', 'sail', 'sonar', 'radio'];

function startVoyage(r) {
  const b = r.clue;
  r.lanes ??= shuffled([10, 20, 30, 70, 80, 90]);
  b.targets = { helm: r.lanes.pop(), sail: 44 + randomIndex(40), sonar: 22 + randomIndex(57) };
  b.band = 11;
  b.code = shuffled([0, 1, 2, 3]);
  const slots = [0, 0];
  for (const p of r.actors) {
    p.job = stations[(slots[p.team]++ + r.turn - 1) % stations.length];
    if (p.job === 'helm') p.fill = 100 - b.targets.helm;
    p.botDelay = 0.4 + Math.random() * 0.7;
    if (p.job === 'sail' || p.job === 'sonar') p.aim = b.targets[p.job] + randomIndex(31) - 15;
  }
}

function stationAction(b, p, value) {
  switch (p.job) {
    case 'helm':
      if (value !== 0 && value !== 1) return;
      p.fill = clamp(p.fill + (value ? 10 : -10), 0, 100);
      if (p.fill !== b.targets.helm) return;
      break;
    case 'sail':
      if (value === 'down') {
        p.holding = true;
        return;
      }
      if (value !== 'up' || !p.holding) return;
      p.holding = false;
      break;
    case 'sonar':
      if (value !== 'tap') return;
      break;
    case 'radio':
      if (!Number.isInteger(value) || value < 0 || value > 3) return;
      p.step = value === b.code[p.step] ? p.step + 1 : 0;
      if (p.step !== b.code.length) return;
      break;
  }
  p.answer = p.job === 'radio' || Math.abs(Math.round(p.fill) - b.targets[p.job]) <= b.band;
  p.locked = true;
}

function tickVoyage(r, dt) {
  const b = r.clue;
  for (const p of r.actors) {
    if (p.locked) continue;
    if (p.job === 'sonar') p.fill = 50 - 50 * Math.cos((r.t - r.turnStart) * 1.8);
    if (p.holding) {
      p.fill = Math.min(100, p.fill + dt * 29);
      if (p.fill >= 100 || p.bot && p.fill >= p.aim) stationAction(b, p, 'up');
      continue;
    }
    if (!p.bot || (p.botDelay -= dt) > 0) continue;
    switch (p.job) {
      case 'helm':
        stationAction(b, p, p.fill < b.targets.helm ? 1 : 0);
        p.botDelay = 0.38;
        break;
      case 'sail': stationAction(b, p, 'down'); break;
      case 'sonar':
        if (Math.abs(p.fill - p.aim) < 3) stationAction(b, p, 'tap');
        break;
      case 'radio':
        stationAction(b, p, Math.random() < 0.85 ? b.code[p.step] : randomIndex(4));
        p.botDelay = 0.65;
        break;
    }
  }
}

export function startParty(r) {
  const b = r.clue;
  switch (r.id) {
    case 'voyage':
      startVoyage(r);
      break;
    case 'crew': {
      const jobs = [shuffled([0, 1, 2, 3]), shuffled([0, 1, 2, 3])];
      b.jobs = r.actors.map(p => jobs[p.team].pop());
      break;
    }
    case 'estimate': {
      const [item] = r.deck.prompts('estimate', estimates);
      b.title = item.id;
      r.correct = item.answer;
      break;
    }
    case 'doodle':
    case 'sketch': {
      b.artist = r.actors[r.turn - 1].id;
      if (r.actors[r.turn - 1].bot) {
        const [subject] = r.deck.prompts('sketch', sketches);
        r.word = subject.id;
        if (r.id === 'sketch') {
          const other = shuffled(sketches.filter(item => item !== subject)).slice(0, 3);
          b.options = shuffled([...other, subject]).map(item => item.id);
        }
        r.guide = subject.lines;
      } else {
        const { word, options } = r.deck.drawing();
        r.word = word;
        if (r.id === 'sketch') b.options = options;
      }
      if (r.id === 'sketch') r.correct = b.options.indexOf(r.word);
      else b.size = r.word.length;
      r.strokes = [];
      r.points = r.inkVersion = 0;
      for (const p of r.actors) {
        p.attempts = 0;
        p.botDelay = 6 + Math.random() * 7;
      }
      break;
    }
    case 'odd': {
      r.tourists ??= shuffled(r.actors);
      r.outsider = r.tourists.pop();
      const [common, unique] = r.deck.prompts('odd', destinations, 2);
      const clues = shuffled(common.hints);
      b.writing = true;
      for (const p of r.actors) {
        p.place = p === r.outsider ? unique.id : common.id;
        p.suggestion = p === r.outsider ? unique.hints[randomIndex(unique.hints.length)] : clues.pop();
        p.hint = '';
      }
      break;
    }
  }
}

function draw(r, value) {
  if (value === 'clear' || value === 'undo') {
    if (!r.strokes.length) return;
    if (value === 'clear') r.strokes = [];
    else r.strokes.pop();
    r.points = r.strokes.reduce((n, stroke) => n + (stroke.length - 1) / 2, 0);
  } else {
    if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isInteger) || r.points >= 600) return;
    const [pen, x, y] = value;
    if (pen < -1 || pen > 3 || x < 0 || x > 400 || y < 0 || y > 240) return;
    if (pen >= 0) r.strokes.push([pen, x, y]);
    else if (r.strokes.length) r.strokes.at(-1).push(x, y);
    else return;
    r.points++;
  }
  r.inkVersion++;
}

export function partyAction(r, p, value) {
  if (r.id === 'voyage') return stationAction(r.clue, p, value);
  if (r.game.pad === 'draw' && r.clue.artist === p.id) {
    draw(r, value);
    return;
  }
  if (r.id === 'doodle') {
    if (typeof value !== 'string' || !/^\p{L}{1,20}$/u.test(value)) return;
    p.attempts++;
    if (fold(value) === fold(r.word)) {
      p.answer = r.clue.first ? 2 : 4;
      p.locked = true;
    }
    return;
  }
  if (r.id === 'odd') {
    if (r.clue.writing) {
      if (typeof value !== 'string' || !/^[\p{L}]{1,20}$/u.test(value) || value.toLowerCase() === p.place.toLowerCase()) return;
      p.hint = value;
      p.locked = true;
      return;
    }
    if (value === p.id || !r.actors.some(q => q.id === value)) return;
  } else if (!Number.isInteger(value) || value < 0 || value > (r.id === 'estimate' ? 100 : 3)) return;
  p.answer = value;
  p.locked = true;
}

function botDrawing(r) {
  const total = r.guide.reduce((n, stroke) => n + stroke.length / 2, 0);
  const progress = Math.min(total, Math.floor((r.t - r.turnStart) * total / 6));
  if (progress <= r.points) return;
  let remaining = progress;
  r.strokes = [];
  for (const line of r.guide) {
    if (!remaining) break;
    const count = Math.min(line.length / 2, remaining);
    r.strokes.push([0, ...line.slice(0, count * 2)]);
    remaining -= count;
  }
  r.points = progress;
  r.inkVersion++;
}

export function tickParty(r, dt) {
  const b = r.clue;
  if (r.id === 'voyage') return tickVoyage(r, dt);
  if (r.id === 'doodle' && r.t - r.turnStart >= r.game.seconds / 2) b.first = r.word[0].toUpperCase();
  for (const [i, p] of r.actors.entries()) {
    if (p.id === b.artist) {
      if (p.bot) botDrawing(r);
      continue;
    }
    if (!p.bot || p.locked || (p.botDelay -= dt) > 0) continue;
    switch (r.id) {
      case 'crew':
        partyAction(r, p, Math.random() < 0.79 ? b.jobs[i] : randomIndex(4));
        break;
      case 'estimate':
        partyAction(r, p, clamp(r.correct + randomIndex(27) - 13, 0, 100));
        break;
      case 'sketch':
        if (r.points >= 4) partyAction(r, p, Math.random() < 0.56 ? r.correct : randomIndex(4));
        break;
      case 'doodle':
        if (r.points >= 4 && Math.random() < 0.54) partyAction(r, p, r.word);
        p.botDelay = 4 + Math.random() * 6;
        break;
      case 'odd': {
        const others = r.actors.filter(q => q !== p);
        const vote = p !== r.outsider && Math.random() < 0.36 ? r.outsider : others[randomIndex(others.length)];
        partyAction(r, p, b.writing ? p.suggestion : vote.id);
        break;
      }
    }
  }
  if (r.game.pad === 'draw' && r.actors.every(p => p.id === b.artist || p.locked)) r.left = Math.min(r.left, 0.45);
  if (r.id === 'odd' && b.writing && (!r.left || r.actors.every(p => p.locked))) {
    b.writing = false;
    b.hints = r.actors.map(p => p.hint || '—');
    for (const p of r.actors) {
      p.locked = false;
      p.botDelay = 1.8 + Math.random() * 4;
    }
    r.stage('go', 10);
  }
}

export function revealParty(r) {
  const b = r.clue;
  if (r.id === 'crew' || r.id === 'voyage') {
    for (const team of [0, 1]) {
      const crew = r.actors.filter(p => p.team === team);
      const voyage = r.id === 'voyage';
      const good = r.actors.filter((p, i) => p.team === team && p.answer === (voyage ? true : b.jobs[i])).length;
      for (const p of crew) r.award(p, good * (voyage ? 2 : 1) + (good === crew.length ? 3 : 0));
    }
  } else if (r.id === 'estimate') {
    const distances = r.actors.map(p => p.answer === null ? Infinity : Math.abs(p.answer - r.correct));
    const best = Math.min(...distances);
    r.actors.forEach((p, i) => r.award(p, p.locked && distances[i] === best ? best === 0 ? 5 : 3 : 0));
    b.correct = r.correct;
  } else if (r.game.pad === 'draw') {
    const score = p => r.id === 'doodle' ? p.answer ?? 0 : p.answer === r.correct ? 3 : 0;
    const guesses = r.actors.filter(score).length;
    for (const p of r.actors) r.award(p, p.id === b.artist ? guesses : score(p));
    b.correct = r.id === 'doodle' ? r.word : r.correct;
  } else if (r.id === 'odd') {
    b.tourist = r.outsider.id;
    b.places = r.actors.map(p => p.place);
    const votes = r.actors.filter(p => p.answer === b.tourist).length;
    const hidden = votes < Math.ceil((r.actors.length - 1) / 2);
    for (const p of r.actors) {
      if (p === r.outsider) r.award(p, hidden && p.hint ? 5 : 0);
      else r.award(p, p.answer === b.tourist ? 3 : 0);
    }
  }
}

export function privateView(r, id) {
  if (r.game.pad === 'draw') {
    const word = r.clue.artist === id ? r.word : undefined;
    const attempts = r.id === 'doodle' ? r.actors.find(p => p.id === id)?.attempts : undefined;
    return { word, attempts, strokes: r.strokes, ink: r.inkVersion, full: r.points >= 600 };
  }
  if (r.id === 'odd') return { word: r.actors.find(p => p.id === id)?.place };
}
