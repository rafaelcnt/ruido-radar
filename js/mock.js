// Perfil de exemplo, com artistas inventados, para quem quer ver o radar sem conta no Last.fm.
const SEED = [
  ['Lua de Cobre', 3_800_000, ['rnb', 'neo-soul', 'american'], 1400, 8, 40],
  ['Halo Norte', 2_100_000, ['dream pop', 'shoegaze', 'british'], 1100, 6, 35],
  ['Vila Sereia', 420_000, ['trap', 'brazilian', 'hip-hop'], 900, 4, 22],
  ['Marrow Kids', 1_600_000, ['indie rock', 'emo'], 820, 5, 30],
  ['Cassette Saint', 260_000, ['cloud rap', 'hyperpop'], 700, 3, 18],
  ['Dona Iracema', 85_000, ['mpb', 'samba', 'brazilian'], 640, 5, 26],
  ['Aster Fields', 6_200_000, ['pop', 'indie pop'], 600, 2, 9],
  ['Okra Tapes', 34_000, ['jazz', 'spiritual jazz'], 520, 3, 12],
  ['Grey Pylon', 150_000, ['post-hardcore', 'math rock'], 480, 3, 14],
  ['Kumo Garden', 60_000, ['ambient', 'japanese', 'kankyo ongaku'], 430, 2, 10],
  ['Rua Augusta Sound', 12_000, ['uk garage', 'brazilian', 'bass music'], 400, 2, 11],
  ['Velvet Atlas', 2_900_000, ['art rock', 'progressive rock'], 360, 4, 20],
  ['Tiziu', 7_500, ['tropicalia', 'psychedelic', 'brazilian'], 330, 1, 7],
  ['Neon Brasa', 520_000, ['baile funk', 'funk carioca', 'brazilian'], 300, 1, 5],
  ['Lagos Night Bus', 48_000, ['afrobeat', 'nigerian', 'funk'], 280, 2, 9],
  ['Static Mother', 9_000, ['drone', 'experimental'], 260, 1, 6],
  ['Pale Harbor', 1_200_000, ['slowcore', 'sadcore'], 240, 3, 13],
  ['Dr. Pinto e os Mansos', 22_000, ['clube da esquina', 'mpb'], 220, 2, 8],
  ['Midnight Dial', 780_000, ['house', 'deep house'], 200, 1, 4],
  ['Coro de Pedra', 3_300, ['folk', 'singer-songwriter', 'brazilian'], 180, 1, 5],
];

function extraArtists() {
  const tags = [['indie'], ['rap'], ['soul'], ['techno'], ['metal'], ['mpb', 'brazilian'], ['k-pop', 'korean'], ['jazz'], ['ambient'], ['reggae', 'dub'], ['city pop', 'japanese'], ['cumbia', 'latin']];
  const out = [];
  for (let i = 0; i < 60; i++) {
    const listeners = Math.round(10 ** (3.6 + ((i * 37) % 30) / 10));
    out.push([`Artista ${i + 21}`, listeners, tags[i % tags.length], Math.max(8, 170 - i * 3), 1 + (i % 3), 2 + (i % 7)]);
  }
  return out;
}

export function mockProfile() {
  const rows = [...SEED, ...extraArtists()];
  const artists = rows.map(([name, listeners, tags, plays]) => ({ name, listeners, tags, plays }));
  const tracks = [], albums = [];
  for (const [name, , , plays, nAlb, nTr] of rows) {
    for (let i = 0; i < nTr; i++) tracks.push({ name: `Faixa ${i + 1}`, artist: name, plays: Math.max(2, Math.round(plays / (i + 2))) });
    for (let i = 0; i < nAlb; i++) albums.push({ name: `Disco ${i + 1}`, artist: name, plays: Math.max(2, Math.round(plays / (i + 1.5))) });
  }
  return { info: { name: 'exemplo', playcount: 21_000, registered: 0 }, artists, tracks, albums };
}
