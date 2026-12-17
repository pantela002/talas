import { ARROWS, CHESTS, COLORS, CREWS, HEIGHT, SHAPES, SHAPE_NAMES, WIDTH, clamp, gameById } from './catalog.js';
import { avatar, esc, icon, shapes } from './art.js';
import { arenaLabel, waterScene } from './water.js';
import { arcadePanel, drawArcade, pairButtons } from './arcade.js';

const tones = [294, 370, 440, 587];
const $ = (selector, parent = document) => parent.querySelector(selector);
const ocean = `<div class="canvas-wrap"><canvas id="water" width="${WIDTH}" height="${HEIGHT}"></canvas></div>`;

export const stick = `<div class="joystick" aria-label="Džojstik">
    <div class="base"><div class="knob"></div></div>
  </div>`;

export function bindStick(el, fixed, callback, signal) {
  const base = $('.base', el);
  const knob = $('.knob', el);
  let active, cx, cy, radius;
  function reset() {
    active = undefined;
    base.style.left = base.style.top = '';
    knob.style.transform = '';
    el.classList.remove('moving');
    callback(0, 0);
  }
  function update(e) {
    if (active !== e.pointerId) return;
    const x = (e.clientX - cx) / radius;
    const y = (e.clientY - cy) / radius;
    const d = Math.hypot(x, y);
    const move = Math.max(0, Math.min(1, d) - 0.12) / 0.88;
    const ratio = d > 0 ? move / d : 0;
    knob.style.transform = `translate(${x * ratio * radius}px,${y * ratio * radius}px)`;
    callback(x * ratio, y * ratio);
  }
  el.addEventListener('pointerdown', e => {
    if (active !== undefined || e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    active = e.pointerId;
    const box = el.getBoundingClientRect();
    // The absolutely positioned stick starts inside the pad border, not at its outer edge.
    const left = box.left + el.clientLeft;
    const top = box.top + el.clientTop;
    const half = base.getBoundingClientRect().width / 2;
    radius = Math.max(1, half * 0.56);
    cx = fixed ? left + el.clientWidth / 2 : clamp(e.clientX, left + half, left + el.clientWidth - half);
    cy = fixed ? top + el.clientHeight / 2 : clamp(e.clientY, top + half, top + el.clientHeight - half);
    base.style.left = `${cx - left}px`;
    base.style.top = `${cy - top}px`;
    el.classList.add('moving');
    update(e);
  }, { signal });
  el.addEventListener('pointermove', update, { signal });
  for (const key of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    el.addEventListener(key, e => { if (active === e.pointerId) reset(); }, { signal });
  }
  return reset;
}

function scoreStrip(s) {
  return `<div class="race-scores" style="--count:${s.people.length}">${s.people.map(p => `
    <div class="race-cell" style="--color:${COLORS[p.skin]}">
      ${avatar(p.skin)}<span>${esc(p.name)}</span><strong id="raw-${p.id}">0</strong>
    </div>`).join('')}</div>`;
}

function buttons(s, f) {
  const { clue: b } = f;
  const symbolic = ['echo', 'crew', 'voyage'].includes(s.game);
  const list = b.options ?? (symbolic ? SHAPES : s.game === 'flip' ? ARROWS : CHESTS);
  return `<div class="answers a-${s.game}">${list.map((label, i) => {
    const content = symbolic ? icon(label, 44)
      : s.game === 'split' ? `${icon('treasure', 36)} ${label}${b.votes ? `<small>${icon('people', 16)} ${b.votes[i]}</small>` : ''}`
      : s.game === 'flip' ? label : `<b>${'ABCD'[i]}</b><span>${esc(label)}</span>`;
    const title = symbolic ? SHAPE_NAMES[i] : label;
    const correct = f.phase === 'show' && b.correct === i;
    return `<button class="answer${correct ? ' correct' : ''}" style="--tile:${shapes[i]}" data-value="${i}"
      aria-label="${esc(title)}" ${s.me && f.phase === 'go' ? '' : 'disabled'}>${content}${correct ? icon('check') : ''}</button>`;
  }).join('')}</div>`;
}

const pens = ['#182454', '#ec5258', '#038764', '#305ae0'];

function drawInk(canvas, strokes) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 400, 240);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const path of strokes) {
    ctx.strokeStyle = pens[path[0]];
    ctx.beginPath();
    ctx.moveTo(path[1], path[2]);
    for (let i = 1; i < path.length; i += 2) ctx.lineTo(path[i], path[i + 1]);
    ctx.stroke();
  }
}

