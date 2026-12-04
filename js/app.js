// Entrada: carrega os JSON, monta as abas e liga as modais.
import { $, escapeHtml, dateParts, formatDateShort, capitalize } from './utils.js';
import { allStandings, teamFinish, STAGES } from './tournament.js';
import { openModal, initModals } from './modal.js';
import { matchDetailsHTML, scoreText, stageLabel, cazeTvIconHTML } from './components/matchCard.js';
import { initMatchesView, bindMatchInteractions } from './views/matches.js';
import { initGroupsView } from './views/groups.js';
import { initBracketView } from './views/bracket.js';
import { initStatsView } from './views/stats.js';

const TABS = ['jogos', 'grupos', 'mata-mata', 'estatisticas'];
const TAB_VIEW = { jogos: 'view-jogos', grupos: 'view-grupos', 'mata-mata': 'view-mata', estatisticas: 'view-estatisticas' };

async function loadData() {
  const get = (f) => fetch(`data/${f}.json`).then((r) => {
    if (!r.ok) throw new Error(`Falha ao carregar ${f}.json (${r.status})`);
    return r.json();
  });
  const [teams, stadiums, matches, awards] = await Promise.all(['teams', 'stadiums', 'matches', 'awards'].map(get));
  return { teams, stadiums, matches, awards, standings: allStandings(matches, teams) };
}

/* ─── Abas (com #hash para links diretos e botão voltar) ─── */
function showTab(tab, { focus = false } = {}) {
  if (!TABS.includes(tab)) tab = 'jogos';
  for (const t of TABS) {
    const btn = $(`#tab-${t}`);
    const on = t === tab;
    btn.setAttribute('aria-selected', String(on));
    btn.tabIndex = on ? 0 : -1;
    $(`#${TAB_VIEW[t]}`).hidden = !on;
  }
  if (focus) $(`#tab-${tab}`).focus();
}
function initTabs() {
  const bar = $('#tabBar');
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('[role="tab"]');
    if (btn) location.hash = btn.dataset.tab;
  });
  bar.addEventListener('keydown', (e) => {
    const i = TABS.indexOf(location.hash.slice(1) || 'jogos');
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { location.hash = TABS[(i + d + TABS.length) % TABS.length]; requestAnimationFrame(() => showTab(location.hash.slice(1), { focus: true })); }
  });
  window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));
  showTab(location.hash.slice(1));
}

/* ─── Modais de detalhe ─── */
function teamModalHTML(code, ctx) {
  const t = ctx.teams[code];
  const row = ctx.standings[t.group].find((r) => r.code === code);
  const ms = ctx.matches.filter((m) => m.home === code || m.away === code);
  const goals = ms.flatMap((m) => m.goals.filter((g) => !g.og && (g.side === 'home' ? m.home : m.away) === code));
  const rows = ms.map((m) => {
    const { weekday } = dateParts(m.date);
    return `<button type="button" class="team-phase-modal__row" data-num="${m.num}" aria-label="${escapeHtml(`${stageLabel(m)}: ${ctx.teams[m.home].name} ${scoreText(m)} ${ctx.teams[m.away].name}`)}">
      <div class="team-phase-modal__partida">
        <span class="team-phase-modal__rodada-lbl">${escapeHtml(stageLabel(m))}</span>
        <div class="team-phase-modal__flags" aria-hidden="true">
          <span class="team-phase-modal__fi">${ctx.teams[m.home].flag}</span>
          <span class="team-phase-modal__score">${escapeHtml(scoreText(m))}</span>
          <span class="team-phase-modal__fi">${ctx.teams[m.away].flag}</span>
          ${m.cazeTv ? cazeTvIconHTML('modal') : ''}
        </div>
      </div>
      <div class="team-phase-modal__when">
        <span class="team-phase-modal__when-date">${escapeHtml(formatDateShort(m.date))}</span><span class="team-phase-modal__when-dot" aria-hidden="true">·</span>
        <span class="team-phase-modal__when-wd">${escapeHtml(capitalize(weekday))}</span><span class="team-phase-modal__when-dot" aria-hidden="true">·</span>
        <span class="team-phase-modal__when-time">${m.time}</span>
      </div>
    </button>`;
  }).join('');
  const scorers = Object.entries(goals.reduce((o, g) => ((o[g.player] = (o[g.player] || 0) + 1), o), {}))
    .sort((a, b) => b[1] - a[1]).map(([p, n]) => `${escapeHtml(p)} (${n})`).join(', ');
  return `<div class="team-summary">
      <p class="team-summary__finish">${escapeHtml(teamFinish(code, ctx.matches))}</p>
      <p class="team-summary__line">Grupo ${t.group}: ${row.pos}º lugar · ${row.pts} pts · ${row.w}V ${row.d}E ${row.l}D · ${row.gf} GP ${row.ga} GC</p>
      ${scorers ? `<p class="team-summary__line">Gols: ${scorers}</p>` : ''}
    </div>${rows}`;
}

