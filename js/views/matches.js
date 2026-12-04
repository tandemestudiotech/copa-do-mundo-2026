// Aba "Jogos": agenda por dia (visual original) + busca e filtros por fase/seleção + calendário.
import { $, escapeHtml, normalize, dateParts, formatDateLong, MONTHS_ABBR, MONTHS_PT } from '../utils.js';
import { STAGES } from '../tournament.js';
import { matchCardHTML } from '../components/matchCard.js';
import { openModal, closeModal } from '../modal.js';

const PHASES = [
  ['all', 'Todos'], ['group', 'Grupos'], ['r32', '16-avos'], ['r16', 'Oitavas'],
  ['qf', 'Quartas'], ['sf', 'Semis'], ['final', 'Finais'],
];
const state = { phase: 'all', team: '', q: '' };

/** Seção do separador: rodada 1–3 da fase de grupos ou a fase do mata-mata. */
const sectionOf = (m) => (m.stage === 'group' ? `r${m.round}` : m.stage === 'third' ? 'final' : m.stage);
const SECTION_LABEL = { r1: 'Rodada 1', r2: 'Rodada 2', r3: 'Rodada 3', ...STAGES, final: 'Disputa de 3º e Final' };

function searchText(m, ctx) {
  const t = (c) => `${ctx.teams[c].name} ${ctx.teams[c].en}`;
  const s = ctx.stadiums[m.stadium];
  return normalize(`${t(m.home)} ${t(m.away)} ${m.goals.map((g) => g.player).join(' ')} ${s.name} ${s.city} grupo ${m.group || ''} ${STAGES[m.stage]}`);
}

function filtered(ctx) {
  const q = normalize(state.q.trim());
  return ctx.matches.filter((m) =>
    (state.phase === 'all' || (state.phase === 'final' ? ['third', 'final'].includes(m.stage) : m.stage === state.phase)) &&
    (!state.team || m.home === state.team || m.away === state.team) &&
    (!q || ctx.searchIndex.get(m.num).includes(q)));
}

const isFiltering = () => state.phase !== 'all' || state.team || state.q.trim();

function render(ctx) {
  const main = $('#main');
  const list = filtered(ctx);
  const byDay = new Map();
  for (const m of list) (byDay.get(m.date) || byDay.set(m.date, []).get(m.date)).push(m);
  const open = isFiltering() ? ' open' : '';
  let html = '';
  let prevSection = null;
  [...byDay.entries()].forEach(([date, ms], i) => {
    const section = sectionOf(ms[0]);
    if (section !== prevSection) {
      const mod = /^r[123]$/.test(section) ? section : 'ko';
      html += `<div class="wc-rodada-sep wc-rodada-sep--${mod}" role="separator"><span class="wc-rodada-sep__line" aria-hidden="true"></span><div class="wc-rodada-sep__stack"><span class="wc-rodada-sep__badge">${escapeHtml(SECTION_LABEL[section])}</span></div></div>`;
      prevSection = section;
    }
    const { day, month, weekday } = dateParts(date);
    html += `<section class="day-block" id="dia-${date}" style="animation-delay:${Math.min(i, 12) * 0.04}s">
      <details class="day-header"${open}>
        <summary class="day-header__summary" aria-label="Ver ou ocultar jogos — ${formatDateLong(date)}">
          <span class="day-header__summary-inner">
            <span class="day-number"></span>
            <span class="day-info"><span class="day-weekday">${weekday}</span><span class="day-name">${formatDateLong(date)}</span></span>
            <span class="day-date-badge"><span class="day-date-badge__d">${day}</span><span class="day-date-badge__m">${MONTHS_ABBR[month - 1]}</span></span>
          </span>
        </summary>
        <div class="matches-grid">${ms.map((m) => matchCardHTML(m, ctx)).join('')}</div>
      </details>
    </section>`;
  });
  main.innerHTML = html || '<p class="empty-state">Nenhum jogo encontrado com esses filtros.</p>';
  const count = $('#matchCount');
  count.textContent = isFiltering() ? `${list.length} de ${ctx.matches.length} jogos` : `${ctx.matches.length} jogos · ${byDay.size} dias`;
  $('#clearFilters').hidden = !isFiltering();
}