function sketch(s, f) {
  const artist = s.people.find(person => person.id === f.clue.artist);
  const show = f.phase === 'show';
  const typed = s.game === 'doodle';
  const title = show ? `Reč: ${typed ? f.clue.correct : f.clue.options[f.clue.correct]}` :
    f.word ? `Nacrtaj: ${f.word}` : `${artist.name} crta`;
  const guess = `<div class="guess">
      <b id="hint-letters"></b>
      ${s.me ? `<form class="sketch-answer">
        <input type="text" required maxlength="20" autocomplete="off" spellcheck="false" enterkeyhint="send" aria-label="Pogodi reč" placeholder="Upiši reč">
        <button class="btn sun compact" type="submit">Pogodi ${icon('right', 18)}</button>
      </form>` : ''}
    </div>`;
  return `<div class="art-title">${esc(title)}</div>
    <div class="art-space"><canvas id="sketchpad" width="400" height="240" aria-label="Papir za crtanje"></canvas></div>
    ${show ? '' : f.word ?
      `<div class="art-tools">${pens.map((color,i) => `<button data-pen="${i}" aria-pressed="${i === 0}" aria-label="${['Plava', 'Crvena', 'Zelena', 'Svetloplava'][i]}" style="--pen:${color}"></button>`).join('')}
      <button data-ink="undo" aria-label="Poništi potez">${icon('back')}</button>
      <button data-ink="clear" aria-label="Obriši sve">${icon('again')}</button></div>` : typed ? guess : buttons(s, f)}`;
}

function tourist(s, f) {
  const b = f.clue;
  const reveal = f.phase === 'show';
  if (b.writing) {
    if (!s.me) return `${icon('map', 70)}<h2 class="prompt">Pogledajte svoje telefone</h2><div class="topic">Napišite po jednu asocijaciju.</div>`;
    return `<div class="topic">Tvoje tajno mesto</div><h2 class="prompt">${esc(f.word)}</h2>
      <form class="association">
        <label>Asocijacija · jedna reč<input type="text" placeholder="Ne otkrivaj naziv mesta" required maxlength="20" autocomplete="off" spellcheck="false"></label>
        <button class="btn sun compact" type="submit">Pošalji ${icon('right', 18)}</button>
      </form>`;
  }
  const heading = reveal ? `Turista: ${s.people.find(p => p.id === b.tourist).name}` : 'Ko ima drugo mesto?';
  return `<h2 class="prompt">${esc(heading)}</h2>
    ${s.me && !reveal ? `<div class="topic">Tvoje mesto: ${esc(f.word)}</div>` : ''}
    <div class="voters">${s.people.map((p, i) =>
      `<button data-vote="${p.id}" style="--color:${COLORS[p.skin]}" class="${p.id === b.tourist ? 'found' : ''}" ${!s.me || s.me === p.id || reveal ? 'disabled' : ''}>
        <small>${esc(p.name)}${s.me === p.id ? ' · ti' : ''}</small>
        <b>${esc(b.hints[i])}</b>${reveal ? `<small>${esc(b.places[i])}</small>` : ''}
      </button>`).join('')}</div>`;
}

function crew(s, f) {
  const jobs = f.clue.jobs;
  const mySlot = s.people.findIndex(p => p.id === s.me);
  if (mySlot >= 0) {
    if (!s.practice && f.phase === 'go') return `<div class="order-sign">Pronađi svoj znak na TV-u</div>${buttons(s, f)}`;
    const job = jobs[mySlot];
    return `<div class="order-sign" style="--tile:${shapes[job]}">${icon(SHAPES[job], 46)}
      ${f.phase === 'show' ? `${f.actors[mySlot].answer === job ? 'Tačno' : 'Promašaj'} · ` : ''}${SHAPE_NAMES[job]}</div>
      ${buttons(s, f)}`;
  }
  return `<h2 class="prompt">Pronađi svoj znak</h2><div class="jobs">
    ${CREWS.map((team, n) => `<div><strong style="color:${COLORS[n]}">${team}</strong>
    ${s.people.map((p,i) => p.team === n ? `<div style="--tile:${shapes[jobs[i]]}">${icon(SHAPES[jobs[i]],42)} <b>${esc(p.name)}</b>
      ${f.phase === 'show' ? icon(f.actors[i].answer === jobs[i] ? 'check' : 'close') : ''}</div>` : '').join('')}</div>`).join('')}
    </div>`;
}

