import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { library } from '../library.mjs';
import { GameError, Room } from '../room.mjs';
import { Round } from '../rounds.mjs';
import { gameById, games, LIGHT_ROWS } from '../public/catalog.js';

function setup(n) {
  const room = new Room('TEST', library());
  for (let i = 0; i < n; i++) room.join(`Gost ${i}`, 1);
  return room;
}

function until(room, phase, seconds) {
  for (let t = 0; t < 30 * seconds && room.phase !== phase; t++) room.tick(1 / 30);
  assert.equal(room.phase, phase);
}

function play(id, seats) {
  const room = setup(seats);
  room.selected = [id];
  room.start();
  room.countdown();
  until(room, 'play', 3);
  return room.round;
}

test('TV filters survive captain edits; an ineligible selection never launches a different game', () => {
  const room = setup(3);
  const captain = room.people[0];
  room.command(room.tv, { type: 'only', game: 'post', rev: room.rev });
  room.command(captain, { type: 'length', length: 3, rev: room.rev });
  assert.deepEqual(room.state(captain).selected, ['post']);
  assert.throws(() => room.start(), GameError);
  assert.equal(room.phase, 'lobby');
  room.addBot();
  room.start();
  assert.deepEqual(room.order, ['post']);
});

test('match length counts games, not individual questions, for captain and TV alike', () => {
  const room = setup(4);
  for (const length of [1, 3, 5, 7]) {
    const who = length < 4 ? room.tv : room.people[0];
    room.command(who, { type: 'length', length, rev: room.rev });
    room.command(room.tv, { type: 'all', rev: room.rev });
    assert.equal(room.state(room.tv).length, length);
    assert.equal(room.state(room.people[0]).length, length);
    room.command(who, { type: 'start', rev: room.rev });
    assert.equal(room.state(room.people[1]).total, length);
    assert.equal(new Set(room.order).size, length);
    room.command(room.tv, { type: 'skip', rev: room.rev });
    assert.equal(room.index, 0);
    room.toLobby();
  }
  for (const length of [2, games.length]) {
    assert.throws(() => room.command(room.tv, { type: 'length', length, rev: room.rev }), GameError);
  }
});

test('a rehearsal follows the requested order, supports teams and never double-counts a retry', () => {
  const room = new Room('TEST', library(), true);
  assert.throws(() => room.openPractice(['sand', 'odd', 'sand']), GameError);
  assert.throws(() => room.openPractice(['missing']), GameError);
  room.openPractice(['sand', 'paddle', 'quiz'], 8);
  assert.equal(room.current.id, 'sand');
  room.command(room.tv, { type: 'skip', rev: room.rev });
  assert.equal(room.current.id, 'paddle');
  assert.equal(room.people.filter(p => p.team === 1).length, 4);
  room.countdown();
  until(room, 'scores', 28);
  assert(room.people.some(p => p.points > 0));
  room.command(room.tv, { type: 'retry', rev: room.rev });
  assert.equal(room.current.id, 'paddle');
  assert(room.people.every(p => p.points === 0));
  room.command(room.tv, { type: 'skip', rev: room.rev });
  assert.equal(room.current.id, 'quiz');
  room.countdown();
  until(room, 'scores', 70);
  assert.equal(room.round.turn, 5);
  room.command(room.tv, { type: 'next', rev: room.rev });
  assert.equal(room.phase, 'final');
});

test('eight seats and isolated team starts, with a shared reward for each delivery', () => {
  const room = setup(8);
  assert.throws(() => room.join('Deveti', 0), GameError);
  assert.equal(new Set(room.people.map(p => p.skin)).size, 8);
  room.selected = ['post'];
  room.start();
  assert.equal(room.people.filter(p => p.team === 0).length, 4);
  room.people.sort((a, b) => a.team - b.team);
  room.countdown();
  until(room, 'play', 3);
  const actors = room.round.actors;
  assert.equal(new Set(actors.map(p => `${p.x},${p.y}`)).size, 8);
  const first = actors[0];
  Object.assign(first, { x: 540, y: 270 });
  room.tick(1 / 30);
  assert.equal(first.carrying, true);
  first.x = 80;
  room.tick(1 / 30);
  assert.deepEqual(actors.map(p => p.raw), [2, 2, 2, 2, 0, 0, 0, 0]);
});

