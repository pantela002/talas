import { randomUUID } from 'node:crypto';
import { CAPACITY, LENGTHS, PRACTICE_SIZES, eligible, gameById, games, shuffled, unavailable } from './public/catalog.js';
import { Round } from './rounds.mjs';

const botNames = ['Foka', 'Mango', 'Kivi', 'Kokos', 'Lima', 'Bubi', 'Čupko', 'Mrvica'];
const prizes = [10, 8, 6, 5, 4, 3, 2, 1];
export class GameError extends Error {}

export class Room {
  constructor(code, deck, practice = false) {
    this.code = code;
    this.deck = deck;
    this.practice = practice;
    this.tv = { id: 0, token: randomUUID(), online: true };
    this.people = [];
    this.nextId = 1;
    this.phase = 'lobby';
    this.rev = 0;
    this.selected = games.map(g => g.id);
    this.length = 5;
    this.index = 0;
    this.order = [];
    this.pause = '';
    this.round = null;
    this.lastGame = null;
    this.leader = null;
  }

  get current() {
    return gameById[this.order[this.index]];
  }

  get present() {
    return this.people.filter(p => p.online);
  }

  get playing() {
    return this.phase === 'play' || this.phase === 'countdown';
  }

  join(name, skin, bot = false) {
    if (this.phase !== 'lobby') throw new GameError('Partija je u toku. Sačekaj povratak u lobi.');
    if (this.people.length >= CAPACITY) throw new GameError('Svih osam mesta je zauzeto.');
    if (typeof name !== 'string' || !/^[\p{L}\p{N} ._-]{1,12}$/u.test(name.trim())) {
      throw new GameError('Upiši ime od 1 do 12 slova ili brojeva.');
    }
    name = name.trim();
    if (this.people.some(p => p.name.toLowerCase() === name.toLowerCase())) {
      throw new GameError('To ime je zauzeto. Izaberi drugo.');
    }
    const free = n => !this.people.some(p => p.skin === n);
    if (!Number.isInteger(skin) || skin < 0 || skin >= CAPACITY || !free(skin)) {
      skin = Array.from({ length: CAPACITY }, (_, i) => i).find(free);
    }
    const player = {
      id: this.nextId++, name, skin, bot, token: randomUUID(), online: true,
      ready: bot, points: 0, delta: 0, team: null
    };
    this.people.push(player);
    if (!bot && !this.leader) this.leader = player.id;
    return player;
  }

  addBot() {
    const name = botNames.find(n => !this.people.some(p => p.name.toLowerCase() === n.toLowerCase()));
    return this.join(name, undefined, true);
  }

  openPractice(modes = ['shell', 'quiz', 'pulse'], count = 4) {
    const list = typeof modes === 'string' ? [modes] : modes;
    if (!Array.isArray(list) || !LENGTHS.includes(list.length) || new Set(list).size !== list.length ||
        list.some(id => !games.some(g => g.id === id))) {
      throw new GameError('Izaberi 1, 3, 5 ili 7 različitih igara za probu.');
    }
    if (!PRACTICE_SIZES.includes(count)) throw new GameError('Izaberi 4, 6 ili 8 igrača za probu.');
    this.tv.playerId = this.join('Ti', 0).id;
    while (this.people.length < count) this.addBot();
    this.selected = list;
    this.length = list.length;
    this.start();
  }

  disconnect(who) {
    who.online = false;
    who.away = Date.now();
    if (this.playing && !this.pause) {
      this.pause = who.id ? `${who.name} se ponovo povezuje.` : 'Čekamo glavni ekran.';
      this.round?.clearInput();
      this.rev++;
    }
    if (this.leader === who.id) this.leader = this.present.find(p => !p.bot)?.id ?? null;
  }

  reconnect(who) {
    who.online = true;
    if (who.id && !this.leader) this.leader = who.id;
  }

  setPhase(phase) {
    this.phase = phase;
    this.rev++;
    this.pause = '';
  }

  start() {
    const active = this.present;
    if (active.length < 2 || !active.some(p => !p.bot)) throw new GameError('Potrebna su dva igrača, od toga bar jedan na telefonu.');
    const pool = this.selected.filter(id => eligible(gameById[id], active.length));
    if (!pool.length) throw new GameError(unavailable(this.selected));
    const order = this.practice ? pool : shuffled(pool);
    if (!this.practice && order.length > 1 && order[0] === this.lastGame) order.push(order.shift());
    this.order = order.slice(0, this.length);
    this.index = 0;
    this.people = active;
    for (const p of active) p.points = p.delta = 0;
    this.brief();
  }

  brief() {
    this.setPhase('brief');
    this.round = null;
    const balanced = shuffled(this.people).sort((a, b) => b.points - a.points);
    balanced.forEach((p, i) => {
      p.ready = p.bot;
      p.team = this.current.teams ? [0, 1, 1, 0][i % 4] : null;
    });
  }

  countdown() {
    if (this.present.length !== this.people.length) throw new GameError('Neko nedostaje. Sačekaj vezu ili se vrati u lobi.');
    this.setPhase('countdown');
    this.left = 2.7;
  }

