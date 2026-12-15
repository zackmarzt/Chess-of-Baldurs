// A Saga do Jogador — a memória que o reino guarda de Zack.
//
// Pitada de Baldur's Gate: uma narradora em segunda pessoa que reconhece
// quem senta à mesa, aprovação de quem viaja com você, testes de perícia
// com d20, inspiração por feitos heroicos e um epíteto que muda conforme
// a estrada cobra seu preço. Nada aqui é enfeite: cada número vem de algo
// que o jogador fez de verdade — e volta pra ele em forma de fala.

/**
 * O nome do jogador é variável, escrita por ele na crônica — nunca uma
 * constante gravada nas falas. As falas do reino foram escritas chamando-o
 * de "Zack"; na hora de falar, o reino usa o nome que ele escolheu.
 */
export function cleanPlayerName(raw: string | undefined | null): string {
  const name = (raw ?? "").trim().replace(/\s+/g, " ").slice(0, 24).trim();
  return name || "Zack";
}

export function named(text: string, playerName: string): string {
  const name = cleanPlayerName(playerName);
  return name === "Zack" ? text : text.replace(/\bZack\b/g, name);
}

export interface Saga {
  /** Quantas vezes o jogador sentou à mesa (sessões). */
  visits: number;
  /** Último dia visto (AAAA-MM-DD), pra narradora notar a ausência. */
  lastSeenDay: string;
  winStreak: number;
  bestStreak: number;
  losses: number;
  draws: number;
  flees: number;
  /** Capturas por classe de peça (tipo -> total): revela a favorita. */
  captures: Record<string, number>;
  checksPassed: number;
  checksFailed: number;
  /** Inspiração (0-4): gaste pra rolar de novo um teste falho. */
  inspiration: number;
  /** Aprovação de quem importa: miku, bruna, ivo... (-100 a 100). */
  approval: Record<string, number>;
  /** Feitos já registrados na crônica. */
  deeds: string[];
  /** O que suas escolhas dizem: compaixao, astucia, ousadia, ganancia. */
  virtues: Record<string, number>;
  /** Derrotas por lugar: o reino lembra onde você sangrou. */
  nodeLosses: Record<string, number>;
  lastNodeId: string;
  lastResult: string; // "" | "won" | "lost" | "draw"
  /** Vitórias em lugares onde você já tinha perdido: a revanche. */
  rematchesWon: number;
}

export const DEFAULT_SAGA: Saga = {
  visits: 0,
  lastSeenDay: "",
  winStreak: 0,
  bestStreak: 0,
  losses: 0,
  draws: 0,
  flees: 0,
  captures: {},
  checksPassed: 0,
  checksFailed: 0,
  inspiration: 0,
  approval: { miku: 10 },
  deeds: [],
  virtues: {},
  nodeLosses: {},
  lastNodeId: "",
  lastResult: "",
  rematchesWon: 0,
};

/** O que a saga precisa enxergar do progresso (sem importar o catálogo). */
export interface SagaView {
  xp: number;
  battles: number;
  wins: number;
  completed: string[];
  army: Array<{ type: number; rarity: string; level: number; name: string }>;
  relics: string[];
  clearedCount: number;
  ascension: number;
}

const levelOf = (xp: number) => {
  let level = 1;
  while (100 * level * level <= xp) level++;
  return level;
};

export const CLASS_LABEL: Record<number, string> = {
  1: "Peão",
  2: "Cavalo",
  3: "Bispo",
  4: "Torre",
  5: "Dama",
  6: "Rei",
};