test('a dropped controller freezes the action until rejoin; held movement does not stick', () => {
  const room = setup(2);
  room.selected = ['shell'];
  room.start();
  const [one, two] = room.people;
  for (const who of [one, two]) room.command(who, {type: 'ready', rev: room.rev});
  until(room, 'play', 3);
  const first = room.round.actors[0];
  room.command(one, { type: 'move', rev: room.rev, x: -1, y: 0 });
  room.tick(1 / 30);
  const { x } = first;
  const { left } = room.round;
  room.disconnect(one);
  assert.equal(room.leader, two.id);
  assert.throws(() => room.command(two, { type: 'pause', rev: room.rev }), GameError);
  room.tick(1 / 30);
  assert.equal(room.round.left, left);
  room.reconnect(one);
  room.command(two, { type: 'pause', rev: room.rev });
  room.tick(1 / 30);
  assert.equal(first.x, x);
  assert(room.round.left < left);
  assert.equal(room.people.length, 2);
});

test('a first answer locks, a stale answer is ignored and the key is revealed only after scoring', () => {
  const room = setup(2);
  room.selected = ['quiz'];
  room.start();
  room.countdown();
  until(room, 'play', 3);
  const r = room.round;
  const [one, two] = room.people;
  const choice = { type: 'act', turn: r.turn, value: r.correct, rev: room.rev };
  room.command(one, choice);
  room.command(one, { ...choice, value: (r.correct + 1) % 4 });
  assert.equal(r.frame(false).clue.correct, undefined);
  assert.equal(r.frame(false).actors[0].answer, undefined);
  room.command(two, choice);
  for (let t = 0; t < 14; t++) room.tick(1 / 30);
  assert.equal(r.frame(false).clue.correct, choice.value);
  assert.deepEqual(r.actors.map(p => p.raw), [3, 3]);
  for (let t = 0; t < 80; t++) room.tick(1 / 30);
  assert.equal(r.turn, 2);
  room.command(one, choice);
  assert.equal(r.actors[0].locked, false);
});

test('the entire selected lineup plays without repeats and a double Next cannot skip a round', () => {
  const room = setup(1);
  for (let i = 0; i < 7; i++) room.addBot();
  room.command(room.tv, { type: 'length', length: 7, rev: room.rev });
  const played = new Set();
  for (let i = 0; i < games.length; i++) {
    if (i % 7 === 0) {
      if (i) {
        assert.equal(room.phase, 'final');
        room.toLobby();
      }
      room.selected = games.slice(i, i + 7).map(g => g.id);
      room.start();
    }
    assert.equal(room.phase, 'brief');
    played.add(room.current.id);
    room.countdown();
    // At the easel everyone gets a full drawing turn, even when no one guesses.
    const limit = room.current.pad === 'draw' ? 3 + room.people.length * (room.current.seconds + 2.2) : 80;
    until(room, 'scores', limit);
    const before = room.people.map(p => p.points);
    const cmd = { type: 'next', rev: room.rev };
    room.command(room.tv, cmd);
    room.command(room.tv, cmd);
    assert.deepEqual(room.people.map(p => p.points), before);
  }
  assert.equal(room.phase, 'final');
  assert.equal(played.size, games.length);
  room.command(room.tv, { type: 'again', rev: room.rev });
  assert.equal(room.phase, 'brief');
  assert(room.people.every(p => p.points === 0));
});