const jobs = {
  helm: { title: 'Kormilo', hint: 'Pomeri oznaku do žutog polja', pad: 'pair' },
  sail: { title: 'Jedro', hint: 'Drži pa pusti u žutom polju', pad: 'hold', action: 'Drži za vetar' },
  sonar: { title: 'Sonar', hint: 'Dodirni kada oznaka uđe u žuto', pad: 'tap', action: 'Odjek' },
  radio: { title: 'Radio', hint: 'Ponovi niz sleva nadesno', pad: 'choice' }
};

function instrument(p, b) {
  if (p.job === 'radio') return `<div class="radio-code" data-station="${p.id}">${b.code.map(i =>
    `<span style="color:${shapes[i]}">${icon(SHAPES[i], 38)}</span>`).join('')}</div>`;
  const width = p.job === 'helm' ? 4 : b.band;
  return `<div class="dial" data-station="${p.id}">
    <span style="left:${b.targets[p.job] - width}%;width:${2 * width}%"></span><i></i></div>`;
}

function voyage(s, f) {
  const show = f.phase === 'show';
  if (!s.me) return `<div class="bridge">${CREWS.map((team, n) =>
    `<section><h2 style="color:${COLORS[n]}">${team}</h2>${s.people.map((person, i) => {
      if (person.team !== n) return '';
      const p = f.actors[i];
      const result = show ? icon(p.answer ? 'check' : 'close') : '';
      return `<div><b>${esc(person.name)} · ${jobs[p.job].title} ${result}</b>${instrument(p, f.clue)}</div>`;
    }).join('')}</section>`).join('')}</div>`;
  const p = f.actors.find(a => a.id === s.me);
  const job = jobs[p.job];
  const controls = job.pad === 'choice' ? buttons(s, f) : job.pad === 'pair' ? pairButtons() :
    `<button class="btn action" data-press>${job.action}</button>`;
  return `<div class="topic">${CREWS[s.people.find(person => person.id === s.me).team]} · ${job.title}</div>
    <h2 class="prompt">${show ? p.answer ? 'Uspelo je!' : 'Promašaj' : job.hint}</h2>
    ${instrument(p, f.clue)}${show ? '' : controls}`;
}

function updateStations(root, actors) {
  for (const p of actors) {
    const el = $(`[data-station="${p.id}"]`, root);
    if (!el) continue;
    if (p.job === 'radio') {
      [...el.children].forEach((symbol, i) => symbol.classList.toggle('sent', i < p.step));
    } else $('i', el).style.left = `${p.fill}%`;
  }
}

