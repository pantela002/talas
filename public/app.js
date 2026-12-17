import {
  CAPACITY, COLORS, CREWS, LENGTHS, PRACTICE_SIZES, eligible, festival, fold, gameById, games,
  playerRequirement, shuffled, unavailable
} from './catalog.js';
import { avatar, esc, icon, logo } from './art.js';
import { bindStick, Stage, stick } from './stage.js';

const $ = s => document.querySelector(s);
const app = $('#app');
const modal = $('#modal');
const net = $('#net');
const notice = $('#notice');
const invite = new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '';
const internet = location.protocol === 'https:';
const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
const screenRoot = document.documentElement;
const standardFull = Boolean(document.fullscreenEnabled && screenRoot.requestFullscreen && document.exitFullscreen);
const webkitFull = Boolean(document.webkitFullscreenEnabled && screenRoot.webkitRequestFullscreen && document.webkitExitFullscreen);
const canFull = !standalone && (standardFull || webkitFull);
const isFull = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
const controllerManifest = document.createElement('link');
controllerManifest.rel = 'manifest';
controllerManifest.href = '/controller.webmanifest';
let autoFull = Boolean(invite) || navigator.maxTouchPoints > 0;
let entry = location.pathname.startsWith('/test') ? 'test' : location.pathname === '/join' || invite ? 'join' : 'home';
const seatKey = () => entry === 'test' ? 'talas:practice' : 'talas:seat';
const lab = { size: 4, length: 1, list: [], query: '', filter: 'Sve', scroll: 0 };
const byRelease = [...festival, ...games.filter(g => !festival.includes(g))];
const filters = {
  Sve: () => true, Nove: g => festival.includes(g), Džojstik: g => g.pad === 'stick',
  Arkada: g => g.arcade, Timske: g => g.teams, 'Reči i kviz': g => g.pad === 'draw' || ['quiz', 'letters', 'odd', 'signal', 'estimate'].includes(g.id)
};
let socket, state, live, audio, retry, toastTimer, modalEvents, selectedNetwork = 0;
let skin = Math.floor(Math.random() * CAPACITY);
let lastReply, pending = false, lastSecond, connectionTries = 0;
const prefs = { right: false, large: false, fixed: false, vibrate: true, sound: entry !== 'join' };

function message(text) {
  notice.textContent = text;
  notice.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => notice.classList.remove('visible'), 3800);
}

function remember(store, key, value) {
  try {
    if (value) store.setItem(key, JSON.stringify(value));
    else store.removeItem(key);
  } catch (err) {
    console.warn('Čuvanje podataka:', err);
    message('Pregledač ne dozvoljava čuvanje podešavanja ili veze.');
  }
}

function restore(store, key) {
  try {
    return JSON.parse(store.getItem(key));
  } catch (err) {
    console.warn('Čitanje podataka:', err);
    message('Ne mogu da učitam prethodna podešavanja.');
    return null;
  }
}

Object.assign(prefs, restore(localStorage, 'talas:controls'));
let ticket = restore(sessionStorage, seatKey());
if (ticket && (invite && ticket.code !== invite || entry === 'join' && ticket.tv)) ticket = null;
const captain = () => state && (state.tv || state.leader === state.me);
const me = () => state.people.find(p => p.id === state.me);
const leader = () => state.people.find(p => p.id === state.leader);
const online = () => state.people.filter(p => p.online);

