// Aba "Estatísticas": números da edição, prêmios, artilharia, assistências, seleção do torneio e curiosidades.
import { $, escapeHtml } from '../utils.js';
import { finalScore, topScorers } from '../tournament.js';

function summary(ctx) {
  const ms = ctx.matches;
  const goals = ms.reduce((n, m) => n + finalScore(m)[0] + finalScore(m)[1], 0);
  const biggest = ms.reduce((best, m) => {
    const [h, a] = finalScore(m);
    return Math.abs(h - a) > best.diff ? { diff: Math.abs(h - a), m } : best;
  }, { diff: -1 }).m;
  const all = ms.flatMap((m) => m.goals);
  const t = (c) => `${ctx.teams[c].flag} ${ctx.teams[c].name}`;
  const [bh, ba] = finalScore(biggest);
  return [
    [ms.length, 'jogos'],
    [goals, 'gols'],
    [(goals / ms.length).toFixed(2).replace('.', ','), 'gols por jogo'],
    [ms.filter((m) => m.score.et).length, 'prorrogações'],
    [ms.filter((m) => m.score.pen).length, 'decisões por pênaltis'],
    [all.filter((g) => g.pen).length, 'gols de pênalti'],
    [all.filter((g) => g.og).length, 'gols contra'],
    [`${bh}–${ba}`, `maior goleada: ${t(biggest.home)} × ${t(biggest.away)}`],
  ];
}

const teamTag = (code, ctx) => `<span class="tag-team"><span aria-hidden="true">${ctx.teams[code].flag}</span> ${escapeHtml(ctx.teams[code].name)}</span>`;

function rankingHTML(rows, ctx, valueKey, valueLabel) {
  let rank = 0;
  let prev = null;
  return `<ol class="rank">${rows.map((r, i) => {
    if (r[valueKey] !== prev) { rank = i + 1; prev = r[valueKey]; }
    return `<li class="rank__i${rank === 1 ? ' rank__i--top' : ''}">
      <span class="rank__pos">${rank}º</span>
      <span class="rank__who"><span class="rank__player">${escapeHtml(r.player)}</span>${teamTag(r.team, ctx)}</span>
      <span class="rank__val">${r[valueKey]}<small> ${valueLabel}${r.pens ? ` · ${r.pens} pên.` : ''}</small></span>
    </li>`;
  }).join('')}</ol>`;
}

export function initStatsView(ctx) {
  const { awards } = ctx;
  const scorers = topScorers(ctx.matches).filter((r) => r.goals >= 3);
  const awardCards = awards.awards.map((a) => `
    <article class="award award--${a.id}">
      <h3 class="award__title">${escapeHtml(a.title)}</h3>
      <p class="award__sub">${escapeHtml(a.subtitle)}</p>
      <p class="award__who">${a.player ? `<strong>${escapeHtml(a.player)}</strong>` : ''}${teamTag(a.team, ctx)}</p>
      ${a.extra ? `<p class="award__extra">${escapeHtml(a.extra)}</p>` : ''}
    </article>`).join('');
  const xi = awards.bestXI.lines.map((line) => `<div class="pitch__line">${line.map((p) => `
      <span class="pitch__p"><span class="pitch__flag" aria-hidden="true">${ctx.teams[p.team].flag}</span><span class="pitch__name">${escapeHtml(p.player)}</span></span>`).join('')}</div>`).join('');

  $('#view-estatisticas').innerHTML = `
    <h2 class="view-title">A Copa em números</h2>
    <div class="kpis">${summary(ctx).map(([v, l]) => `<div class="kpi"><span class="kpi__v">${escapeHtml(v)}</span><span class="kpi__l">${escapeHtml(l)}</span></div>`).join('')}</div>

    <h2 class="view-title">Prêmios oficiais</h2>
    <div class="awards">${awardCards}</div>

    <div class="stats-cols">
      <section aria-labelledby="scorersTitle">
        <h2 class="view-title" id="scorersTitle">Artilharia</h2>
        ${rankingHTML(scorers, ctx, 'goals', 'gols')}
        <p class="view-note">Jogadores com 3 ou mais gols. Gols contra não contam.</p>
      </section>
      <section aria-labelledby="assistsTitle">
        <h2 class="view-title" id="assistsTitle">Assistências</h2>
        ${rankingHTML(awards.assists, ctx, 'assists', 'assist.')}
      </section>
    </div>

    <h2 class="view-title">Seleção do torneio <small>${escapeHtml(awards.bestXI.formation)}</small></h2>
    <div class="pitch" role="img" aria-label="${escapeHtml(`Seleção do torneio: ${awards.bestXI.lines.flat().map((p) => p.player).join(', ')}`)}">${xi}</div>
    <p class="view-note">${escapeHtml(awards.bestXI.note)}</p>

    <h2 class="view-title">Resumo e curiosidades</h2>
    <ul class="facts">${awards.facts.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>

    <details class="sources"><summary>Fontes dos dados</summary>
      <ul>${awards.sources.map((s) => `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.label)}</a></li>`).join('')}</ul>
    </details>`;
}