test('only passing the next race gate clockwise advances the lap', () => {
  const r = play('circuit', 8);
  const p = r.actors[0];
  for (const [x, y, vx, vy, score] of [
    [930, 279, 0, 100, 0], [541, 110, -100, 0, 0], [539, 110, 100, 0, 1],
    [930, 279, 0, 100, 2], [541, 450, -100, 0, 3], [150, 281, 0, -100, 8]
  ]) {
    Object.assign(p, { x, y, vx, vy });
    r.tick(1/30);
    assert.equal(p.raw, score);
  }
});

test('a bubble rebounds off a reef, tags a rival only once and respects cooldown', () => {
  const r = play('bubbles', 2);
  const [a, b] = r.actors;
  Object.assign(a, { x: 150, y: 265 });
  Object.assign(b, { x: 65, y: 265 });
  r.move(a.id, 1, 0);
  r.action(a.id, 'use');
  r.action(a.id, 'use');
  for (let i = 0; i < 4; i++) r.tick(1/30);
  assert(a.x <= 165);
  assert.equal(r.field.bubbles.length, 1);
  assert(r.field.bubbles[0][0] < 178);
  for (let i = 0; i < 10; i++) r.tick(1/30);
  assert.equal(r.field.bubbles.length, 0);
  assert.equal(a.raw, 2);
  assert(b.slow > 0);
});

test('teammates share points for distinct lights and a full set resets the other bank', () => {
  const r = play('beacons', 4);
  const a = r.actors.find(p => p.team === 0);
  for (const p of r.actors) p.y = 190;
  a.x = 465;
  for (const [i, expected] of [[0,1], [0,1], [1,2], [2,6]]) {
    a.y = LIGHT_ROWS[i];
    r.action(a.id, 'use');
    for (let j = 0; j < 41; j++) r.tick(1/30);
    for (const p of r.actors) assert.equal(p.raw, p.team ? 0 : expected);
  }
  assert(r.clue.lit[1].every(Boolean));
});

test('an ice collision credits the push and the player returns after a fall', () => {
  const r = play('floe', 2);
  const [a,b] = r.actors;
  Object.assign(a, { x: 911, y: 280 });
  Object.assign(b, { x: 972, y: 280 });
  r.move(a.id, 1, 0);
  r.action(a.id, 'use');
  for (let i = 0; i < 3; i++) r.tick(1/30);
  assert.equal(a.raw, 3);
  assert(b.slow > 0);
  for (let i = 0; i < 45; i++) r.tick(1/30);
  assert.equal(b.slow, 0);
  assert(b.x < 750);
});

test('a fish extends the shoal; contact with a rival tail costs fish unless protected', () => {
  const r = play('shoal', 2);
  const [a,b] = r.actors;
  r.field.food = [[a.x, a.y]];
  r.tick(1/30);
  assert.equal(a.raw, 1);
  r.field.food = [[65, 80]];
  for (let i = 0; i < 5; i++) r.tick(1/30);
  assert.equal(r.field.tails[0].length, 2);
  b.raw = 1;
  r.field.tails[1] = [[b.x, b.y], [a.x, a.y]];
  r.action(a.id, 'use');
  r.tick(1/30);
  assert.equal(a.raw, 1);
  a.boost = 0;
  r.tick(1/30);
  assert.equal(a.raw, 0);
  assert.equal(r.field.tails[0].length, 1);
});

test('signal cards lock on a mistake and score only the matching time window', () => {
  const r = play('signal', 2);
  const [a,b] = r.actors;
  const tasks = new Set();
  for (let i = 0; i < 30 * 53 && !r.done; i++) {
    if (r.phase === 'go') {
      tasks.add(r.clue.title);
      assert.equal(r.frame(false, b.id).clue.correct, undefined);
      r.action(a.id, 'tap');
      if (r.clue.card === r.correct) r.action(b.id, 'tap');
    }
    r.tick(1/30);
  }
  assert.equal(tasks.size, 6);
  assert.equal(a.raw, 0);
  assert.equal(b.raw, 30);
});

