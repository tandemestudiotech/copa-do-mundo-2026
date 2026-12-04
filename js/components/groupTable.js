import { escapeHtml } from '../utils.js';

const STATUS = { q: 'Classificado', q3: 'Classificado (melhor 3º)', out: 'Eliminado' };
const sign = (n) => (n > 0 ? `+${n}` : String(n));

/** Tabela de classificação. `rows` vem de allStandings/thirdPlaceRanking. */
export function standingsTableHTML(rows, ctx, { caption, groupCol = false } = {}) {
  const body = rows.map((r, i) => {
    const t = ctx.teams[r.code];
    return `<tr class="st-row st-row--${r.status}" data-team="${r.code}" tabindex="0" role="button" aria-label="${escapeHtml(`${t.name}: ${r.pts} pontos, ${STATUS[r.status]}. Ver campanha`)}">
      <td class="st-pos"><span class="st-pos__n">${groupCol ? i + 1 : r.pos}</span></td>
      <th scope="row" class="st-team"><span class="st-team__flag" aria-hidden="true">${t.flag}</span><span class="st-team__name">${escapeHtml(t.name)}</span>${groupCol ? `<span class="st-team__g g-${r.group}">${r.group}</span>` : ''}</th>
      <td class="st-pts">${r.pts}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
      <td>${r.gf}</td><td>${r.ga}</td><td class="st-gd">${sign(r.gd)}</td>
    </tr>`;
  }).join('');
  return `<div class="st-scroll"><table class="st-table">
    ${caption ? `<caption class="visually-hidden">${escapeHtml(caption)}</caption>` : ''}
    <thead><tr>
      <th scope="col" class="st-pos"><abbr title="Posição">#</abbr></th><th scope="col" class="st-team">Seleção</th>
      <th scope="col" class="st-pts"><abbr title="Pontos">P</abbr></th><th scope="col"><abbr title="Jogos">J</abbr></th>
      <th scope="col"><abbr title="Vitórias">V</abbr></th><th scope="col"><abbr title="Empates">E</abbr></th>
      <th scope="col"><abbr title="Derrotas">D</abbr></th><th scope="col"><abbr title="Gols pró">GP</abbr></th>
      <th scope="col"><abbr title="Gols contra">GC</abbr></th><th scope="col"><abbr title="Saldo de gols">SG</abbr></th>
    </tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}

export const STANDINGS_LEGEND = `<div class="st-legend" aria-label="Legenda">
  <span class="st-legend__i st-legend__i--q">Classificado (1º e 2º)</span>
  <span class="st-legend__i st-legend__i--q3">Melhor 3º colocado</span>
  <span class="st-legend__i st-legend__i--out">Eliminado</span>
</div>`;
