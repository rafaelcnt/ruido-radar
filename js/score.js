// Cálculo dos eixos. Funções puras: recebem dados já baixados, devolvem números e evidências.
import { artistGenres, artistRegion } from './genres.js';

export const AXES = [
  { id: 'filtro', name: 'Filtro de escolha', short: 'Filtro', source: 'quiz',
    low: 'o que toca por aí', high: 'selos, créditos, escavação própria' },
  { id: 'obscuridade', name: 'Obscuridade', short: 'Obscuridade', source: 'dados',
    low: 'hit global', high: 'quase sem público' },
  { id: 'profundidade', name: 'Profundidade', short: 'Profundidade', source: 'dados',
    low: 'só singles', high: 'discografias inteiras' },
  { id: 'amplitude', name: 'Amplitude', short: 'Amplitude', source: 'dados',
    low: 'um gênero', high: 'muitos gêneros e lugares' },
  { id: 'engajamento', name: 'Engajamento', short: 'Engajamento', source: 'quiz',
    low: 'música de fundo', high: 'estudo, análise, prática' },
];

const clamp = (v, a = 0, b = 4) => Math.max(a, Math.min(b, v));
const round1 = v => Math.round(v * 10) / 10;

// Interpolação linear por pontos [[x, y], ...] ordenados por x.
export function piecewise(x, pts) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
}

// Régua de obscuridade: ouvintes no Last.fm -> nível 0–4.
export function obscurityLevel(listeners) {
  if (listeners > 5_000_000) return 0;
  if (listeners > 1_000_000) return 1;
  if (listeners > 100_000) return 2;
  if (listeners > 10_000) return 3;
  return 4;
}

// Peso de cada artista: raiz dos scrobbles, para o topo não decidir sozinho.
const weight = plays => Math.sqrt(Math.max(1, plays));

function entropyEffective(dist) {
  const total = [...dist.values()].reduce((a, b) => a + b, 0);
  if (!total) return { n: 0, shares: [] };
  let h = 0;
  const shares = [];
  for (const [k, v] of dist) {
    const p = v / total;
    if (p > 0) h -= p * Math.log(p);
    shares.push([k, p]);
  }
  shares.sort((a, b) => b[1] - a[1]);
  return { n: Math.exp(h), shares };
}

export function scoreObscurity(artists) {
  const rows = artists.filter(a => a.listeners > 0);
  if (!rows.length) return null;
  let sw = 0, s = 0, deepPlays = 0, allPlays = 0;
  for (const a of rows) {
    const w = weight(a.plays), lv = obscurityLevel(a.listeners);
    sw += w; s += w * lv;
    allPlays += a.plays;
    if (lv >= 3) deepPlays += a.plays;
  }
  const byListeners = [...rows].sort((a, b) => a.listeners - b.listeners);
  const sorted = byListeners.map(a => a.listeners);
  const median = sorted[Math.floor(sorted.length / 2)];
  return {
    value: round1(s / sw),
    median,
    deepShare: deepPlays / allPlays,
    obscure: byListeners.slice(0, 5),
    popular: byListeners.slice(-3).reverse(),
  };
}

export function scoreAmplitude(artists) {
  const genres = new Map(), regions = new Map();
  let tagged = 0;
  for (const a of artists) {
    const w = weight(a.plays);
    const g = artistGenres(a.tags);
    if (g.length) tagged++;
    for (const [name, share] of g) genres.set(name, (genres.get(name) || 0) + w * share);
    const r = artistRegion(a.tags);
    regions.set(r, (regions.get(r) || 0) + w);
  }
  if (!tagged) return null;
  const G = entropyEffective(genres), R = entropyEffective(regions);
  const gScore = piecewise(G.n, [[1, 0], [2, 1], [3.5, 2], [5.5, 3], [8, 4]]);
  const rScore = piecewise(R.n, [[1, 0], [1.5, 1], [2, 2], [3, 3], [4, 4]]);
  const brShare = (R.shares.find(([k]) => k === 'Brasil') || [, 0])[1];
  return {
    value: round1(clamp(0.7 * gScore + 0.3 * rScore)),
    genresN: G.n, regionsN: R.n,
    genres: G.shares, regions: R.shares,
    brShare, tagged, total: artists.length,
  };
}

