export const estimates = [
  ['Koliko sati traju tri puna dana?', 72],
  ['Koliko minuta traje jedno poluvreme fudbala bez nadoknade?', 45],
  ['Koliko polja ima šahovska tabla?', 64],
  ['Koliko figurica ima svaki igrač na početku partije šaha?', 16],
  ['Koliko kostiju obično ima jedna ljudska šaka sa ručjem?', 27],
  ['Koliko zuba ima kompletna mlečna denticija?', 20],
  ['Koliko stalnih zuba ima čovek sa sva četiri umnjaka?', 32],
  ['Koliko klavirskih dirki ima standardni koncertni klavir?', 88],
  ['Koliko žica ima standardna klasična gitara?', 6],
  ['Koliko je crnih dirki na klaviru sa 88 dirki?', 36],
  ['Koliko je slova u srpskoj azbuci?', 30],
  ['Koliko karata ima francuski špil bez džokera?', 52],
  ['Koliko polja ima cela tabla za standardni sudoku?', 81],
  ['Koliko tačkica ukupno ima na jednoj običnoj kockici za igru?', 21],
  ['Koliko je zvaničnih sazvežđa na nebu?', 88],
  ['Koliko država čini SAD?', 50],
  ['Koliko saveznih pokrajina ima Nemačka?', 16],
  ['Koliko kantona ima Švajcarska?', 26],
  ['Koliko centimetara je jedan jard, zaokruženo na ceo broj?', 91],
  ['Koliko dana imaju jul i avgust zajedno?', 62],
  ['Koliko minuta je petina jednog sata?', 12],
  ['Koliko sekundi ima minut i po?', 90],
  ['Koliko centimetara ima četvrtina metra?', 25],
  ['Koliko različitih domina ima standardni komplet od 0 do 6?', 28],
  ['Koliko parova čini 74 čarape?', 37],
  ['Koliko pari rebara obično ima čovek?', 12],
  ['Koliko minuta traje redovni deo rukometne utakmice za odrasle?', 60],
  ['Devet paketa po četiri ključa. Koliko je ukupno ključeva?', 36],
  ['Koliko je približno procenata površine Zemlje pokriveno vodom?', 71],
  ['Koliko minuta traje četvrtina NBA utakmice?', 12],
  ['Koliko trkača trči u osam punih ekipa štafete 4 × 100 m?', 32],
  ['Koliko godina traje zlatni jubilej?', 50],
  ['Koliko nalepnica ima na svim stranama kocke 3 × 3 × 3?', 54],
  ['Koliko stranica ima pravilni dvanaestougao?', 12],
  ['Koliko je poena ukupno u gemu na 40:40 bez prethodne prednosti?', 6],
  ['Koliko nogu zajedno imaju 4 pauka i 3 mrava?', 50],
  ['Koliko tačkica ima na svim stranama tri obične kockice zajedno?', 63],
  ['Koliko otkucaja za pola minuta ima srce koje kuca 96 puta u minutu?', 48],
  ['Koliko stepeni ima jedan unutrašnji ugao jednakostraničnog trougla?', 60],
  ['Koliko minuta je potrebno za put od 60 km brzinom od 80 km/h?', 45]
].map(([id, answer]) => ({ id, answer }));

export const destinations = [
  ['Plaža', 'suncobran peškir pesak talasi krema školjka ležaljka'],
  ['Bioskop', 'kokice mrak ekran ulaznica projekcija sedište film'],
  ['Aerodrom', 'kofer krila pista pasoš oblak let dolazak'],
  ['Pekara', 'brašno kifla testo pereca doručak rerna kvasac'],
  ['Biblioteka', 'tišina polica knjiga članska karton roman čitanje'],
  ['Cirkus', 'klovn šator trapez akrobata žongler arena aplauz'],
  ['Stadion', 'navijanje tribina utakmica sudija kapiten gol teren'],
  ['Tržnica', 'tezga povrće sir prodavac vaga korpa pijaca'],
  ['Planina', 'vrh šuma sneg staza uspon skije ranac'],
  ['Pozorište', 'zavesa scena glumac predstava loža kostim drama'],
  ['Akvarijum', 'staklo ribe voda korali peraja mehurići alge'],
  ['Škola', 'tabla kreda zvono odmor učionica domaći ocena'],
  ['Luka', 'brod konopac sidro jedro obala pristanište mornar'],
  ['Hotel', 'recepcija lift kofer gost soba ključ noćenje'],
  ['Restoran', 'jelovnik konobar tanjir račun ručak kuvar sto'],
  ['Muzej', 'izložba slika istorija vitrina vodič poseta skulptura']
].map(([id, hints]) => ({ id, hints: hints.split(' ') }));