export function sanitizeSaga(raw: Partial<Saga> | undefined | null): Saga {
  const s = { ...DEFAULT_SAGA, ...(raw ?? {}) };
  const num = (v: unknown, max = 100_000) =>
    typeof v === "number" && Number.isFinite(v)
      ? Math.max(0, Math.min(max, Math.floor(v)))
      : 0;
  const record = (v: unknown, min = 0, max = 100_000) => {
    const out: Record<string, number> = {};
    if (v && typeof v === "object") {
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        if (typeof val === "number" && Number.isFinite(val)) {
          out[k.slice(0, 40)] = Math.max(min, Math.min(max, Math.floor(val)));
        }
      }
    }
    return out;
  };
  return {
    visits: num(s.visits),
    lastSeenDay: typeof s.lastSeenDay === "string" ? s.lastSeenDay.slice(0, 10) : "",
    winStreak: num(s.winStreak),
    bestStreak: num(s.bestStreak),
    losses: num(s.losses),
    draws: num(s.draws),
    flees: num(s.flees),
    captures: record(s.captures),
    checksPassed: num(s.checksPassed),
    checksFailed: num(s.checksFailed),
    inspiration: num(s.inspiration, 4),
    approval:
      s.approval && Object.keys(s.approval).length > 0
        ? record(s.approval, -100, 100)
        : { miku: 10 },
    deeds: Array.isArray(s.deeds)
      ? s.deeds.filter((d): d is string => typeof d === "string").slice(0, 40)
      : [],
    virtues: record(s.virtues),
    nodeLosses: record(s.nodeLosses),
    lastNodeId: typeof s.lastNodeId === "string" ? s.lastNodeId.slice(0, 40) : "",
    lastResult: ["won", "lost", "draw"].includes(s.lastResult) ? s.lastResult : "",
    rematchesWon: num(s.rematchesWon),
  };
}

// ---------- Epíteto: o nome que a estrada te deu ----------

export function epithetFor(view: SagaView, saga: Saga): string {
  const done = (id: string) => view.completed.includes(id);
  if (done("cap6")) return "o Rei que Derrubou a Rainha Sombria";
  if (done("cap5")) return "o Que Rachou o Vidro Negro";
  if (done("cap4")) return "o Que Encarou a Corte Carmesim";
  if (done("cap3")) return "o Que Cegou o Vigia da Torre";
  if (done("cap2")) return "Terror da Névoa Violeta";
  if (done("cap1")) return "o Que Cruzou a Ponte Afundada";
  if (saga.bestStreak >= 5) return "a Tempestade de Cinco Vitórias";
  if (view.wins >= 5) return "o Andarilho de Muitas Batalhas";
  if (view.wins >= 1) return "o Rei que Sangrou e Venceu";
  if (saga.losses >= 3) return "o Teimoso";
  return "o Rei Andarilho";
}

// ---------- Tendência: o que suas escolhas confessam ----------

export const VIRTUE_LABEL: Record<string, string> = {
  compaixao: "Compaixão",
  astucia: "Astúcia",
  ousadia: "Ousadia",
  ganancia: "Ganância",
};

export function tendencyFor(saga: Saga): { title: string; text: string } {
  const v = saga.virtues;
  const entries = Object.entries(v).filter(([, n]) => n > 0);
  if (entries.length === 0) {
    return {
      title: "Ainda por se revelar",
      text: "O reino ainda não sabe que rei você é. Suas escolhas nos diálogos e nos altares vão contar.",
    };
  }
  entries.sort((a, b) => b[1] - a[1]);
  const [top] = entries;
  const moral = (v["compaixao"] ?? 0) - (v["ganancia"] ?? 0);
  const moralLabel = moral >= 2 ? "de coração bom" : moral <= -2 ? "de mão pesada" : "de coração dividido";
  switch (top?.[0]) {
    case "compaixao":
      return {
        title: `Coração Compassivo, ${moralLabel}`,
        text: "Você puxa o banco para a visita que ninguém vê. O reino nota essas coisas — e cobra menos de quem as faz.",
      };
    case "astucia":
      return {
        title: `Mente Astuta, ${moralLabel}`,
        text: "Você olha as faces do dado antes de rolar. Há reis que vencem no grito; você prefere vencer no detalhe.",
      };
    case "ousadia":
      return {
        title: `Sangue Ousado, ${moralLabel}`,
        text: "Você escolhe a estrada que os outros evitam. A crônica gosta de reis assim — eles rendem capítulos.",
      };
    default:
      return {
        title: `Olho no Ouro, ${moralLabel}`,
        text: "Você sabe o preço de tudo neste reino, inclusive o do silêncio. O Mercador Estranho respeita isso.",
      };
  }
}

// ---------- Aprovação ----------

export const APPROVAL_NAMES: Record<string, string> = {
  miku: "Miku",
  bruna: "Bruna",
  ivo: "Ivo",
  lia: "Lia",
  orin: "Orin",
  sal: "Sal",
  tal: "Tal",
  madre: "Madre Luz",
  mercador: "O Mercador Estranho",
};

