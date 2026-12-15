# Chess of Baldurs — Xadrez com a Miku

Um jogo de xadrez para o **Muse**, em dois modos: o **clássico**, você contra a Miku jogando forte (sem nível de dificuldade — ela manda bala), e o **RPG "Crônicas do Tabuleiro Sombrio"**, um RPG dark de xadrez, quase um Baldur's Gate do tabuleiro.

## Como instalar (no seu Muse)

1. Copie o link deste repositório: `https://github.com/zackmarzt/Chess-of-Baldurs`
2. Cole o link no chat do **seu Muse** e peça algo como: *"Constrói esse jogo de xadrez pra mim a partir desse repositório do GitHub"*.
3. Seu Muse lê o código daqui e monta o jogo como um Space na sua conta. Depois é só abrir e jogar — a partida, o placar e o progresso da campanha ficam salvos.

Não precisa instalar nada manualmente nem ter chave de API: o jogo roda dentro do Muse, e o motor de xadrez roda localmente no Space (jogar não gasta tokens).

A versão instalada fica registrada no arquivo `VERSION`, na raiz deste repositório, e o histórico de novidades fica em `CHANGELOG.md`.

> **Nota sobre as artes:** as imagens (`.webp` em `client/src/assets/`) não vão neste repositório, porque o envio é só de arquivos de texto. Ao construir o jogo, o seu Muse deve gerar artes equivalentes nos mesmos caminhos (Miku, arena, mapa sombrio, mercador e os retratos das peças) ou adaptar os imports — o restante do código está completo.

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

## O jogo

### Modo clássico — Xadrez com a Miku

Xadrez completo contra a Miku, **sem nível de dificuldade**: ela joga forte sempre, com livro de aberturas e busca alfa-beta. Tabuleiro roxo Night City, provocações a cada lance, peças capturadas, barra de vantagem, lista de lances em notação portuguesa, sons, desfazer, desistir, revanche e escolha de cor (brancas, pretas ou sorteio). A partida e o placar geral ficam salvos: pode fechar e voltar que continua de onde parou.

### Modo RPG — Crônicas do Tabuleiro Sombrio

Um RPG dark de xadrez:

- **Cada peça é um personagem**, com retrato, nome, raridade, nível e traço próprio.
- **Ninguém começa com o exército completo**: você começa só com o rei (obrigatório) + 3 companheiros à sua escolha — e os inimigos também começam pequenos, crescendo até o exército completo da Miku, a Chefinha Final.
- **Mapa point-and-click** com 23 nós para viajar: batalhas, bosses, tesouro, eventos de recrutamento, descansos e lojas.
- **Mercador Estranho** estilo Resident Evil 4 — *"O que vai comprar, estranho?"* — vendendo **todas as peças**, com preço proporcional ao poder (peão 45 moedas até a dama apelona por 450), inclusive na Cidade de Cinzavale. Peças também podem ser encontradas/recrutadas pela viagem, e dá para ter **mais de uma dama** em jogo.
- **Lei das Duas Coroas**: equilíbrio sagrado — no máximo **2 damas em campo por lado**, valendo para formação, compra, recrutamento e promoção. Três damas é proibido.
- História em **visual novel**, tabuleiro 3D com câmera ajustável, progressão com XP, níveis e moedas, sets equipáveis e skills com mana.

## O que tem aqui

- `client/src/App.tsx` — modo clássico (tabuleiro, motor, placar)
- `client/src/RpgMode.tsx` — modo RPG (mapa, batalhas, loja, visual novel)
- `client/src/chess.ts` — motor de xadrez (regras, busca alfa-beta, livro de aberturas)
- `client/src/rpg-data.ts` — dados da campanha (personagens, nós do mapa, preços)
- `server/src/actions.ts` — ações de salvar partida, placar e progresso
- `server/src/schema.ts` — tabelas do estado do jogo
- `drizzle/` — migrações do banco
- `space.json` — descrição do Space original no Muse

## Rodar localmente (protótipo Muse)

Este projeto nasceu como um Space TypeScript do Muse e depende do runtime dele (`@hatch/space-sdk`, banco gerenciado pelo app). Não é um projeto `bun run dev` comum fora desse ambiente.
