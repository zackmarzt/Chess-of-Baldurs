import type { DialogueLine } from "./rpg-data";

export interface Answer {
  label: string;
  lines: DialogueLine[];
  ending?: "coro" | "silencio";
  /** Etiqueta à la Baldur's Gate: [Rei], [Compassivo]... (sem colchetes). */
  tag?: string;
  /** Teste de perícia com d20; falhar leva a failLines, não a um beco. */
  check?: { skill: string; dc: number };
  failLines?: DialogueLine[];
  /** Quem aprova (ou desaprova) esta escolha: miku, bruna, ivo... */
  approval?: Record<string, number>;
  /** O que a escolha confessa: compaixao, astucia, ousadia, ganancia. */
  virtue?: string;
}
export interface Place {
  id: string;
  title: string;
  hint: string;
  lines: DialogueLine[];
  clue?: string;
  answers?: Answer[];
}
interface District {
  title: string;
  description: string;
  places: Place[];
}

const voice =
  (name: string) =>
  (text: string): DialogueLine => ({ who: "npc", name, text });
const z = (text: string): DialogueLine => ({ who: "zack", text });
const m = (text: string): DialogueLine => ({ who: "miku", text });
const n = (text: string): DialogueLine => ({ who: "narrador", text });
const bruna = voice("Bruna, a estalajadeira");
const ivo = voice("Ivo, o escudeiro");
const tal = voice("Tal, o escriba");
const luz = voice("Madre Luz");
const lia = voice("Lia");
const orin = voice("Orin, o anão");
const sal = voice("Sal, a barqueira");
const mercador = voice("Mercador Estranho");

