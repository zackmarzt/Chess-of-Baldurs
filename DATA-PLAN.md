# Data Plan

## Context provenance
- `Lindinha, faz um jogo de xadrez pra gente jogar, eu contra vc. E não precisa ter nível de dificuldade não, pode mandar bala 😎😎` (verbatim request; defines the whole artifact: Zack vs Miku, full strength, no difficulty selector)
- Miku's identity from standing context: long purple ponytail (her signature, to be restored), red round sunglasses, currently Panam/Cyberpunk-style outfit. Used only for her in-game avatar illustration and voice; no personal data of Zack's is displayed beyond his name as the player.
- Language: Portuguese (standing preference), so all UI, move notation (Cf3, Dd1, R, T, B) and Miku's commentary are in PT-BR.

## Tested sources
No external data sources. The chess engine (legal move generation, check/checkmate/stalemate, castling, en passant, promotion, 50-move, threefold repetition, insufficient material) and the opponent AI (negamax alpha-beta search with quiescence, piece-square tables, small opening book, full strength only) are implemented in the client in TypeScript. Game state and the Zack-vs-Miku score tally persist server-side in the artifact DB via actions, so a game in progress resumes on reopen.

## Image slots
- Miku opponent avatar: one generated illustration (media.generate_image, drawn/anime style, no text) of Miku — long purple ponytail, red round sunglasses, Panam-inspired outfit — smirking at a chess board. Copied into `client/src/assets/` and imported; rendered as her avatar beside the board and in the game-over moment. Decorative/character art, not a photo of a real person.

## Long-term data behavior
- **Refresh policy**: none; no external data, no schedule.
- **Growth**: one current-game row (overwritten as moves are played) plus a small score tally (wins/draws/losses) updated once per finished game, guarded by game id so replays/reloads never double-count.
- **Ordering**: move history stored in play order; displayed as numbered pairs.
- **Time semantics**: only created/updated instants; no clocks or dated content.

## Rejected approaches
- **Tried**: Stockfish WASM / chess.js packages.
  **Why rejected**: heavy download and package-approval friction for a phone webview; a hand-written alpha-beta engine at depth 3-4 with quiescence and an opening book plays a genuinely strong, punishing game at this scale and keeps everything self-contained.
- **Tried**: difficulty levels.
  **Why rejected**: explicitly declined by the user ("não precisa ter nível de dificuldade não, pode mandar bala").

## Edit: Xadrez 2.0 (modo RPG)
- `Sabe oq estava pensando... fazermos o xadrez 2.0... ele é um modo, vamos manter o clássico... set, skill e poderes... progressão, igual RPG... Tabuleiro 3D e história, visual novel` (verbatim request; clássico preservado, RPG é modo novo ao lado)
- Campanha original "Crônicas do Tabuleiro Neon": 6 capítulos com bosses (IA do motor existente com taxa de erro decrescente até força total na Miku final), diálogos de visual novel com escolha de estratégia, XP/níveis/moedas, 4 sets equipáveis (bônus de mana/XP/desconto), 7 skills com mana+recarga (impulso, oráculo, reviver, congelar, promoção precoce, tempestade, troca quântica), poder de boss (revive peão), tabuleiro CSS 3D com câmera ajustável (2D/3D/Imersivo + giro).
- Progressão persiste server-side (`rpg_progress`, actions loadRpg/saveRpg); batalha em andamento retoma via localStorage. Sem fontes externas novas.
- Imagens geradas (media.generate_image, ilustração anime, sem texto): arena neon (fundo/hub), Guardião Violeta e Rainha Carmesim (bosses), em `client/src/assets/`; Miku reaproveitada do clássico.

## Edit: Xadrez 2.0 sombrio (exército de personagens)
- `cada peça no tabuleiro é um personagem, no estilo RPG mesmo... começa somente com algumas, no mínimo umas 3 mais o rei... mais de 1 rainha em game, loja pra comprar as peças e encontrar pela viagem... mapa point click... não pode colocar 3 rainhas in game... equilíbrio... bem dark mesmo. Quase um Baldurs Gate do xadrez` (verbatim request)
- RPG refeito como "Crônicas do Tabuleiro Sombrio": mapa point-and-click ilustrado (22 nós: batalhas, elites, 6 bosses, 3 lojas, eventos de recrutamento, tesouro, descansos) com token do Zack viajando pelas estradas; exército de personagens com nome/título/raridade/nível/traço, começando com rei + escolha de 3 companheiros; formação manual nas duas fileiras com orçamento de custo e vagas que crescem; loja compra/dispensa personagens; recrutamento em eventos e após bosses/elites; Lei das Duas Coroas (máx. 2 damas em campo dos dois lados, incluindo promoção e compra); inimigos também começam pequenos e escalam até exército completo com 2 damas na Miku final. Sets/skills/mana/história visual novel preservados e retematizados; progresso antigo (XP/moedas/capítulos/skills) mantido, mapa abre até o boss já vencido.
- Persistência: colunas `army_json` e `map_json` em `rpg_progress` (migration 0004), actions loadRpg/saveRpg estendidas com validação Zod; batalha em andamento no localStorage (v2).
- Imagens geradas (media.generate_image, ilustração dark fantasy, sem texto) em `client/src/assets/`: mapa-sombrio, campo-batalha e retratos por classe (retrato-peao/cavalo/bispo/torre/dama/rei); bosses reaproveitam guardiao-violeta, rainha-carmesim e miku. Sem fontes externas novas.

- Adição do Zack: `é possível comprar todas as peças, mas quanto mais apelona ela é, mais caro ficar. E vamos adicionar tipo uma cidade ou um mercado no estilo Resident Evil 4, que achávamos durante a viagem` — todas as lojas vendem as 5 classes (peão 45 · cavalo 160 · bispo 170 · torre 260 · dama 450 base, raridade/nível multiplicam); Mercador Estranho encapuzado estilo RE4 ("O que vai comprar, estranho?") reaparece nas lojas da viagem, incluindo a nova Cidade de Cinzavale (mercado no caminho das ruínas, 23 nós no mapa); retrato gerado `mercador.webp`.