test('opposing pulls cancel at the beat boundary and repeat taps cannot add force', () => {
  const r = play('tug', 4);
  for (let i = 0; i < 20; i++) r.tick(1/30);
  for (const p of r.actors) {
    r.action(p.id, 'tap');
    r.action(p.id, 'tap');
  }
  assert(r.actors.every(p => p.raw === 2));
  for (let i = 0; i < 40; i++) r.tick(1/30);
  assert.equal(r.clue.balance, 0);
  for (const p of r.actors) if (!p.team) r.action(p.id, 'tap');
  for (let i = 0; i < 21; i++) r.tick(1/30);
  for (const p of r.actors) assert.equal(p.raw, p.team ? 2 : 8);
});

test('four stations rotate fairly and accept their own controls for each team size', () => {
  for (const n of [4, 6, 8]) {
    const r = play('voyage', n);
    const jobs = r.actors.map(() => new Set());
    for (let tick = 0; tick < 30 * 40 && !r.done; tick++) {
      const b = r.clue;
      for (const [i,p] of r.actors.entries()) {
        jobs[i].add(p.job);
        if (p.locked || r.phase !== 'go') continue;
        if (p.job === 'helm') r.action(p.id, p.fill < b.targets.helm ? 1 : 0);
        if (p.job === 'radio') r.action(p.id, b.code[p.step]);
        if (p.job === 'sonar' && Math.abs(p.fill - b.targets.sonar) < 4) r.action(p.id, 'tap');
        if (p.job === 'sail') r.action(p.id, p.fill < b.targets.sail ? 'down' : 'up');
      }
      r.tick(1/30);
    }
    assert(r.done);
    assert(jobs.every(set => set.size === 4));
    assert(r.actors.every(p => p.raw === (n + 3) * 4));
  }
});

test('free guesses are private and repeatable; the first-letter hint reduces the reward', () => {
  const r = new Round(gameById.doodle, setup(3).people, { drawing: () => ({ word: 'Đumbir' }) });
  const [a,b,c] = r.actors;
  assert.equal(r.frame(false, a.id).word, 'Đumbir');
  assert(!JSON.stringify(r.frame(true, 0)).includes('Đumbir'));
  assert.equal(r.frame(false, b.id).clue.options, undefined);
  r.action(b.id, 'greška');
  assert.equal(r.frame(false, b.id).attempts, 1);
  assert(!JSON.stringify(r.frame(false, c.id)).includes('greška'));
  r.action(b.id, 'DJUMBIR');
  assert.equal(b.locked, true);
  for (let i = 0; i < 362; i++) r.tick(1/30);
  assert.equal(r.clue.first, 'Đ');
  r.action(c.id, 'đumbir');
  for (let i = 0; i < 17; i++) r.tick(1/30);
  assert.equal(r.clue.correct, 'Đumbir');
  assert.deepEqual(r.actors.map(p => p.raw), [2, 4, 2]);
});

test('returning a pennant scores for both teammates, but staying in port cannot score twice', () => {
  const room = setup(4);
  room.selected = ['flag'];
  room.start();
  room.countdown();
  until(room, 'play', 3);
  const runner = room.round.actors.find(p => p.team === 0);
  Object.assign(runner, { x: 1000, y: 270 });
  room.tick(1/30);
  assert.equal(runner.carrying, true);
  runner.x = 80;
  room.tick(1/30);
  room.tick(1/30);
  for (const p of room.round.actors) assert.equal(p.raw, p.team === 0 ? 5 : 0);
});