function makeActions(ctx) {
  return {
    openTeam(code, { stacked = false } = {}) {
      const t = ctx.teams[code];
      $('#teamPhaseTitle').innerHTML = `<a class="team-phase-modal__title-link" href="${escapeHtml(t.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram da seleção ${escapeHtml(t.name)} (abre em nova aba)">${escapeHtml(t.name)}</a>`;
      $('#teamPhaseBody').innerHTML = teamModalHTML(code, ctx);
      openModal('teamPhaseModal', { stacked });
    },
    openStadium(slug) {
      const s = ctx.stadiums[slug];
      const games = ctx.matches.filter((m) => m.stadium === slug).length;
      $('#stadiumModalTitle').textContent = s.name;
      $('#stadiumModalBody').innerHTML = `<div class="stadium-modal__hero"><img class="stadium-modal__img" src="assets/stadiums/${escapeHtml(s.img)}" alt="${escapeHtml(s.name)}" width="1200" height="675" loading="lazy" decoding="async" /></div>
        <div class="stadium-modal__meta"><p class="stadium-modal__loc">${escapeHtml(s.location)}</p><p class="stadium-modal__cap">Capacidade: ${escapeHtml(s.capacity)} · ${games} jogos na Copa</p></div>`;
      openModal('stadiumModal', { stacked: true });
    },
    openMatch(num) {
      const m = ctx.matches.find((x) => x.num === num);
      $('#matchModalTitle').textContent = m.stage === 'group' ? `Jogo ${m.num} · Grupo ${m.group}` : `Jogo ${m.num} · ${STAGES[m.stage]}`;
      $('#matchModalBody').innerHTML = `<article class="match-card is-expanded" style="--group-color:${m.stage === 'group' ? `var(--group-color-${m.group})` : 'var(--gold)'}"><div class="match-card__body">${matchDetailsHTML(m, ctx, { showDate: true })}</div></article>`;
      openModal('matchModal', { stacked: true });
    },
  };
}

/* ─── Menu Seleções, legenda de grupos e rodapé (identidade original) ─── */
function initNationsMenu(ctx) {
  const list = Object.entries(ctx.teams).sort((a, b) => a[1].name.localeCompare(b[1].name, 'pt'));
  $('#nationsMenuList').innerHTML = list.map(([c, t]) => `
    <button type="button" class="nations-menu__btn" data-code="${c}" aria-label="Ver campanha de ${escapeHtml(t.name)}, grupo ${t.group}">
      <span class="nations-menu__flag" aria-hidden="true">${t.flag}</span>
      <span class="nations-menu__name">${escapeHtml(t.name)}</span>
      <span class="nations-menu__group g-${t.group}" aria-hidden="true">${t.group}</span>
    </button>`).join('');
  $('#openNationsMenu').addEventListener('click', () => openModal('nationsMenu'));
  $('#nationsMenuList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-code]');
    if (b) ctx.actions.openTeam(b.dataset.code, { stacked: true });
  });
}

