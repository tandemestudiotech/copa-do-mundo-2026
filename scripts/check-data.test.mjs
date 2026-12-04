// Confere a integridade dos dados e das regras. Uso: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import {
  allStandings, thirdPlaceRanking, topScorers, bracketTree, bracketColumns, winnerOf, finalScore, teamFinish,
} from '../js/tournament.js';

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const matches = read('data/matches.json');
const teams = read('data/teams.json');
const stadiums = read('data/stadiums.json');
const awards = read('data/awards.json');

test('104 jogos com seleções, estádios e números válidos', () => {
  assert.equal(matches.length, 104);
  assert.deepEqual(matches.map((m) => m.num), Array.from({ length: 104 }, (_, i) => i + 1));
  for (const m of matches) {
    assert.ok(teams[m.home] && teams[m.away], `seleção inválida no jogo ${m.num}`);
    assert.ok(stadiums[m.stadium], `estádio inválido no jogo ${m.num}`);
  }
  const count = (s) => matches.filter((m) => m.stage === s).length;
  assert.deepEqual(['group', 'r32', 'r16', 'qf', 'sf', 'third', 'final'].map(count), [72, 16, 8, 4, 2, 1, 1]);
});

test('gols listados batem com o placar e somam 308', () => {
  let total = 0;
  for (const m of matches) {
    const [h, a] = finalScore(m);
    total += h + a;
    assert.equal(m.goals.filter((g) => g.side === 'home').length, h, `jogo ${m.num}`);
    assert.equal(m.goals.filter((g) => g.side === 'away').length, a, `jogo ${m.num}`);
  }
  assert.equal(total, 308);
});

test('classificação calculada é coerente com quem avançou ao mata-mata', () => {
  const st = allStandings(matches, teams);
  assert.equal(Object.keys(st).length, 12);
  for (const [g, rows] of Object.entries(st)) {
    assert.equal(rows.length, 4, `grupo ${g}`);
    assert.ok(rows[0].status === 'q' && rows[1].status === 'q', `top 2 do grupo ${g} deveriam avançar`);
    assert.equal(rows[3].status, 'out', `4º do grupo ${g}`);
    for (const r of rows) assert.equal(r.p, 3);
  }
  const thirds = thirdPlaceRanking(st);
  assert.deepEqual(thirds.map((r) => r.status), [...Array(8).fill('q3'), ...Array(4).fill('out')]);
});

test('chaveamento liga todos os 31 jogos do mata-mata até a final', () => {
  const cols = bracketColumns(bracketTree(matches));
  assert.deepEqual(cols.map((c) => c.length), [16, 8, 4, 2, 1]);
  assert.ok(cols.flat().every(Boolean));
  for (let i = 1; i < cols.length; i++) {
    cols[i].forEach((m, j) => {
      assert.deepEqual([m.home, m.away], [winnerOf(cols[i - 1][2 * j]), winnerOf(cols[i - 1][2 * j + 1])]);
    });
  }
});

test('service worker guarda todos os arquivos do app (offline completo)', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const listed = [...sw.matchAll(/'((?:css|js|data|assets|icons)\/[^']+)'/g)].map((x) => x[1]);
  const stadiumFiles = readdirSync(new URL('../assets/stadiums', import.meta.url)).map((f) => `assets/stadiums/${f}`);
  const appFiles = ['css', 'js', 'js/components', 'js/views', 'data']
    .flatMap((d) => readdirSync(new URL(`../${d}`, import.meta.url), { withFileTypes: true })
      .filter((f) => f.isFile()).map((f) => `${d}/${f.name}`));
  for (const f of listed) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), `sw.js lista arquivo inexistente: ${f}`);
  for (const f of appFiles) assert.ok(listed.includes(f), `sw.js não guarda ${f}`);
  for (const s of Object.values(stadiums)) assert.ok(stadiumFiles.includes(`assets/stadiums/${s.img}`), s.img);
  assert.equal(stadiumFiles.length, 16);
  assert.match(sw, /\.map\(\(s\) => `assets\/stadiums\/\$\{s\}\.webp`\)/);
});

test('campeão, artilheiro e prêmios coerentes com os resultados', () => {
  const final = matches.find((m) => m.stage === 'final');
  assert.equal(winnerOf(final), 'ESP');
  assert.equal(awards.champion, 'ESP');
  assert.equal(teamFinish('ARG', matches), 'Vice-campeã');
  assert.equal(teamFinish('ENG', matches), '3º lugar');
  const [first] = topScorers(matches);
  assert.deepEqual([first.player, first.goals], ['Kylian Mbappé', 10]);
  assert.equal(awards.awards.find((a) => a.id === 'golden-boot').player, first.player);
});
