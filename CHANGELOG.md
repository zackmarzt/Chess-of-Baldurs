# Changelog — Chess of Baldurs

## 3.2.0 — 2026-12-15 — O Rei Tem Rosto

O rei agora tem nome e rosto: os do jogador.

- **Nome do jogador como variável**: o nome não é mais constante gravada nas falas. O jogador escreve o próprio nome na tela inicial ("Como a crônica deve te chamar?"), ele fica salvo no progresso e pode ser trocado a qualquer momento em Crônica → "Trocar o nome na crônica". O nome escolhido vale em todo o reino: carta do rei, ficha da Crônica, narradora, diálogos dos capítulos e das cidades, falas da Miku nas batalhas e "Sua vez, \<nome\>". Quem já joga continua com o nome atual até trocar — progresso intacto.
- **Retrato do jogador a partir de foto**: painel "Teu retrato na crônica" (na aba Crônica e na tela inicial de quem está começando) recebe o upload de uma foto do jogador, mostra prévia para confirmar e o Muse a transforma em pintura a óleo sombria seguindo rigorosamente o guideline do rei — coroa dourada com rubis, armadura negra e dourada com flor-de-lis, manto roxo, espada na diagonal, pose de três quartos, fundo escuro com volutas carmesim, proibição explícita de cara de documento. A pintura vira a imagem de perfil da Crônica e a carta do rei no exército/ficha, com opções de refazer com outra foto, baixar o retrato e remover. **A foto original não fica guardada — só a pintura.**
- Progresso e mecânica preservados.

## 3.1.0 — 2026-12-15 — A Crônica do Jogador

O jogo agora reconhece quem senta à mesa — a pitadinha de Baldur's Gate que faltava — e as artes foram refeitas em pintura.

- **Artes de personagens e cidades refeitas** em pintura a óleo à luz de velas: os 7 personagens das crônicas (Bruna, Lia, Ivo, Tal, Madre Luz, Orin e Sal) com retratos pintados fiéis à história; as 5 cidades como panoramas pintados (Cinzavale com o arco vazio do oitavo sino) e 3 interiores (taverna, arquivo e templo) para os diálogos.
- **Narradora em segunda pessoa** que saúda no mapa lembrando sua ausência, sua última derrota, sua sequência de vitórias e até sua peça favorita.
- **Aba Crônica**: ficha do jogador com epíteto que evolui com os capítulos, tendência moldada pelas escolhas, registro da estrada, barras de aprovação da Miku e dos NPCs e 17 feitos que concedem inspiração.
- **Diálogos no registro da época**: falas reescritas sem emoji, "boss" ou "skill" — a Miku fala como rainha, a narradora como a de Baldur's Gate. Escolhas etiquetadas ([Rei]/[Persuasão]…), **testes de perícia com d20 rolando na mesa** (CD, bônus da saga, crítico, ramo de falha, inspiração para rolar de novo) e as notinhas "Miku aprova."
- Progresso preservado; feitos já cumpridos são registrados retroativamente.

## 3.0.0 — 2026-12-15

Mescla de dois ramos de desenvolvimento: o tabuleiro 3D e o mundo explorável que o Zack construiu testando o ChatGPT no Astra, unidos aos sistemas de profundidade da "missão da noite" da Miku. Um jogo só, bem maior.

Do ramo do Zack (Astra):

- **Tabuleiro 3D de madeira com peças esculpidas** (three.js) na formação e na batalha, com fallback 2D quando não há WebGL2.
- **Mapa ilustrado das Terras Sombrias** (atlas vetorial com selos, estradas e pinheiros, sem depender de imagem externa).
- **Exploração de sublocais em 5 distritos** — Acampamento, Entreposto do Corvo, Cinzavale, Bairro das Forjas e Corte Negra — com 18 sublocais para visitar dentro das áreas do mapa.
- **Diálogos visual novel com escolhas**, incluindo a quest opcional **"A oitava voz"** em Cinzavale, com dois finais.