function challenge(s, f) {
  const game = gameById[s.game];
  if (game.arcade) return arcadePanel(s, f);
  const b = f.clue;
  const result = f.phase === 'show';
  const listen = f.phase === 'listen';
  const show = text => `<h2 class="prompt">${text}</h2>`;
  switch (s.game) {
    case 'voyage': return voyage(s, f);
    case 'doodle':
    case 'sketch': return sketch(s, f);
    case 'odd': return tourist(s, f);
    case 'crew': return crew(s, f);
    case 'quiz':
      return `<div class="topic">${esc(b.topic)}</div>${show(esc(b.title))}${buttons(s, f)}`;
    case 'echo':
      return `${show(listen ? 'Zapamti niz' : result ? 'Kraj niza!' : `Ponovi ${b.size} znaka`)}
        ${buttons(s, f)}<div class="steps">${Array.from({ length: b.size }, () => '<i></i>').join('')}</div>`;
    case 'flip':
      return `<div class="flip-sign">${icon(b.opposite ? 'moon' : 'sun', 45)}
        <b>${b.opposite ? 'Suprotno!' : 'Isti smer!'}</b><span>${ARROWS[b.arrow]}</span></div>${buttons(s, f)}`;
    case 'split':
      return `${show(result ? 'Podela plena' : 'Koji sanduk biraš?')}${buttons(s, f)}`;
    case 'letters':
      return `<div class="topic">${esc(b.topic)}</div>${result ? show(esc(b.correct)) :
        `${s.me ? '<div id="spelling" class="spelling"></div>' : show('Koja je reč?')}
        <div class="letter-row">${b.tiles.map((letter, i) => `<button data-letter="${i}" ${s.me ? '' : 'disabled'}>${esc(letter)}</button>`).join('')}</div>
        ${s.me ? `<div class="spelling-tools"><button data-undo>${icon('back', 18)} Obriši</button><button data-clear>${icon('again', 18)} Ponovo</button></div>` : ''}`}`;
    case 'count':
    case 'estimate': {
      if (listen) return s.tv ? ocean : `${icon('fish', 68)}${show('Gledaj jato na TV-u!')}`;
      const estimating = s.game === 'estimate';
      const initial = estimating ? 50 : 15;
      if (result) return show(`${estimating ? 'Tačan odgovor' : 'Broj riba'}: ${b.correct}`);
      return `${show(estimating ? esc(b.title) : 'Koliko riba je prošlo?')}${s.me ?
        `<div class="number-picker"><div><button data-step="-1">−</button><output id="number">${initial}</output><button data-step="1">+</button></div>
          <input type="range" min="0" max="${estimating ? 100 : 32}" value="${initial}" aria-label="Procena">
          <button class="btn sun" data-guess>Potvrdi ${icon('check')}</button></div>` : icon(game.icon, 76)}`;
    }
    case 'pulse':
      return `<div class="pulse-track"><div id="beat"></div></div>${s.me ? `<button class="btn action" data-press>${game.action}</button>` : show('Pogodi sredinu!')}`;
    case 'pour': {
      const players = s.tv ? s.people : s.people.filter(p => p.id === s.me);
      return `<div class="glasses">${players.map(p => `<div class="glass-wrap" style="--color:${COLORS[p.skin]}">
          <div class="glass"><div id="fill-${p.id}"></div><i style="bottom:${b.goal}%"></i></div>
          <b>${esc(p.name)}</b></div>`).join('')}</div>${s.me && !result ? `<button class="btn action" data-press>${game.action}</button>` : ''}`;
    }
  }
}

function waterControls(s, prefs) {
  const game = gameById[s.game];
  return `<div class="swim${s.tv ? ' on-tv' : ''}">
    <div class="signal" id="signal"></div>
    ${s.tv ? ocean : ''}
    ${s.me ? `<div class="pad${prefs.right ? ' swapped' : ''}" style="--stick:${prefs.large ? 210 : 156}px">
      ${stick}<button class="btn action" data-press>${game.action}</button>
    </div>` : ''}
    ${s.practice ? '<div class="keyboard-hint">Strelice ili WASD za kretanje · Razmak za akciju</div>' : ''}
  </div>`;
}