function initLegend(ctx) {
  const mqTiles = window.matchMedia('(max-width: 639px)');
  const body = (g) => `<ol class="legend-item__teams">${ctx.standings[g].map((r) => `<li class="st-row--${r.status}"><span class="legend-item__flag" aria-hidden="true">${ctx.teams[r.code].flag}</span>${r.pos}º ${escapeHtml(ctx.teams[r.code].name)} · ${r.pts} pts</li>`).join('')}</ol>`;
  const legend = $('#legendGrid');
  legend.innerHTML = Object.keys(ctx.standings).map((g) => `
    <div class="legend-item g-${g}">
      <button type="button" class="legend-item__tile" data-legend-tile="${g}" aria-haspopup="dialog" aria-label="Abrir grupo ${g}"><span class="legend-item__tile-letter" aria-hidden="true">${g}</span></button>
      <button type="button" class="legend-item__head" id="legend-btn-${g}" aria-expanded="false" aria-controls="legend-panel-${g}">
        <span class="legend-dot" style="background:var(--group-color);color:var(--group-color)"></span>
        <span class="legend-item__title">Grupo ${g}</span><span class="legend-item__chev" aria-hidden="true">▼</span>
      </button>
      <div class="legend-item__panel" id="legend-panel-${g}" role="region" aria-labelledby="legend-btn-${g}" hidden>${body(g)}</div>
    </div>`).join('');
  legend.addEventListener('click', (e) => {
    const tile = e.target.closest('[data-legend-tile]');
    if (tile && mqTiles.matches) {
      const g = tile.dataset.legendTile;
      $('#legendGroupModalLetter').textContent = g;
      $('#legendGroupModalBody').innerHTML = body(g);
      return openModal('legendGroupModal');
    }
    const head = e.target.closest('.legend-item__head');
    if (!head || mqTiles.matches) return;
    const item = head.closest('.legend-item');
    const was = item.classList.contains('is-open');
    legend.querySelectorAll('.legend-item').forEach((el) => {
      el.classList.remove('is-open');
      el.querySelector('.legend-item__head').setAttribute('aria-expanded', 'false');
      el.querySelector('.legend-item__panel').hidden = true;
    });
    if (!was) {
      item.classList.add('is-open');
      head.setAttribute('aria-expanded', 'true');
      item.querySelector('.legend-item__panel').hidden = false;
    }
  });
}

function initFooter(ctx) {
  const el = $('#footerNations');
  el.innerHTML = Object.values(ctx.teams).sort((a, b) => a.name.localeCompare(b.name, 'pt')).map((t) => `
    <a class="footer-nations__item" href="${escapeHtml(t.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Instagram da seleção ${escapeHtml(t.name)} (abre em nova aba)">
      <span class="footer-nations__tooltip" aria-hidden="true">${escapeHtml(t.name)}</span>
      <img class="footer-nations__img" src="${escapeHtml(t.logo)}" alt="" width="40" height="40" loading="lazy" decoding="async" />
    </a>`).join('');
}

async function main() {
  initModals();
  initTabs();
  let ctx;
  try {
    ctx = await loadData();
  } catch (err) {
    $('#main').innerHTML = `<p class="empty-state">Não foi possível carregar os dados. Verifique a conexão e recarregue a página.<br><small>${escapeHtml(err.message)}</small></p>`;
    throw err;
  }
  ctx.actions = makeActions(ctx);
  initMatchesView(ctx);
  initGroupsView(ctx);
  initBracketView(ctx);
  initStatsView(ctx);
  initNationsMenu(ctx);
  initLegend(ctx);
  initFooter(ctx);
  // Modal de jogo e ficha da seleção: times e estádios clicáveis; linhas da campanha abrem o jogo.
  bindMatchInteractions($('#matchModalBody'), { ...ctx, actions: { ...ctx.actions, openTeam: (c) => ctx.actions.openTeam(c, { stacked: true }) } });
  $('#teamPhaseBody').addEventListener('click', (e) => {
    const row = e.target.closest('[data-num]');
    if (row) ctx.actions.openMatch(Number(row.dataset.num));
  });
}

main();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW:', e)));
}
