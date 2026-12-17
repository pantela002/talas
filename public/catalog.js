export const CAPACITY = 8;
export const WIDTH = 1080;
export const HEIGHT = 540;
export const COLORS = ['#ff796d', '#57e5ca', '#ffcf50', '#c29bff', '#66baff', '#ffa859', '#ffa4d8', '#a1e76d'];
export const CREWS = ['Koral', 'Laguna'];
export const SHAPES = ['sun', 'star', 'moon', 'heart'];
export const SHAPE_NAMES = ['Sunce', 'Zvezda', 'Mesec', 'Srce'];
export const ARROWS = ['↑', '→', '↓', '←'];
export const COVES = [[217, 132], [863, 132], [217, 408], [863, 408]];
export const CHESTS = [3, 5, 7, 9];
export const BEAT = 1.32;
export const LENGTHS = [1, 3, 5, 7];
export const PRACTICE_SIZES = [4, 6, 8];
export const fold = text => text.trim().toLowerCase().replaceAll('đ', 'dj').normalize('NFD').replace(/\p{Mark}/gu, '');
export const TRACK = { x: 540, y: 280, rx: 390, ry: 170, inner: 0.66, outer: 1.24 };
export const LIGHT_ROWS = [110, 280, 450];

const originals = [
  {
    id: 'shell', name: 'Biserna trka', icon: 'pearl', color: '#68e6ce', pad: 'stick', action: 'Zalet',
    seconds: 30, rules: 'Sakupljaj bisere na pučini. Beli vrede 1, a zlatni 3. Zalet te nakratko ubrzava!'
  },
  {
    id: 'quiz', name: 'Radio kviz', icon: 'quiz', color: '#ffcf52', pad: 'choice',
    turns: 5, seconds: 10, rules: 'Pet pitanja, četiri odgovora. Svaki tačan odgovor donosi 3 bisera. Prvi dodir zaključava izbor.'
  },
  {
    id: 'cove', name: 'Četiri ostrva', icon: 'island', color: '#96dcff', pad: 'stick', action: 'Zalet',
    turns: 6, seconds: 4.6, rules: 'Stigni do ostrva sa prikazanim znakom pre isteka vremena. Za svaki pogodak dobijaš 3 bisera.'
  },
  {
    id: 'echo', name: 'Eho disko', icon: 'note', color: '#daa5ff', pad: 'choice',
    turns: 4, seconds: 7.5, rules: 'Zapamti redosled znakova, pa ih ponovi na telefonu. Svaki tačan korak vredi 1 biser. Greška prekida niz.'
  },
  {
    id: 'post', name: 'Lučka pošta', icon: 'box', color: '#ff9e6e', pad: 'stick', action: 'Zalet', teams: true,
    seconds: 36, rules: 'Preuzmi paket kod bove u sredini i vrati ga u luku svoje boje. Svaka dostava donosi celoj ekipi 2 bisera.'
  },
  {
    id: 'pour', name: 'Bar na plaži', icon: 'glass', color: '#ffa7c6', pad: 'hold', action: 'Drži i sipaj',
    turns: 5, seconds: 6, rules: 'Drži dugme da napuniš čašu i pusti kod bele crte. Što si bliže, više bisera osvajaš. Brzina se menja!'
  },
  {
    id: 'letters', name: 'Slovoplov', icon: 'letters', color: '#a7ea94', pad: 'letters',
    turns: 4, seconds: 13, rules: 'Od ponuđenih slova sastavi reč iz zadate kategorije. Imaš više pokušaja. Tačna reč donosi 4 bisera.'
  },
  {
    id: 'beam', name: 'Noćna smena', icon: 'light', color: '#a9abff', pad: 'stick', action: 'Zaklon',
    seconds: 30, rules: 'Izbegavaj snop svetionika. Svaka sekunda u mraku donosi biser. Zaklon te kratko čuva od svetla.'
  },
  {
    id: 'count', name: 'Jato u prolazu', icon: 'fish', color: '#6eddfb', pad: 'number',
    turns: 4, seconds: 6, rules: 'Gledaj TV i prebroj ribe dok plivaju. Potom upiši procenu. Tačan broj donosi 5 bisera, blizak odgovor 1 ili 3.'
  },
  {
    id: 'pulse', name: 'U ritmu', icon: 'pulse', color: '#ff9086', pad: 'tap', action: 'Sada!',
    seconds: BEAT * 15, rules: 'Dodirni dugme kada kružić prođe kroz prsten na sredini. Imaš jedan pokušaj po taktu. Pogodak vredi do 3 bisera.'
  },
  {
    id: 'flip', name: 'Naopačke', icon: 'arrows', color: '#ffda74', pad: 'choice',
    turns: 10, seconds: 2.4, rules: 'Sunce: prati strelicu. Mesec: izaberi suprotan smer. Za svaki tačan smer dobijaš 2 bisera.'
  },
  {
    id: 'split', name: 'Tajni plen', icon: 'treasure', color: '#77e7cb', pad: 'choice',
    turns: 5, seconds: 6, rules: 'Izaberi sanduk u tajnosti. Biseri se dele na jednake cele delove svima koji izaberu isti sanduk. Nadmudri ekipu!'
  }
];

