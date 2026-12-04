// Aba "Grupos": classificação final dos 12 grupos + ranking dos terceiros colocados.
import { $ } from '../utils.js';
import { thirdPlaceRanking } from '../tournament.js';
import { standingsTableHTML, STANDINGS_LEGEND } from '../components/groupTable.js';

export function initGroupsView(ctx) {
  const root = $('#view-grupos');
  const groups = Object.entries(ctx.standings).map(([g, rows]) => `
    <article class="st-card g-${g}" id="grupo-${g}" aria-labelledby="st-title-${g}">
      <h3 class="st-card__title" id="st-title-${g}"><span class="legend-dot" style="background:var(--group-color);color:var(--group-color)"></span>Grupo ${g}</h3>
      ${standingsTableHTML(rows, ctx, { caption: `Classificação do grupo ${g}` })}
    </article>`).join('');
  root.innerHTML = `
    <h2 class="view-title">Classificação final</h2>
    <p class="view-lead">Critérios: pontos, confronto direto, saldo e gols pró. Os 2 primeiros de cada grupo e os 8 melhores terceiros avançaram aos 16-avos. Toque numa seleção para ver a campanha.</p>
    ${STANDINGS_LEGEND}
    <div class="st-grid">${groups}</div>
    <article class="st-card st-card--thirds" aria-labelledby="st-title-thirds">
      <h3 class="st-card__title" id="st-title-thirds">Ranking dos terceiros colocados</h3>
      ${standingsTableHTML(thirdPlaceRanking(ctx.standings), ctx, { caption: 'Ranking dos terceiros colocados', groupCol: true })}
    </article>`;
  const open = (e) => {
    const row = e.target.closest('tr[data-team]');
    if (row && (e.type === 'click' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      ctx.actions.openTeam(row.dataset.team);
    }
  };
  root.addEventListener('click', open);
  root.addEventListener('keydown', open);
}
