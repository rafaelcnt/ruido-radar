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
  // calibrado para 100 artistas: até ~3 gêneros efetivos é pouco; 12 ou mais é raro
  const gScore = piecewise(G.n, [[1.5, 0], [3, 1], [5, 2], [8, 3], [12, 4]]);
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

// Perfil pelo que se DESTACA: cada eixo é comparado com o valor típico daquele eixo
// (amplitude e profundidade costumam sair mais altas que obscuridade para qualquer pessoa),
// e os dois eixos mais acima do típico dão o nome. Assim nenhum eixo "fácil" domina todo mundo.
// Os valores típicos são estimativas iniciais; ajuste quando tiver dados de usuários reais.
export const TYPICAL = { filtro: 2.2, obscuridade: 1.6, profundidade: 2.4, amplitude: 2.8, engajamento: 2.2 };
const PAIRS = {
  'filtro+obscuridade': ['Escavador',
    'Você escolhe por conta própria e vai longe do que todo mundo ouve. O risco é confundir raro com bom.'],
  'obscuridade+profundidade': ['Arqueólogo',
    'Pouca gente ouve o que você ouve, e você ouve inteiro. Discografias que quase ninguém conhece de ponta a ponta.'],
  'amplitude+obscuridade': ['Explorador de margens',
    'Você circula por muitos lugares e prefere as bordas de cada um. Muita coisa passa por você antes de chegar no resto.'],
  'engajamento+obscuridade': ['Crítico de nicho',
    'Você ouve o que é pouco ouvido e pensa sobre isso. Seu gosto vem com argumento.'],
  'filtro+profundidade': ['Colecionador',
    'Você escolhe com intenção e completa o que começa: achou um artista, vai até o último disco.'],
  'engajamento+profundidade': ['Especialista',
    'Poucos artistas conhecidos de verdade: obra inteira, contexto, influências. Profundidade antes de variedade.'],
  'amplitude+profundidade': ['Enciclopédia',
    'Muitos gêneros e, em cada um, discos inteiros. Seu acervo é largo e fundo ao mesmo tempo.'],
  'amplitude+filtro': ['Curador',
    'Você passa por muitos mundos e escolhe a dedo o que fica. Seu gosto é uma seleção, não um acaso.'],
  'amplitude+engajamento': ['Onívoro curioso',
    'Muitos gêneros e vontade de entender cada um. Você não fica num lugar só e quer saber por que as coisas soam como soam.'],
  'engajamento+filtro': ['Pesquisador',
    'Você vai atrás e estuda o que encontra. Música é assunto, não só trilha.'],
};

const PROFILE_SPECIAL = {
  fundo: ['Ouvinte de fundo',
    'Música acompanha a vida, não pede atenção. É o ponto de partida de quase todo mundo.'],
  mainstream: ['Fiel ao mainstream',
    'Você ouve o que o mundo ouve, e conhece bem. Um passo para o lado por mês já abre bastante coisa.'],
  completo: ['Ouvinte completo',
    'Nenhum eixo puxa mais que os outros, e todos estão altos. Difícil apontar uma lacuna.'],
  equilibrado: ['Ouvinte em movimento',
    'Um radar equilibrado, sem traço dominante. O eixo mais curto é onde tem mais espaço para crescer.'],
};

export function profileOf(values) {
  const ids = AXES.map(a => a.id);
  const vals = ids.map(id => values[id] || 0);
  const devs = ids.map((id, i) => vals[i] - TYPICAL[id]);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const weakest = AXES[devs.indexOf(Math.min(...devs))];
  const make = ([name, text], key) => ({ name, text, key, weakest: weakest.name });

  if (Math.max(...vals) <= 1.5) return make(PROFILE_SPECIAL.fundo, 'fundo');
  if (values.obscuridade <= 1 && mean < 2) return make(PROFILE_SPECIAL.mainstream, 'mainstream');
  if (Math.max(...devs) - Math.min(...devs) < 0.6) {
    const k = mean >= 3 ? 'completo' : 'equilibrado';
    return make(PROFILE_SPECIAL[k], k);
  }

  // os dois eixos mais acima do típico; empate decidido pela ordem dos eixos
  const top = ids.map((id, i) => [id, devs[i], i])
    .sort((a, b) => b[1] - a[1] || a[2] - b[2])
    .slice(0, 2).map(x => x[0]).sort();
  const key = top.join('+');
  return make(PAIRS[key], key);
}

export const QUIZ_IDS = {
  filtro: ['f1', 'f2', 'f3'],
  engajamento: ['e1', 'e2', 'e3'],
};

export function computeAll({ artists, tracks, albums, answers }) {
  const res = {
    obscuridade: scoreObscurity(artists),
    amplitude: scoreAmplitude(artists),
    profundidade: scoreDepth(artists, tracks, albums),
    filtro: scoreQuiz(answers, QUIZ_IDS.filtro),
    engajamento: scoreQuiz(answers, QUIZ_IDS.engajamento),
  };
  const values = Object.fromEntries(AXES.map(a => [a.id, res[a.id] ? res[a.id].value : 0]));
  return { ...res, values, profile: profileOf(values) };
}
