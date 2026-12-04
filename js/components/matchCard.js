// Card de jogo (visual original: compacto → expandido) agora com placar, gols e decisão.
import { escapeHtml, dateParts, formatDateShort, capitalize } from '../utils.js';
import { STAGES, finalScore, winnerOf } from '../tournament.js';

const ICON_PIN = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7-9 13-9 13s-9-6-9-13a9 9 0 1118 0z"/></svg>`;

export const cazeTvIconHTML = (variant) =>
  `<img class="caze-tv-icon caze-tv-icon--${variant}" src="assets/caze-tv.png" alt="Cazé TV" width="24" height="24" loading="lazy" decoding="async" title="Transmissão exclusiva Cazé TV" />`;

/** "2–1", "1–1 (4–3 pên.)", "3–2 prorr." */
export function scoreText(m) {
  const [h, a] = finalScore(m);
  let s = `${h}–${a}`;
  if (m.score.pen) s += ` (${m.score.pen[0]}–${m.score.pen[1]} pên.)`;
  else if (m.score.et) s += ' (prorr.)';
  return s;
}

/** Rótulo curto da fase: "Grupo A · Rodada 1" ou "Oitavas de final". */
export const stageLabel = (m) => (m.stage === 'group' ? `Grupo ${m.group} · Rodada ${m.round}` : STAGES[m.stage]);

export function stageBadgeHTML(m, ctx) {
  if (m.stage !== 'group') {
    return `<span class="match-group match-group--ko">${escapeHtml(STAGES[m.stage])}</span>`;
  }
  const rows = ctx.standings[m.group];
  const list = rows
    .map((r) => `<li><span aria-hidden="true">${ctx.teams[r.code].flag}</span>${r.pos}º ${escapeHtml(ctx.teams[r.code].name)} <b>${r.pts} pts</b></li>`)
    .join('');
  return `<div class="match-group-wrap">
      <button type="button" class="match-group g-${m.group}" aria-expanded="false" aria-haspopup="true" aria-label="Classificação do grupo ${m.group}">Grupo ${m.group}</button>
      <div class="match-group__pop" role="tooltip"><ul class="match-group__pop-list">${list}</ul></div>
    </div>`;
}

function goalsHTML(m) {
  if (!m.goals.length) return '';
  const item = (g) => {
    const tag = g.og ? ' <abbr title="gol contra">(c)</abbr>' : g.pen ? ' <abbr title="pênalti">(p)</abbr>' : '';
    return `<li><span class="match-goals__min">${escapeHtml(g.minute)}'</span> ${escapeHtml(g.player)}${tag}</li>`;
  };
  const side = (s) => `<ul class="match-goals__side match-goals__side--${s}">${m.goals.filter((g) => g.side === s).map(item).join('')}</ul>`;
  return `<div class="match-goals" aria-label="Gols">${side('home')}<span class="match-goals__ball" aria-hidden="true">⚽</span>${side('away')}</div>`;
}

function notesHTML(m, ctx) {
  const notes = [`Intervalo ${m.score.ht[0]}–${m.score.ht[1]}`];
  if (m.score.et) notes.push(`90' ${m.score.ft[0]}–${m.score.ft[1]}`, `Prorrogação ${m.score.et[0]}–${m.score.et[1]}`);
  if (m.score.pen) notes.push(`Pênaltis ${m.score.pen[0]}–${m.score.pen[1]}`);
  if (m.stage !== 'group') {
    const w = ctx.teams[winnerOf(m)];
    notes.push(`<strong>${w.flag} ${escapeHtml(w.name)} ${m.stage === 'final' ? 'campeã' : m.stage === 'third' ? 'fica em 3º' : 'avança'}</strong>`);
  }
  return `<p class="match-notes">${notes.join(' · ')}</p>`;
}

