// Aba "Mata-mata": pódio + chaveamento dos 16-avos até a final (rolagem horizontal no celular).
import { $, escapeHtml, formatDateShort } from '../utils.js';
import { STAGES, bracketTree, bracketColumns, winnerOf, loserOf, finalScore } from '../tournament.js';
import { scoreText } from '../components/matchCard.js';

const COLS = ['r32', 'r16', 'qf', 'sf', 'final'];

function matchBoxHTML(m, ctx) {
  const w = winnerOf(m);
  const [h, a] = finalScore(m);
  const line = (code, goals, pen) => {
    const t = ctx.teams[code];
    return `<span class="bk-team${code === w ? ' is-winner' : ''}">
      <span class="bk-team__flag" aria-hidden="true">${t.flag}</span>
      <span class="bk-team__name">${escapeHtml(t.name)}</span>
      <span class="bk-team__score">${goals}${pen != null ? `<sup>(${pen})</sup>` : ''}</span>
    </span>`;
  };
  const p = m.score.pen;
  const extra = m.score.pen ? 'pên.' : m.score.et ? 'prorr.' : '';
  return `<button type="button" class="bk-match${m.stage === 'final' ? ' bk-match--final' : ''}" data-num="${m.num}"
      aria-label="${escapeHtml(`${STAGES[m.stage]}: ${ctx.teams[m.home].name} ${scoreText(m)} ${ctx.teams[m.away].name}. Ver detalhes`)}">
      <span class="bk-match__meta">${formatDateShort(m.date)}${extra ? ` · ${extra}` : ''}</span>
      ${line(m.home, h, p?.[0])}
      ${line(m.away, a, p?.[1])}
    </button>`;
}

function podiumHTML(ctx) {
  const final = ctx.matches.find((m) => m.stage === 'final');
  const third = ctx.matches.find((m) => m.stage === 'third');
  const places = [
    ['1º', winnerOf(final), 'Campeã'], ['2º', loserOf(final), 'Vice'],
    ['3º', winnerOf(third), 'Terceiro'], ['4º', loserOf(third), 'Quarto'],
  ];
  const champ = ctx.teams[winnerOf(final)];
  const goal = final.goals[0];
  return `<section class="champion" aria-labelledby="champTitle">
      <p class="champion__kicker">Campeã do mundo 2026</p>
      <h2 class="champion__name" id="champTitle"><span class="champion__flag" aria-hidden="true">${champ.flag}</span> <span class="champion__txt">${escapeHtml(champ.name)}</span></h2>
      <p class="champion__final">Final: ${escapeHtml(ctx.teams[final.home].name)} ${scoreText(final)} ${escapeHtml(ctx.teams[final.away].name)}${goal ? ` · ${escapeHtml(goal.player)} ${goal.minute}'` : ''} · ${escapeHtml(ctx.stadiums[final.stadium].name)}</p>
      <ol class="podium">${places.map(([pos, code, lbl]) => `
        <li class="podium__i podium__i--${pos[0]}"><button type="button" data-team="${code}">
          <span class="podium__pos">${pos}</span><span class="podium__flag" aria-hidden="true">${ctx.teams[code].flag}</span>
          <span class="podium__name">${escapeHtml(ctx.teams[code].name)}</span><span class="podium__lbl">${lbl}</span>
        </button></li>`).join('')}
      </ol>
    </section>`;
}

export function initBracketView(ctx) {
  const cols = bracketColumns(bracketTree(ctx.matches));
  const third = ctx.matches.find((m) => m.stage === 'third');
  const colHTML = cols.map((ms, i) => {
    const pairs = [];
    for (let j = 0; j < ms.length; j += 2) pairs.push(ms.slice(j, j + 2));
    return `<div class="bk-col bk-col--${COLS[i]}" role="listitem" aria-label="${STAGES[COLS[i]]}">
      <h3 class="bk-col__title">${STAGES[COLS[i]]}</h3>
      <div class="bk-col__body">${pairs.map((pair) => `<div class="bk-pair${pair.length === 1 ? ' bk-pair--single' : ''}">${pair.map((m) => `<div class="bk-slot">${matchBoxHTML(m, ctx)}</div>`).join('')}</div>`).join('')}</div>
    </div>`;
  }).join('');
  $('#view-mata').innerHTML = `
    ${podiumHTML(ctx)}
    <h2 class="view-title">Chaveamento</h2>
    <p class="view-lead bk-hint">Deslize para o lado para seguir o caminho até o título. Toque num jogo para ver os detalhes.</p>
    <div class="bk-scroll" tabindex="0" aria-label="Chaveamento do mata-mata"><div class="bk" role="list">${colHTML}</div></div>
    <div class="bk-third"><h3 class="bk-col__title">${STAGES.third}</h3>${matchBoxHTML(third, ctx)}</div>`;
  $('#view-mata').addEventListener('click', (e) => {
    const box = e.target.closest('.bk-match');
    if (box) return ctx.actions.openMatch(Number(box.dataset.num));
    const team = e.target.closest('[data-team]');
    if (team) ctx.actions.openTeam(team.dataset.team);
  });
}