const lagoon = [
  {
    id: 'regatta', name: 'Regata lampiona', icon: 'sail', color: '#ffcf52', action: 'Pun gas',
    rules: 'Obiđi lampione redom. Obruč tvoje boje pokazuje sledeći cilj. Svaki lampion donosi 2 bisera, a ceo krug još 4.'
  },
  {
    id: 'reef', name: 'Koralni prolazi', icon: 'reef', color: '#ff9279', action: 'Zaroni',
    rules: 'Kreni udesno i provuci se između korala. Zaroni da prođeš kroz prepreku. Posle poslednjeg prolaza okreni se i vrati.'
  },
  {
    id: 'vortex', name: 'Kralj vrtloga', icon: 'spiral', color: '#9ab8ff', action: 'Talas',
    rules: 'Zadrži se u pokretnom zlatnom krugu. Svaka sekunda vredi 2 bisera. Talasom pomeri obližnje rivale.'
  },
  {
    id: 'spark', name: 'Nemirna iskra', icon: 'spark', color: '#ffac57', action: 'Predaj',
    rules: 'Ako imaš iskru, priđi drugom igraču i predaj mu je. Svakih 5 sekundi svi bez iskre dobijaju po 2 bisera.'
  },
  {
    id: 'tide', name: 'Oseka', icon: 'tiles', color: '#6ce8cb', action: 'Plovak',
    rules: 'Žute ploče uskoro tonu. Pređi na zelenu ili aktiviraj plovak pre nego što voda poraste. Svaka suva provera vredi 2 bisera.'
  },
  {
    id: 'masks', name: 'Maskenbal', icon: 'mask', color: '#eeb0ff', action: 'Fotka',
    rules: 'Svi ste prerušeni. Pomeri svoj lik, uđi u svetleći kadar i pritisni Fotka za 3 bisera. Na trenutak ćeš videti svoj pravi lik.'
  },
  {
    id: 'trail', name: 'Svetleći trag', icon: 'trail', color: '#75eaff', action: 'Proleti',
    rules: 'Plivaj što dalje za više bisera. Ako pređeš preko tuđeg traga, nakratko usporavaš. Pritisni Proleti za zaštitu.'
  },
  {
    id: 'paint', name: 'Šareni sprud', icon: 'paint', color: '#ff97bd', action: 'Razlij',
    rules: 'Pređi preko pločica da ih obojiš ili razlij boju oko sebe. Na kraju svaka pločica tvoje boje vredi jedan biser.'
  },
  {
    id: 'ports', name: 'Svetla luke', icon: 'light', color: '#ffe383', action: 'Zalet', teams: true,
    rules: 'Zauzmite tri svetionika. Svake dve sekunde po biser za svaki krug u kom je više članova vaše ekipe.'
  },
  {
    id: 'flag', name: 'Barjak na vetru', icon: 'flag', color: '#8eeea9', action: 'Zvižduk', teams: true,
    rules: 'Za uzimanje tuđeg barjaka dobijaš biser, a za povratak kući još 4. Zviždukom na svojoj polovini zaustavi kradljivca u blizini.'
  },
  {
    id: 'polo', name: 'Pena gol', icon: 'ball', color: '#75cdfb', action: 'Odboj', teams: true,
    rules: 'Guraj loptu u otvor na suprotnom kraju bazena. Pritisni Odboj blizu lopte za snažniji udarac prema golu. Gol vredi 4 bisera.'
  }
].map(game => ({ pad: 'stick', arena: true, seconds: 30, ...game }));