function renderToolbar(ctx) {
  const teamOpts = Object.entries(ctx.teams)
    .sort((a, b) => a[1].name.localeCompare(b[1].name, 'pt'))
    .map(([c, t]) => `<option value="${c}">${t.flag} ${escapeHtml(t.name)}</option>`)
    .join('');
  $('#matchFilters').innerHTML = `
    <div class="filters__row">
      <label class="filters__search"><span class="visually-hidden">Buscar</span>
        <input type="search" id="matchSearch" placeholder="Buscar seleção, jogador ou estádio" autocomplete="off" enterkeyhint="search" />
      </label>
      <label class="filters__select"><span class="visually-hidden">Seleção</span>
        <select id="teamFilter"><option value="">Todas as seleções</option>${teamOpts}</select>
      </label>
    </div>
    <div class="filters__chips" role="group" aria-label="Filtrar por fase">
      ${PHASES.map(([v, l]) => `<button type="button" class="chip" data-phase="${v}" aria-pressed="${v === state.phase}">${l}</button>`).join('')}
    </div>
    <div class="filters__meta">
      <span id="matchCount" aria-live="polite"></span>
      <button type="button" class="link-btn" id="clearFilters" hidden>Limpar filtros</button>
      <button type="button" class="link-btn" id="openDaysMenu" aria-haspopup="dialog">📅 Calendário</button>
    </div>`;
}

export function setTeamFilter(code, ctx) {
  state.team = code;
  $('#teamFilter').value = code;
  render(ctx);
}

function renderCalendar(ctx) {
  const sections = new Map(ctx.matches.map((m) => [m.date, sectionOf(m)]));
  const month = (y, mo, from, to) => {
    const first = new Date(Date.UTC(y, mo - 1, 1));
    const offset = (first.getUTCDay() + 6) % 7;
    const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    let cells = '';
    for (let i = 0; i < Math.ceil((offset + days) / 7) * 7; i++) {
      const d = i - offset + 1;
      if (d < 1 || d > days) { cells += '<div class="days-cal__pad" aria-hidden="true"></div>'; continue; }
      const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const sec = sections.get(iso);
      if (sec && d >= from && d <= to) {
        const mod = /^r[123]$/.test(sec) ? sec : 'ko';
        cells += `<button type="button" class="days-cal__pick days-cal__pick--${mod}" data-date="${iso}" aria-label="Jogos de ${d} de ${MONTHS_PT[mo - 1]}, ${escapeHtml(SECTION_LABEL[sec])}">
          <span class="days-cal__pick-num" aria-hidden="true">${d}</span><span class="days-cal__pick-wd" aria-hidden="true">${dateParts(iso).wd}</span></button>`;
      } else cells += `<div class="days-cal__muted" aria-hidden="true"><span class="days-cal__pick-num">${d}</span></div>`;
    }
    const dow = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((l) => `<div class="days-cal__dow-cell">${l}</div>`).join('');
    return `<div class="days-cal"><div class="days-cal__title">${MONTHS_PT[mo - 1]} 2026</div><div class="days-cal__dow">${dow}</div><div class="days-cal__cells">${cells}</div></div>`;
  };
  $('#daysMenuList').innerHTML = month(2026, 6, 11, 30) + month(2026, 7, 1, 19) + `
    <div class="days-cal__legend" aria-label="Legenda">
      <span class="days-cal__leg days-cal__leg--r1"><span class="days-cal__leg-dot"></span>Rodada 1</span>
      <span class="days-cal__leg days-cal__leg--r2"><span class="days-cal__leg-dot"></span>Rodada 2</span>
      <span class="days-cal__leg days-cal__leg--r3"><span class="days-cal__leg-dot"></span>Rodada 3</span>
      <span class="days-cal__leg days-cal__leg--ko"><span class="days-cal__leg-dot"></span>Mata-mata</span>
    </div>`;
}

