import { LASTFM_API_KEY } from './config.js';
import { createClient, fetchProfile } from './lastfm.js';
import { AXES, QUIZ_IDS, computeAll } from './score.js';
import { QUESTIONS, IDENTITY_LABELS } from './quiz.js';
import { mockProfile } from './mock.js';
import { drawDisc, mountRadar, renderCard } from './radar.js';

{
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const compact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
  const num1 = v => v.toFixed(1).replace('.', ',');
  const pct = v => Math.round(v * 100) + '%';
  const PERIODS = { overall: 'desde sempre', '12month': 'últimos 12 meses', '6month': 'últimos 6 meses', '3month': 'últimos 3 meses' };

  const state = { user: '', period: 'overall', data: null, progress: 0, answers: {}, identity: 2, demo: false, result: null, loadId: 0 };

  // ---------- disco da capa ----------
  const hero = $('#heroDisc');
  const heroValues = { filtro: 2.6, obscuridade: 1.8, profundidade: 3.1, amplitude: 3.6, engajamento: 2.4 };
  const drawHero = () => {
    const w = hero.clientWidth, h = hero.clientHeight;
    if (!w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    hero.width = Math.round(w * dpr); hero.height = Math.round(h * dpr);
    const ctx = hero.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawDisc(ctx, w / 2, h / 2, Math.min(w, h) / 2 * 0.97, AXES, heroValues, { label: 'você?', labels: false });
  };
  const heroObs = new ResizeObserver(drawHero);
  heroObs.observe(hero);
  document.fonts?.ready.then(drawHero);

  // ---------- quiz ----------
  $('#questions').innerHTML = QUESTIONS.map((q, qi) => `
    <fieldset class="q">
      <legend><span class="qn">${qi + 1}</span>${esc(q.q)}</legend>
      <div class="opts">
        ${q.options.map((o, i) => `
          <label class="opt"><input type="radio" name="${q.id}" value="${i}"><span class="lv">${i}</span><span>${esc(o)}</span></label>`).join('')}
      </div>
    </fieldset>`).join('');

  // depois de responder, desce sozinho até a próxima pergunta em aberto (ou até o botão)
  let identityTouched = false;
  const isOpen = fs => fs.classList.contains('identity') ? !identityTouched : !fs.querySelector('input:checked');
  function advanceFrom(fs) {
    const sets = [...document.querySelectorAll('#quiz fieldset')];
    const i = sets.indexOf(fs);
    const next = sets.slice(i + 1).find(isOpen) || sets.find(isOpen) || $('#seeResult');
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => next.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' }), 250);
  }

  $('#questions').addEventListener('change', e => {
    if (e.target.type !== 'radio') return;
    const first = typeof state.answers[e.target.name] !== 'number';
    state.answers[e.target.name] = +e.target.value;
    updateGo();
    if (first) advanceFrom(e.target.closest('fieldset'));
  });

  const idInput = $('#identity');
  const setIdentity = v => { state.identity = v; $('#identityText').textContent = IDENTITY_LABELS[v]; };
  idInput.addEventListener('input', () => setIdentity(+idInput.value));
  idInput.addEventListener('change', () => {
    const first = !identityTouched;
    identityTouched = true;
    if (first) advanceFrom(idInput.closest('fieldset'));
  });
  setIdentity(+idInput.value);

  function updateGo() {
    const answered = QUESTIONS.every(q => typeof state.answers[q.id] === 'number');
    const ready = !!state.data;
    const btn = $('#seeResult');
    btn.disabled = !(answered && ready);
    btn.textContent = !ready ? `Prensando o disco… ${Math.round(state.progress * 100)}%`
      : !answered ? `Responda as ${QUESTIONS.length} perguntas` : 'Ver meu radar';
  }

  function setProgress(p, label) {
    state.progress = p;
    $('#bar').style.width = (p * 100).toFixed(1) + '%';
    $('#progressLabel').textContent = label;
    updateGo();
  }

  // ---------- busca ----------
  const form = $('#form');
  const msg = $('#formMsg');

  const params = new URLSearchParams(location.search);
  if (params.get('u')) $('#user').value = params.get('u');
  if (PERIODS[params.get('p')]) $('#period').value = params.get('p');

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const user = $('#user').value.trim();
    msg.textContent = '';
    if (!user) { msg.textContent = 'Digite um usuário do Last.fm.'; $('#user').focus(); return; }
    if (!LASTFM_API_KEY || LASTFM_API_KEY.startsWith('COLE')) {
      msg.textContent = 'Este site ainda não tem uma chave da API do Last.fm configurada (js/config.js). Enquanto isso, veja o exemplo.';
      return;
    }
    Object.assign(state, { user, period: $('#period').value, data: null, demo: false });
    const id = ++state.loadId;
    showQuiz();
    setProgress(0, 'Procurando seu perfil');
    try {
      const data = await fetchProfile(createClient(LASTFM_API_KEY), user, state.period, (p, l) => id === state.loadId && setProgress(p, l));
      if (id !== state.loadId) return;
      state.data = data;
      state.user = data.info.name;
      setProgress(1, 'Disco prensado');
    } catch (err) {
      if (id !== state.loadId) return;
      $('#quiz').hidden = true;
      msg.textContent = err.code === 6 ? `Não achei o usuário “${user}” no Last.fm.`
        : err.code === 10 || err.code === 26 ? 'A chave da API do Last.fm é inválida ou foi suspensa.'
        : err.code === -1 ? `“${user}” não tem scrobbles em ${PERIODS[state.period]}.`
        : `Algo deu errado no Last.fm (${err.message}). Tente de novo em instantes.`;
      $('#start').scrollIntoView({ behavior: 'smooth' });
    }
  });

  $('#demo').addEventListener('click', () => {
    state.loadId++;
    Object.assign(state, { user: 'exemplo', period: 'overall', data: mockProfile(), demo: true, answers: { f1: 3, f2: 2, f3: 3, e1: 2, e2: 3, e3: 2 } });
    setIdentity(3); idInput.value = 3;
    syncRadios();
    showResult();
  });

  function syncRadios() {
    for (const q of QUESTIONS) {
      for (const r of document.querySelectorAll(`input[name="${q.id}"]`)) r.checked = +r.value === state.answers[q.id];
    }
  }

  function showQuiz() {
    $('#result').hidden = true;
    $('#quiz').hidden = false;
    $('#progressWrap').hidden = state.demo;
    updateGo();
    $('#quiz').scrollIntoView({ behavior: 'smooth' });
  }

  $('#seeResult').addEventListener('click', showResult);

  // ---------- resultado ----------
  const radar = mountRadar($('#radar'), AXES, () => ({ values: state.result?.values || {}, label: state.user }));

  function showResult() {
    const r = computeAll({ ...state.data, answers: state.answers });
    state.result = r;
    $('#quiz').hidden = true;
    $('#result').hidden = false;

    $('#who').textContent = `${state.demo ? 'Perfil de exemplo, com artistas inventados' : state.user} · ${PERIODS[state.period]}`;
    $('#profileName').textContent = r.profile.name;
    $('#profileText').textContent = r.profile.key === 'completo' ? r.profile.text
      : `${r.profile.text} Seu eixo mais curto: ${r.profile.weakest.toLowerCase()}.`;
    $('#identityValue').textContent = state.identity;
    $('#identityDesc').textContent = IDENTITY_LABELS[state.identity];
    $('#identityBar').style.width = (state.identity / 4 * 100) + '%';

    $('#notes').innerHTML = AXES.map(a => noteHTML(a, r)).join('');
    $('#warnings').innerHTML = warnings(r).map(w => `<p class="warn">${w}</p>`).join('');
    $('#genres').innerHTML = bars(r.amplitude?.genres || [], 8);
    $('#regions').innerHTML = bars(r.amplitude?.regions || [], 9);

    const u = new URL(location.href);
    u.search = state.demo ? '' : `?u=${encodeURIComponent(state.user)}&p=${state.period}`;
    u.hash = '';
    history.replaceState(null, '', u);

    $('#result').scrollIntoView({ behavior: 'smooth' });
    requestAnimationFrame(() => radar.animate());
  }

  function evidence(a, r) {
    // média das respostas e a resposta que mais puxou a nota para cima
    const quizNote = ids => {
      const vals = ids.map(id => state.answers[id]);
      const best = ids[vals.indexOf(Math.max(...vals))];
      const q = QUESTIONS.find(x => x.id === best);
      return `Média das suas três respostas: <b>${vals.join(', ').replace(/, (\d)$/, ' e $1')}</b>.
          <span class="ev">A que mais pesou: “${esc(q.options[state.answers[best]])}”</span>`;
    };
    switch (a.id) {
      case 'obscuridade': {
        const o = r.obscuridade;
        if (!o) return 'Sem dados de ouvintes.';
        return `Mediana de <b>${compact.format(o.median)}</b> ouvintes por artista no seu topo. <b>${pct(o.deepShare)}</b> dos seus scrobbles vão para artistas com até 100 mil ouvintes.
          <span class="ev">Mais escondidos: ${o.obscure.map(x => `${esc(x.name)} <i>${compact.format(x.listeners)}</i>`).join(' · ')}</span>`;
      }
      case 'profundidade': {
        const p = r.profundidade;
        if (!p) return 'Sem dados de faixas.';
        return `Em <b>${p.deepCount}</b> dos seus ${p.n} artistas mais ouvidos você vai fundo (3+ discos e 15+ faixas). Em <b>${p.shallowCount}</b>, fica em até cinco faixas.
          ${p.deep.length ? `<span class="ev">Mais a fundo: ${p.deep.map(x => `${esc(x.name)} <i>${x.tracks} faixas, ${x.albums} discos</i>`).join(' · ')}</span>` : ''}
          <span class="ev">O teto aqui é 3,5: conhecer a genealogia de uma cena não aparece em scrobble.</span>`;
      }
      case 'amplitude': {
        const m = r.amplitude;
        if (!m) return 'Seus artistas não têm tags suficientes.';
        return `Você ouve o equivalente a <b>${num1(m.genresN)}</b> gêneros e <b>${num1(m.regionsN)}</b> regiões em partes iguais. Gêneros valem 70% da nota; lugares e línguas, 30%.`;
      }
      case 'filtro': return quizNote(QUIZ_IDS.filtro);
      case 'engajamento': return quizNote(QUIZ_IDS.engajamento);
    }
    return '';
  }

  function noteHTML(a, r) {
    const v = r.values[a.id];
    return `<article class="note">
      <header><h3>${a.name}</h3><span class="src ${a.source}">${a.source === 'dados' ? 'medido no Last.fm' : 'quiz'}</span></header>
      <div class="val"><span class="big">${num1(v)}</span><span class="of">de 4</span></div>
      <div class="meter" aria-hidden="true"><span style="width:${(v / 4) * 100}%"></span></div>
      <div class="ends"><span>${a.low}</span><span>${a.high}</span></div>
      <p>${evidence(a, r)}</p>
    </article>`;
  }

  function warnings(r) {
    const out = [];
    const br = r.amplitude?.brShare || 0;
    if (br >= 0.15) out.push(`<b>${pct(br)} do seu ouvir é música brasileira.</b> O Last.fm tem pouco público no Brasil, então artistas brasileiros aparecem com menos ouvintes do que têm de fato, e sua obscuridade sai mais alta do que é.`);
    if (r.amplitude && r.amplitude.tagged / r.amplitude.total < 0.6) out.push('Muitos dos seus artistas não têm tags de gênero no Last.fm, então a amplitude pode estar subestimada.');
    if (state.data?.info?.playcount < 500) out.push('Com menos de 500 scrobbles, o radar ainda é um esboço.');
    return out;
  }

  function bars(shares, max) {
    const top = shares.slice(0, max);
    const peak = top[0]?.[1] || 1;
    return top.map(([k, p]) => `<div class="bar"><span class="k">${esc(k)}</span><span class="track"><span style="width:${(p / peak) * 100}%"></span></span><span class="p">${pct(p)}</span></div>`).join('');
  }

  // ---------- ações ----------
  $('#download').addEventListener('click', async () => {
    await document.fonts?.ready;
    const card = renderCard(AXES, {
      values: state.result.values, user: state.user, periodLabel: PERIODS[state.period],
      profile: state.result.profile.name, identity: state.identity, site: location.host || 'ruído',
    });
    card.toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `ruido-${state.user}.png`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }, 'image/png');
  });

  $('#copy').addEventListener('click', async e => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(location.href);
      btn.textContent = 'Link copiado';
    } catch (err) {
      btn.textContent = 'Copie da barra de endereço';
    }
    setTimeout(() => (btn.textContent = 'Copiar link'), 2200);
  });

  $('#adjust').addEventListener('click', () => { syncRadios(); showQuiz(); });
  $('#again').addEventListener('click', () => {
    $('#result').hidden = true;
    $('#start').scrollIntoView({ behavior: 'smooth' });
    $('#user').focus({ preventScroll: true });
  });
}