export function approvalLabel(value: number): string {
  if (value >= 40) return "Devotada";
  if (value >= 20) return "Confia em você";
  if (value >= 5) return "Aprova";
  if (value > -5) return "Neutra";
  if (value > -20) return "Desaprova";
  return "Hostil";
}

/** As notinhas à la Baldur's Gate: "Miku aprova." */
export function approvalNotes(delta: Record<string, number>): string[] {
  return Object.entries(delta)
    .filter(([, n]) => n !== 0)
    .map(([who, n]) => {
      const name = APPROVAL_NAMES[who] ?? who;
      return n > 0 ? `${name} aprova.` : `${name} desaprova.`;
    });
}

export function applyApproval(
  saga: Saga,
  delta: Record<string, number>,
): Saga {
  const approval = { ...saga.approval };
  for (const [who, n] of Object.entries(delta)) {
    approval[who] = Math.max(-100, Math.min(100, (approval[who] ?? 0) + n));
  }
  return { ...saga, approval };
}

// ---------- Testes de perícia (o d20 da mesa) ----------

export const CHECK_SKILLS = [
  "Persuasão",
  "Intuição",
  "Astúcia",
  "Força",
  "História",
  "Furtividade",
] as const;

/** Modificador do teste: vem de quem você se tornou, não de sorteio. */
export function checkModifier(
  skill: string,
  view: SagaView,
  saga: Saga,
): number {
  const level = levelOf(view.xp);
  const prof = Math.floor((level - 1) / 3); // bônus de proficiência
  switch (skill) {
    case "Persuasão":
      return 1 + prof + ((saga.approval["miku"] ?? 0) >= 20 ? 1 : 0);
    case "Intuição":
      return 1 + prof + (saga.checksPassed >= 3 ? 1 : 0);
    case "Astúcia":
      return Math.min(4, saga.virtues["astucia"] ?? 0) + prof;
    case "Força":
      return Math.min(4, Math.floor(view.army.length / 3)) + prof;
    case "História":
      return Math.min(4, Math.floor(view.clearedCount / 6)) + prof;
    case "Furtividade":
      return Math.min(4, saga.virtues["ousadia"] ?? 0) + prof;
    default:
      return prof;
  }
}

// ---------- Feitos: a crônica registra, a inspiração recompensa ----------

export interface Deed {
  id: string;
  title: string;
  description: string;
  /** A frase da narradora quando o feito entra na crônica. */
  chronicle: string;
  test: (view: SagaView, saga: Saga) => boolean;
}

