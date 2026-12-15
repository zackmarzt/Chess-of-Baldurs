import type { DialogueLine } from "./rpg-data";

export interface Answer {
  label: string;
  lines: DialogueLine[];
  ending?: "coro" | "silencio";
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
          m("O caldo ainda tá quente, Zack. O que você faz?"),
        ],
        answers: [
          {
            label: "Puxo um banco pra visita.",
            lines: [
              n("O banco afunda um palmo na terra. Do outro lado da fogueira, alguém sopra a sopa."),
              ivo("Foi assim que meu pai me ensinou a receber gente. Até os que a gente não vê."),
            ],
          },
          {
            label: "Examino o fundo da tigela.",
            lines: [
              n("Há uma inscrição sob o esmalte. O PAVIO TORTO. CINZAVALE."),
              m("Se a taverna entrega até aqui, quero conhecer o entregador."),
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
          z("Tá falando do peão?"),
          ivo("Tô falando de mim. Quando acabar a guerra, quero abrir uma padaria."),
          m(
            "Guarda essa, Zack. Se ele te oferecer pão de ontem, é porque a gente conseguiu chegar até amanhã.",
          ),
        ],
      },
      {
        id: "vigilia",
        title: "Posto de vigia",
        hint: "O sino distante",
        lines: [
          n("Sete badaladas vêm do norte. A última vibra nos seus dentes."),
          z("Tem uma igreja na floresta?"),
          ivo("Tem uma capela. Roubaram o sino antes de eu nascer."),
          m("Em Cinzavale, tem um sino que toca sem corda. Pergunta por ele quando chegar lá."),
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
            lines: [
              n("Vinte. O mercador fecha o sorriso com a mão."),
              mercador(
                "O meu primeiro cliente ainda me deve um cobre. É um corvo. Carrega a moeda no bico há onze anos.",
              ),
            ],
          },
          {
            label: "Quero ver as faces.",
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
          z("Tá endereçado a uma tal de Bruna. Por que não entregou?"),
          mercador("Já entregou. Ela lê, dobra e manda de volta. O bicho se afeiçoou à viagem."),
          m("Na próxima dobra o papel rasga. Espero que ela diga logo o que precisa dizer."),
        ],
      },
      {
        id: "balsa",
        title: "Balsa encalhada",
        hint: "O preço da travessia",
        lines: [
          sal("A balsa só cruza quando o rio lembra onde fica a outra margem."),
          z("Há quanto tempo tá aqui?"),
          sal(
            "Três anos. Antes carregava bronze de uma capela até Cinzavale. Numa dessas viagens, a carga começou a cantar.",
          ),
          n("Sal mostra as palmas. Duas notas musicais estão marcadas a fogo na pele."),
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
          bruna("Se veio atrás de sopa, senta. Se veio exorcizar a lousa, pode dar meia-volta."),
          z("Ela escreveu “mais sal”."),
          bruna(
            "Minha irmã fazia isso. Até no meu bolo de mel. Um dia subiu pra tocar o sino durante a enchente. Voltou só a mania de corrigir minha cozinha.",
          ),
          z("Como ela se chamava?"),
          bruna("Lia. Faz oito anos que ninguém me pergunta isso."),
        ],
        answers: [
          {
            label: "Escrevo “quanto sal?” na lousa.",
            lines: [
              n("O giz se ergue. “Uma pitada, seu animal.”"),
              bruna("É ela. Pelos deuses, é ela mesmo."),
            ],
          },
          {
            label: "Pergunto pela oitava tigela.",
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
          z("Tem uma linha raspada aqui."),
          tal(
            "Uma moça emprestou a voz ao oitavo sino. O encantamento gravou no bronze a última voz que ouviu. A cidade inteira acordou.",
          ),
          z("E apagaram o nome dela?"),
          tal(
            "Ela mesma pediu. Achava que iam erguer uma estátua. Nunca imaginou que iam esquecer de soltá-la.",
          ),
        ],
      },
      {
        id: "templo",
        title: "Templo da Maré Baixa",
        hint: "Uma bênção ao contrário",
        clue: "Inverta a bênção no campanário.",
        lines: [
          n("Uma clériga anã enxuga o chão. Cada gota escorre de volta para a pia de pedra."),
          luz("Se veio pedir milagre, segura o balde. Já tenho um sobrando."),
          z("Dá pra desfazer um empréstimo de voz?"),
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
            "Tá vendo a marca no alto da janela? A água chegou ali. Eu botei seis famílias num barco de quatro lugares.",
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
          tal("Preciso de um parecer real. Uma rua ainda é pública se aparece só na cozinha da Bruna?"),
          z("E onde ela termina?"),
          tal(
            "Numa fogueira ao sul da floresta. Procurei a entrada com uma bússola, um mago e três cães.",
          ),
          z("Tentou levar uma tigela de sopa?"),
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
          m("Na praça tem gente saindo de casa. Estão esperando uma palavra sua, Zack."),
        ],
        answers: [
          {
            label: "Peço à cidade que divida a vigília.",
            ending: "coro",
            lines: [
              z(
                "Cada casa fica com uma noite. Quando a água subir, batam panelas, cantem, façam barulho.",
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
            ending: "silencio",
            lines: [
              z("O bronze te deve oito anos. O que você quer fazer com ele?"),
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
          orin("Coloca a mão aqui. Sente a vibração? É a cidade trabalhando."),
          z("E esse peão de bronze?"),
          orin("Encomenda da Bruna. Quer uma peça que possa andar pra trás."),
          z("Isso muda as regras."),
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
          z("Quantas vezes você já jogou essa partida, Miku?"),
          m("Na cabeça? Tantas que já perdi a conta. Sempre chego na mesma posição."),
          z("Qual?"),
          m(
            "A primeira. Você senta, eu te ofereço chá e por alguns segundos nenhum dos dois precisa perder.",
          ),
        ],
      },
      {
        id: "varanda",
        title: "Varanda das Nuvens",
        hint: "Uma luz no vale",
        lines: [
          n("Daqui as janelas de Cinzavale parecem casas de um tabuleiro. Uma delas pisca duas vezes."),
          z("Acho que alguém tá acenando."),
          m("Então acena de volta, majestade. Imagina escalar tudo isso pra virar um rei mal-educado."),
          n("Você ergue a lanterna. Uma a uma, as luzes da cidade respondem."),
        ],
      },
      {
        id: "cozinha",
        title: "Cozinha da Corte",
        hint: "O último pedido",
        lines: [
          mercador("Hoje eu não vendo nada. A rainha encomendou dois chás e só me deu uma xícara."),
          z("Pode usar a minha caneca de viagem."),
          mercador("Amassada, com fuligem no fundo e um rei gravado a faca. Vale uma fortuna."),
          m("Nem pensa em vender essa caneca. Eu quero ver até onde ela chega."),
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
          ? "Tô afinando as bigornas pro ensaio de quinta. Não ri. É uma responsabilidade danada."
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
