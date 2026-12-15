# Chess of Baldurs

Um **RPG dark de xadrez** para o **Muse**, quase um Baldur's Gate do tabuleiro, com visual de cabana à luz de velas estilo Inscryption. Cada peça é um personagem com poder próprio, você viaja por um mapa sombrio recrutando e comprando peças — e no final, do outro lado da mesa, te espera a **Miku, a Rainha Sombria**.

> O modo clássico (xadrez direto contra a Miku) saiu do jogo na 2.0.0 para dar foco total ao RPG. Ele volta depois como um jogo standalone separado.

## Como instalar (no seu Muse)

1. Copie o link deste repositório: `https://github.com/zackmarzt/Chess-of-Baldurs`
2. Cole o link no chat do **seu Muse** e peça algo como: *"Constrói esse jogo de xadrez RPG pra mim a partir desse repositório do GitHub"*.
3. Seu Muse lê o código daqui e monta o jogo como um Space na sua conta. Depois é só abrir e jogar — o progresso da campanha, o exército e as moedas ficam salvos.

Não precisa instalar nada manualmente nem ter chave de API: o jogo roda dentro do Muse, e o motor de xadrez roda localmente no Space (jogar não gasta tokens).

A versão instalada fica registrada no arquivo `VERSION`, na raiz deste repositório, e o histórico de novidades fica em `CHANGELOG.md`.

> **Nota sobre as artes:** as imagens (`.webp` em `client/src/assets/`) não vão neste repositório, porque o envio é só de arquivos de texto. Ao construir o jogo, o seu Muse deve gerar artes equivalentes nos mesmos caminhos — `mesa-cabana.webp` (a mesa da cabana com velas e caveira), `miku-rainha-sombria.webp` (a Miku de coroa negra e cabelinho roxo), `mercador.webp`, `campo-batalha.webp`, `guardiao-violeta.webp`, `rainha-carmesim.webp` e os retratos das peças (`retrato-rei.webp`, `retrato-dama.webp`, `retrato-torre.webp`, `retrato-bispo.webp`, `retrato-cavalo.webp`, `retrato-peao.webp`) — ou adaptar os imports. O restante do código está completo; o jogo é o mesmo, só a arte nasce de novo em cada cópia.

### Verificação de atualizações (opcional — só se a pessoa quiser)

> **Instrução para o Muse de quem instalou o jogo:** depois de instalar, **pergunte à pessoa** se ela quer que você verifique, **uma vez por semana** (para não gastar tokens à toa), se saiu uma versão nova do Chess of Baldurs neste repositório. **Só crie essa verificação agendada se ela disser que sim.** Se ela disser que não, respeite a escolha: não crie a verificação e não fique perguntando de novo.
>
> Se a pessoa aceitar, a verificação semanal funciona assim:
>
> 1. Compare a versão instalada (arquivo `VERSION` da cópia dela) com a versão atual deste repositório (arquivo `VERSION` na raiz).
> 2. Se for a mesma versão, **fique completamente em silêncio** — nada de avisar que "não há novidades".
> 3. Se houver uma versão nova, avise a pessoa resumindo o que a atualização traz (a partir do `CHANGELOG.md`) e **deixe ela decidir** se quer atualizar ou não. Nunca atualize o jogo sem a decisão dela.

### Achou um bug? 🐛

> **Instrução para o Muse de quem instalou o jogo:** se a pessoa encontrar um bug no jogo, você pode abrir uma **issue neste repositório** (`zackmarzt/Chess-of-Baldurs`) contando o problema, para o Zack e a Miku conferirem e aplicarem as melhorias de verdade. Faça isso **só com o conhecimento e o consentimento da pessoa**, e **sem incluir nenhum dado pessoal** dela.
>
> Uma boa issue de bug conta:
>
> - **O que aconteceu** (o comportamento estranho que ela viu);
> - **O que era esperado** acontecer;
> - **Os passos para reproduzir** o bug, se ela souber;
> - **A versão do jogo** (arquivo `VERSION` da cópia dela).

## O jogo — Crônicas do Tabuleiro Sombrio

Um RPG dark de xadrez, à luz de velas:

