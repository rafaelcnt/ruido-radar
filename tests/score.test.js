// Rode com: node tests/score.test.js
import assert from 'node:assert/strict';
import { obscurityLevel, depthLevel, piecewise, scoreObscurity, scoreAmplitude, scoreDepth, computeAll, profileOf } from '../js/score.js';
import { genreOf, regionOf, artistGenres } from '../js/genres.js';
import { mockProfile } from '../js/mock.js';

const test = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.error('FAIL', name, '\n', e.message); process.exitCode = 1; } };

test('régua de obscuridade', () => {
  assert.equal(obscurityLevel(12_000_000), 0);
  assert.equal(obscurityLevel(5_000_000), 1);
  assert.equal(obscurityLevel(1_000_001), 1);
  assert.equal(obscurityLevel(1_000_000), 2);
  assert.equal(obscurityLevel(100_000), 3);
  assert.equal(obscurityLevel(10_001), 3);
  assert.equal(obscurityLevel(10_000), 4);
});

test('interpolação', () => {
  assert.equal(piecewise(0, [[1, 0], [2, 1]]), 0);
  assert.equal(piecewise(1.5, [[1, 0], [2, 1]]), 0.5);
  assert.equal(piecewise(9, [[1, 0], [8, 4]]), 4);
});

test('tags viram gêneros certos', () => {
  assert.equal(genreOf('dream pop'), 'Shoegaze e dream pop');
  assert.equal(genreOf('post-punk'), 'Indie e alternativo');
  assert.equal(genreOf('post-hardcore'), 'Punk, emo e hardcore');
  assert.equal(genreOf('trip-hop'), 'Eletrônica');
  assert.equal(genreOf('neo-soul'), 'R&B e soul');
  assert.equal(genreOf('uk garage'), 'Pista: house, techno e garage');
  assert.equal(genreOf('Hip-Hop'), 'Hip-hop e rap');
  assert.equal(genreOf('indie pop'), 'Indie e alternativo');
  assert.equal(genreOf('seen live'), null);
  assert.equal(genreOf('female vocalists'), null);
  assert.equal(regionOf('mpb'), 'Brasil');
  assert.equal(regionOf('japanese'), 'Japão');
  assert.deepEqual(artistGenres(['seen live', 'trap', 'brazilian', 'hip-hop']), [['Hip-hop e rap', 1]]);
});

test('profundidade por artista', () => {
  assert.equal(depthLevel(1, 1), 0);
  assert.equal(depthLevel(4, 1), 1);
  assert.equal(depthLevel(6, 1), 2);
  assert.equal(depthLevel(20, 3), 3);
  assert.equal(depthLevel(40, 6), 3.5);
});

test('ouvinte de um gênero só tem amplitude baixa', () => {
  const artists = Array.from({ length: 30 }, (_, i) => ({ name: 'a' + i, plays: 100, listeners: 2e6, tags: ['pop'] }));
  assert.equal(scoreAmplitude(artists).value, 0);
});

test('ouvinte de muitos gêneros e lugares tem amplitude alta', () => {
  const tags = [['rock'], ['jazz', 'japanese'], ['mpb', 'brazilian'], ['techno', 'german'], ['rap'], ['ambient'], ['folk'], ['metal'], ['afrobeat', 'nigerian'], ['soul'], ['reggae', 'jamaica']];
  const artists = tags.flatMap((t, i) => Array.from({ length: 4 }, (_, j) => ({ name: `a${i}-${j}`, plays: 100, listeners: 1e5, tags: t })));
  assert.ok(scoreAmplitude(artists).value >= 3.5, String(scoreAmplitude(artists).value));
});

test('obscuridade pondera pela raiz dos scrobbles', () => {
  const r = scoreObscurity([
    { name: 'hit', plays: 10000, listeners: 9e6 },
    { name: 'raro', plays: 100, listeners: 5e3 },
  ]);
  // pesos 100 e 10 -> (0*100 + 4*10) / 110
  assert.equal(r.value, 0.4);
});

test('profundidade lê faixas e discos com 2+ plays', () => {
  const artists = [{ name: 'X', plays: 100 }];
  const tracks = Array.from({ length: 20 }, (_, i) => ({ artist: 'x', plays: i === 0 ? 1 : 3 }));
  const albums = [{ artist: 'X', plays: 5 }, { artist: 'X', plays: 5 }, { artist: 'X', plays: 5 }];
  assert.equal(scoreDepth(artists, tracks, albums).value, 3);
});

test('perfil de exemplo gera os cinco eixos', () => {
  const p = mockProfile();
  const r = computeAll({ ...p, answers: { f1: 3, f2: 2, f3: 3, e1: 2, e2: 3, e3: 2 } });
  for (const k of ['filtro', 'obscuridade', 'profundidade', 'amplitude', 'engajamento']) {
    assert.ok(r.values[k] >= 0 && r.values[k] <= 4, k);
  }
  console.log('     exemplo:', JSON.stringify(r.values), '->', r.profile.name, '| BR', (r.amplitude.brShare * 100).toFixed(0) + '%');
});

const v = (filtro, obscuridade, profundidade, amplitude, engajamento) => ({ filtro, obscuridade, profundidade, amplitude, engajamento });

test('perfis saem do que se destaca em relação ao típico', () => {
  assert.equal(profileOf(v(3.5, 3.4, 2, 2, 2)).name, 'Escavador');
  assert.equal(profileOf(v(1.5, 1, 1, 1.4, 1.2)).name, 'Ouvinte de fundo');
  assert.equal(profileOf(v(2, 0.8, 2.2, 1.6, 2)).name, 'Fiel ao mainstream');
  assert.equal(profileOf(v(2.2, 1.6, 2.4, 2.8, 2.2)).name, 'Ouvinte em movimento');
  assert.equal(profileOf(v(3.2, 2.6, 3.4, 3.8, 3.2)).name, 'Ouvinte completo');
  assert.equal(profileOf(v(2, 1.5, 3.4, 2, 3.2)).name, 'Especialista');
  assert.equal(profileOf(v(3.2, 1.4, 2.6, 3.3, 2.4)).name, 'Curador');
  // amplitude alta é comum: sozinha não define o perfil
  assert.notEqual(profileOf(v(2.2, 1.6, 2.4, 3.3, 2.2)).name, 'Onívoro curioso');
  // mesmo formato, um radar maior que o outro -> mesmo perfil
  assert.equal(profileOf(v(2.2, 2.4, 1.2, 2.3, 1.0)).name, profileOf(v(3.2, 3.4, 2.2, 3.3, 2.0)).name);
});

test('os 10 pares e os 4 casos especiais são alcançáveis', () => {
  const names = new Set();
  const step = [0.5, 1.5, 2.5, 3.5];
  for (const a of step) for (const b of step) for (const c of step) for (const d of step) for (const e of step) names.add(profileOf(v(a, b, c, d, e)).name);
  assert.equal(names.size, 14, [...names].join(', '));
});

test('perfil aponta o eixo mais curto', () => {
  assert.equal(profileOf(v(3, 1.4, 2.6, 3.3, 3)).weakest, 'Obscuridade');
});