const arcade = [
  {
    id: 'hurdles', name: 'Skok po peni', icon: 'jump', color: '#78e9fc', action: 'Skoči', seconds: 26,
    rules: 'Preskoči nadolazeće talase. Dodirni još jednom u vazduhu za drugi skok. Svaki preskočeni talas donosi 2 bisera.'
  },
  {
    id: 'orbit', name: 'Zvezdani čuvar', icon: 'orbit', color: '#e6baff', action: 'Promeni smer', seconds: 30,
    rules: 'Mreža kruži oko ostrva. Okreni joj smer tako da zvezda padne u mrežu kad stigne do obale. Ulov vredi 3 bisera.'
  },
  {
    id: 'sand', name: 'Peščani dvorac', icon: 'castle', color: '#ffd97b', action: 'Spusti', seconds: 26,
    rules: 'Spuštaj spratove jedan na drugi. Rub koji štrči otpada, savršeno poravnanje donosi bonus. Posle promašaja gradiš iznova.'
  },
  {
    id: 'camera', name: 'U kadru', icon: 'camera', color: '#75ecd8', action: 'Okini', turns: 6, seconds: 4,
    rules: 'Uhvati ribu što bliže sredini objektiva. Imaš jednu fotografiju po prolazu. Savršena fotografija donosi 5 bisera.'
  },
  {
    id: 'flash', name: 'Zeleni signal', icon: 'flash', color: '#abed71', action: 'Javi se', turns: 6, seconds: 4.3,
    rules: 'Sačekaj da se pojavi zelena zvezda pa dodirni što brže. Raniji dodir ne donosi ništa. Brzi odgovori vrede do 5 bisera.'
  },
  {
    id: 'depth', name: 'Duboki zaron', icon: 'watch', color: '#8fc4ff', pad: 'hold', action: 'Drži za zaron', turns: 4, seconds: 9,
    rules: 'Drži dugme tačno onoliko sekundi koliko piše na ekranu. Dok držiš, sat je skriven. Pusti da zaustaviš merenje.'
  },
  {
    id: 'paddle', name: 'Veslački duel', icon: 'paddle', color: '#ffb994', pad: 'pair', teams: true, seconds: 22,
    rules: 'Naizmenično veslaj levo i desno. Počni levo i prati osvetljenu stranu. Svaki dobar zaveslaj pomera čamac tvoje ekipe.'
  }
].map(game => ({ pad: 'tap', arcade: true, ...game }));

const party = [
  {
    id: 'crew', name: 'Paluba zove', icon: 'wheel', color: '#ffdc84', pad: 'choice', teams: true, turns: 8, seconds: 4.5,
    rules: 'Nađi svoje ime na palubi i izaberi pripadajući znak. Ekipa dobija biser za svaki pogodak i 3 dodatna ako svi pogode.'
  },
  {
    id: 'estimate', name: 'Proceni!', icon: 'estimate', color: '#83e7e8', pad: 'number', turns: 5, seconds: 9,
    rules: 'Upiši procenu od 0 do 100. Najbliži osvaja 3 bisera, a potpuno tačan odgovor donosi još 2.'
  },
  {
    id: 'sketch', name: 'Morski atelje', icon: 'pen', color: '#ffb6d2', pad: 'draw', personal: true, seconds: 18,
    rules: 'Svako jednom crta zadatu reč bez pisanja slova. Ostali biraju jedan od četiri odgovora. Pogodak donosi 3 bisera, a crtaču 1 po pogotku.'
  },
  {
    id: 'odd', name: 'Tajni turista', icon: 'map', color: '#c7abff', pad: 'vote', personal: true, min: 3, turns: 3, seconds: 10,
    rules: 'Jedan igrač je dobio drugo mesto. Napiši jednu asocijaciju bez imena mesta. Zatim izaberi uljeza. Pogodak vredi 3 bisera, neotkriveni turista dobija 5.'
  }
];

