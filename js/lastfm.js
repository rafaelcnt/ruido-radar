// Cliente mínimo da API do Last.fm: fila com limite de ritmo, novas tentativas e cache local.
const BASE = 'https://ws.audioscrobbler.com/2.0/';
const CACHE_DAYS = 7;

export class LastFmError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

export function createClient(apiKey, { perSecond = 4, concurrency = 3 } = {}) {
  const queue = [];
  let active = 0, lastStart = 0;
  const gap = 1000 / perSecond;

  function pump() {
    while (active < concurrency && queue.length) {
      const wait = Math.max(0, lastStart + gap - Date.now());
      if (wait > 0) { setTimeout(pump, wait); return; }
      lastStart = Date.now();
      const job = queue.shift();
      active++;
      job().finally(() => { active--; pump(); });
    }
  }

  function enqueue(fn) {
    return new Promise((resolve, reject) => {
      queue.push(() => fn().then(resolve, reject));
      pump();
    });
  }

  async function raw(method, params, attempt = 0) {
    const qs = new URLSearchParams({ method, api_key: apiKey, format: 'json', ...params });
    let res;
    try {
      res = await fetch(`${BASE}?${qs}`);
    } catch (e) {
      if (attempt < 2) return raw(method, params, attempt + 1);
      throw new LastFmError(0, 'Sem conexão com o Last.fm.');
    }
    const data = await res.json().catch(() => ({}));
    if (data.error) {
      // 29 = limite de requisições, 8/16 = erro temporário do servidor
      if ([8, 16, 29].includes(data.error) && attempt < 3) {
        await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
        return raw(method, params, attempt + 1);
      }
      throw new LastFmError(data.error, data.message || 'Erro no Last.fm');
    }
    if (!res.ok) throw new LastFmError(res.status, `HTTP ${res.status}`);
    return data;
  }

  const call = (method, params) => enqueue(() => raw(method, params));

  return {
    async userInfo(user) {
      const d = await call('user.getInfo', { user });
      return { name: d.user.name, playcount: +d.user.playcount, registered: +d.user.registered?.unixtime || 0 };
    },
    async topArtists(user, period, limit = 100) {
      const d = await call('user.getTopArtists', { user, period, limit });
      return (d.topartists?.artist || []).map(a => ({ name: a.name, plays: +a.playcount }));
    },
    async topTracks(user, period, pages = 2) {
      const out = [];
      for (let page = 1; page <= pages; page++) {
        const d = await call('user.getTopTracks', { user, period, limit: 1000, page });
        const list = d.toptracks?.track || [];
        out.push(...list.map(t => ({ name: t.name, artist: t.artist?.name, plays: +t.playcount })));
        const total = +(d.toptracks?.['@attr']?.totalPages || 1);
        if (page >= total || list.length < 1000) break;
      }
      return out;
    },
    async topAlbums(user, period) {
      const d = await call('user.getTopAlbums', { user, period, limit: 500 });
      return (d.topalbums?.album || []).map(a => ({ name: a.name, artist: a.artist?.name, plays: +a.playcount }));
    },
    async artistInfo(name) {
      const key = 'radar2:artist:' + name.toLowerCase();
      const cached = readCache(key);
      if (cached) return cached;
      const d = await call('artist.getInfo', { artist: name, autocorrect: 1 });
      const info = {
        listeners: +(d.artist?.stats?.listeners || 0),
        tags: (d.artist?.tags?.tag || []).map(t => t.name),
      };
      writeCache(key, info);
      return info;
    },
  };
}

function readCache(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (v && Date.now() - v.t < CACHE_DAYS * 864e5) return v.d;
  } catch (e) { /* sem cache */ }
  return null;
}

function writeCache(key, d) {
  try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch (e) { /* cheio ou bloqueado */ }
}

// Baixa tudo o que o radar precisa, avisando o progresso de 0 a 1.
export async function fetchProfile(client, user, period, onProgress = () => {}) {
  const info = await client.userInfo(user);
  onProgress(0.03, 'Lendo seus artistas');
  const top = await client.topArtists(user, period, 100);
  if (!top.length) throw new LastFmError(-1, 'Nenhum scrobble nesse período.');

  let done = 0;
  const steps = top.length + 2;
  const tick = label => onProgress(0.05 + 0.95 * (++done / steps), label);

  const [tracks, albums, artists] = await Promise.all([
    client.topTracks(user, period).then(r => { tick('Faixas lidas'); return r; }),
    client.topAlbums(user, period).then(r => { tick('Discos lidos'); return r; }),
    Promise.all(top.map(a => client.artistInfo(a.name)
      .then(i => ({ ...a, ...i }))
      .catch(() => ({ ...a, listeners: 0, tags: [] }))
      .finally(() => tick(`Pesando ${a.name}`)))),
  ]);
  return { info, artists, tracks, albums };
}
