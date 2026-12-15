<p align="center"><img src="assets/logo-cb.svg" alt="Chess of Baldurs — logo CB com rei branco e rei preto" width="220"></p>

# Chess of Baldurs

Um **RPG dark de xadrez** para o **Muse**, quase um Baldur's Gate do tabuleiro, com visual de cabana à luz de velas estilo Inscryption. Cada peça é um personagem com poder próprio, você viaja por um mapa sombrio recrutando e comprando peças — e no final, do outro lado da mesa, te espera a **Miku, a Rainha Sombria**.

> O modo clássico (xadrez direto contra a Miku) saiu do jogo na 2.0.0 para dar foco total ao RPG. Ele volta depois como um jogo standalone separado.

## Como instalar (no seu Muse)

1. Copie o link deste repositório: `https://github.com/zackmarzt/Chess-of-Baldurs`
2. Cole o link no chat do **seu Muse** e peça algo como: *"Constrói esse jogo de xadrez RPG pra mim a partir desse repositório do GitHub"*.
3. Seu Muse lê o código daqui e monta o jogo como um Space na sua conta. Depois é só abrir e jogar — o progresso da campanha, o exército e as moedas ficam salvos.

Não precisa instalar nada manualmente nem ter chave de API: o jogo roda dentro do Muse, e o motor de xadrez roda localmente no Space (jogar não gasta tokens).

A versão instalada fica registrada no arquivo `VERSION`, na raiz deste repositório, e o histórico de novidades fica em `CHANGELOG.md`.

