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

export const games = [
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

export const gameById = Object.fromEntries(games.map(game => [game.id, game]));

export function eligible(game, players) {
  return players >= 2 && (!game.teams || (players >= 4 && players % 2 === 0));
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