export class Stage {
  constructor(root, state, prefs, send, play) {
    this.root = root;
    this.s = state;
    this.game = gameById[state.game];
    this.send = send;
    this.play = play;
    this.abort = new AbortController();
    this.heldKeys = new Set();
    const signal = this.abort.signal;
    const swim = this.game.pad === 'stick';
    root.innerHTML = `<div class="timebar"><i></i></div>
      <div class="stage-content ${swim ? 'is-swim' : ''}">${swim ? waterControls(state, prefs) : '<div id="task" class="task"></div>'}</div>
      ${state.me ? '<div id="feedback" role="status"></div>' : ''}
      ${state.tv ? scoreStrip(state) : ''}`;
    if (swim && state.tv) this.water = waterScene($('#water'), state);
    if (state.me) {
      if (swim) {
        this.resetStick = bindStick($('.joystick', root), prefs.fixed, (x, y) => this.steer(x, y), signal);
        this.pump = setInterval(() => this.sendMove(), 33);
      }
      root.addEventListener('click', e => this.choose(e), { signal });
      root.addEventListener('submit', e => {
        if (!e.target.matches('.association, .sketch-answer')) return;
        e.preventDefault();
        const input = $('input', e.target);
        const value = input.value.trim();
        const guessing = e.target.matches('.sketch-answer');
        if (!/^\p{L}{1,20}$/u.test(value) || !guessing && value.toLowerCase() === this.frame.word.toLowerCase()) {
          input.setCustomValidity(guessing ? 'Upiši jednu reč.' : 'Upiši jednu reč različitu od naziva mesta.');
          input.reportValidity();
          return;
        }
        if (guessing) {
          input.value = '';
          input.focus();
        } else input.blur();
        this.act(value);
      }, { signal });
      root.addEventListener('input', e => {
        if (e.target.type === 'range') $('#number').value = e.target.value;
        if (e.target.type === 'text') e.target.setCustomValidity('');
      }, { signal });
      if (this.game.pad === 'draw') this.bindPen(signal);
      root.addEventListener('pointerdown', e => {
        const btn = e.target.closest('[data-press]');
        if (!btn || btn.disabled || e.button !== 0 || this.pointer !== undefined) return;
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        this.pointer = e.pointerId;
        this.press(true);
      }, { signal });
      for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        root.addEventListener(name, e => {
          if (this.pointer === e.pointerId) {
            this.pointer = undefined;
            this.press(false);
          }
        }, { signal });
      }
      window.addEventListener('keydown', e => this.key(e, true), { signal });
      window.addEventListener('keyup', e => this.key(e, false), { signal });
      window.addEventListener('blur', () => this.reset(), { signal });
      window.addEventListener('resize', () => this.reset(), { signal });
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); }, { signal });
    }
  }

  destroy() {
    this.abort.abort();
    this.water?.stop();
    clearInterval(this.pump);
  }

  reset() {
    this.heldKeys.clear();
    this.resetStick?.();
    this.penPointer = undefined;
    this.pointer = undefined;
    this.press(false);
  }

  bindPen(signal) {
    const trace = e => {
      if (e.pointerId !== this.penPointer) return;
      const rect = e.target.getBoundingClientRect();
      const x = clamp(Math.round((e.clientX - rect.left) * 400 / rect.width), 0, 400);
      const y = clamp(Math.round((e.clientY - rect.top) * 240 / rect.height), 0, 240);
      if (e.type === 'pointermove' && Math.hypot(x - this.penX, y - this.penY) < 4) return;
      this.penX = x;
      this.penY = y;
      this.act([e.type === 'pointerdown' ? this.pen : -1, x, y]);
    };
    this.root.addEventListener('pointerdown', e => {
      if (e.target.id !== 'sketchpad' || !this.frame.word || this.penPointer !== undefined || e.button !== 0) return;
      e.target.setPointerCapture(e.pointerId);
      this.penPointer = e.pointerId;
      trace(e);
    }, { signal });
    this.root.addEventListener('pointermove', trace, { signal });
    for (const key of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.root.addEventListener(key, e => {
        if (e.pointerId === this.penPointer) this.penPointer = undefined;
      }, { signal });
    }
  }

  steer(x, y) {
    this.x = x;
    this.y = y;
    if (!x && !y || !this.moving) this.sendMove(true);
    this.moving = Boolean(x || y);
  }

  sendMove(force = false) {
    if (!this.frame || this.frame.phase !== 'go' || !force && !this.moving) return;
    const x = Math.round(this.x * 100) / 100;
    const y = Math.round(this.y * 100) / 100;
    const now = performance.now();
    if (!force && this.lastX === x && this.lastY === y && now - this.sentAt < 145) return;
    this.lastX = x;
    this.lastY = y;
    this.sentAt = now;
    this.send({ type: 'move', x, y });
  }

  act(value) {
    if (!this.frame || this.frame.phase !== 'go' || this.mine.locked) return;
    this.send({ type: 'act', turn: this.frame.turn, value });
  }

  press(on) {
    if (!this.frame || this.down === on) return;
    this.down = on;
    const button = $('[data-press]', this.root);
    button?.classList.toggle('down', on);
    if (this.pad === 'hold') this.act(on ? 'down' : 'up');
    if (on && this.pad === 'stick') this.act('use');
    if (on && this.pad === 'tap') this.act('tap');
    if (on) this.play(330, 0.05, 12);
  }

  key(event, down) {
    if (event.repeat || event.altKey || event.metaKey || event.ctrlKey || !this.frame || $('dialog[open]')) return;
    const key = event.code;
    if (this.pad === 'stick' && ['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)) {
      event.preventDefault();
      if (down) this.heldKeys.add(key);
      else this.heldKeys.delete(key);
      const held = (a, b) => Number(this.heldKeys.has(a) || this.heldKeys.has(b));
      this.steer(held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA'), held('ArrowDown', 'KeyS') - held('ArrowUp', 'KeyW'));
    } else if (down && this.pad === 'pair' && ['ArrowLeft', 'ArrowRight'].includes(key)) {
      event.preventDefault();
      this.act(key === 'ArrowLeft' ? 0 : 1);
    } else if (key === 'Space' && $('[data-press]', this.root)) {
      event.preventDefault();
      this.press(down);
    } else if (down && this.pad === 'choice') {
      const arrow = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(key);
      const choice = arrow !== -1 && this.s.game === 'flip' ? arrow : ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(key);
      if (choice >= 0) $(`[data-value="${choice}"]`, this.root)?.click();
    }
  }

  choose(e) {
    const btn = e.target.closest('button');
    if (!btn || this.frame?.phase !== 'go' || this.mine.locked || btn.disabled) return;
    const data = btn.dataset;
    if ('vote' in data) {
      btn.classList.add('picked');
      this.act(Number(data.vote));
    }
    if ('pen' in data) {
      this.pen = Number(data.pen);
      for (const pen of this.root.querySelectorAll('[data-pen]')) pen.setAttribute('aria-pressed', pen === btn);
    }
    if ('ink' in data) this.act(data.ink);
    if ('oar' in data) {
      this.act(Number(data.oar));
      this.play(tones[Number(data.oar)], 0.07, 8);
    }
    if ('value' in data) {
      const index = Number(data.value);
      this.act(index);
      this.play(tones[index], 0.1, 12);
      if (this.s.game === 'echo' || this.mine.job === 'radio') {
        btn.classList.add('flash');
        setTimeout(() => btn.classList.remove('flash'), 145);
      } else {
        btn.classList.add('picked');
        this.choice = index;
        for (const el of this.root.querySelectorAll('.answer')) el.disabled = true;
      }
    }
    if ('step' in data) {
      const slider = $('input[type=range]', this.root);
      slider.value = +slider.value + Number(data.step);
      $('#number').value = slider.value;
    }
    if ('guess' in data) this.act(Number($('#number').value));
    if (this.s.game !== 'letters') return;
    if ('letter' in data) this.letters.push(Number(data.letter));
    if ('undo' in data) this.letters.pop();
    if ('clear' in data) this.letters = [];
    const tiles = this.frame.clue.tiles;
    const answer = this.letters.map(i => tiles[i]).join('');
    this.drawLetters();
    if (answer.length === tiles.length) {
      this.act(answer);
      this.lastAttempt = performance.now();
    }
  }

  drawLetters() {
    const tiles = this.frame.clue.tiles;
    for (const btn of this.root.querySelectorAll('[data-letter]')) {
      btn.disabled = this.letters.includes(Number(btn.dataset.letter));
    }
    $('#spelling').textContent = tiles.map((_, i) => tiles[this.letters[i]] ?? '_').join(' ');
  }

  update(f) {
    this.frame = f;
    const s = this.s;
    const b = f.clue;
    const mine = f.actors.find(p => p.id === s.me);
    this.mine = mine;
    const stamp = `${f.turn}:${f.phase}:${b.writing}`;
    const changed = this.stamp !== stamp;
    if (changed) {
      this.stamp = stamp;
      this.pad = mine?.job ? jobs[mine.job].pad : this.game.pad;
      this.down = false;
      this.pointer = undefined;
      this.penPointer = undefined;
      this.pen = 0;
      this.lastNote = -1;
      this.lastAttempt = 0;
      this.letters = [];
      if (f.phase !== 'show') this.choice = null;
      if (this.game.pad !== 'stick') {
        this.water?.stop();
        this.water = null;
        $('#task').className = `task task-${s.game} is-${f.phase}`;
        $('#task').innerHTML = challenge(s, f);
        if ($('#water')) this.water = waterScene($('#water'), s);
        if ($('#spelling')) this.drawLetters();
        if (this.choice !== null) $(`[data-value="${this.choice}"]`, this.root)?.classList.add('picked');
      }
      if (f.phase === 'show') this.play(mine && !mine.gain ? 165 : 659, 0.16, 22);
      if (f.phase === 'go') this.play(523, 0.1, 10);
    }
    const hiddenTime = s.game === 'depth' && f.phase === 'go';
    const clock = `${f.turns ? `${f.turn}/${f.turns} · ` : ''}${hiddenTime ? '–' : `${Math.ceil(f.left)} s`}`;
    if ($('#clock').textContent !== clock) $('#clock').textContent = clock;
    $('.timebar i', this.root).style.transform = `scaleX(${hiddenTime ? 1 : clamp(f.left / f.span, 0, 1)})`;
    if (this.game.arcade) drawArcade(this.root, s, f, mine);
    if (s.game === 'voyage') updateStations(this.root, f.actors);
    if (this.game.pad === 'draw' && (f.strokes || changed)) {
      this.ink = f.strokes ?? this.ink ?? [];
      drawInk($('#sketchpad'), this.ink);
    }
    if (s.game === 'doodle' && !f.word && f.phase === 'go' && (changed || this.first !== b.first)) {
      this.first = b.first;
      $('#hint-letters').textContent = (b.first ?? '_') + ' _'.repeat(b.size - 1);
    }
    this.water?.update(f);
    for (const a of f.actors) {
      const cell = $(`#raw-${a.id}`);
      if (cell) {
        if (+cell.textContent !== a.raw) cell.textContent = a.raw;
        cell.parentElement.classList.toggle('locked', a.locked);
      }
      if (s.game === 'pour') {
        const glass = $(`#fill-${a.id}`);
        if (glass) glass.style.height = `${a.fill}%`;
      }
    }
    if (s.game === 'echo') {
      if (this.lastNote !== b.note) {
        this.lastNote = b.note;
        for (const btn of this.root.querySelectorAll('.answer')) btn.classList.toggle('lit', Number(btn.dataset.value) === b.note);
        if (b.note >= 0) this.play(tones[b.note], 0.32);
      }
      const steps = f.phase === 'listen' ? Math.ceil((f.span - f.left - 0.3) / 0.76) : mine?.step ?? 0;
      this.root.querySelectorAll('.steps i').forEach((el, i) => el.classList.toggle('done', i < steps));
    }
    if (s.game === 'pulse') {
      $('#beat').style.left = `${b.progress * 100}%`;
      if (b.progress >= 0.49 && (this.beat ?? 0) < 0.49) this.play(470, 0.05);
      this.beat = b.progress;
    }
    if (this.game.pad === 'stick') {
      const me = s.people.find(p => p.id === s.me);
      const label = this.game.arena ? arenaLabel(s, f, mine, me)
        : s.game === 'cove' ? `${icon(SHAPES[b.island])} ${SHAPE_NAMES[b.island]}`
        : s.game === 'post' ? (me ? `${CREWS[me.team]} · ${mine.carrying ? 'Vrati se u luku' : 'Preuzmi paket'}` : 'Paket iz sredine vrati svojoj luci')
        : s.game === 'beam' ? (mine?.lit ? 'Svetlo te vidi!' : 'Ostani u mraku')
        : 'Beli biser +1 · Zlatni +3';
      if (this.label !== label) $('#signal').innerHTML = this.label = label;
      if (mine) {
        const btn = $('[data-press]', this.root);
        const cooling = mine.cooldown > 0;
        btn.textContent = cooling ? `${mine.cooldown.toFixed(1)} s` : this.game.action;
        btn.classList.toggle('cooling', cooling);
      }
    }
    if (mine) {
      const feedback = $('#feedback');
      let msg = `${mine.raw} bisera`;
      if (f.phase === 'listen') msg = s.game === 'count' ? 'Brojanje' : 'Slušaj i gledaj';
      else if (mine.locked) msg = s.game === 'echo' && mine.step < b.size ? 'Kraj niza' : 'Primljeno!';
      else if (this.lastAttempt && this.letters.length === b.tiles?.length && performance.now() - this.lastAttempt > 360) msg = 'Probaj ponovo!';
      if (mine.gain !== undefined) msg = mine.gain ? `+${mine.gain}  ·  Ukupno ${mine.raw}` : 'Bez pogotka';
      if (this.game.pad === 'draw' && f.phase === 'go') {
        if (f.word) msg = f.full ? 'Obriši potez za još prostora' : 'Crtaj bez slova';
        else if (s.game === 'doodle') msg = mine.locked ? 'Pogodak!' : f.attempts ? `Pokušaj ponovo · ${f.attempts}` : 'Može i bez kvačica';
      }
      if (s.game === 'tug' && mine.pull != null) msg = mine.pull ? `Snaga +${mine.pull}` : 'Promašaj · sledeći takt!';
      if (feedback.textContent !== msg) feedback.textContent = msg;
      if (mine.locked && f.phase === 'go') {
        for (const el of this.root.querySelectorAll('button:not(:disabled),input:not(:disabled)')) el.disabled = true;
      }
    }
  }
}