  toLobby() {
    this.setPhase('lobby');
    this.order = [];
    this.index = 0;
    this.round = null;
    this.people = this.present;
    for (const p of this.people) {
      p.points = p.delta = 0;
      p.team = null;
      p.ready = p.bot;
    }
  }

  finish() {
    const values = this.round.actors.map(a => a.raw);
    this.people.forEach((person, i) => {
      const better = values.filter(score => score > values[i]).length;
      person.delta = values[i] > 0 ? prizes[better] : 0;
      person.points += person.delta;
    });
    this.lastGame = this.current.id;
    this.setPhase('scores');
  }

  command(who, msg) {
    const id = who.playerId ?? who.id;
    const controller = who === this.tv || who.id === this.leader;
    if (msg.rev !== this.rev) return false;
    if (this.phase === 'play' && (msg.type === 'move' || msg.type === 'act')) {
      if (!this.pause && id) {
        if (msg.type === 'move') this.round.move(id, msg.x, msg.y);
        else if (msg.turn === this.round.turn) this.round.action(id, msg.value);
      }
      return false;
    }
    if (msg.type === 'ready' && this.phase === 'brief' && who.id) {
      who.ready = true;
      if (this.tv.online && this.people.every(p => p.ready && p.online)) this.countdown();
      return true;
    }
    if (!controller) throw new GameError('Ovom opcijom upravlja domaćin.');
    if (msg.type === 'retry' && this.practice && (this.playing || this.phase === 'scores')) {
      for (const p of this.people) {
        if (this.phase === 'scores') p.points -= p.delta;
        p.delta = 0;
      }
      this.brief();
    } else if (msg.type === 'skip' && this.practice && this.index + 1 < this.order.length &&
               (this.playing || this.phase === 'brief')) {
      this.index++;
      this.brief();
    } else if (msg.type === 'lobby' && !this.practice) {
      this.toLobby();
    } else if (msg.type === 'pause' && this.playing) {
      if (this.pause && (!this.tv.online || this.present.length !== this.people.length)) {
        throw new GameError('Sačekaj da se svi povežu ili se vrati u lobi.');
      }
      this.pause = this.pause ? '' : 'Pauza';
      this.round?.clearInput();
      this.rev++;
    } else if (this.phase === 'lobby') {
      switch (msg.type) {
        case 'bot':
          this.addBot();
          break;
        case 'remove': {
          const seat = this.people.find(p => p.id === msg.id);
          if (!seat || (!seat.bot && seat.online)) throw new GameError('Možeš ukloniti bota ili igrača bez veze.');
          this.people = this.people.filter(p => p !== seat);
          break;
        }
        case 'length':
          if (!LENGTHS.includes(msg.length) && msg.length !== games.length) throw new GameError('Nepoznata dužina partije.');
          this.length = msg.length;
          break;
        case 'select':
          if (!games.some(g => g.id === msg.game)) throw new GameError('Nepoznata igra.');
          if (msg.on) this.selected = [...new Set([...this.selected, msg.game])];
          else if (this.selected.length > 1) this.selected = this.selected.filter(x => x !== msg.game);
          else throw new GameError('Ostavi bar jednu igru.');
          break;
        case 'all':
          this.selected = games.map(g => g.id);
          break;
        case 'only':
          if (!games.some(g => g.id === msg.game)) throw new GameError('Nepoznata igra.');
          this.selected = [msg.game];
          break;
        case 'start':
          if (!this.tv.online) throw new GameError('Sačekaj glavni ekran.');
          this.start();
          break;
        default: throw new GameError('Ta opcija nije dostupna u lobiju.');
      }
    } else if (msg.type === 'begin' && this.phase === 'brief' && this.tv.online) {
      this.countdown();
    } else if (msg.type === 'next' && this.phase === 'scores') {
      if (this.index + 1 === this.order.length) this.setPhase('final');
      else {
        this.index++;
        this.brief();
      }
    } else if (msg.type === 'again' && this.phase === 'final') {
      this.start();
    } else return false;
    return true;
  }

  tick(dt) {
    if (!this.playing || this.pause || !this.tv.online) return;
    if (this.phase === 'countdown') {
      this.left -= dt;
      if (this.left <= 0) {
        this.round = new Round(this.current, this.people, this.deck);
        this.setPhase('play');
      }
    } else {
      this.round.tick(dt);
      if (this.round.done) this.finish();
    }
  }

  state(who) {
    return {
      type: 'state', code: this.code, tv: who === this.tv, practice: this.practice,
      me: who.playerId ?? who.id, leader: this.leader, tvOnline: this.tv.online,
      phase: this.phase, rev: this.rev, pause: this.pause,
      selected: this.selected, length: this.length,
      game: this.current?.id, round: this.index + 1, total: this.order.length,
      people: this.people.map(({ id, name, skin, points, team, delta, bot, online, ready }) => ({
        id, name, skin, points, team, delta, bot, online, ready,
        raw: this.round?.actors.find(p => p.id === id)?.raw ?? 0
      }))
    };
  }
}
