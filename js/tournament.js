// Regras do torneio calculadas a partir de data/matches.json (sem DOM: roda no navegador e nos testes).

export const STAGES = {
  group: 'Fase de grupos',
  r32: '16-avos de final',
  r16: 'Oitavas de final',
  qf: 'Quartas de final',
  sf: 'Semifinal',
  third: 'Disputa de 3º lugar',
  final: 'Final',
};

/** Placar final do jogo (prorrogação, se houve). */
export const finalScore = (m) => m.score.et || m.score.ft;

/** Código do vencedor (pênaltis > prorrogação > tempo normal); null em empate na fase de grupos. */
export function winnerOf(m) {
  const [h, a] = m.score.pen || finalScore(m);
  return h > a ? m.home : a > h ? m.away : null;
}
export const loserOf = (m) => (winnerOf(m) === m.home ? m.away : m.home);

function emptyRow(code) {
  return { code, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 };
}

function tally(matches, codes) {
  const rows = Object.fromEntries(codes.map((c) => [c, emptyRow(c)]));
  for (const m of matches) {
    if (!rows[m.home] || !rows[m.away]) continue;
    const [h, a] = m.score.ft;
    for (const [code, gf, ga] of [[m.home, h, a], [m.away, a, h]]) {
      const r = rows[code];
      r.p++; r.gf += gf; r.ga += ga; r.gd = r.gf - r.ga;
      if (gf > ga) { r.w++; r.pts += 3; } else if (gf === ga) { r.d++; r.pts += 1; } else r.l++;
    }
  }
  return rows;
}

const cmp = (a, b, keys) => {
  for (const k of keys) if (a[k] !== b[k]) return b[k] - a[k];
  return 0;
};

/**
 * Classificação de um grupo — critérios do regulamento 2026:
 * pontos → confronto direto (pontos, saldo, gols) → saldo geral → gols pró.
 * shortcut: fair play e ranking FIFA não são aplicados (não foram necessários nesta edição; o teste confere).
 */
export function groupTable(matches, codes) {
  const all = tally(matches, codes);
  const rows = Object.values(all);
  rows.sort((a, b) => b.pts - a.pts);
  const out = [];
  for (let i = 0; i < rows.length;) {
    let j = i;
    while (j < rows.length && rows[j].pts === rows[i].pts) j++;
    const tied = rows.slice(i, j);
    if (tied.length > 1) {
      const set = tied.map((r) => r.code);
      const h2h = tally(matches.filter((m) => set.includes(m.home) && set.includes(m.away)), set);
      tied.sort((a, b) => cmp(h2h[a.code], h2h[b.code], ['pts', 'gd', 'gf']) || cmp(a, b, ['gd', 'gf']));
    }
    out.push(...tied);
    i = j;
  }
  return out;
}

/** { A: [rows...], ... } com pos e status ('q' = classificado, 'q3' = melhor 3º, 'out'). */
export function allStandings(matches, teams) {
  const groupMatches = matches.filter((m) => m.stage === 'group');
  const inKnockout = new Set(matches.filter((m) => m.stage === 'r32').flatMap((m) => [m.home, m.away]));
  const byGroup = {};
  for (const [code, t] of Object.entries(teams)) (byGroup[t.group] ||= []).push(code);
  const result = {};
  for (const g of Object.keys(byGroup).sort()) {
    const ms = groupMatches.filter((m) => m.group === g);
    result[g] = groupTable(ms, byGroup[g]).map((r, i) => ({
      ...r,
      pos: i + 1,
      status: !inKnockout.has(r.code) ? 'out' : i < 2 ? 'q' : 'q3',
    }));
  }
  return result;
}

/** Ranking dos 12 terceiros colocados (8 avançam): pontos → saldo → gols pró. */
export function thirdPlaceRanking(standings) {
  return Object.entries(standings)
    .map(([g, rows]) => ({ ...rows[2], group: g }))
    .sort((a, b) => cmp(a, b, ['pts', 'gd', 'gf']));
}

/** Artilharia (gols contra não contam). Empate: ordem alfabética. */
export function topScorers(matches) {
  const map = new Map();
  for (const m of matches) {
    for (const g of m.goals) {
      if (g.og) continue;
      const team = g.side === 'home' ? m.home : m.away;
      const key = `${g.player}|${team}`;
      const row = map.get(key) || { player: g.player, team, goals: 0, pens: 0 };
      row.goals++;
      if (g.pen) row.pens++;
      map.set(key, row);
    }
  }
  return [...map.values()].sort((a, b) => b.goals - a.goals || a.player.localeCompare(b.player, 'pt'));
}

/**
 * Árvore do mata-mata a partir da final: cada jogo aponta para os jogos que deram origem aos seus times.
 * Retorna { match, from: [nodeHome, nodeAway] } (from vazio nos 16-avos).
 */
export function bracketTree(matches) {
  const order = ['r32', 'r16', 'qf', 'sf', 'final'];
  const ko = matches.filter((m) => order.includes(m.stage));
  const build = (m) => {
    const prevStage = order[order.indexOf(m.stage) - 1];
    if (!prevStage) return { match: m, from: [] };
    const feeder = (code) => ko.find((x) => x.stage === prevStage && winnerOf(x) === code);
    return { match: m, from: [feeder(m.home), feeder(m.away)].map(build) };
  };
  return build(ko.find((m) => m.stage === 'final'));
}

/** Colunas do chaveamento em ordem visual (folhas de cima para baixo). */
export function bracketColumns(tree) {
  const cols = [];
  const walk = (node, depth) => {
    (cols[depth] ||= []).push(node.match);
    node.from.forEach((n) => walk(n, depth + 1));
  };
  walk(tree, 0);
  return cols.reverse(); // [r32, r16, qf, sf, final]
}

/** Até onde a seleção chegou. */
export function teamFinish(code, matches) {
  const ms = matches.filter((m) => m.home === code || m.away === code);
  const last = ms[ms.length - 1];
  if (last.stage === 'final') return winnerOf(last) === code ? 'Campeã' : 'Vice-campeã';
  if (last.stage === 'third') return winnerOf(last) === code ? '3º lugar' : '4º lugar';
  return {
    group: 'Eliminada na fase de grupos',
    r32: 'Eliminada nos 16-avos de final',
    r16: 'Eliminada nas oitavas de final',
    qf: 'Eliminada nas quartas de final',
  }[last.stage];
}
