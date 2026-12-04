# Copa do Mundo 2026 — Guia Completo

PWA estático (HTML + CSS + JavaScript puro, sem build) com os 104 jogos e placares,
classificação dos 12 grupos, chaveamento do mata-mata, artilharia, prêmios e curiosidades.
Instalável no celular e 100% offline.

## Estrutura

```
index.html              página (marcação)
css/styles.css          identidade visual original (inalterada)
css/guide.css           estilos das seções novas (abas, tabelas, chaveamento, estatísticas)
js/app.js               entrada: carrega os dados, abas, modais de seleção/jogo/estádio
js/tournament.js        regras puras: classificação, desempates, artilharia, árvore do mata-mata
js/modal.js             gerenciador único de modais (pilha + Esc)
js/components/          card de jogo, tabela de grupo
js/views/               abas Jogos, Grupos, Mata-mata, Estatísticas
data/matches.json       104 jogos (horário de Brasília), placares, prorrogação, pênaltis, gols
data/teams.json         48 seleções (nome, bandeira, grupo, Instagram, escudo)
data/stadiums.json      16 estádios
data/awards.json        prêmios, assistências, seleção do torneio, curiosidades e fontes
sw.js                   service worker (offline)
manifest.webmanifest    instalação na tela inicial
scripts/                importador dos dados + testes (não vão para o deploy)
```

A classificação, o ranking de terceiros, a artilharia e o chaveamento são **calculados**
a partir de `data/matches.json` — corrigir um placar ali atualiza tudo.

## Rodar localmente

```bash
npm run dev     # abre em http://localhost:3000
npm test        # confere 104 jogos, 308 gols, classificação x mata-mata, chaveamento, offline
```

## Dados

Resultados e gols: [openfootball/worldcup.json](https://github.com/openfootball/worldcup.json)
(domínio público), conferidos com a imprensa (308 gols; Mbappé 10; Espanha 1×0 Argentina na prorrogação).
Prêmios e assistências: fontes listadas em `data/awards.json` e na aba Estatísticas.

Para regenerar `data/matches.json` a partir do arquivo do openfootball:

```bash
npm run import-data
```