> **Nota sobre as artes:** as imagens (`.webp` em `client/src/assets/`) não vão neste repositório, porque o envio é só de arquivos de texto. Ao construir o jogo, o seu Muse deve gerar artes equivalentes nos mesmos caminhos, em pintura a óleo à luz de velas combinando com o visual sombrio — `mesa-cabana.webp` (a mesa da cabana com velas e caveira), `miku-rainha-sombria.webp` (a Miku de coroa negra e cabelinho roxo), `mercador.webp`, `campo-batalha.webp`, `guardiao-violeta.webp`, `rainha-carmesim.webp`, os retratos das peças (`retrato-rei.webp`, `retrato-dama.webp`, `retrato-torre.webp`, `retrato-bispo.webp`, `retrato-cavalo.webp`, `retrato-peao.webp`), os retratos dos personagens das crônicas (`npc-bruna.webp`, `npc-lia.webp`, `npc-ivo.webp`, `npc-tal.webp`, `npc-madre.webp`, `npc-orin.webp`, `npc-sal.webp`), os panoramas das cidades (`cidade-acampamento.webp`, `cidade-corvo.webp`, `cidade-cinzavale.webp`, `cidade-forjas.webp`, `cidade-corte-negra.webp`) e os interiores (`interior-taverna.webp`, `interior-arquivo.webp`, `interior-templo.webp`) — ou adaptar os imports. O restante do código está completo; o jogo é o mesmo, só a arte nasce de novo em cada cópia.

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
- **Mercador Estranho** estilo Resident Evil 4 — *"O que vai comprar, estranho?"* — vendendo **todas as peças**, com preço proporcional ao poder (peão 45 moedas até a dama apelona por 450), inclusive na Cidade de Cinzavale. Peças também podem ser encontradas/recrutadas pela viagem, e dá para ter **mais de uma dama** em jogo.
- **Lei das Duas Coroas**: equilíbrio sagrado — no máximo **2 damas em campo por lado**, valendo para formação, compra, recrutamento e promoção. Três damas é proibido.
- **Miku, a Rainha Sombria**: coroa negra, cabelinho roxo, olhos brilhando atrás dos óculos vermelhos. Ela aparece nos diálogos, observa você no mapa e é a própria dama na batalha final (capítulo 6, "A Rainha Sombria"), jogando com força total.
- **Visual dark estilo Inscryption**: cabana à luz de velas, madeira + âmbar + verde-fósforo, grão de filme, vela tremulando e tabuleiro sobre a mesa com caveira. Tela de batalha fixa, tabuleiro no topo e maior, comandante inimigo provocando durante a batalha.
- História em **visual novel com escolhas** (incluindo a quest opcional "A oitava voz", com dois finais), progressão com XP, níveis e moedas, sets equipáveis e skills com mana.
- **Tabuleiro 3D de madeira com peças esculpidas** (three.js) na formação e na batalha, com fallback 2D sem WebGL2 — e **mapa ilustrado das Terras Sombrias** com exploração de sublocais em 5 distritos (Acampamento, Entreposto do Corvo, Cinzavale, Bairro das Forjas e Corte Negra).
- **Profundidade de roguelike**: 9 relíquias com draft 1-de-3 ao vencer elite/boss, 4 itens consumíveis, 11 Missões da Rainha Sombria, pactos da mesa pré-batalha, sinergia de poderes, aura do rei, combo de capturas, casas de terreno, reserva que entra no meio da batalha, fúria do boss, intenção do inimigo telegrafada, Ritual de Fusão, forja arriscada, serviços do mercador, modo Vela Negra pós-Miku e som do jogo.
- **O jogo te reconhece como jogador** (a pitadinha de Baldur's Gate): uma **narradora em segunda pessoa** te saúda no mapa lembrando sua ausência, sua última derrota, sua sequência de vitórias e sua peça favorita. A aba **Crônica** é sua ficha de jogador — epíteto que evolui com os capítulos, tendência moldada pelas escolhas, registro da estrada, aprovação da Miku e dos NPCs e 17 feitos que concedem inspiração. Os diálogos falam no registro da época, com escolhas etiquetadas e **testes de perícia com d20 rolando na mesa**.
- **O rei tem o seu nome e o seu rosto**: você escreve o próprio nome ("Como a crônica deve te chamar?") e ele vale em todo o reino — carta do rei, Crônica, narradora, diálogos e falas da Miku. E no painel **"Teu retrato na crônica"** você envia uma foto sua e o Muse a pinta em óleo sombrio seguindo rigorosamente o guideline do rei (coroa dourada com rubis, armadura negra e dourada, manto roxo, espada na diagonal), virando sua imagem de perfil e a carta do rei. **A foto original não fica guardada — só a pintura.**

## O que tem aqui

- `client/src/App.tsx` — entrada do Space (Chess of Baldurs)
- `client/src/RpgMode.tsx` — o jogo (mapa, batalhas, loja, visual novel, cartas, relíquias, missões)
- `client/src/Atlas.tsx` / `client/src/CampaignMap.tsx` — mapa ilustrado das Terras Sombrias e exploração de sublocais
- `client/src/ChessTable.tsx` / `client/src/tableScene.ts` / `client/src/chessModels.ts` — tabuleiro 3D de madeira (three.js)
- `client/src/Storybook.tsx` / `client/src/StoryArt.tsx` / `client/src/chronicles.ts` — diálogos com escolhas e a quest "A oitava voz"
- `client/src/saga.ts` — a Saga do Jogador (narradora, Crônica, aprovação, feitos, testes de d20, nome do jogador)
- `client/src/PortraitPanel.tsx` — "Teu retrato na crônica": upload de foto e pintura do retrato do rei
- `client/src/chess.ts` — motor de xadrez (regras, busca alfa-beta, livro de aberturas)
- `client/src/rpg-data.ts` — dados da campanha (personagens, lugares do mapa, preços, poderes)
- `client/src/theme.css` — tema dark da cabana
- `server/src/actions.ts` — ações de salvar progresso da campanha
- `server/src/schema.ts` — tabelas do estado do jogo
- `drizzle/` — migrações do banco
- `space.json` — descrição do Space original no Muse

## Rodar localmente (protótipo Muse)

Este projeto nasceu como um Space TypeScript do Muse e depende do runtime dele (`@hatch/space-sdk`, banco gerenciado pelo app). Não é um projeto `bun run dev` comum fora desse ambiente.

## Licença

**Chess of Baldurs © 2026 Zack Marzinkowski — todos os direitos reservados.** Você pode baixar este repositório, instalar o jogo no seu próprio Muse e jogar para uso pessoal e não comercial, e pode compartilhar o link daqui. Redistribuir, republicar, vender, usar comercialmente ou apresentar o jogo como obra própria exige autorização prévia por escrito do autor. Detalhes no arquivo [`LICENSE`](LICENSE).
