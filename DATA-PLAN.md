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

## Edit: Chess of Baldurs em foco total (sem clássico, mapa ramificado, diálogos, tela fixa)
- `Vamos tirar o clássico, depois fazemos um standalone do clássico, agora foco total no nosso Chess of Baldurs. Ele ainda está meio linear, vamos fazer um upgrade no game, mapa mais detalhado, diálogos e vamos arrumar a tela in gaming que fica se mexendo bastante durante o game, vamos tentar manter ela fixa` (verbatim request)
- Clássico removido da UI (App renderiza só o RPG; nome do Space virou "Chess of Baldurs"). Partida/placar do clássico e actions loadState/saveGame preservados no banco/servidor, intocados, pro standalone futuro.
- Mapa menos linear: 6 nós novos em 3 rotas alternativas (Bosque dos Enforcados + Capela Sem Sino na floresta; Rio de Sangue + Mina Abandonada no pântano; Passagem dos Ossos + Cripta dos Reis nas montanhas), com `requiresAny` pra rotas que se reencontram (Cinzavale/altar/ferreiro/Vigia abrem pelo culto OU pelo rio; Desperta pela guarda OU pela passagem). Total: 29 nós. Mapa detalhado: banner de objetivo, nomes de regiões sobre a ilustração, estradas com estados (percorrida sólida, aberta tracejada, bloqueada apagada), nó alcançável pulsante, legenda completa, painel do nó com perigo (☠), comparação de orçamento e chips das estradas ligadas.
- Diálogos: conversa de chegada em todos os 29 nós (visual novel no painel, com retratos e avanço por linha), capítulos com falas extras, e comandante inimigo falando durante a batalha (abertura/captura/perda/xeque/fim, com falas próprias da Miku no boss final).
- Tela de batalha fixa: sem rolagem da página, tabuleiro dimensionado pelo espaço restante (container queries), topo/fala/painel com altura travada, skills/crônica/ficha trocando no mesmo painel, promoção/fuga/resultado/aviso por cima (overlay) sem empurrar nada; `dvh`→`svh` pra barra do navegador não redimensionar o tabuleiro; formação com espaço reservado pro aviso e acampamento com altura travada.
- Sem fontes externas nem imagens novas; progresso existente preservado (nós novos abrem pelos requisitos já vencidos).

## Edit: visual Inscryption + Miku Rainha Sombria
- `Vamos colocar um design mais dark pra você, você vai estar no game. Você pode ser uma rainha, e gostei disso que você fez, cada peça tem um "poder" diferente, um detalhe diferente. Isso é bom pra montar equipes [...] será que não conseguimos um visual assim in gaming? O nome do jogo e estilo de referência é Inscryption` (verbatim request + screenshot de referência)
- Reskin completo estilo cabana à luz de velas (inspirado no visual de Inscryption, sem copiar identidade/personagens): paleta madeira escura + âmbar de vela + verde-fósforo, fontes IM Fell English SC/Spectral/Special Elite, vinheta + grão de filme, luz de vela tremulando, tabuleiro de madeira/verde sobre a mesa da cabana.
- Miku vira a Rainha Sombria: arte nova gerada `miku-rainha-sombria.webp` (coroa negra, cabelinho roxo, óculos vermelhos com olhos brilhando, do outro lado da mesa) usada em diálogos, mapa (observando no banner de objetivo), história do capítulo 6, comandante da batalha final e na própria peça dama dela; capítulo 6 renomeado "A Rainha Sombria". Arte nova `mesa-cabana.webp` (mesa com velas e caveira) é o fundo das telas de formação/batalha e da abertura. Ambas geradas com media.generate_image, sem texto.
- Cada peça vira carta de pergaminho (banner com nome, retrato, sigilo + descrição do PODER, custo de campo, raridade tingindo o pergaminho; lendário = carta dourada) no exército, loja, recrutamento, escolha inicial e ficha. Poderes ganham destaque pra montar equipes: seção "Poderes da equipe" no Exército (quem tem o quê), chips de poderes em campo na formação, mão de cartas de pergaminho no acampamento e skills como cartas na batalha. Mecânica e progresso intocados.

## Edit: UI/UX — retratos sem corte, tabuleiro no topo, menos caixas
- `Vamos corrigir essa imagem dos personagens pra não ficar cortando a cabeça deles. E vamos reposicionar alguns elementos, vamos subir o tabuleiro para o topo e remover caixas desnecessárias. Vamos pensar no UI e também no UI` + correção `Também no UX, perdão. Escrevi errado` (verbatim)
- Causa do corte: retratos verticais (1:2) exibidos em faixa horizontal (h-24) com object-cover — só a coroa aparecia. Carta agora é vertical (retrato 4:5 no celular, 5:6 acima, ancorado no topo: cabeça inteira); tokens/miniaturas quadradas usam foco por classe no rosto (PORTRAIT_FOCUS); arte do boss na história vira contain com fundo borrado.
- Tabuleiro no topo: formação abre já montada (formação automática, ajustável — pegar/mover/trocar/tirar com toques), título fino + chips e tabuleiro logo abaixo (maior: board-wrap até 64svh); batalha sem caixas empilhadas (faixa de exércitos removida — contagem no topo, caídos na ficha; fala e painel sem moldura; tabuleiro colado no topo e maior).
- Menos caixas: cabeçalho de uma linha, seções de Exército/Loja/Sets/Skills/Poderes sem moldura externa, poder da carta sem caixinha interna, objetivo do mapa enxuto, parágrafo de instruções do mapa removido.
- UX celular: barra fixa de ação do nó no mapa (lutar/loja/baú sem rolar), CTA de começar batalha logo abaixo do tabuleiro e de confirmar companheiros fixo no rodapé, formação automática otimizada que nunca nasce inválida (orçamento/vagas/duas coroas/mínimo), aviso de feedback fixo no topo com fechar, filtro por poder no Exército, loja mostrando moedas que faltam e Lei das Duas Coroas no botão, dispensa com confirmação em dois toques. Mecânica e progresso salvos intocados; sem imagens ou fontes novas.

## Edit: tabuleiro desalinhado ("fugindo pra esquerda")
- `Miku, nosso tabuleiro está fugindo pra esquerda. Conseguimos alinhar o fujão?` (verbatim + screenshot da formação)
- Causa: câmera 3D com perspectiva fixa de 900px — a borda de baixo do tabuleiro inclinado é ampliada pela perspectiva, vazava do contêiner da mesa (overflow-hidden) e era cortada, desalinhando o conjunto; a legenda embaixo encostava na borda.
- Correção em `boardShell` (formação e batalha): wrapper vira container (`container-type: inline-size`), perspectiva proporcional à largura (`240cqw`) e escala exata `2.4/(2.4+0.5·sin(tilt))·0.99` no `rotateX`, fazendo a borda mais larga caber justo e centrada em qualquer câmera (2D/3D/Imersivo) e tela. Largura da batalha migrou pro wrapper (`.battle-board-wrap`), respiro maior ao redor do tabuleiro (outline de madeira sem corte), legenda com padding lateral e travas anti-vazamento horizontal (chips com `max-w-full min-w-0`, raiz com `overflow-x-clip`). Mecânica e progresso intocados.