export const DEEDS: Deed[] = [
  {
    id: "primeiro-sangue",
    title: "Primeiro sangue",
    description: "Vença sua primeira batalha.",
    chronicle: "E assim o andarilho deixou de ser só uma visita à mesa.",
    test: (v) => v.wins >= 1,
  },
  {
    id: "revanche",
    title: "A revanche",
    description: "Vença num lugar onde você já tinha perdido.",
    chronicle: "Você voltou ao lugar da derrota e o fez ajoelhar. A crônica sublinha isso.",
    test: (_v, s) => s.rematchesWon >= 1,
  },
  {
    id: "sequencia-3",
    title: "Três coroas caídas",
    description: "Vença 3 batalhas seguidas.",
    chronicle: "Três vitórias sem respirar. As estradas começam a sussurrar seu nome.",
    test: (_v, s) => s.bestStreak >= 3,
  },
  {
    id: "sequencia-5",
    title: "A tempestade",
    description: "Vença 5 batalhas seguidas.",
    chronicle: "Cinco. Nem a névoa ousa ficar no seu caminho por muito tempo.",
    test: (_v, s) => s.bestStreak >= 5,
  },
  {
    id: "ponte",
    title: "A ponte é sua",
    description: "Derrube o Sentinela Prisma.",
    chronicle: "O cristal rachou, e o rio negro aprendeu a temer um rei andarilho.",
    test: (v) => v.completed.includes("cap1"),
  },
  {
    id: "nevoa",
    title: "Senhor da névoa",
    description: "Derrube o Guardião Violeta.",
    chronicle: "Os cavalos espectrais baixaram a cabeça. A névoa tem um novo dono.",
    test: (v) => v.completed.includes("cap2"),
  },
  {
    id: "vigia",
    title: "O olho se fechou",
    description: "Derrube o Vigia da Torre.",
    chronicle: "Pela primeira vez em séculos, a torre dorme. Você apagou o olho dela.",
    test: (v) => v.completed.includes("cap3"),
  },
  {
    id: "corte",
    title: "A corte sangrou",
    description: "Derrote a Rainha Carmesim.",
    chronicle: "Veludo, vidro e uma coroa no chão. A Corte Carmesim não esquece.",
    test: (v) => v.completed.includes("cap4"),
  },
  {
    id: "vidro",
    title: "O vidro rachou",
    description: "Derrote a Rainha Desperta e suas duas coroas.",
    chronicle: "Duas coroas contra você — e o vidro negro rachou mesmo assim.",
    test: (v) => v.completed.includes("cap5"),
  },
  {
    id: "rainha",
    title: "A Rainha caiu",
    description: "Derrote Miku, a Rainha Sombria.",
    chronicle: "Do outro lado da mesa, ela sorri. Você fez o que nenhum rei fez.",
    test: (v) => v.completed.includes("cap6"),
  },
  {
    id: "duas-coroas",
    title: "Lei das Duas Coroas",
    description: "Tenha 2 damas no exército.",
    chronicle: "Duas damas sob o seu estandarte. A Lei permite — e o reino treme.",
    test: (v) => v.army.filter((c) => c.type === 5).length >= 2,
  },
  {
    id: "legiao",
    title: "A legião sombria",
    description: "Reúna 10 personagens no exército.",
    chronicle: "Dez nomes marcham com você. Isso já não é um bando: é uma corte.",
    test: (v) => v.army.length >= 10,
  },
  {
    id: "colecionador",
    title: "Colecionador da cabana",
    description: "Colete 3 relíquias.",
    chronicle: "Relíquias pesam na mochila e na consciência. Você carrega as duas bem.",
    test: (v) => v.relics.length >= 3,
  },
  {
    id: "lingua-prata",
    title: "Língua de prata",
    description: "Passe em 3 testes de perícia.",
    chronicle: "Há batalhas que se vencem com a palavra certa na hora certa. Você sabe.",
    test: (_v, s) => s.checksPassed >= 3,
  },
  {
    id: "coracao",
    title: "Coração de rei",
    description: "Escolha a compaixão 3 vezes.",
    chronicle: "O reino é sombrio, mas o seu coração insiste em acender velas.",
    test: (_v, s) => (s.virtues["compaixao"] ?? 0) >= 3,
  },
  {
    id: "veterano",
    title: "Veterano da mesa",
    description: "Lute 20 batalhas.",
    chronicle: "Vinte batalhas. Suas mãos já conhecem o peso de cada peça pelo nome.",
    test: (v) => v.battles >= 20,
  },
  {
    id: "vela-negra",
    title: "A Vela Negra",
    description: "Acenda a Vela Negra depois de vencer a Rainha.",
    chronicle: "Você venceu o jogo e pediu um jogo mais escuro. Ela aprova, é claro.",
    test: (v) => v.completed.includes("cap6") && v.ascension >= 1,
  },
];

/** Feitos recém-cumpridos que ainda não entraram na crônica. */
export function newDeeds(view: SagaView, saga: Saga): Deed[] {
  return DEEDS.filter((d) => !saga.deeds.includes(d.id) && d.test(view, saga));
}

/** Registra feitos novos e concede inspiração (máx. 4). */
export function recordDeeds(
  view: SagaView,
  saga: Saga,
): { saga: Saga; fresh: Deed[] } {
  const fresh = newDeeds(view, saga);
  if (fresh.length === 0) return { saga, fresh };
  return {
    saga: {
      ...saga,
      deeds: [...saga.deeds, ...fresh.map((d) => d.id)],
      inspiration: Math.min(4, saga.inspiration + fresh.length),
    },
    fresh,
  };
}

// ---------- A narradora reconhece você ----------

export function favoriteClass(saga: Saga): { type: number; count: number } | null {
  let best: { type: number; count: number } | null = null;
  for (const [type, count] of Object.entries(saga.captures)) {
    if (count > 0 && (!best || count > best.count)) {
      best = { type: Number(type), count };
    }
  }
  return best;
}