function setExpanded(card, expanded) {
  if (expanded) document.querySelectorAll('#main .match-card.is-expanded').forEach((c) => c !== card && setExpanded(c, false));
  card.classList.toggle('is-expanded', expanded);
  card.querySelector('.match-card__body').hidden = !expanded;
  card.querySelector('.match-card__compact').setAttribute('aria-expanded', String(expanded));
}

const closeGroupPops = () => document.querySelectorAll('.match-group-wrap.is-expanded').forEach((w) => {
  w.classList.remove('is-expanded');
  w.querySelector('.match-group').setAttribute('aria-expanded', 'false');
});

/** Cliques em times, estádios e popover de grupo — vale para qualquer container de cards. */
export function bindMatchInteractions(root, ctx) {
  const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
  root.addEventListener('click', (e) => {
    const compact = e.target.closest('.match-card__compact');
    if (compact) {
      const card = compact.closest('.match-card');
      closeGroupPops();
      setExpanded(card, !card.classList.contains('is-expanded'));
      return;
    }
    const groupBtn = e.target.closest('button.match-group');
    if (groupBtn && !hoverMq.matches) {
      const wrap = groupBtn.closest('.match-group-wrap');
      const was = wrap.classList.contains('is-expanded');
      closeGroupPops();
      wrap.classList.toggle('is-expanded', !was);
      groupBtn.setAttribute('aria-expanded', String(!was));
      return;
    }
    const venue = e.target.closest('[data-stadium-slug]');
    if (venue) return ctx.actions.openStadium(venue.dataset.stadiumSlug);
    const team = e.target.closest('[data-team]');
    if (team) ctx.actions.openTeam(team.dataset.team);
  });
  root.addEventListener('keydown', (e) => {
    const team = e.target.closest('[data-team][role="button"]');
    if (team && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      ctx.actions.openTeam(team.dataset.team);
    }
  });
}

export function initMatchesView(ctx) {
  ctx.searchIndex = new Map(ctx.matches.map((m) => [m.num, searchText(m, ctx)]));
  renderToolbar(ctx);
  renderCalendar(ctx);
  render(ctx);

  let t;
  $('#matchSearch').addEventListener('input', (e) => {
    clearTimeout(t);
    t = setTimeout(() => { state.q = e.target.value; render(ctx); }, 120);
  });
  $('#teamFilter').addEventListener('change', (e) => setTeamFilter(e.target.value, ctx));
  $('#matchFilters').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-phase]');
    if (chip) {
      state.phase = chip.dataset.phase;
      document.querySelectorAll('#matchFilters [data-phase]').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      render(ctx);
    }
    if (e.target.closest('#clearFilters')) {
      Object.assign(state, { phase: 'all', team: '', q: '' });
      $('#matchSearch').value = '';
      $('#teamFilter').value = '';
      document.querySelectorAll('#matchFilters [data-phase]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.phase === 'all')));
      render(ctx);
    }
    if (e.target.closest('#openDaysMenu')) openModal('daysMenu');
  });
  $('#daysMenuList').addEventListener('click', (e) => {
    const pick = e.target.closest('[data-date]');
    if (!pick) return;
    closeModal();
    if (!document.getElementById(`dia-${pick.dataset.date}`)) $('#clearFilters').click();
    const block = document.getElementById(`dia-${pick.dataset.date}`);
    block.querySelector('details').open = true;
    requestAnimationFrame(() => block.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  });
  bindMatchInteractions($('#main'), ctx);
  document.addEventListener('click', (e) => { if (!e.target.closest('.match-group-wrap')) closeGroupPops(); });
}
