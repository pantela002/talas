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
    until(room, 'scores', 80);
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