// Nível de profundidade de um artista a partir de quantas faixas e discos diferentes você ouviu.
export function depthLevel(tracks, albums) {
  if (albums >= 5 && tracks >= 30) return 3.5;
  if (albums >= 3 && tracks >= 15) return 3;
  if (albums >= 2 || tracks >= 6) return 2;
  if (tracks >= 3) return 1;
  return 0;
}

export function scoreDepth(artists, tracks, albums, topN = 50) {
  const key = s => String(s).toLowerCase();
  const tCount = new Map(), aCount = new Map();
  for (const t of tracks) if (t.plays >= 2) tCount.set(key(t.artist), (tCount.get(key(t.artist)) || 0) + 1);
  for (const a of albums) if (a.plays >= 2) aCount.set(key(a.artist), (aCount.get(key(a.artist)) || 0) + 1);
  const top = artists.slice(0, topN);
  if (!top.length) return null;
  let sw = 0, s = 0;
  const rows = top.map(a => {
    const t = tCount.get(key(a.name)) || 0, al = aCount.get(key(a.name)) || 0;
    const lv = depthLevel(t, al);
    const w = weight(a.plays);
    sw += w; s += w * lv;
    return { name: a.name, tracks: t, albums: al, level: lv };
  });
  const deep = rows.filter(r => r.level >= 3).sort((a, b) => b.tracks - a.tracks);
  const shallow = rows.filter(r => r.level <= 1);
  return { value: round1(s / sw), deep: deep.slice(0, 5), deepCount: deep.length, shallowCount: shallow.length, n: rows.length };
}

export function scoreQuiz(answers, ids) {
  const vals = ids.map(id => answers[id]).filter(v => typeof v === 'number');
  if (!vals.length) return null;
  return { value: round1(vals.reduce((a, b) => a + b, 0) / vals.length) };
}

const PROFILES = [
  { name: 'Ouvinte de fundo', test: v => Math.max(...Object.values(v)) <= 1.5,
    text: 'Música acompanha a vida, não pede atenção. Nada de errado nisso: é o ponto de partida de quase todo mundo.' },
  { name: 'Escavador', test: v => v.obscuridade >= 2.8 && v.filtro >= 3,
    text: 'Você vai atrás do que quase ninguém ouve e sabe chegar lá sozinho. O risco é confundir raro com bom.' },
  { name: 'Curador', test: v => v.engajamento >= 3 && v.filtro >= 3 && v.amplitude >= 2.5,
    text: 'Você escolhe com critério, estuda o que ouve e circula entre mundos. Gosto que dá pra explicar.' },
  { name: 'Onívoro curioso', test: v => v.amplitude >= 3 && v.profundidade >= 2 && v.obscuridade < 2.8,
    text: 'Muitos gêneros, alguma profundidade, pé no cânone. A próxima fronteira é descer um degrau de obscuridade sem perder o critério.' },
  { name: 'Especialista de cena', test: v => v.profundidade >= 2.8 && v.amplitude < 2.5,
    text: 'Poucos territórios, conhecidos a fundo. Você sabe discografias de cor; o mundo lá fora ainda tem muito.' },
  { name: 'Navegador', test: v => v.amplitude >= 3 && v.profundidade < 2,
    text: 'Você passa por muitos lugares, mas raramente fica. Escolher três artistas pra ouvir de ponta a ponta muda o jogo.' },
  { name: 'Fiel ao mainstream', test: v => v.obscuridade <= 1.2 && v.amplitude <= 2,
    text: 'Você ouve o que o mundo ouve, e conhece bem. Um passo lateral por mês já abre bastante coisa.' },
  { name: 'Ouvinte em movimento', test: () => true,
    text: 'Um perfil equilibrado, sem um traço dominante. Olhe o eixo mais curto: é ali que tem mais espaço pra crescer.' },
];

export function profileOf(values) {
  return PROFILES.find(p => p.test(values));
}

export function computeAll({ artists, tracks, albums, answers }) {
  const res = {
    obscuridade: scoreObscurity(artists),
    amplitude: scoreAmplitude(artists),
    profundidade: scoreDepth(artists, tracks, albums),
    filtro: scoreQuiz(answers, ['f1', 'f2']),
    engajamento: scoreQuiz(answers, ['e1', 'e2']),
  };
  const values = Object.fromEntries(AXES.map(a => [a.id, res[a.id] ? res[a.id].value : 0]));
  return { ...res, values, profile: profileOf(values) };
}
