import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { library } from '../library.mjs';
import { GameError, Room } from '../room.mjs';
import { Round } from '../rounds.mjs';
import { gameById, games } from '../public/catalog.js';

function setup(n) {
  const room = new Room('TEST', library());
  for (let i = 0; i < n; i++) room.join(`Gost ${i}`, 1);
  return room;
}

function until(room, phase, seconds) {
  for (let t = 0; t < 30 * seconds && room.phase !== phase; t++) room.tick(1 / 30);
  assert.equal(room.phase, phase);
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
    room.command(who, { type: 'start', rev: room.rev });
    assert.equal(room.state(room.people[1]).total, length);
    assert.equal(new Set(room.order).size, length);
    room.command(room.tv, { type: 'skip', rev: room.rev });
    assert.equal(room.index, 0);
    room.toLobby();
  }
  assert.throws(() => room.command(room.tv, { type: 'length', length: 2, rev: room.rev }), GameError);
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
  room.length = games.length;
  room.start();
  const played = new Set();
  for (let i = 0; i < games.length; i++) {
    assert.equal(room.phase, 'brief');
    played.add(room.current.id);
    room.countdown();
    // At the easel everyone gets a full drawing turn, even when no one guesses.
    const limit = room.current.id === 'sketch' ? 3 + room.people.length * (room.current.seconds + 2.2) : 80;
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