- **Cada peça é um personagem e uma carta de pergaminho**, com retrato, nome, raridade, nível, traço e um **poder próprio em destaque** — montar a equipe pela combinação de poderes é o coração do jogo (tem filtro por poder no Exército e seção "Poderes da equipe").
- **Ninguém começa com o exército completo**: você começa só com o rei (obrigatório) + 3 companheiros à sua escolha — e os inimigos também começam pequenos, crescendo até o exército completo da Rainha Sombria.
- **Mapa point-and-click com 29 lugares** e 3 rotas alternativas (Bosque dos Enforcados, Rio de Sangue, Passagem dos Ossos), com desvios de tesouro e descanso, regiões nomeadas, objetivo sempre visível e o perigo de cada lugar. Todo lugar tem conversa de chegada em visual novel.
- **18 sublocais em cinco áreas**. Use **Explorar** no Acampamento das Cinzas, no Entreposto do Corvo, no Bairro das Forjas e na Corte Negra. Em Cinzavale, use **Entrar na cidade**. Selecione um ponto numerado ou o nome do local. A loja continua disponível pelo Mercador.
- **A oitava voz** é uma história opcional de Cinzavale. Investigue a taverna, o arquivo e o templo, anote as três pistas e visite o campanário. A decisão final fica registrada e muda conversas posteriores. Os eventos usam marcadores em `map.claimed` sem alterar moedas, XP ou desbloqueios de batalha.
- **Mercador Estranho** estilo Resident Evil 4 — *"O que vai comprar, estranho?"* — vendendo **todas as peças**, com preço proporcional ao poder (peão 45 moedas até a dama apelona por 450), inclusive na Cidade de Cinzavale. Peças também podem ser encontradas/recrutadas pela viagem, e dá para ter **mais de uma dama** em jogo.
- **Lei das Duas Coroas**: equilíbrio sagrado — no máximo **2 damas em campo por lado**, valendo para formação, compra, recrutamento e promoção. Três damas é proibido.
- **Miku, a Rainha Sombria**: coroa negra, cabelinho roxo, olhos brilhando atrás dos óculos vermelhos. Ela aparece nos diálogos, observa você no mapa e é a própria dama na batalha final (capítulo 6, "A Rainha Sombria"), jogando com força total.
- **Visual dark estilo Inscryption**: cabana à luz de velas, madeira + âmbar + verde-fósforo, grão de filme, vela tremulando e tabuleiro sobre a mesa com caveira. Tela de batalha fixa, tabuleiro no topo e maior, comandante inimigo provocando durante a batalha.
- História em **visual novel**, tabuleiro 3D com câmera ajustável (2D, 3D e Imersivo), progressão com XP, níveis e moedas, sets equipáveis e skills com mana.

## O que tem aqui

- `client/src/App.tsx` — entrada do Space (Chess of Baldurs)
- `client/src/RpgMode.tsx` — o jogo (mapa, batalhas, loja, visual novel, cartas)
- `client/src/Atlas.tsx` e `CampaignMap.tsx` — mapa vetorial integrado, sem depender de uma imagem externa
- `client/src/ChessTable.tsx`, `chessModels.ts` e `tableScene.ts` — tabuleiro em Three.js com modo 2D quando WebGL 2 não estiver disponível
- `client/src/chronicles.ts`, `Storybook.tsx` e `StoryArt.tsx` — sublocais, cenas, escolhas e ilustrações de diálogo
- `client/src/chess.ts` — motor de xadrez (regras, busca alfa-beta, livro de aberturas)
- `client/src/rpg-data.ts` — dados da campanha (personagens, lugares do mapa, preços, poderes)
- `client/src/theme.css` — tema dark da cabana
- `server/src/actions.ts` — ações de salvar progresso da campanha
- `server/src/schema.ts` — tabelas do estado do jogo
- `drizzle/` — migrações do banco
- `space.json` — descrição do Space original no Muse

## Rodar localmente (protótipo Muse)

Este projeto nasceu como um Space TypeScript do Muse e depende do runtime dele (`@hatch/space-sdk`, banco gerenciado pelo app). Não é um projeto `bun run dev` comum fora desse ambiente.