test('a stationary ball at the wall rebounds into play and a goal resets it exactly once', () => {
  const room = setup(8);
  room.selected = ['polo'];
  room.start();
  room.countdown();
  until(room, 'play', 3);
  const r = room.round;
  r.field.ball = [540, 22];
  for (let i = 0; i < 25; i++) r.tick(1/30);
  assert(r.field.ball[1] > 70);
  r.field.ball = [1057, 270];
  r.ballSpeed = [450, 0];
  r.tick(1/30);
  assert.deepEqual(r.field.ball, [540, 270]);
  r.tick(1/30);
  for (const p of r.actors) assert.equal(p.raw, p.team === 0 ? 4 : 0);
});

test('false starts lock and a second tap cannot override a reaction', () => {
  const r = new Round(gameById.flash, setup(2).people);
  const [a, b] = r.actors;
  r.action(a.id, 'tap');
  for (let i = 0; i < 110 && !r.clue.green; i++) r.tick(1/30);
  r.action(a.id, 'tap');
  r.action(b.id, 'tap');
  for (let i = 0; i < 12; i++) r.tick(1/30);
  assert.equal(a.raw, 0);
  assert.equal(b.raw, 5);
});

test('only the artist sees the word, ink can be undone, and the next player becomes the artist', () => {
  const room = setup(3);
  const r = new Round(gameById.sketch, room.people, room.deck);
  const [a,b,c] = r.actors;
  assert.equal(r.frame(false, a.id).word, r.clue.options[r.correct]);
  assert.equal(r.frame(true, 0).word, undefined);
  assert.equal(r.frame(false, b.id).word, undefined);
  r.action(b.id, [0, 10, 15]);
  assert.equal(r.strokes.length, 0);
  r.action(a.id, [1, 14, 30]);
  r.action(a.id, [-1, 30, 40]);
  r.action(a.id, [0, 32, 50]);
  r.action(a.id, 'undo');
  assert.deepEqual(r.frame(true, 0).strokes, [[1, 14, 30, 30, 40]]);
  r.action(b.id, r.correct);
  r.action(c.id, (r.correct + 1) % 4);
  for (let i = 0; i < 85; i++) r.tick(1/30);
  assert.deepEqual(r.actors.map(p => p.raw), [1, 3, 0]);
  assert.equal(r.clue.artist, b.id);
  assert.equal(r.strokes.length, 0);
});

test('the tourist and places remain secret until the vote ends; players cannot vote for themselves', () => {
  const room = setup(4);
  const r = new Round(gameById.odd, room.people, room.deck);
  const publicView = r.frame(true, 0);
  assert.equal(publicView.word, undefined);
  assert.equal(publicView.clue.tourist, undefined);
  assert.equal(new Set(r.actors.map(p => r.frame(false, p.id).word)).size, 2);
  for (const p of r.actors) r.action(p.id, 'more');
  r.tick(1/30);
  assert.equal(r.clue.writing, false);
  for (const p of r.actors) {
    r.action(p.id, p.id);
    assert.equal(p.locked, false);
    r.action(p.id, p === r.outsider ? r.actors.find(q => q !== p).id : r.outsider.id);
  }
  for (let i = 0; i < 12; i++) r.tick(1/30);
  assert.equal(r.clue.tourist, r.outsider.id);
  for (const p of r.actors) assert.equal(p.raw, p === r.outsider ? 0 : 3);
});

test('saved history survives server restart and an anagram has exactly the answer letters', () => {
  const dir = mkdtempSync(join(tmpdir(), 'talas-test-'));
  try {
    const previous = library(dir);
    const category = previous.quizOrder()[0];
    const first = previous.question(category);
    const deck = library(dir);
    for (let i = 0; i < 39; i++) assert.notEqual(deck.question(category).id, first.id);
    const round = new Round(gameById.letters, setup(2).people, deck);
    assert.deepEqual([...round.correct].sort(), [...round.clue.tiles].sort());
    round.action(round.actors[0].id, round.correct);
    assert.equal(round.actors[0].locked, true);
  } finally {
    rmSync(join(dir, 'played.json'), { force: true });
    rmdirSync(dir);
  }
});