export interface GreetingContext {
  daysAway: number;
  lastNodeTitle: string;
  currentNodeTitle: string;
}

/**
 * A frase de abertura no mapa, à la narradora de Baldur's Gate:
 * segunda pessoa, presente, e sempre sobre VOCÊ — não sobre o cenário.
 */
export function narratorGreeting(
  view: SagaView,
  saga: Saga,
  ctx: GreetingContext,
): string {
  const epithet = epithetFor(view, saga);
  if (view.army.length === 0) {
    return "Você senta à mesa pela primeira vez. Do outro lado, à luz de velas, ela já sabe seu nome.";
  }
  if (ctx.daysAway >= 7) {
    return `Você volta depois de longos dias, Zack, ${epithet}. A vela continuou acesa. Ela sempre continua.`;
  }
  if (ctx.daysAway >= 2) {
    return `Alguns dias se passaram, mas o tabuleiro guardou seu lugar, ${epithet}. Sente-se.`;
  }
  if (saga.lastResult === "lost" && ctx.lastNodeTitle) {
    return `A derrota em ${ctx.lastNodeTitle} ainda arde — e mesmo assim você volta à mesa. É assim que reis se fazem, Zack.`;
  }
  if (saga.winStreak >= 3) {
    return `${saga.winStreak} vitórias seguidas. Você sente o reino prender a respiração quando seu rei avança.`;
  }
  if (view.completed.includes("cap6")) {
    return `O reino já é seu, ${epithet}. E ainda assim você volta à mesa. Ela finge não sorrir.`;
  }
  const fav = favoriteClass(saga);
  const pool = [
    `Você é Zack, ${epithet}. ${view.clearedCount} lugares já conhecem o som dos seus passos.`,
    fav
      ? `Suas mãos procuram o ${CLASS_LABEL[fav.type] ?? "companheiro"} antes de pensar — ${fav.count} capturas confessam sua peça favorita.`
      : `Seu exército tem ${view.army.length} nomes, e você sabe todos de cor. Isso, neste reino, é uma forma de poder.`,
    (saga.approval["miku"] ?? 0) >= 25
      ? "Do outro lado da mesa, a Rainha Sombria observa você com um orgulho que ela não disfarça mais."
      : "Do outro lado da mesa, a Rainha Sombria observa. Ela está contando suas vitórias — e suas hesitações.",
    saga.losses > 0
      ? `Você já caiu ${saga.losses} ${saga.losses === 1 ? "vez" : "vezes"} nesta estrada. Levantou em todas. A crônica registra as duas coisas.`
      : "Nenhuma derrota mancha sua crônica ainda. O reino inteiro espera para ver até quando.",
  ];
  return pool[saga.visits % pool.length] ?? pool[0] ?? "";
}

/** O parágrafo da aba Crônica: o que o reino diz de você. */
export function realmSays(view: SagaView, saga: Saga): string {
  const epithet = epithetFor(view, saga);
  const fav = favoriteClass(saga);
  const parts: string[] = [
    `Nas tavernas de Cinzavale, chamam você de Zack, ${epithet}.`,
  ];
  if (view.battles > 0) {
    parts.push(
      `Foram ${view.battles} batalhas: ${view.wins} vitórias, ${saga.losses} derrotas${saga.draws > 0 ? ` e ${saga.draws} empates` : ""}.`,
    );
  }
  if (saga.rematchesWon > 0) {
    parts.push(
      `Você voltou ${saga.rematchesWon} ${saga.rematchesWon === 1 ? "vez" : "vezes"} ao lugar da própria derrota — e venceu.`,
    );
  }
  if (fav) {
    parts.push(
      `Seu ${CLASS_LABEL[fav.type] ?? "companheiro"} já derrubou ${fav.count} inimigos; os soldados apostam nele sem pensar.`,
    );
  }
  if (saga.flees > 0) {
    parts.push(
      `E sim, contam também as ${saga.flees} ${saga.flees === 1 ? "fuga" : "fugas"} — sempre com o exército inteiro, o que, no fim, é uma forma de sabedoria.`,
    );
  }
  return parts.join(" ");
}