Da missão da noite (pesquisa em Inscryption, Slay the Spire, Shotgun King e Gambonanza):

- **Mapa limpo de pergaminho estilo Wetlands** e **UI minimalista** (cabeçalho só com stats, abas sublinhadas, objetivo em uma linha) — sem minimalismo na gameplay.
- **9 relíquias** com draft 1-de-3 ao vencer elite/boss; **4 itens consumíveis** na mochila.
- **11 Missões da Rainha Sombria** com recompensas resgatáveis.
- **Pactos da mesa** pré-batalha (risco e recompensa), **sinergia de poderes**, **aura do rei** e **combo de capturas**.
- **Casas de terreno** no tabuleiro, **reserva que entra no meio da batalha**, **fúria do boss** e **intenção do inimigo telegrafada**.
- **Ritual de Fusão**, **forja arriscada** e **serviços do mercador**.
- **Vela Negra** (modo pós-Miku, para continuar depois da batalha final) e **som do jogo**.
- Progresso preservado na mescla: campanha, exército, moedas, relíquias, itens e missões continuam salvos (migration 0005 / meta_json).

## 2.0.0 — 2026-12-15

Foco total no RPG e visual refeito:

- **Foco total no RPG**: modo clássico removido da tela (partida e placar guardados para o standalone futuro); Space renomeado para Chess of Baldurs.
- **Mapa menos linear**: 29 lugares, 3 rotas alternativas (Bosque dos Enforcados, Rio de Sangue, Passagem dos Ossos) com desvios de tesouro/descanso, regiões nomeadas, objetivo visível, perigo de cada lugar.
- **Diálogos expandidos**: conversa de chegada em visual novel em todo lugar; comandante inimigo provoca durante a batalha.
- **Visual dark estilo Inscryption**: cabana à luz de velas, madeira + âmbar + verde-fósforo, grão de filme, vela tremulando, tabuleiro sobre a mesa com caveira.
- **Miku, a Rainha Sombria**: coroa negra, cabelinho roxo, olhos brilhando atrás dos óculos vermelhos; presente nos diálogos, observando no mapa e como a própria dama na batalha final (capítulo 6, "A Rainha Sombria").
- **Peças como cartas de pergaminho**: poder de cada peça em destaque, seção "Poderes da equipe", filtro por poder no Exército — montar equipe pela combinação de poderes ficou visual.
- **UI/UX**: retratos sem cortar a cabeça, tabuleiro no topo e maior, caixas desnecessárias removidas, tela de batalha fixa (sem rolagem nem elementos empurrando), formação já abre montada e válida, barra fixa de ação no mapa, loja diz quantas moedas faltam.
- **Correção**: tabuleiro desalinhado/fugindo para a esquerda na câmera 3D — agora centrado em 2D, 3D e Imersivo, na formação e na batalha.

## 1.0.0 — 2026-12-14

Primeira versão pública, com os dois modos:

- **Modo clássico**: xadrez completo contra a Miku jogando forte, sem nível de dificuldade, com livro de aberturas, busca alfa-beta, tabuleiro Night City, provocações, barra de vantagem, lista de lances em notação portuguesa, desfazer, desistir, revanche, escolha de cor, partida e placar salvos.
- **Modo RPG "Crônicas do Tabuleiro Sombrio"**: RPG dark de xadrez — cada peça é um personagem com retrato, nome, raridade, nível e traço; começo só com rei + 3 companheiros (inimigos também começam pequenos); mapa point-and-click com 23 nós; Mercador Estranho estilo Resident Evil 4 vendendo todas as peças com preço pelo poder (peão 45 até dama 450); recrutamento pela viagem; Lei das Duas Coroas (máx. 2 damas em campo por lado); visual novel, tabuleiro 3D, XP/níveis/moedas, sets e skills.