// Each path is a sequence of x,y pairs on the same 400 x 240 drawing surface as the phone.
function loop(x, y, radius) {
  return Array.from({ length: 25 }, (_, i) => [
    Math.round(x + radius * Math.cos(i * Math.PI / 12)), Math.round(y + radius * Math.sin(i * Math.PI / 12))
  ]).flat();
}

export const sketches = [
  ['Sunce', loop(200,120,58), ...Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5;
    return [200 + 76*Math.cos(a),120 + 76*Math.sin(a),200 + 104*Math.cos(a),120 + 104*Math.sin(a)].map(Math.round);
  })],
  ['Jedrilica', [55,163,344,163,283,210,110,210,55,163], [197,163,197,22,83,143,197,143], [217,146,315,146,217,64,217,146]],
  ['Kuća', [106,102,106,210,294,210,294,100], [63,106,200,18,331,106,63,106], [163,210,163,143,216,143,216,210], [241,129,271,129,271,160,241,160,241,129]],
  ['Naočare', loop(132,129,54),loop(268,129,54), [186,121,200,115,214,121], [78,116,52,60,34,54], [320,116,346,60,371,54]],
  ['Riba', [87,123,114,83,169,57,222,66,281,113,315,62,315,183,281,130,229,178,169,191,122,165,87,123], loop(134,113,9),[178,75,201,93,201,142,178,163]],
  ['Sladoled', [133,103,267,103,200,227,133,103],loop(200,67,48),[152,140,243,140],[182,178,222,178]],
  ['Bicikl', loop(92,161,54),loop(304,161,54), [92,161,154,77,195,161,92,161,195,161,270,74,154,77,141,51,116,53,161,51], [304,161,257,43,294,43]],
  ['Mačka', [107,100,104,29,155,67,235,64,285,24,282,104,277,166,233,203,161,201,114,165,107,100],loop(158,114,10),loop(235,114,10),[181,146,200,160,215,146,181,146], [155,156,51,146],[155,165,60,184],[235,156,341,146],[235,165,340,182]],
  ['Jelka', [201,18,133,87,167,87,103,147,143,147,74,196,326,196,254,147,291,147,230,87,265,87,201,18], [178,197,178,224,219,224,219,197]],
  ['Balon', loop(193,81,61), [193,142,183,155,202,155,193,142], [193,155,216,173,179,204,197,232]],
  ['Sat', loop(200,118,98), [200,48,200,118,258,149], [200,23,200,37], [200,202,200,214], [104,118,117,118],[282,118,295,118]],
  ['Pismo', [64,47,338,47,338,195,64,195,64,47], [64,47,200,144,338,47], [64,195,157,115], [338,195,248,115]],
  ['Leptir', [198,59,138,17,70,41,65,94,138,125,87,162,109,209,167,195,198,148,198,59], [200,59,258,18,330,42,336,94,262,125,315,162,292,209,233,195,200,148], [164,26,198,62,234,26]],
  ['Kruna', [81,177,56,55,140,120,200,20,262,120,345,55,319,177,81,177,81,205,319,205,319,177],loop(199,131,13)],
  ['Planina', [28,201,149,37,219,146,292,64,377,201,28,201], [98,104,123,92,148,120,175,88,190,103], [259,101,289,121,313,94]],
  ['Jabuka', [200,73,160,54,122,64,93,105,104,166,144,206,201,198,253,206,291,165,297,99,273,65,241,56,200,73], [200,73,192,21], [197,58,224,20,264,28,224,55,197,58]],
  ['Zvezda', [200,14,235,89,322,90,252,145,275,223,200,177,124,223,153,145,79,90,163,89,200,14]],
  ['Čajnik', loop(198,141,75), [131,105,66,85,128,161], [270,103,319,78,340,130,307,174,266,177], [124,69,150,48,244,48,275,69,124,69],loop(197,34,12)],
  ['Poklon', [81,88,319,88,319,209,81,209,81,88], [71,88,71,62,330,62,330,88,71,88], [182,62,182,209,215,209,215,62], [199,62,141,46,143,20,176,23,199,62,230,20,260,36,257,51,199,62]],
  ['Kaktus', [175,220,175,151,104,149,79,115,79,68,112,68,112,111,174,111,174,39,201,17,227,39,227,131,279,131,279,78,317,78,317,129,281,169,227,169,227,220,175,220]]
].map(([id, ...lines]) => ({ id, lines }));