function unlock() {
  if (!prefs.sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume().catch(err => console.warn('Zvuk:', err));
}

function buzz(duration) {
  if (prefs.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(duration);
}

function tone(frequency, seconds = 0.09, vibrate = 0) {
  if (vibrate && state?.me && !state.tv) buzz(vibrate);
  if (!prefs.sound || !audio || audio.state !== 'running') return;
  const osc = audio.createOscillator();
  const level = audio.createGain();
  const start = audio.currentTime;
  osc.type = 'sine';
  osc.frequency.value = frequency;
  level.gain.setValueAtTime(0.0001, start);
  level.gain.exponentialRampToValueAtTime(0.085, start + 0.008);
  level.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(level).connect(audio.destination);
  osc.start();
  osc.stop(start + seconds + 0.02);
}

function send(action) {
  if (socket.readyState !== WebSocket.OPEN) {
    if (action.type !== 'move') message('Sačekaj vezu sa igrom.');
    return;
  }
  if (action.type === 'move' && (action.x || action.y) && socket.bufferedAmount > 4096) return;
  socket.send(JSON.stringify({ ...action, rev: state?.rev }));
}

function forget(reason) {
  ticket = state = null;
  remember(sessionStorage, seatKey(), null);
  modal.close();
  selectedNetwork = 0;
  render();
  if (reason) message(reason);
}

function connect() {
  clearTimeout(retry);
  socket = new WebSocket(`${internet ? 'wss' : 'ws'}://${location.host}/live`);
  socket.onopen = () => {
    connectionTries = 0;
    lastReply = Date.now();
    if (ticket) send({ type: 'resume', ...ticket });
    else net.hidden = true;
  };
  socket.onclose = () => {
    live?.reset();
    pending = false;
    net.textContent = 'Veza je prekinuta. Povezujem ponovo…';
    net.hidden = false;
    retry = setTimeout(connect, Math.min(4500, 500 * 2 ** connectionTries++));
  };
  socket.onmessage = ({ data }) => {
    lastReply = Date.now();
    const msg = JSON.parse(data);
    if (msg.type === 'pong') {
      const delay = Math.max(0, Math.round(performance.now() - msg.time));
      if ($('#ping')) {
        $('#ping').textContent = `${delay} ms`;
        $('#ping').classList.toggle('lag', delay > 180);
      }
      return;
    }
    if (msg.type === 'frame') {
      if (msg.rev !== state?.rev || state.pause) return;
      if (state.phase === 'countdown') {
        const second = Math.max(1, Math.ceil(msg.left / 0.9));
        if (lastSecond !== second) {
          lastSecond = second;
          $('#countdown').textContent = second;
          tone(220 + (3 - second) * 90, 0.15, 22);
        }
      } else live?.update(msg);
      return;
    }
    pending = false;
    net.hidden = true;
    if (msg.type === 'ticket') {
      ticket = { token: msg.token, code: msg.code, tv: msg.tv };
      remember(sessionStorage, seatKey(), ticket);
    } else if (msg.type === 'left') {
      forget(msg.reason);
    } else if (msg.type === 'error') {
      if (msg.reset) forget('');
      if ($('#join-error')) $('#join-error').textContent = msg.message;
      else message(msg.message);
    } else if (msg.type === 'state') {
      const changed = state?.rev !== msg.rev || state?.code !== msg.code;
      if (changed) modal.close();
      state = msg;
      if (!changed && live) return;
      render();
      if (modal.open && modal.dataset.kind === 'games') openGames();
      if (changed && ['scores', 'final'].includes(state.phase)) {
        [392, 494, 587, 784].forEach((hz, i) => setTimeout(() => tone(hz, 0.26), 130 * i));
      }
    }
  };
}

setInterval(() => {
  if (socket.readyState !== WebSocket.OPEN) return;
  if (Date.now() - lastReply > 11000) socket.close();
  else send({ type: 'ping', time: performance.now() });
}, 3500);

function btn(cmd, label, image, style = 'sun', attrs = '') {
  return `<button type="button" class="btn ${style}" data-do="${cmd}" ${attrs}>
    ${image ? icon(image) : ''}<span>${label}</span></button>`;
}

function tool(cmd, label, image) {
  return `<button type="button" class="tool" title="${label}" aria-label="${label}" data-do="${cmd}">${icon(image)}</button>`;
}

function sound() {
  return tool('sound', prefs.sound ? 'Isključi zvuk' : 'Uključi zvuk', prefs.sound ? 'sound' : 'mute');
}

function fullscreenTool() {
  if (!canFull) {
    return !standalone && entry === 'join' ? tool('full-help', 'Kako do celog ekrana?', 'max') : '';
  }
  return isFull() ? tool('full', 'Izađi iz celog ekrana', 'min') : tool('full', 'Ceo ekran', 'max');
}

function syncFullscreen() {
  const button = app.querySelector('[data-do="full"]');
  if (button) button.outerHTML = fullscreenTool();
}

function fullscreenError(error) {
  console.warn('Ceo ekran:', error);
  message('Pregledač nije dozvolio promenu prikaza. Možeš da nastaviš igru.');
}

function fullscreenHelp() {
  const steps = 'standalone' in navigator
    ? 'U Safariju izaberi „Podeli“ → „Dodaj na početni ekran“. Ako vidiš „Otvori kao veb-aplikaciju“, ostavi tu opciju uključenu.'
    : 'Otvori link u pregledaču telefona. U meniju izaberi „Instaliraj aplikaciju“ ili „Dodaj na početni ekran“ ako je dostupno.';
  dialog('full-help', 'Ceo ekran', `<p>Ovaj pregledač ne podržava ceo ekran u tabu.</p>
    <p>${steps}</p><p>Pre sledeće partije otvori Talas preko ikonice i unesi kod sa TV-a.</p>
    ${btn('close', 'Razumem', 'check')}`);
}

async function toggleFullscreen() {
  autoFull = false;
  try {
    if (isFull()) {
      if (standardFull) await document.exitFullscreen();
      else await document.webkitExitFullscreen();
    } else if (standardFull) {
      await screenRoot.requestFullscreen({ navigationUI: 'hide' });
    } else {
      await screenRoot.webkitRequestFullscreen();
    }
  } catch (error) {
    fullscreenError(error);
  }
}

function controllerFullscreen() {
  if (!autoFull || !canFull || isFull()) return;
  if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
  // Fullscreen requires the user's tap, not a later WebSocket response.
  toggleFullscreen();
}

document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('webkitfullscreenchange', syncFullscreen);
document.addEventListener('webkitfullscreenerror', fullscreenError);

function top(left, extras = '') {
  return `<header class="topbar">${left}<nav class="tools">
    ${extras}${sound()}${fullscreenTool()}
    ${state ? tool('exit', 'Izađi', 'exit') : ''}</nav></header>`;
}

const brand = () => `<div class="brand">${logo}</div>`;

function home() {
  return `<div class="home screen">
    ${top(`<button data-do="lab" class="catalog">${icon('grid', 20)} Test igara <small>${games.length}</small></button>`,
      `<button class="help" data-do="help" aria-label="Kako se igra?">${icon('help', 22)}<span>Kako se igra?</span></button>`)}
    <main class="hero">
      <div class="hero-copy">
        <div class="hero-title">
          <div class="overline">${icon('people', 20)} 2–8 igrača <i></i> ${icon('gamepad', 22)} ${gameCount(games.length)}</div>
          <h1 class="wordmark">TALAS<span>!</span></h1>
        </div>
        <p class="slogan">Jedan ekran. Telefoni su džojstici.</p>
        <div class="entry-actions">
          ${btn('create', 'Napravi sobu', 'tv', 'sun biggest')}
          ${btn('join', 'Pridruži se', 'phone', 'cream biggest')}
          <button class="practice" data-do="practice">${icon('play', 18)} Probaj protiv botova</button>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true"><img src="/tide.svg" alt=""></div>
    </main>
  </div>`;
}

function joinForm() {
  return `<div class="screen entry">
    ${top(btn('home', 'Nazad', 'back', 'quiet compact'), tool('prefs', 'Džojstik', 'settings'))}
    <main class="join-panel">
      <div class="brand">${logo}</div>
      <form id="join-form" class="paper">
        <h1>Uskoči u igru!</h1>
        <label>Kod sobe<input autocomplete="off" autocapitalize="characters" id="code" name="code" value="${esc(invite.slice(0, 4))}" placeholder="ABCD" required maxlength="4" minlength="4" pattern="[a-zA-Z]{4}"></label>
        <label>Tvoje ime<input id="name" name="name" autocomplete="nickname" placeholder="Nadimak" maxlength="12" required></label>
        <p role="alert" id="join-error"></p>
        <button class="btn sun" type="submit">Uđi u sobu ${icon('right')}</button>
        <div class="skin-pick">
          ${tool('prevSkin', 'Prethodni lik', 'back')}
          <div id="chosen">${avatar(skin)}</div>
          ${tool('nextSkin', 'Sledeći lik', 'right')}
        </div>
      </form>
      <p class="hint">${internet ? 'Unesi kod sa glavnog ekrana ili skeniraj QR kod.' : 'Poveži se na isti Wi-Fi kao glavni ekran.'}</p>
      ${!standalone && !canFull ? `<button class="btn plain compact" data-do="full-help">${icon('max')} Kako do celog ekrana?</button>` : ''}
    </main>
  </div>`;
}

function seat(person) {
  if (!person) return `<div class="seat empty">${icon('add', 22)}<small>Slobodno</small></div>`;
  const removable = captain() && (person.bot || !person.online);
  const status = !person.online ? 'Bez veze' : person.bot ? 'Bot' : state.leader === person.id ? 'Kapiten' : person.id === state.me ? 'Ti' : 'Tu je!';
  return `<div class="seat${person.online ? '' : ' away'}" style="--color:${COLORS[person.skin]}">
    ${avatar(person.skin)}<div><b>${esc(person.name)}</b><small>${status}</small></div>
    ${removable ? `<button data-do="remove" data-id="${person.id}" aria-label="Ukloni ${esc(person.name)}">${icon('close', 19)}</button>` : ''}
  </div>`;
}

function gameCount(n) {
  const suffix = [11, 12, 13, 14].includes(n % 100) ? 'igara' : n % 10 === 1 ? 'igra' : [2, 3, 4].includes(n % 10) ? 'igre' : 'igara';
  return `${n} ${suffix}`;
}

function numbers(options, value, cmd) {
  return `<div class="segments">${options.map(n =>
    `<button data-do="${cmd}" data-length="${n}" aria-pressed="${value === n}">${n}</button>`
  ).join('')}</div>`;
}

function settings() {
  const liveSeats = online();
  const pool = state.selected.filter(id => eligible(gameById[id], liveSeats.length));
  const canStart = pool.length && liveSeats.some(p => !p.bot);
  const hint = !liveSeats.some(p => !p.bot) ? 'Čekamo prvi telefon…' :
    liveSeats.length < 2 ? 'Pozovi još nekog ili dodaj bota.' :
    !pool.length ? unavailable(state.selected) :
    pool.length < state.length ? `Dostupno: ${gameCount(pool.length)}. Ne ponavljamo igre.` :
    'Bez ponavljanja igara u partiji.';
  const amount = Math.min(state.length, pool.length);
  return `<div class="match-config">
    <div class="config-row">
      <div class="length-choice"><b>Broj igara</b>${numbers(LENGTHS, state.length, 'length')}</div>
      ${btn('games', `Igre ${state.selected.length}/${games.length}`, 'grid', 'quiet compact')}
    </div>
    ${btn('start', amount ? `Počni · ${gameCount(amount)}` : 'Počni', 'play', 'sun big', canStart ? '' : 'disabled')}
    <small>${hint}</small>
  </div>`;
}

function invitePanel() {
  const { links, code } = state;
  selectedNetwork = Math.min(selectedNetwork, links.length - 1);
  const url = new URL(links[selectedNetwork].invite);
  const hint = url.protocol === 'https:' ? 'Podeli pozivnicu sa ekipom.' :
    url.hostname === '127.0.0.1' ? 'Dostupno samo na ovom računaru.' : 'Telefoni i TV na istom Wi-Fi-ju.';
  return `<div class="invitation paper">
    <div class="eyeline">Skeniraj telefonom</div>
    <img class="qr" src="/invite/${code}/${selectedNetwork}" alt="QR kod za ulazak u sobu ${code}">
    <div class="room-code" aria-label="Kod sobe ${code}">${code}</div>
    <button class="copy" data-do="copy" aria-label="Kopiraj pozivnicu"><span>${esc(url.host)}</span> ${icon('link', 18)}</button>
    ${links.length > 1 ? `<select aria-label="Mreža" id="network">${links.map((l,i) => `<option value="${i}" ${i === selectedNetwork ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}</select>` : ''}
    <small>${hint}</small>
  </div>`;
}

function lobby() {
  const tv = state.tv;
  const count = online().length;
  const seats = `<div class="seats">${Array.from({ length: tv ? CAPACITY : state.people.length }, (_, i) => seat(state.people[i])).join('')}</div>`;
  const add = captain() && state.people.length < CAPACITY ? btn('bot', 'Dodaj bota', 'bot', 'quiet compact') : '';
  const main = captain() ? settings() : `<p class="watch-hint">${icon('crown')} ${esc(leader()?.name ?? 'Domaćin')} pokreće igru.</p>`;
  return `<div class="screen lobby ${tv ? 'tv-lobby' : 'pocket'}">
    ${top(tv ? brand() : `<b class="code-chip">Soba ${state.code}</b>`, tv ? tool('help', 'Kako se igra?', 'help') : tool('prefs', 'Kontrole', 'settings'))}
    <main class="lobby-layout">
      ${tv ? invitePanel() : `<div class="self">${avatar(me().skin)}<h1>Zdravo, ${esc(me().name)}!</h1></div>`}
      <div class="lineup">
        <div class="lobby-title"><h1>Ekipa <em>${count}/${CAPACITY}</em></h1>${add}</div>
        ${tv ? seats + main : main + seats}
        ${!tv ? btn('prefs', 'Isprobaj džojstik', 'gamepad', 'quiet compact') : ''}
      </div>
    </main>
  </div>`;
}

function gameStamp(g) {
  return `<div class="stamp" style="--tile:${g.color}">${icon(g.icon, 64)}</div>`;
}

function roundInfo() {
  return `<div class="round-pill">${state.practice ? 'Proba' : 'Igra'} ${state.round} / ${state.total}</div>`;
}

function practiceNav() {
  return `${state.round < state.total ? btn('skip', 'Preskoči', 'right', 'quiet compact') : ''}
    ${btn('leave', entry === 'test' ? 'Izbor igara' : 'Početak', 'grid', 'quiet compact')}`;
}

function brief() {
  const g = gameById[state.game];
  const team = me()?.team;
  const ready = state.people.filter(p => p.ready).length;
  const teamLabel = team != null ? `<div class="team-chip" style="--tile:${COLORS[team]}">Ekipa ${CREWS[team]}</div>` : '';
  const perTeam = group => `<div class="waiters">${group.map(p => `<div class="waiter${p.ready ? ' ready' : ''}">
    ${avatar(p.skin)}<small>${esc(p.name)}</small>${!p.online ? '!' : p.ready ? icon('check', 16) : ''}</div>`).join('')}</div>`;
  const teams = g.teams ? `<div class="crews">${CREWS.map((name,i) => `<div style="--tile:${COLORS[i]}"><b>${name}</b>${perTeam(state.people.filter(p => p.team === i))}</div>`).join('')}</div>` : perTeam(state.people);
  const isReady = me()?.ready;
  const actions = state.tv ?
    btn('begin', state.practice ? 'Kreni' : `Počni odmah (${ready}/${state.people.length})`, 'play', 'sun big') :
    `${btn('ready', isReady ? 'Spreman za igru!' : 'Spreman sam', 'check', 'sun big', isReady ? 'disabled' : '')}
    ${captain() && isReady ? btn('begin', 'Počni odmah', 'play', 'quiet compact') : ''}`;
  return `<div class="screen brief">
    ${top(roundInfo(), !state.tv ? tool('prefs', 'Kontrole', 'settings') : '')}
    <main class="brief-inner">
      ${gameStamp(g)}<h1>${g.name}</h1>${teamLabel}
      <p>${g.rules}</p>
      ${!state.practice ? teams : `<p class="hint">Ti + ${state.people.length - 1} ${state.people.length === 4 ? 'bota' : 'botova'} · ${g.pad === 'stick' ? 'Strelice / WASD + razmak ili džojstik ispod igre.' : g.pad === 'choice' ? 'Dodir, klik ili tasteri 1–4.' : g.pad === 'pair' ? 'Strelice levo i desno ili dodir.' : g.arcade ? 'Razmak ili dugme na ekranu.' : 'Igraj dodirom ili mišem.'}</p>`}
      <div class="brief-actions">${actions}${state.practice ? practiceNav() : captain() ? btn('confirm-lobby', 'Nazad u lobi', 'back', 'plain compact') : ''}</div>
    </main>
  </div>`;
}

function gameHeader() {
  const self = me();
  const title = gameById[state.game].name;
  return `<header class="live-header">
    <div class="live-id">${state.tv ? roundInfo() : `${avatar(self.skin)}<b>${esc(self.name)}</b>`}<span>${title}</span></div>
    <div class="live-info">
      ${state.tv ? '' : '<span id="ping" title="Odziv veze">Veza OK</span>'}
      <b id="clock"></b>
      ${state.tv ? sound() : fullscreenTool()}
      ${captain() ? tool('pause', 'Pauza', 'pause') : tool('help', 'Pomoć', 'help')}
    </div>
  </header>`;
}

function paused() {
  const missing = state.people.filter(p => !p.online);
  const blocked = !state.tvOnline || missing.length > 0;
  return `<div class="screen paused">
    ${top(roundInfo(), !state.tv ? tool('prefs', 'Kontrole', 'settings') : '')}
    <main class="brief-inner">
      ${gameStamp(gameById[state.game])}<h1>Pauza</h1>
      <p>${!state.tvOnline ? 'Čekamo da se vrati glavni ekran.' : missing.length ? `Čekamo vezu: ${missing.map(p => esc(p.name)).join(', ')}.` : 'Svi su tu. Nastavljamo kada budete spremni.'}</p>
      ${captain() ? btn('pause', 'Nastavi', 'play', 'sun big', blocked ? 'disabled' : '') : '<p>Kapiten nastavlja igru.</p>'}
      ${state.practice ? `<div class="brief-actions">${btn('retry', 'Ponovi igru', 'again', 'quiet compact')}${practiceNav()}</div>` :
        captain() ? btn('confirm-lobby', 'Završi partiju', 'exit', 'quiet compact') : ''}
    </main>
  </div>`;
}

function standings() {
  const final = state.phase === 'final';
  const last = state.round === state.total;
  const order = [...state.people].sort((a, b) => b.points - a.points);
  const winners = order.filter(p => p.points === order[0].points);
  const heading = final ? (winners.length === 1 ? 'Pobednik!' : 'Dele pobedu!') : gameById[state.game].name;
  const rows = order.map(p => `<li class="ranking${p.id === state.me ? ' you' : ''}" style="--color:${COLORS[p.skin]}">
    <span class="rank">${1 + order.findIndex(q => q.points === p.points)}.</span>${avatar(p.skin)}
    <b>${esc(p.name)}${p.online ? '' : ' · bez veze'}</b>
    ${final ? '' : `<span class="raw">${p.raw} ${icon('pearl', 16)}</span><span class="gain">+${p.delta}</span>`}
    <strong>${p.points}</strong></li>`).join('');
  const buttons = final ? `${btn('again', 'Igraj ponovo', 'again', 'sun big')}${btn(state.practice ? 'leave' : 'lobby', state.practice ? entry === 'test' ? 'Izbor igara' : 'Početak' : 'U lobi', 'back', 'quiet compact')}` :
    `${btn('next', last ? 'Pobednik' : 'Sledeća igra', last ? 'trophy' : 'right', 'sun big')}${state.practice ?
      btn('retry', 'Ponovi igru', 'again', 'quiet compact') + btn('leave', entry === 'test' ? 'Izbor igara' : 'Početak', 'grid', 'quiet compact') :
      btn('confirm-lobby', 'Prekini', 'exit', 'plain compact')}`;
  return `<div class="screen results">
    ${top(final ? brand() : roundInfo(), tool('help', 'Bodovanje', 'help'))}
    <main class="result-layout">
      <div class="result-heading">
        ${final ? `<div class="trophy">${icon('trophy', 74)}</div>` : gameStamp(gameById[state.game])}
        <h1>${heading}</h1>
        ${final ? `<div class="winner-label">${winners.map(p => esc(p.name)).join(' · ')}</div>` :
          `<p>Poredak posle ${state.round}. igre</p>`}
      </div>
      <div class="rankings"><div class="list-title"><span>Ekipa</span><span>${final ? 'Ukupno' : 'Biseri · Dobitak · Ukupno'}</span></div>
        <ol>${rows}</ol></div>
      <div class="result-actions">${captain() ? buttons : `<p>Čekamo kapitena…</p>`}</div>
    </main>
  </div>`;
}

function render() {
  const scroll = window.scrollY;
  const phone = state ? !state.tv : entry === 'join';
  if (phone && !controllerManifest.isConnected) document.head.append(controllerManifest);
  if (!phone) controllerManifest.remove();
  const phase = state?.phase ?? entry;
  const same = app.dataset.view === phase;
  app.dataset.view = phase;
  live?.destroy();
  live = null;
  document.body.className = `${state && !state.tv ? 'controller ' : ''}${phase}${state?.practice ? ' demo' : ''}`;
  if (!state) app.innerHTML = entry === 'join' ? joinForm() : entry === 'test' ? testRoom() : home();
  else if (state.pause) app.innerHTML = paused();
  else if (phase === 'lobby') app.innerHTML = lobby();
  else if (phase === 'brief') app.innerHTML = brief();
  else if (phase === 'countdown') {
    lastSecond = null;
    app.innerHTML = `<div class="count"><b id="countdown">3</b><h2>${gameById[state.game].name}</h2></div>`;
  } else if (phase === 'play') {
    app.innerHTML = `<div class="live">${gameHeader()}<main class="stage"></main></div>`;
    live = new Stage($('.stage'), state, prefs, send, tone);
  } else app.innerHTML = standings();
  window.scrollTo(0, phase === 'test' ? lab.scroll : same ? scroll : 0);
}

function dialog(kind, title, body) {
  const scroll = modal.open ? modal.scrollTop : 0;
  modalEvents?.abort();
  modalEvents = new AbortController();
  modal.dataset.kind = kind;
  modal.innerHTML = `<div class="dialog-title"><h2>${title}</h2>${tool('close', 'Zatvori', 'close')}</div>${body}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = scroll;
}

function card(g, chosen, controls) {
  const off = state && !eligible(g, online().length);
  return `<article style="--tile:${g.color}" class="game-card${chosen ? ' chosen' : ''}" data-card="${g.id}">
    <div>${gameStamp(g)}<div><h3>${g.name}</h3><small>${playerRequirement(g)}${off ? ' · Nedostaju igrači' : ''}</small></div></div>
    <p>${g.rules}</p>${controls}</article>`;
}

function openGames() {
  const query = $('#picker-query')?.value ?? '';
  const tiles = byRelease.map(g => {
    const chosen = state.selected.includes(g.id);
    return card(g, chosen, `<footer>
      <button data-do="select" aria-pressed="${chosen}" data-game="${g.id}" ${chosen && state.selected.length === 1 ? 'disabled' : ''}>${chosen ? icon('check', 17) + ' Uključena' : 'Uključi'}</button>
      <button data-do="only" data-game="${g.id}">Samo ova</button></footer>`);
  }).join('');
  dialog('games', `Izbor igara · ${state.selected.length}/${games.length}`,
    `<input type="search" id="picker-query" aria-label="Pretraži igre" placeholder="Pretraži igre…" value="${esc(query)}">
      <div class="game-grid">${tiles}</div><div class="dialog-foot">
      ${btn('all', 'Uključi sve', 'grid', 'quiet compact')}${btn('close', 'Gotovo', 'check', 'sun compact')}</div>`);
  filterPicker(query);
}

function filterPicker(query) {
  for (const tile of modal.querySelectorAll('[data-card]')) {
    tile.hidden = !fold(gameById[tile.dataset.card].name).includes(fold(query));
  }
}

function testCards() {
  const visible = byRelease.filter(g => filters[lab.filter](g) && fold(g.name).includes(fold(lab.query)));
  return visible.map(g => {
    const position = lab.list.indexOf(g.id);
    const selected = position >= 0;
    const start = `<button data-do="try" data-game="${g.id}">${icon('play', 16)} Probaj</button>`;
    const add = `<button data-do="pick" data-game="${g.id}" aria-pressed="${selected}" ${!selected && lab.list.length >= lab.length ? 'disabled' : ''}>
      ${selected ? `${position + 1}. Ukloni` : `${icon('add', 17)} Dodaj`}</button>`;
    return card(g, selected, `<footer>${start}${lab.length > 1 ? add : ''}</footer>`);
  }).join('') || '<p class="empty-filter">Nema rezultata. Probaj drugi naziv ili izaberi „Sve“.</p>';
}

function testBar() {
  const full = lab.list.length === lab.length;
  return `<div class="lab-bar">
    <div><b>Broj igara</b>${numbers(LENGTHS, lab.length, 'test-length')}</div>
    <div><b>Igrači sa botovima</b>${numbers(PRACTICE_SIZES, lab.size, 'test-size')}</div>
    <div class="lab-buttons">
      ${lab.length > 1 ? btn('mix', 'Dopuni', 'again', 'quiet compact', full ? 'disabled' : '') : ''}
      ${btn('play-list', lab.length === 1 ? 'Nasumična igra' : `Kreni · ${lab.list.length}/${lab.length}`, 'play', 'sun compact', full || lab.length === 1 ? '' : 'disabled')}
    </div>
    ${lab.length > 1 ? `<div class="lab-order">${lab.list.length ? lab.list.map((id, i) =>
      `<button data-do="pick" data-game="${id}" title="Ukloni">${i+1}. ${gameById[id].name} ${icon('close', 14)}</button>`).join('') :
      '<small>Dodaj igre željenim redom ili dopuni izbor nasumično.</small>'}</div>` : ''}
  </div>`;
}

function testRoom() {
  return `<div class="screen lab">
    ${top(btn('home', 'Početak', 'back', 'quiet compact'), tool('prefs', 'Kontrole', 'settings'))}
    <main>
      <div class="lab-title"><div><h1>Test igara</h1>
        <p>Izaberi „Probaj“ za jednu igru. Za seriju odaberi broj igara i sastavi svoj redosled.</p></div>
        <input type="search" id="lab-query" placeholder="Pretraži ${gameCount(games.length)}…" aria-label="Pretraži igre" value="${esc(lab.query)}">
      </div>
      <div class="lab-filters">${Object.keys(filters).map(label =>
        `<button data-do="filter" data-filter="${label}" aria-pressed="${label === lab.filter}">${label}</button>`).join('')}</div>
      ${testBar()}<div class="game-grid">${testCards()}</div>
    </main>
  </div>`;
}

function updateTest() {
  $('.lab-bar').outerHTML = testBar();
  $('.lab .game-grid').innerHTML = testCards();
}

function tryGames(list) {
  lab.scroll = window.scrollY;
  enter({ type: 'create', practice: true, games: list, players: lab.size });
}

function controls() {
  const item = (key, title) => `<label class="check"><span>${title}</span><input type="checkbox" data-pref="${key}" ${prefs[key] ? 'checked' : ''}></label>`;
  dialog('prefs', 'Kontrole', `<p>Prevuci palcem po podlozi i dodirni Test. Za igru sa dva palca okreni telefon.</p>
    <div class="pad preview${prefs.right ? ' swapped' : ''}" style="--stick:${prefs.large ? 165 : 115}px">${stick}<button data-do="test" class="btn action">Test</button></div>
    ${item('right', 'Zameni strane')}${item('fixed', 'Fiksni centar')}${item('large', 'Veći džojstik')}${item('vibrate', 'Vibracija')}
    ${btn('close', 'Gotovo', 'check')}`);
  bindStick($('.preview .joystick'), prefs.fixed, () => {}, modalEvents.signal);
}

function help() {
  dialog('help', 'Kako se igra?', `<ol class="help-steps">
    <li><b>Na velikom ekranu</b><p>Otvori sobu na računaru ili TV-u. Ovaj prozor ostaje otvoren do kraja partije.</p></li>
    <li><b>Na telefonu</b><p>${internet ? 'Otvori pozivnicu ili skeniraj QR kod' : 'Na istom Wi-Fi-ju skeniraj QR kod'}, izaberi ime i uđi. Prvi telefon je kapiten. Ako si sam, izaberi probu protiv botova.</p></li>
    <li><b>Izaberi igre</b><p>Kapiten i TV biraju 1, 3, 5 ili 7 igara po partiji. „Uključi sve“ vraća sve igre u izbor, ne menja dužinu partije. Svaku možeš da probaš u „Test igara“.</p></li>
    <li><b>Bodovanje</b><p>Biseri određuju plasman u rundi. Mesta nose 10, 8, 6, 5, 4, 3, 2 i 1 poen. Isti broj bisera deli mesto. Bez bisera nema poena. Najveći zbir pobeđuje!</p></li>
  </ol>${btn('close', 'Razumem', 'check')}`);
}

function openEntry(mode) {
  entry = mode;
  history.replaceState(null, '', mode === 'home' ? '/' : `/${mode}`);
  render();
}

function enter(payload) {
  if (pending) return;
  if (socket.readyState !== WebSocket.OPEN) {
    message('Veza se uspostavlja. Pokušaj ponovo.');
    return;
  }
  pending = true;
  if (payload.type === 'join') controllerFullscreen();
  send(payload);
}

async function copyInvite() {
  const url = state.links[selectedNetwork].invite;
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(url);
      message('Pozivnica je kopirana!');
      return;
    } catch (err) {
      console.warn('Kopiranje nije dozvoljeno:', err);
    }
  }
  dialog('copy', 'Pozivnica', `<p>Kopiraj ovaj link i pošalji ga ekipi:</p><input type="text" readonly value="${esc(url)}">`);
  $('dialog input').select();
}

document.addEventListener('pointerdown', unlock, { passive: true });
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id !== 'join-form') return;
  unlock();
  $('#join-error').textContent = '';
  enter({ type: 'join', code: $('#code').value.toUpperCase(), name: $('#name').value.trim(), skin });
});
document.addEventListener('input', e => {
  if (e.target.id === 'code') e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
  if (e.target.id === 'picker-query') filterPicker(e.target.value);
  if (e.target.id === 'lab-query') {
    lab.query = e.target.value;
    $('.lab .game-grid').innerHTML = testCards();
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'network') {
    selectedNetwork = Number(e.target.value);
    render();
  } else if (e.target.dataset.pref) {
    prefs[e.target.dataset.pref] = e.target.checked;
    remember(localStorage, 'talas:controls', prefs);
    controls();
  }
});
modal.addEventListener('close', () => {
  modalEvents?.abort();
  modal.removeAttribute('data-kind');
});
document.addEventListener('click', e => {
  const button = e.target.closest('[data-do]');
  if (!button) return;
  const { do: command, game } = button.dataset;
  if (command !== 'sound') tone(492, 0.055);
  switch (command) {
    case 'home': openEntry('home'); break;
    case 'join': openEntry('join'); break;
    case 'lab': openEntry('test'); break;
    case 'test-length':
      lab.length = Number(button.dataset.length);
      lab.list = lab.length === 1 ? [] : lab.list.slice(0, lab.length);
      updateTest();
      break;
    case 'test-size':
      lab.size = Number(button.dataset.length);
      updateTest();
      break;
    case 'filter':
      lab.filter = button.dataset.filter;
      for (const tab of document.querySelectorAll('[data-filter]')) tab.setAttribute('aria-pressed', tab === button);
      $('.lab .game-grid').innerHTML = testCards();
      break;
    case 'try': tryGames([game]); break;
    case 'pick':
      if (lab.list.includes(game)) lab.list = lab.list.filter(id => id !== game);
      else if (lab.list.length < lab.length) lab.list.push(game);
      updateTest();
      break;
    case 'mix':
      lab.list = [...lab.list, ...shuffled(games.map(g => g.id).filter(id => !lab.list.includes(id)))].slice(0, lab.length);
      updateTest();
      break;
    case 'play-list':
      tryGames(lab.length === 1 ? [shuffled(games)[0].id] : lab.list);
      break;
    case 'create': enter({ type: 'create' }); break;
    case 'practice': enter({ type: 'create', practice: true, game }); break;
    case 'prevSkin':
    case 'nextSkin':
      skin = (skin + CAPACITY + (command === 'prevSkin' ? -1 : 1)) % CAPACITY;
      $('#chosen').innerHTML = avatar(skin);
      break;
    case 'sound':
      prefs.sound = !prefs.sound;
      remember(localStorage, 'talas:controls', prefs);
      unlock();
      tone(660, 0.14);
      button.outerHTML = sound();
      break;
    case 'full': toggleFullscreen(); break;
    case 'full-help': fullscreenHelp(); break;
    case 'ready':
      controllerFullscreen();
      send({ type: 'ready' });
      break;
    case 'close': modal.close(); break;
    case 'help': help(); break;
    case 'prefs': controls(); break;
    case 'test':
      tone(620, 0.12);
      buzz(25);
      break;
    case 'copy': copyInvite(); break;
    case 'games': openGames(); break;
    case 'length': send({ type: 'length', length: Number(button.dataset.length) }); break;
    case 'select': send({ type: 'select', game, on: button.getAttribute('aria-pressed') !== 'true' }); break;
    case 'only': send({ type: 'only', game }); break;
    case 'remove': send({ type: 'remove', id: Number(button.dataset.id) }); break;
    case 'exit':
    case 'confirm-lobby': {
      const exit = command === 'exit';
      const title = !exit ? 'Povratak u lobi' : state.practice ? 'Zatvaranje probe' : state.tv ? 'Zatvaranje sobe' : 'Izlazak iz sobe';
      const detail = exit && state.tv && !state.practice ? 'Soba će se zatvoriti za sve igrače.' :
        state.phase === 'lobby' ? 'Tvoje mesto će biti slobodno.' : 'Trenutna partija će se završiti.';
      dialog('confirm', title, `<p>${detail}</p><div class="dialog-foot">${btn('close', 'Otkaži', '', 'quiet compact')}${btn(exit ? 'leave' : 'lobby', 'Potvrdi', 'check', 'sun compact')}</div>`);
      break;
    }
    default: send({ type: command });
  }
});

render();
connect();