const wave = [
  {
    id: 'circuit', name: 'Turbo zaliv', icon: 'speed', color: '#80eaff', arena: true, pad: 'stick', action: 'Turbo', seconds: 36,
    rules: 'Vozi gliser u smeru kazaljke na satu. Prođi kroz četiri kapije redom: svaka vredi biser, a ceo krug još 4. Pusti gas pre krivine!'
  },
  {
    id: 'bubbles', name: 'Lavirint mehurića', icon: 'bubbles', color: '#caa1ff', arena: true, pad: 'stick', action: 'Mehur', seconds: 32,
    rules: 'Okreni se ka rivalu i pusti mehur. Odbija se od zidova, a kad dotakne rivala uspori ga i donosi ti 2 bisera. Prati strelicu ispred sebe.'
  },
  {
    id: 'floe', name: 'Klizava santa', icon: 'ice', color: '#a7deff', arena: true, pad: 'stick', action: 'Odraz', seconds: 30,
    rules: 'Ostani na klizavoj santi koja se topi. Odrazi se u smeru kretanja. Svaka sekunda na ledu vredi biser, a ako nekog izguraš dobijaš još 3. Posle pada se vraćaš.'
  },
  {
    id: 'shoal', name: 'Riblji voz', icon: 'shoal', color: '#70edbe', arena: true, pad: 'stick', action: 'Zaklon', seconds: 32,
    rules: 'Vodi jato džojstikom. Svaka zlatna ribica produžava rep i donosi biser. Ako dodirneš tuđi rep, gubiš do 2 ribice. Zaklon te nakratko čuva.'
  },
  {
    id: 'beacons', name: 'Duel svetionika', icon: 'beacons', color: '#ffac84', arena: true, teams: true, pad: 'stick', action: 'Mehur', seconds: 34,
    rules: 'Na svojoj polovini presreći mehure i šalji ih pravo preko vode. Ugasi suparničko svetlo za 1 biser celoj ekipi. Kad ugasite sva tri, dobijate još 3 i svetla se pale.'
  },
  {
    id: 'signal', name: 'Pravi signal', icon: 'signal', color: '#ffdb72', arcade: true, pad: 'tap', action: 'To je to!', turns: 6, seconds: 6,
    rules: 'Sačekaj karticu koja odgovara zadatku. Traži zbir, broj tačaka ili reč napisanu unazad. Jedan dodir po zadatku, do 5 bisera za brzinu.'
  },
  {
    id: 'tug', name: 'Povuci bovu', icon: 'rope', color: '#ff918b', arcade: true, teams: true, pad: 'tap', action: 'Povuci', seconds: 16 * BEAT,
    rules: 'Povuci jednom po taktu, kad oznaka uđe u žuti pojas. Bliže sredini znači jači potez. Svaki uspešan potez donosi ekipi biser, a dovlačenje bove još 4.'
  },
  {
    id: 'voyage', name: 'Četiri smene', icon: 'compass', color: '#9fbaff', party: true, teams: true, pad: 'station', turns: 4, seconds: 7,
    rules: 'Svake smene dobijaš drugu ulogu: kormilo, jedro, sonar ili radio. Prati zadatak na telefonu. Svaka uspešna stanica donosi ekipi 2 bisera, a sve zajedno još 3.'
  },
  {
    id: 'doodle', name: 'Skrivena skica', icon: 'doodle', color: '#ffafd8', party: true, personal: true, pad: 'draw', seconds: 24,
    rules: 'Jedan igrač crta, ostali upisuju reč bez ponuđenih odgovora. Pokušaj više puta, može i bez kvačica. Pogodak vredi 4 bisera, posle otkrivanja prvog slova 2. Crtaču po 1.'
  }
];

export const festival = [...wave, ...lagoon, ...arcade, ...party.map(game => ({ party: true, ...game }))];
export const games = [...originals, ...festival];
export const gameById = Object.fromEntries(games.map(game => [game.id, game]));

export function eligible(game, players) {
  return players >= (game.min ?? 2) && (!game.teams || (players >= 4 && players % 2 === 0));
}

export function playerRequirement(game) {
  if (game.teams) return 'Ekipe · 4, 6 ili 8 igrača';
  return `${game.min ?? 2}–8 igrača`;
}

export function unavailable(ids) {
  if (ids.length === 1) {
    const g = gameById[ids[0]];
    return `${g.name}: ${playerRequirement(g)}.`;
  }
  return 'Dodaj igrače ili odaberi igre za manju grupu.';
}

export function shuffled(array) {
  const items = [...array];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