function venueHTML(m, ctx) {
  const s = ctx.stadiums[m.stadium];
  const caze = m.cazeTv ? `<span class="match-venue__caze">${cazeTvIconHTML('venue')}</span>` : '';
  return `<div class="match-venue-row"><button type="button" class="match-venue match-venue--stadium" data-stadium-slug="${escapeHtml(m.stadium)}" aria-label="Ver informações do estádio: ${escapeHtml(s.name)}, ${escapeHtml(s.location)}">${ICON_PIN}<span>${escapeHtml(s.name)} · ${escapeHtml(s.city)}</span></button>${caze}</div>`;
}

function teamHTML(code, side, m, ctx) {
  const t = ctx.teams[code];
  const lost = m.stage !== 'group' && winnerOf(m) !== code ? ' team--lost' : '';
  return `<div class="team team--${side}${lost}" role="button" tabindex="0" data-team="${code}" aria-label="Ver campanha: ${escapeHtml(t.name)}">
      <span class="team-flag" aria-hidden="true">${t.flag}</span>
      <span class="team-name">${escapeHtml(t.name)}</span>
    </div>`;
}

/** Conteúdo expandido do jogo (usado no card e na modal de jogo do chaveamento). */
export function matchDetailsHTML(m, ctx, { showDate = false } = {}) {
  const [h, a] = finalScore(m);
  const { weekday } = dateParts(m.date);
  const when = showDate ? `<span class="match-when">${escapeHtml(capitalize(weekday))} · ${escapeHtml(formatDateShort(m.date))}</span>` : '';
  return `<div class="match-card__led" aria-hidden="true"></div>
    <div class="match-card__inner">
      <div class="match-card__clock-row">
        <div class="match-card__clock-wrap">
          <time class="match-clock" datetime="${m.date}T${m.time}-03:00">${m.time}</time>
          ${m.cazeTv ? cazeTvIconHTML('clock') : ''}
        </div>
        ${stageBadgeHTML(m, ctx)}
        ${when}
      </div>
      <div class="match-teams">
        ${teamHTML(m.home, 'home', m, ctx)}
        <span class="match-score" aria-label="Placar ${h} a ${a}">${h}<i aria-hidden="true">–</i>${a}</span>
        ${teamHTML(m.away, 'away', m, ctx)}
      </div>
      ${goalsHTML(m)}
      ${notesHTML(m, ctx)}
      ${venueHTML(m, ctx)}
    </div>
    <div class="match-card__perforation" aria-hidden="true"></div>`;
}

const isSpotlight = (m) => m.home === 'BRA' || m.away === 'BRA' || m.num === 1 || m.stage === 'final';

export function matchCardHTML(m, ctx) {
  const home = ctx.teams[m.home];
  const away = ctx.teams[m.away];
  const color = m.stage === 'group' ? `var(--group-color-${m.group})` : 'var(--gold)';
  const panelId = `mc-${m.num}`;
  const label = `${m.time}, ${home.name} ${scoreText(m)} ${away.name}`;
  const pen = m.score.pen ? `<span class="match-card__compact-tag">pên.</span>` : m.score.et ? `<span class="match-card__compact-tag">prorr.</span>` : '';
  const [h, a] = finalScore(m);
  return `<article class="match-card${isSpotlight(m) ? ' match-card--spotlight' : ''}" data-num="${m.num}" style="--group-color:${color}" aria-label="${escapeHtml(`${home.name} ${scoreText(m)} ${away.name}, ${stageLabel(m)}`)}">
    <button type="button" class="match-card__compact" aria-expanded="false" aria-controls="${panelId}" aria-label="Abrir jogo: ${escapeHtml(label)}">
      <span class="match-card__compact-time-wrap">
        <span class="match-card__compact-time">${m.time}</span>
        ${m.cazeTv ? cazeTvIconHTML('compact') : ''}
      </span>
      <span class="match-card__compact-mid" aria-hidden="true">
        <span class="match-card__compact-fi">${home.flag}</span>
        <span class="match-card__compact-score">${h}<i>–</i>${a}</span>
        <span class="match-card__compact-fi">${away.flag}</span>
        ${pen}
      </span>
    </button>
    <div class="match-card__body" id="${panelId}" hidden>${matchDetailsHTML(m, ctx)}</div>
  </article>`;
}
