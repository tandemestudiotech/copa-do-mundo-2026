// Converte scripts/openfootball-2026.json (github.com/openfootball/worldcup.json, domínio público)
// em data/matches.json: códigos FIFA, horário de Brasília, slug do estádio do app.
// Uso: node scripts/import-openfootball.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const src = read('scripts/openfootball-2026.json').matches;
const teams = read('data/teams.json');
const stadiums = read('data/stadiums.json');

const codeByEn = Object.fromEntries(Object.entries(teams).map(([code, t]) => [t.en, code]));
const slugByGround = Object.fromEntries(Object.entries(stadiums).map(([slug, s]) => [s.ground, slug]));
const STAGE = {
  'Round of 32': 'r32', 'Round of 16': 'r16', 'Quarter-final': 'qf',
  'Semi-final': 'sf', 'Match for third place': 'third', Final: 'final',
};

// Jogos com transmissão Cazé TV (lista do app original; data em horário de Brasília).
const CAZE_TV = [
  ['11/06', 'KOR', 'CZE'], ['12/06', 'CAN', 'BIH'], ['13/06', 'QAT', 'SUI'], ['13/06', 'HAI', 'SCO'],
  ['14/06', 'GER', 'CUW'], ['15/06', 'ESP', 'CPV'], ['15/06', 'IRN', 'NZL'], ['16/06', 'NOR', 'IRQ'],
  ['16/06', 'ARG', 'ALG'], ['17/06', 'POR', 'COD'], ['17/06', 'GHA', 'PAN'], ['18/06', 'CZE', 'RSA'],
  ['18/06', 'CAN', 'QAT'], ['19/06', 'USA', 'AUS'], ['19/06', 'SCO', 'MAR'], ['20/06', 'NED', 'SWE'],
  ['20/06', 'ECU', 'CUW'], ['21/06', 'ESP', 'KSA'], ['21/06', 'BEL', 'IRN'], ['22/06', 'FRA', 'IRQ'],
  ['23/06', 'POR', 'UZB'], ['23/06', 'CRO', 'PAN'],
].map(([d, a, b]) => `${d}:${[a, b].sort().join('|')}`);

/** "2026-06-11" + "13:00 UTC-6" → { date: "2026-06-11", time: "16:00" } em Brasília (UTC-3). */
function toBrasilia(date, time) {
  const [hm, tz] = time.split(' ');
  const off = Number(tz.replace('UTC', ''));
  const utc = new Date(`${date}T${hm}:00Z`).getTime() - off * 3600e3;
  const brt = new Date(utc - 3 * 3600e3).toISOString();
  return { date: brt.slice(0, 10), time: brt.slice(11, 16) };
}

const mustCode = (en) => codeByEn[en] ?? (() => { throw new Error(`Seleção desconhecida: ${en}`); })();

const matches = src.map((m) => {
  const { date, time } = toBrasilia(m.date, m.time);
  const stadium = slugByGround[m.ground];
  if (!stadium) throw new Error(`Estádio desconhecido: ${m.ground}`);
  const home = mustCode(m.team1);
  const away = mustCode(m.team2);
  const goals = [
    ...(m.goals1 || []).map((g) => ({ ...g, side: 'home' })),
    ...(m.goals2 || []).map((g) => ({ ...g, side: 'away' })),
  ].map((g) => ({
    side: g.side,
    player: g.name,
    minute: g.minute,
    ...(g.penalty && { pen: true }),
    ...(g.owngoal && { og: true }),
  })).sort((a, b) => parseInt(a.minute, 10) - parseInt(b.minute, 10));
  const s = m.score;
  const key = `${date.slice(8, 10)}/${date.slice(5, 7)}:${[home, away].sort().join('|')}`;
  return {
    num: m.num ?? null,
    stage: m.group ? 'group' : STAGE[m.round],
    group: m.group ? m.group.replace('Group ', '') : null,
    date, time, stadium, home, away,
    score: { ft: s.ft, ht: s.ht, ...(s.et && { et: s.et }), ...(s.p && { pen: s.p }) },
    goals,
    ...(CAZE_TV.includes(key) && { cazeTv: true }),
  };
});

// Numeração: fase de grupos por ordem de horário (1–72); mata-mata mantém o número oficial (73–104).
const kick = (m) => `${m.date}T${m.time}`;
const groupMs = matches.filter((m) => m.stage === 'group').sort((a, b) => kick(a).localeCompare(kick(b)));
groupMs.forEach((m, i) => { m.num = i + 1; });
// Rodada (1–3): n-ésimo jogo de cada seleção no grupo.
const seen = {};
for (const m of groupMs) m.round = Math.max((seen[m.home] = (seen[m.home] || 0) + 1), (seen[m.away] = (seen[m.away] || 0) + 1));

matches.sort((a, b) => a.num - b.num);
const cz = matches.filter((m) => m.cazeTv).length;
if (cz !== CAZE_TV.length) throw new Error(`Cazé TV: ${cz} de ${CAZE_TV.length} jogos encontrados`);
writeFileSync(new URL('../data/matches.json', import.meta.url), JSON.stringify(matches, null, 1) + '\n');
console.log(`data/matches.json: ${matches.length} jogos`);