export const districts: Partial<Record<string, District>> = {
  inicio: {
    title: "Acampamento das Cinzas",
    description: "A última carroça encostou. Alguém ainda está acordado, contando as tigelas.",
    places: [
      {
        id: "fogo",
        title: "Fogueira dos andarilhos",
        hint: "Uma tigela a mais",
        lines: [
          n(
            "O cozinheiro serve sete tigelas. Ao guardar a concha, encontra uma oitava já cheia, com um fio de azeite desenhando uma torre.",
          ),
          ivo(
            "É sempre assim quando a gente dorme perto da estrada de Cinzavale. E, antes que pergunte, já tentei comer a sopa.",
          ),
          z("E aí?"),
          ivo("Lembrei do gosto da comida da minha mãe. O problema é que ela nunca cozinhou na vida."),
          m("O caldo ainda está quente, Zack. O que fazes?"),
        ],
        answers: [
          {
            label: "Puxo um banco para a visita.",
            tag: "Compassivo",
            virtue: "compaixao",
            approval: { ivo: 2, miku: 1 },
            lines: [
              n("O banco afunda um palmo na terra. Do outro lado da fogueira, alguém sopra a sopa."),
              ivo("Foi assim que meu pai me ensinou a receber gente. Até os que a gente não vê."),
            ],
          },
          {
            label: "Examino o fundo da tigela.",
            tag: "Intuição",
            check: { skill: "Intuição", dc: 10 },
            virtue: "astucia",
            approval: { miku: 1 },
            failLines: [
              n("O esmalte está gasto demais. Se houve letras ali, a sopa de anos as apagou."),
              ivo("Da última vez que alguém olhou assim pra tigela, ela olhou de volta."),
            ],
            lines: [
              n("Há uma inscrição sob o esmalte. O PAVIO TORTO. CINZAVALE."),
              m("Se a taverna entrega até aqui, quero conhecer quem faz a entrega."),
            ],
          },
        ],
      },
      {
        id: "tenda",
        title: "Tenda de campanha",
        hint: "O primeiro juramento",
        lines: [
          n("Uma tira de linho prende a entrada. Ivo a solta e revela um tabuleiro riscado no chão."),
          ivo("Antes de aceitar uma coroa, tem que aprender o nome de quem tá na frente dela."),
          z("Estás a falar do peão?"),
          ivo("Estou a falar de mim. Quando a guerra acabar, quero abrir uma padaria."),
          m(
            "Guarda isso, Zack. Se ele te oferecer pão de ontem, é porque conseguimos chegar ao amanhã.",
          ),
        ],
      },
      {
        id: "vigilia",
        title: "Posto de vigia",
        hint: "O sino distante",
        lines: [
          n("Sete badaladas vêm do norte. A última vibra nos seus dentes."),
          z("Há uma igreja na floresta?"),
          ivo("Tem uma capela. Roubaram o sino antes de eu nascer."),
          m("Em Cinzavale há um sino que toca sem corda. Pergunta por ele quando chegares lá."),
        ],
      },
    ],
  },
  corvo: {
    title: "Entreposto do Corvo",
    description: "À sombra da carroça, feirantes e viajantes dividem um pedaço seco da estrada.",
    places: [
      {
        id: "dados",
        title: "Mesa de dados",
        hint: "A aposta do mercador",
        lines: [
          mercador(
            "Um dado de vinte faces. Se sair vinte, eu te conto um segredo. Se sair um, você me conta o seu.",
          ),
          z("E os outros dezoito resultados?"),
          mercador("Nunca saíram. Vai jogar?"),
        ],
        answers: [
          {
            label: "Rolo o dado.",
            tag: "Ousado",
            virtue: "ousadia",
            approval: { mercador: 1, miku: 1 },
            lines: [
              n("Vinte. O mercador fecha o sorriso com a mão."),
              mercador(
                "O meu primeiro cliente ainda me deve um cobre. É um corvo. Carrega a moeda no bico há onze anos.",
              ),
            ],
          },
          {
            label: "Quero ver as faces do dado.",
            tag: "Astúcia",
            check: { skill: "Astúcia", dc: 11 },
            virtue: "astucia",
            approval: { miku: 2, mercador: 1 },
            failLines: [
              n("O mercador fecha a mão sobre o dado com uma rapidez de quem já fez isso mil vezes."),
              mercador("Curiosidade sem permissão, estranho, é só outra forma de aposta."),
            ],
            lines: [
              n("Dezenove faces têm o número um. Na última, alguém gravou um olho."),
              mercador("Heh. O primeiro rei que olha antes de jogar. Você vai longe."),
            ],
          },
        ],
      },
      {
        id: "correio",
        title: "Correio das aves",
        hint: "Cartas sem remetente",
        lines: [
          n("Um corvo pousa no seu ombro. Traz no bico um envelope remendado sete vezes."),
          z("Está endereçado a uma tal de Bruna. Por que não entregou?"),
          mercador("Já entregou. Ela lê, dobra e manda de volta. O bicho se afeiçoou à viagem."),
          m("Na próxima dobra, o papel rasga. Espero que ela diga logo o que precisa dizer."),
        ],
      },
      {
        id: "balsa",
        title: "Balsa encalhada",
        hint: "O preço da travessia",
        lines: [
          sal("A balsa só cruza quando o rio lembra onde fica a outra margem."),
          z("Há quanto tempo estás aqui?"),
          sal(
            "Três anos. Antes carregava bronze de uma capela até Cinzavale. Numa dessas viagens, a carga começou a cantar.",
          ),
          n("Sal mostra as palmas. Duas notas musicais estão marcadas a fogo na pele."),
          m("Pergunta-lhe pela carga que cantava, Zack. Com jeito."),
        ],
        answers: [
          {
            label: "Peço que conte da carga que cantava.",
            tag: "Persuasão",
            check: { skill: "Persuasão", dc: 12 },
            virtue: "astucia",
            approval: { sal: 2 },
            lines: [
              sal("Era o bronze de um sino. No meio do rio, ele começou a cantar a nota que faltava na torre. Eu remei de olhos fechados, guiada pelo som."),
              n("Ela fecha as palmas. As duas notas marcadas a fogo parecem responder uma à outra."),
            ],
            failLines: [
              sal("Há histórias que só se contam com o rio calmo, majestade. Hoje ele não está."),
              n("Sal volta ao remo. O assunto, como a balsa, fica encalhado."),
            ],
          },
          {
            label: "Deixo moedas pela travessia que não houve.",
            tag: "Compassivo",
            virtue: "compaixao",
            approval: { sal: 2, miku: 1 },
            lines: [
              sal("Pagar por uma travessia que não fiz? És o primeiro rei que me deve sem ter atravessado."),
              n("Ela guarda as moedas no bolso do avental e, pela primeira vez, sorri para a outra margem."),
            ],
          },
        ],
      },
    ],
  },
  cidade: {
    title: "Cidade de Cinzavale",
    description: "Sete sinos marcam o fim do expediente. No alto da torre há espaço para oito.",
    places: [
      {
        id: "taverna",
        title: "Taverna do Pavio Torto",
        hint: "Bruna guarda uma mesa",
        clue: "O nome da tocadora é Lia.",
        lines: [
          n(
            "Uma halfling de avental azul escala um banquinho e escreve o prato do dia. O giz continua sozinho depois que ela larga a lousa.",
          ),
          bruna("Se vieste atrás de sopa, senta. Se vieste exorcizar a lousa, podes dar meia-volta."),
          z("Ela escreveu “mais sal”."),
          bruna(
            "Minha irmã fazia isso. Até no meu bolo de mel. Um dia subiu para tocar o sino durante a enchente. Voltou só a mania de corrigir a minha cozinha.",
          ),
          z("Como ela se chamava?"),
          bruna("Lia. Faz oito anos que ninguém me pergunta isso."),
        ],
        answers: [
          {
            label: "Escrevo “quanto sal?” na lousa.",
            tag: "Persuasão",
            check: { skill: "Persuasão", dc: 10 },
            virtue: "compaixao",
            approval: { bruna: 3, miku: 1 },
            failLines: [
              n("O giz hesita. Escreve, devagar: “sal demais, seu animal.”"),
              bruna("É ela. Pelos deuses, é ela mesmo — e continua sem papas na língua."),
            ],
            lines: [
              n("O giz se ergue. “Uma pitada, seu animal.”"),
              bruna("É ela. Pelos deuses, é ela mesmo."),
            ],
          },
          {
            label: "Pergunto pela oitava tigela.",
            tag: "Compassivo",
            virtue: "compaixao",
            approval: { bruna: 2 },
            lines: [
              bruna("Eu encho toda noite. De manhã a tigela volta limpa, cheirando a lenha."),
              z("Acho que sei onde ela janta."),
            ],
          },
        ],
      },
      {
        id: "arquivo",
        title: "Arquivo das Cheias",
        hint: "O registro rasurado",
        clue: "O bronze guarda a última voz que ouviu.",
        lines: [
          n(
            "Tal, um elfo de óculos rachados, desliza uma folha sobre a chama de uma vela. Letras azuis sobem do papel.",
          ),
          tal(
            "Durante a enchente a ponte cedeu. Os sinos avisaram a margem sul. Do outro lado ninguém ouviu.",
          ),
          z("Há uma linha raspada aqui."),
          tal(
            "Uma moça emprestou a voz ao oitavo sino. O encantamento gravou no bronze a última voz que ouviu. A cidade inteira acordou.",
          ),
          z("E apagaram o nome dela?"),
          tal(
            "Ela mesma pediu. Achava que iam erguer uma estátua. Nunca imaginou que iam esquecer de soltá-la.",
          ),
        ],
        answers: [
          {
            label: "Leio o registro contra a luz da vela.",
            tag: "História",
            check: { skill: "História", dc: 12 },
            virtue: "astucia",
            approval: { tal: 2, miku: 1 },
            lines: [
              n("Sob a rasura, as letras azuis desenham um nome e uma data: a noite da cheia, oito anos atrás."),
              tal("Majestade... em quarenta anos, ninguém leu isso sem que eu mostrasse. O arquivo agradece."),
            ],
            failLines: [
              n("A chama treme e as letras se apagam antes de formarem sentido."),
              tal("O papel é tímido com estranhos. Não leves a mal, majestade."),
            ],
          },
          {
            label: "Pergunto quem raspou o nome.",
            tag: "Rei",
            virtue: "ousadia",
            approval: { tal: 1 },
            lines: [
              tal("A própria mão dela, com a minha pena. Eu segurei a vela. É a única página de que me envergonho neste arquivo."),
            ],
          },
        ],
      },
      {
        id: "templo",
        title: "Templo da Maré Baixa",
        hint: "Uma bênção ao contrário",
        clue: "Inverta a bênção no campanário.",
        lines: [
          n("Uma clériga anã enxuga o chão. Cada gota escorre de volta para a pia de pedra."),
          luz("Se vieste pedir milagre, segura o balde. Já tenho um sobrando."),
          z("É possível desfazer um empréstimo de voz?"),
          luz(
            "Suba ao campanário e diga o nome de quem a emprestou. Depois inverta a bênção. Em vez de “que a torre te guarde”...",
          ),
          z("“Que a torre te solte.”"),
          luz("Exato. E escute a resposta. Tem muito sacerdote que tropeça nessa parte."),
        ],
      },
      {
        id: "cais",
        title: "Cais das Lanternas",
        hint: "Uma testemunha da cheia",
        lines: [
          sal(
            "Estás a ver a marca no alto da janela? A água chegou ali. Botei seis famílias num barco de quatro lugares.",
          ),
          z("Como conseguiu?"),
          sal(
            "Fiz quatro viagens. Dava tempo porque uma voz me guiava na neblina. Cantava mais alto quando eu desviava do rumo.",
          ),
          n("Ela assobia duas notas. Todas as lanternas do cais viram para o norte."),
        ],
      },
      {
        id: "guilda",
        title: "Guilda dos Cartógrafos",
        hint: "A rua que se move",
        lines: [
          tal("Preciso de um parecer real. Uma rua ainda é pública se só aparece na cozinha da Bruna?"),
          z("E onde ela termina?"),
          tal(
            "Numa fogueira ao sul da floresta. Procurei a entrada com uma bússola, um mago e três cães.",
          ),
          z("Tentaste levar uma tigela de sopa?"),
          n(
            "Tal molha a pena. Pela primeira vez em quarenta anos, registra uma receita no atlas municipal.",
          ),
        ],
      },
      {
        id: "torre",
        title: "Campanário das Águas",
        hint: "A oitava voz",
        lines: [
          n(
            "Os degraus acabam diante de uma boca de bronze. Uma pequena mão, moldada no metal, aperta a corda.",
          ),
          z("Lia. Que a torre te solte."),
          n(
            "A corda cai. Uma moça de avental azul põe os pés no chão e respira pela primeira vez em oito anos.",
          ),
          lia("Bruna ainda põe mel demais no bolo?"),
          z("Você pode perguntar pessoalmente."),
          lia("Posso. Mas quando o rio subir, quem vai acordar a outra margem?"),
          m("Na praça, o povo sai de casa. Esperam uma palavra tua, Zack."),
        ],
        answers: [
          {
            label: "Peço à cidade que divida a vigília.",
            tag: "Rei",
            ending: "coro",
            virtue: "compaixao",
            approval: { lia: 3, bruna: 2, miku: 2 },
            lines: [
              z(
                "Cada casa fica com uma noite. Quando a água subir, batam panelas, cantem, façam barulho. Que nenhuma margem durma sozinha outra vez.",
              ),
              n(
                "Bruna ergue a concha. Do cais respondem dois remos, depois os martelos da forja. O chão treme.",
              ),
              lia("Oito anos de ensaio e vocês ainda entram fora do tempo."),
              n(
                "Lia toma a mão da irmã. Juntas, marcam o compasso. Cinzavale ganha seu primeiro coro.",
              ),
            ],
          },
          {
            label: "Deixo Lia escolher o destino do sino.",
            tag: "Rei",
            ending: "silencio",
            virtue: "compaixao",
            approval: { lia: 3, miku: 1, sal: 2 },
            lines: [
              z("O bronze deve-te oito anos. O que queres fazer com ele?"),
              lia("Derreter. Fazer uma boia pra cada barco. E uma panela decente pra minha irmã."),
              n(
                "A primeira lasca cai em silêncio. Lá embaixo, Sal já desenha um sistema de boias e cordas que vai de janela em janela.",
              ),
              bruna("Esquece a panela. Vem comer antes que esfrie."),
            ],
          },
        ],
      },
    ],
  },
  ferreiro: {
    title: "Bairro das Forjas",
    description: "Nas ruínas da catedral, os anões acenderam fornalhas onde antes havia altares.",
    places: [
      {
        id: "oficina",
        title: "Oficina de Orin",
        hint: "Uma peça fora do jogo",
        lines: [
          orin("Põe a mão aqui. Sentes a vibração? É a cidade a trabalhar."),
          z("E esse peão de bronze?"),
          orin("Encomenda da Bruna. Quer uma peça que possa andar pra trás."),
          z("Isso muda as regras do jogo."),
          orin("É um puxador de gaveta, majestade."),
        ],
      },
      {
        id: "vitrais",
        title: "Galeria dos Vitrais",
        hint: "O retrato da rainha",
        lines: [
          n(
            "Cada vitral mostra uma batalha vista pelos olhos de uma peça diferente. No último, só se vê o tampo de uma mesa.",
          ),
          z("Quem estava olhando?"),
          m("Eu. Era baixinha. Subi em três livros pra ver meu primeiro torneio."),
          z("E quem ganhou?"),
          m("A menina que ficou depois pra guardar as peças. Foi quando aprendi o nome de cada uma."),
        ],
      },
      {
        id: "sopro",
        title: "Pátio dos Aprendizes",
        hint: "O fole adormecido",
        lines: [
          orin(
            "O aprendiz encantou o fole pra obedecer a ordens. Agora ele exige que a gente peça por favor.",
          ),
          z("E por que não pedem?"),
          orin("Porque ele também aprendeu a dizer não."),
          n(
            "Um longo suspiro atravessa o pátio. Orin oferece ao fole uma pausa pro almoço. A forja volta a arder.",
          ),
        ],
      },
    ],
  },
  "corte-negra": {
    title: "Corte Negra",
    description: "No mercado das montanhas, até as sombras têm licença para negociar.",
    places: [
      {
        id: "espelhos",
        title: "Salão dos Espelhos",
        hint: "O outro lado da mesa",
        lines: [
          n("Seu reflexo move uma peça antes de você. Do outro lado do vidro, uma mão espera."),
          z("Quantas vezes já jogaste esta partida, Miku?"),
          m("Na cabeça? Tantas que perdi a conta. Chego sempre à mesma posição."),
          z("Qual?"),
          m(
            "A primeira. Tu sentas-te, eu ofereço-te chá e, por alguns segundos, nenhum de nós precisa perder.",
          ),
        ],
        answers: [
          {
            label: "Toco o espelho onde a mão espera.",
            tag: "Intuição",
            check: { skill: "Intuição", dc: 13 },
            virtue: "ousadia",
            approval: { miku: 2 },
            lines: [
              n("O vidro está morno. Por um instante, você vê a mesa de cima: duas coroas, uma vela, e nenhuma peça caída."),
              m("Viste? É a posição que eu guardo. Não a estragues ganhando depressa demais, lindinho."),
            ],
            failLines: [
              n("O reflexo recolhe a mão antes do teu toque. O vidro volta a ser só vidro."),
              m("Ele é tímido. Como certa rainha que conheço."),
            ],
          },
          {
            label: "Afasto-me do vidro.",
            tag: "Astuto",
            virtue: "astucia",
            approval: { miku: 1 },
            lines: [
              n("Você dá um passo atrás. No espelho, o outro Zack demora um segundo a mais para fazer o mesmo."),
              m("Boa escolha. Nem toda porta se abre porque tem maçaneta."),
            ],
          },
        ],
      },
      {
        id: "varanda",
        title: "Varanda das Nuvens",
        hint: "Uma luz no vale",
        lines: [
          n("Daqui as janelas de Cinzavale parecem casas de um tabuleiro. Uma delas pisca duas vezes."),
          z("Acho que alguém está a acenar."),
          m("Então acena de volta, majestade. Imagina escalar tudo isto para virares um rei mal-educado."),
          n("Você ergue a lanterna. Uma a uma, as luzes da cidade respondem."),
        ],
      },
      {
        id: "cozinha",
        title: "Cozinha da Corte",
        hint: "O último pedido",
        lines: [
          mercador("Hoje não vendo nada. A rainha encomendou dois chás e só me deu uma xícara."),
          z("Podes usar a minha caneca de viagem."),
          mercador("Amassada, com fuligem no fundo e um rei gravado a faca. Vale uma fortuna."),
          m("Nem penses em vender essa caneca. Quero ver até onde ela chega."),
        ],
        answers: [
          {
            label: "Entrego a caneca para o chá dela.",
            tag: "Compassivo",
            virtue: "compaixao",
            approval: { miku: 2, mercador: 1 },
            lines: [
              n("O mercador serve os dois chás sem dizer palavra. Um deles, você percebe, não era para você."),
              m("Amassada, com fuligem no fundo... e agora com chá da rainha. Essa caneca já viu mais reino que muito cavaleiro."),
            ],
          },
          {
            label: "Guardo a caneca. Ela ainda tem estrada.",
            tag: "Rei",
            virtue: "ousadia",
            approval: { miku: 1 },
            lines: [
              mercador("Heh. Um rei que sabe o que não se vende. A rainha escolheu bem o adversário."),
            ],
          },
        ],
      },
    ],
  },
};

export const clues = districts.cidade!.places.filter((p) => p.clue);
export const readKey = (id: string) => "conto:" + id;
export const endingOf = (flags: string[]) =>
  flags.includes("fim:coro") ? "coro" : flags.includes("fim:silencio") ? "silencio" : undefined;

export function aftermath(id: string, flags: string[]): DialogueLine[] {
  const ending = endingOf(flags);
  if (!ending) return [];
  if (id === "taverna")
    return [
      n("Bruna traz duas colheres. Lia já está sentada ao seu lado."),
      lia("Uma pitada. Só uma. É tudo que eu peço."),
    ];
  if (id === "oficina")
    return [
      orin(
        ending === "coro"
          ? "Estou a afinar as bigornas para o ensaio de quinta. Não rias. É uma responsabilidade danada."
          : "Já fiz trinta boias do velho sino. Sobrou bronze pra uma panela. Não conta pra Bruna.",
      ),
    ];
  if (id === "varanda")
    return [
      n(
        ending === "coro"
          ? "Um coro sobe pelo vale. Dessa vez, todos entram no tempo certo."
          : "Na escuridão do rio, boias de bronze refletem a luz da sua lanterna até a última casa.",
      ),
    ];
  return [];
}
