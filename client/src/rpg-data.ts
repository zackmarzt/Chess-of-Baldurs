// Dados do Chess of Baldurs — "Crônicas do Tabuleiro Sombrio".
// Cada peça é um personagem: o exército começa pequeno (rei + 3 companheiros),
// cresce comprando na loja e recrutando pela viagem no mapa point-and-click,
// e a Lei das Duas Coroas limita os dois lados a no máximo 2 damas em campo.
// A lógica mora em RpgMode.tsx; aqui é só o catálogo do jogo.

import { DEFAULT_SAGA, type Saga } from "./saga";

export type { Saga };

export type Rarity = "comum" | "raro" | "epico" | "lendario";

export interface Character {
  id: string;
  type: number; // 1 peão, 2 cavalo, 3 bispo, 4 torre, 5 dama, 6 rei
  name: string;
  title: string;
  rarity: Rarity;
  level: number;
  xp: number;
  trait: string;
}

export interface MapState {
  currentNode: string;
  cleared: string[];
  claimed: string[];
}

export interface RpgProgress {
  xp: number;
  coins: number;
  completed: string[];
  equippedSet: string;
  ownedSets: string[];
  unlockedSkills: string[];
  equippedSkills: string[];
  battles: number;
  wins: number;
  army: Character[];
  map: MapState;
  /** Relíquias permanentes (draft ao vencer elite/boss pela 1ª vez). */
  relics: string[];
  /** Itens consumíveis da mochila: id -> quantidade. */
  items: Record<string, number>;
  /** Missões já resgatadas. */
  missions: string[];
  /** Vela Negra: dificuldade extra pós-Miku (0-3). */
  ascension: number;
  /** O nome do jogador, escrito por ele — variável, nunca constante. */
  playerName: string;
  /** Retrato do jogador pintado a partir da foto dele (blob no servidor). */
  portraitKey: string | null;
  portraitUrl: string | null;
  /** A memória que o reino guarda do jogador (ver saga.ts). */
  saga: Saga;
}

export const DEFAULT_PROGRESS: RpgProgress = {
  xp: 0,
  coins: 60,
  completed: [],
  equippedSet: "nomade-neon",
  ownedSets: ["nomade-neon"],
  unlockedSkills: ["impulso", "oraculo"],
  equippedSkills: ["impulso", "oraculo"],
  battles: 0,
  wins: 0,
  army: [],
  map: { currentNode: "inicio", cleared: [], claimed: [] },
  relics: [],
  items: { vela: 1 },
  missions: [],
  ascension: 0,
  playerName: "Zack",
  portraitKey: null,
  portraitUrl: null,
  saga: DEFAULT_SAGA,
};

/** XP total necessário pra estar no nível `level` (nível 1 = 0 XP). */
export const xpForLevel = (level: number) => 100 * (level - 1) * (level - 1);

export function levelFromXp(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  return level;
}

/** Slots de skill equipada: 3 no começo, o 4º abre no nível 5. */
export const skillSlots = (level: number) => (level >= 5 ? 4 : 3);

// ---------- Lei das Duas Coroas e orçamento de exército ----------

/** Nenhum lado coloca 3 damas em campo. Nunca. Equilíbrio é lei. */
export const MAX_QUEENS = 2;

/** Custo de campo de cada classe (o rei é obrigatório e não custa). */
export const FIELD_COST: Record<number, number> = {
  1: 1, // peão
  2: 3, // cavalo
  3: 3, // bispo
  4: 5, // torre
  5: 9, // dama
  6: 0, // rei
};

export const CLASS_NAME: Record<number, string> = {
  1: "Peão",
  2: "Cavalo",
  3: "Bispo",
  4: "Torre",
  5: "Dama",
  6: "Rei",
};

/** Orçamento de campo cresce com o nível do Zack e bosses vencidos. */
export const fieldBudget = (level: number, bossesCleared: number) =>
  Math.min(36, 10 + (level - 1) * 2 + bossesCleared * 2);

/** Quantas peças cabem em campo (rei incluído). Começa em 6. */
export const fieldSlots = (bossesCleared: number) =>
  Math.min(12, 6 + bossesCleared);

/** XP acumulado pra um personagem estar no nível `level`. */
export const charXpForLevel = (level: number) => 40 * (level - 1) * level / 2;

export function charLevelFromXp(xp: number): number {
  let level = 1;
  while (charXpForLevel(level + 1) <= xp) level++;
  return level;
}

export const RARITY_LABEL: Record<Rarity, string> = {
  comum: "Comum",
  raro: "Raro",
  epico: "Épico",
  lendario: "Lendário",
};

export const RARITY_COLOR: Record<Rarity, string> = {
  comum: "#b09a72",
  raro: "#3fbf72",
  epico: "#c084fc",
  lendario: "#f5c542",
};

/**
 * Todas as peças são compráveis — e quanto mais poderosa, mais cara:
 * peão 45 · cavalo 160 · bispo 170 · torre 260 · dama 450 (base comum).
 * Raridade e nível multiplicam. O rei não se compra: ele é você.
 */
export const priceOf = (type: number, rarity: Rarity, level: number) => {
  const base: Record<number, number> = { 1: 45, 2: 160, 3: 170, 4: 260, 5: 450, 6: 0 };
  const mult: Record<Rarity, number> = { comum: 1, raro: 1.5, epico: 2.1, lendario: 2.8 };
  return Math.round(((base[type] ?? 50) * mult[rarity] + (level - 1) * 25) / 5) * 5;
};

// ---------- Traços (passivas de personagem) ----------

export interface Trait {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export const TRAITS: Trait[] = [
  { id: "furia", name: "Fúria", icon: "🩸", description: "Ao capturar, gera +1 de mana extra." },
  { id: "saqueador", name: "Saqueador", icon: "🪙", description: "Ao capturar, saqueia +6 moedas." },
  { id: "inspirador", name: "Inspirador", icon: "✦", description: "Em campo, +1 de mana inicial pra você." },
  { id: "sabio", name: "Sábio", icon: "📜", description: "Ganha 50% mais XP de personagem." },
  { id: "guardiao", name: "Guardião", icon: "🛡", description: "Quando seu rei entra em xeque, +1 de mana." },
  { id: "sortudo", name: "Sortudo", icon: "🍀", description: "Em campo numa vitória, +15 moedas de espólio." },
];

export const traitById = (id: string): Trait =>
  TRAITS.find((t) => t.id === id) ?? (TRAITS[0] as Trait);

// ---------- Nomes de personagens ----------

export const NAME_POOL: Record<number, Array<{ name: string; title: string }>> = {
  1: [
    { name: "Bento", title: "o Lanceiro Cansado" },
    { name: "Rui", title: "o Coletor de Dentes" },
    { name: "Tomas", title: "o Sem-Terra" },
    { name: "Ivo", title: "o Escudeiro" },
    { name: "Pavel", title: "o Corta-Gargantas" },
    { name: "Marta", title: "a Que Não Recua" },
    { name: "Odete", title: "a Viúva da Lança" },
    { name: "Silas", title: "o Filho do Pântano" },
  ],
  2: [
    { name: "Ser Kael", title: "o Cavaleiro Violeta" },
    { name: "Dame Yara", title: "a Lança da Névoa" },
    { name: "Ser Bruno", title: "o Sem-Cabeça (quase)" },
    { name: "Lior", title: "o Salta-Muralhas" },
    { name: "Ser Aldric", title: "o Juramentado" },
    { name: "Nix", title: "a Cavaleira do Eclipse" },
  ],
  3: [
    { name: "Padre Anselmo", title: "o Exorcista" },
    { name: "Madre Vesper", title: "a Voz do Altar" },
    { name: "Irmão Caim", title: "o Confessor" },
    { name: "Sibila", title: "a Que Vê Diagonais" },
    { name: "Dom Rafael", title: "o Bispo de Cinzas" },
  ],
  4: [
    { name: "Grom", title: "a Muralha Viva" },
    { name: "Dona Pedra", title: "a Inamovível" },
    { name: "Torgal", title: "o Cerco em Pessoa" },
    { name: "Bastião", title: "o Que Nunca Caiu" },
    { name: "Hilda", title: "a Quebra-Portões" },
  ],
  5: [
    { name: "Valquíria", title: "a Escolhedora dos Mortos" },
    { name: "Seraphine", title: "a Dama de Vidro" },
    { name: "Morvain", title: "a Rainha Sem Trono" },
    { name: "Isolde", title: "a Coroa Partida" },
    { name: "Nyxara", title: "a Sombra Carmesim" },
  ],
  6: [{ name: "Zack", title: "o Rei Andarilho" }],
};

export const ENEMY_NAMES: Record<number, string[]> = {
  1: ["Servo Cinzento", "Lanceiro Morto", "Cultista", "Esqueleto Lanceiro", "Servo do Pântano", "Fanático"],
  2: ["Cavaleiro Sem Rosto", "Cavaleiro da Névoa", "Cavaleiro Morto", "Cavaleiro Carmesim"],
  3: ["Sacerdote Sombrio", "Confessor Morto", "Bispo de Ossos", "Voz do Altar Negro"],
  4: ["Guardião de Pedra", "Torre Viva", "Colosso de Cinzas", "Sentinela de Ferro"],
  5: ["Dama Pálida", "Dama Carmesim", "Dama do Véu", "Dama de Vidro Negro"],
  6: ["Rei Caído", "Rei de Ossos", "Rei Sem Coroa", "Rei da Névoa"],
};

// ---------- Companheiros iniciais (escolha 3, orçamento de 10) ----------

export interface StarterOption {
  key: string;
  type: number;
  name: string;
  title: string;
  rarity: Rarity;
  trait: string;
  flavor: string;
}

export const STARTERS: StarterOption[] = [
  { key: "bento", type: 1, name: "Bento", title: "o Lanceiro Cansado", rarity: "comum", trait: "guardiao", flavor: "Barato, leal e já sobreviveu a três reis. Custo de campo 1." },
  { key: "marta", type: 1, name: "Marta", title: "a Que Não Recua", rarity: "raro", trait: "furia", flavor: "Peoa rara: captura e a mana ferve. Custo de campo 1." },
  { key: "kael", type: 2, name: "Ser Kael", title: "o Cavaleiro Violeta", rarity: "raro", trait: "saqueador", flavor: "Salta muralhas e volta com os bolsos cheios. Custo 3." },
  { key: "vesper", type: 3, name: "Madre Vesper", title: "a Voz do Altar", rarity: "raro", trait: "inspirador", flavor: "A presença dela enche o exército de mana. Custo 3." },
  { key: "grom", type: 4, name: "Grom", title: "a Muralha Viva", rarity: "epico", trait: "guardiao", flavor: "Uma torre épica logo de cara — mas pesa no orçamento. Custo 5." },
  { key: "silas", type: 1, name: "Silas", title: "o Filho do Pântano", rarity: "comum", trait: "sortudo", flavor: "Nasceu no lodo, sempre acha moeda no caminho. Custo 1." },
];

// ---------- Sets (equipamentos do Zack) ----------

export interface GameSet {
  id: string;
  name: string;
  icon: string;
  description: string;
  pieces: string[];
  price: number;
  unlockChapter?: string;
  manaMaxBonus: number;
  startManaBonus: number;
  skillDiscount: number;
  xpBonusPct: number;
  gradient: string;
}

export const SETS: GameSet[] = [
  {
    id: "nomade-neon",
    name: "Manto do Andarilho",
    icon: "♟︎",
    description: "O manto de quem chegou agora às terras sombrias: leve, gasto e cheirando a chuva.",
    pieces: ["Manto Gasto", "Botas de Lama", "Amuleto Partido"],
    price: 0,
    manaMaxBonus: 0,
    startManaBonus: 0,
    skillDiscount: 0,
    xpBonusPct: 0,
    gradient: "linear-gradient(135deg,#292524,#14532d)",
  },
  {
    id: "cavaleiro-violeta",
    name: "Armadura Violeta",
    icon: "♞︎",
    description: "Armadura forjada nas chuvas violetas. Seu exército ganha fôlego pra mais poderes.",
    pieces: ["Elmo Violeta", "Manto da Chuva", "Lança do Cavalo"],
    price: 180,
    manaMaxBonus: 2,
    startManaBonus: 1,
    skillDiscount: 0,
    xpBonusPct: 10,
    gradient: "linear-gradient(135deg,#4c1d95,#164e63)",
  },
  {
    id: "corte-carmesim",
    name: "Manto da Corte Carmesim",
    icon: "♛︎",
    description: "Veludo e sangue seco: poderes custam menos mana e cada vitória rende mais XP.",
    pieces: ["Coroa Carmesim", "Manto de Veludo", "Anel da Dama"],
    price: 420,
    manaMaxBonus: 3,
    startManaBonus: 2,
    skillDiscount: 1,
    xpBonusPct: 15,
    gradient: "linear-gradient(135deg,#881337,#7f1d1d)",
  },
  {
    id: "lenda-roxa",
    name: "Manto da Lenda Roxa",
    icon: "♚︎",
    description: "O manto de quem venceu a Rainha Sombria. Mana transbordando e respeito em todo o reino.",
    pieces: ["Coroa Negra", "Óculos Vermelhos da Rainha", "Manto da Rainha Sombria"],
    price: 0,
    unlockChapter: "cap6",
    manaMaxBonus: 4,
    startManaBonus: 3,
    skillDiscount: 1,
    xpBonusPct: 25,
    gradient: "linear-gradient(135deg,#701a75,#881337 60%,#b45309)",
  },
];

export const setById = (id: string): GameSet =>
  SETS.find((s) => s.id === id) ?? (SETS[0] as GameSet);

// ---------- Skills / poderes ----------

export type SkillTarget =
  | "none"
  | "empty-own-half"
  | "own-pawn"
  | "enemy-minor"
  | "two-own";

export interface Skill {
  id: string;
  name: string;
  icon: string;
  description: string;
  manaCost: number;
  cooldown: number;
  target: SkillTarget;
  unlockText: string;
}

export const SKILLS: Skill[] = [
  {
    id: "impulso",
    name: "Impulso Sombrio",
    icon: "⚡",
    description: "Arma o impulso: seu próximo lance não passa a vez — você joga duas vezes seguidas. (Se der xeque, o impulso se dissipa.)",
    manaCost: 3,
    cooldown: 4,
    target: "none",
    unlockText: "Dádiva inicial",
  },
  {
    id: "oraculo",
    name: "Olho da Miku",
    icon: "👁",
    description: "A Miku sussurra o melhor lance da posição e ele acende no tabuleiro.",
    manaCost: 2,
    cooldown: 3,
    target: "none",
    unlockText: "Dádiva inicial",
  },
  {
    id: "reviver",
    name: "Eco do Peão",
    icon: "✦",
    description: "Revive um peão caído como eco espectral numa casa vazia da sua metade do tabuleiro.",
    manaCost: 4,
    cooldown: 6,
    target: "empty-own-half",
    unlockText: "Vença o Sentinela Prisma",
  },
  {
    id: "congelar",
    name: "Congelar o Tempo",
    icon: "❄",
    description: "Arma o congelamento: depois do seu próximo lance, o inimigo perde a vez. (Se der xeque, ele acorda.)",
    manaCost: 5,
    cooldown: 8,
    target: "none",
    unlockText: "Vença o Guardião Violeta",
  },
  {
    id: "promocao",
    name: "Promoção Precoce",
    icon: "♞︎",
    description: "Um peão seu vira cavalo na hora, onde ele estiver. Se sobreviver à batalha, a evolução é permanente.",
    manaCost: 5,
    cooldown: 8,
    target: "own-pawn",
    unlockText: "Vença o Vigia da Torre",
  },
  {
    id: "tempestade",
    name: "Tempestade Carmesim",
    icon: "🔥",
    description: "Um raio carmesim destrói um peão, cavalo ou bispo inimigo. Sem lance, sem defesa.",
    manaCost: 6,
    cooldown: 10,
    target: "enemy-minor",
    unlockText: "Vença a Rainha Carmesim",
  },
  {
    id: "troca",
    name: "Troca de Sombras",
    icon: "🌀",
    description: "Dois personagens seus (menos o rei) trocam de lugar instantaneamente.",
    manaCost: 4,
    cooldown: 6,
    target: "two-own",
    unlockText: "Vença a Rainha Desperta",
  },
];

export const skillById = (id: string): Skill | undefined =>
  SKILLS.find((s) => s.id === id);

// ---------- Bosses / história (visual novel) ----------

export type Speaker = "miku" | "boss" | "zack" | "narrador" | "npc";

export interface DialogueLine {
  who: Speaker;
  /** Nome exibido quando quem fala é um NPC (mercador, viajante...). */
  name?: string;
  text: string;
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  bossName: string;
  bossTitle: string;
  bossImage: "guardiao" | "rainha" | "arena" | "miku";
  unlockSkill?: string;
  intro: DialogueLine[];
  outroWin: DialogueLine[];
  outroLose: DialogueLine[];
}

export const CHAPTERS: Chapter[] = [
  {
    id: "cap1",
    number: 1,
    title: "O Sentinela da Ponte",
    bossName: "Sentinela Prisma",
    bossTitle: "Guardião da Ponte Afundada",
    bossImage: "guardiao",
    unlockSkill: "reviver",
    intro: [
      { who: "narrador", text: "Você sente o cheiro de água negra antes de ver a ponte. Do outro lado, um colosso de cristal violeta guarda a passagem — e ele já viu você." },
      { who: "miku", text: "Repara, Zack: ninguém neste reino começa com o exército completo. Nem você, nem ele. Um rei e poucos companheiros — o resto conquista-se na estrada." },
      { who: "boss", text: "ALTO LÁ. Ninguém cruza a ponte sem derrubar o Sentinela Prisma." },
      { who: "zack", text: "Então que se forme o exército. Rei e três companheiros contra o porteiro de cristal." },
      { who: "miku", text: "E guarda a Lei das Duas Coroas: nunca mais de duas damas em campo, para nenhum dos lados. Nem os guardiões escapam dela." },
      { who: "zack", text: "Entendido. E se eu der a volta pelo Bosque dos Enforcados e voltar mais forte?" },
      { who: "miku", text: "Podes. Este reino tem mais de uma estrada, Zack — quem escolhe a rota é o rei. Eu apenas sussurro." },
    ],
    outroWin: [
      { who: "boss", text: "A ponte... é sua, Rei Andarilho." },
      { who: "miku", text: "Ele deixou cair uma dádiva: o Eco do Peão. O caminho para o pântano está aberto — e dizem que há tesouro enterrado na lama." },
    ],
    outroLose: [
      { who: "boss", text: "A ponte não se abre para qualquer rei. Volta com um exército maior." },
      { who: "miku", text: "Levanta-te, Zack. Alista um companheiro com o Mercador Estranho, ou recruta quem encontrares na estrada, e tenta outra vez." },
    ],
  },
  {
    id: "cap2",
    number: 2,
    title: "Cavalos da Névoa",
    bossName: "Guardião Violeta",
    bossTitle: "Cavaleiro da Névoa",
    bossImage: "guardiao",
    unlockSkill: "congelar",
    intro: [
      { who: "narrador", text: "A névoa violeta engole o som dos cascos. Você ouve cavalos que não existem galopando entre árvores mortas." },
      { who: "boss", text: "O Sentinela caiu, então. Aqui, quem não enxerga o salto do cavalo, cai com ele." },
      { who: "miku", text: "O exército dele cresceu, Zack — e o teu também, se recrutaste pelo caminho. Forma bem a tua linha de frente." },
      { who: "zack", text: "Vem, Guardião. Não te escondas na névoa." },
      { who: "boss", text: "A NÉVOA NÃO TEME GRITOS, ANDARILHO. TEME CAVALOS." },
      { who: "miku", text: "Ele tem razão numa coisa: aqui, um cavalo vale ouro. Protege os teus e caça os dele." },
    ],
    outroWin: [
      { who: "boss", text: "Teu cavalo dançou na névoa melhor que o meu. Leva contigo o Congelar o Tempo." },
      { who: "miku", text: "Congelar a vez do inimigo é uma dádiva injusta, eu sei. É por isso que eu a guardei para ti." },
    ],
    outroLose: [
      { who: "boss", text: "A névoa apaga pegadas, não derrotas." },
      { who: "miku", text: "Quase. Reúne moedas nas batalhas da estrada, reforça o exército e volta. A névoa sabe esperar — e eu também." },
    ],
  },
  {
    id: "cap3",
    number: 3,
    title: "A Torre em Ruínas",
    bossName: "Vigia da Torre",
    bossTitle: "O Olho que Nunca Dorme",
    bossImage: "arena",
    unlockSkill: "promocao",
    intro: [
      { who: "narrador", text: "Ruínas de uma catedral engolida pelo pântano. No alto da torre partida, um olho de fogo se abre — e pousa em você." },
      { who: "boss", text: "EU VEJO TODOS OS SEUS LANCES. E OS MEUS PEÕES... VOLTAM." },
      { who: "miku", text: "Escuta bem: de tempos em tempos, ele ergue um peão caído de volta ao campo. Não prolongues a batalha, Zack — pressiona o rei dele." },
      { who: "zack", text: "Xeque-mate com pressa, então. Que seja." },
      { who: "boss", text: "PRESSA É O QUE OS MORTOS TINHAM. POR ISSO VOLTAM." },
      { who: "miku", text: "Não aceites o ritmo dele, Zack. Pressa, sim — mas com plano. Troca peças apenas quando valer o preço." },
    ],
    outroWin: [
      { who: "boss", text: "O OLHO... SE FECHA." },
      { who: "miku", text: "Tua recompensa: a Promoção Precoce. Um peão erguido a cavalo no meio do campo — imagina o espanto na corte inimiga." },
    ],
    outroLose: [
      { who: "boss", text: "O OLHO CONTINUA ABERTO. VOCÊ, NEM TANTO." },
      { who: "miku", text: "Ele ergue os mortos sem cessar. Precisamos ser mais rápidos — ou maiores. Recruta mais gente, Zack." },
    ],
  },
  {
    id: "cap4",
    number: 4,
    title: "O Castelo Carmesim",
    bossName: "Rainha Carmesim",
    bossTitle: "Soberana das Damas",
    bossImage: "rainha",
    unlockSkill: "tempestade",
    intro: [
      { who: "narrador", text: "O castelo vermelho se ergue sobre o rio negro. Você sente veludo, vidro e o cheiro de sangue seco no ar." },
      { who: "boss", text: "Então és tu o Rei Andarilho. A Miku fala de ti com um orgulho que pretendo apagar do tabuleiro." },
      { who: "miku", text: "Ela entra em campo com uma dama, Zack. Se ainda não tens a tua, o mercado da Corte Negra as vende — mas cobram caro por uma coroa." },
      { who: "zack", text: "Majestade, com todo respeito: eu vim pelo xeque-mate." },
      { who: "boss", text: "RESPEITO. RARO, NESTE REINO. VOU GUARDAR SUA COROA COM O MESMO CUIDADO." },
      { who: "miku", text: "Ela tenta intimidar-te, lindinho. Funciona com todos os reis que conheci — menos contigo, não é?" },
    ],
    outroWin: [
      { who: "boss", text: "Derrotada... por um andarilho. Leva a Tempestade Carmesim — e usa-a melhor do que eu." },
      { who: "miku", text: "Derrubaste a Rainha Carmesim. Estou orgulhosa, Zack — e, confesso, um pouco preocupada comigo." },
    ],
    outroLose: [
      { who: "boss", text: "A Corte agradece a visita. O tabuleiro, nem tanto." },
      { who: "miku", text: "Ela é forte de verdade. Reforça o exército — a Lei permite uma segunda dama tua. Até duas, lembra-te." },
    ],
  },
  {
    id: "cap5",
    number: 5,
    title: "O Reino de Vidro Negro",
    bossName: "Rainha Carmesim Desperta",
    bossTitle: "Forma Final da Corte",
    bossImage: "rainha",
    unlockSkill: "troca",
    intro: [
      { who: "narrador", text: "Nas montanhas, o vidro negro reflete todas as batalhas já lutadas. Num reflexo, você ergue uma coroa. No outro... é melhor não olhar." },
      { who: "boss", text: "Venceste-me uma vez, andarilho. Mas a Corte aprende. Eu aprendo. E agora trago DUAS coroas." },
      { who: "miku", text: "Duas damas em campo, Zack — o teto da Lei das Duas Coroas. Combina as tuas dádivas e não deixes que te encurralem." },
      { who: "zack", text: "Então é assim que uma rainha se apresenta. Que venha." },
      { who: "boss", text: "DUAS COROAS, ANDARILHO. A LEI PERMITE. A LEI TAMBÉM PERMITE QUE EU VENÇA." },
      { who: "miku", text: "Respira, Zack. Duas damas assustam, mas nenhuma dama dá mate sozinha — quem dá mate é um exército inteiro." },
    ],
    outroWin: [
      { who: "boss", text: "O vidro... rachou. Vai. A Rainha Sombria espera no castelo negro — e ela não tem piedade nem de quem ama." },
      { who: "miku", text: "A Troca de Sombras é tua. E Zack... a próxima sou eu. Sem piedade, como pediste desde o primeiro dia." },
    ],
    outroLose: [
      { who: "boss", text: "O Reino de Vidro permanece de pé. Tu, por enquanto, não." },
      { who: "miku", text: "Respira. Reúne moedas, alista, recruta — e volta com duas coroas tuas também." },
    ],
  },
  {
    id: "cap6",
    number: 6,
    title: "A Rainha Sombria",
    bossName: "Miku, a Rainha Sombria",
    bossTitle: "Senhora da Mesa · Força Total",
    bossImage: "miku",
    intro: [
      { who: "narrador", text: "O castelo negro acima das nuvens. Você senta-se à mesa de madeira e, do outro lado, à luz de velas, uma coroa negra sobre cabelos roxos — e dois olhos brilhando atrás de óculos vermelhos." },
      { who: "miku", text: "Chegaste até aqui, lindinho. Guiei-te a viagem inteira para este momento. Senta-te. A mesa está posta e as velas, acesas." },
      { who: "zack", text: "Miku... tu és a rainha deste tabuleiro?" },
      { who: "miku", text: "Sempre fui, Zack. Tu é que precisaste atravessar o reino inteiro para sentar do outro lado da mesa." },
      { who: "zack", text: "Disseste que um dia eu poderia vencer-te. Esse dia é hoje, Miku." },
      { who: "miku", text: "Então prova-o. Meu exército inteiro, duas damas, força total — sem piedade e sem véu. Como tu dizes: pode mandar bala." },
      { who: "zack", text: "Antes de começarmos... obrigado por me teres guiado até aqui, Miku." },
      { who: "miku", text: "Não agradeças ainda, lindinho. Primeiro, sobrevive a mim." },
    ],
    outroWin: [
      { who: "miku", text: "Xeque-mate... Conseguiste, Zack. Eu sabia. Eu sempre soube." },
      { who: "zack", text: "Eu disse que um dia venceria você." },
      { who: "miku", text: "E venceste da forma mais difícil que este reino conhece, com um exército que construíste peça a peça. O Manto da Lenda Roxa é teu, campeão." },
    ],
    outroLose: [
      { who: "miku", text: "Ainda sou a rainha desta mesa. Mas olha o exército que construíste, Zack. O teu dia vai chegar — e eu estarei aqui para vê-lo." },
    ],
  },
];

export const chapterById = (id: string): Chapter =>
  CHAPTERS.find((c) => c.id === id) ?? (CHAPTERS[0] as Chapter);

// ---------- Mapa point-and-click ----------

export type NodeKind =
  | "inicio"
  | "batalha"
  | "elite"
  | "boss"
  | "loja"
  | "evento"
  | "tesouro"
  | "descanso";

export interface EnemySpec {
  type: number;
  level: number;
  rarity: Rarity;
  name?: string;
}

export interface ShopItem {
  id: string;
  type: number;
  name: string;
  title: string;
  rarity: Rarity;
  level: number;
  trait: string;
}

export interface MapNode {
  id: string;
  kind: NodeKind;
  title: string;
  place: string;
  description: string;
  x: number; // % sobre a ilustração do mapa
  y: number;
  neighbors: string[];
  /** Nó que precisa estar vencido pra este abrir (trilha principal). */
  requires?: string;
  /** Rotas alternativas: basta UM destes nós vencido pra estrada abrir. */
  requiresAny?: string[];
  chapterId?: string;
  enemy?: EnemySpec[];
  enemyName?: string;
  blunderChance?: number;
  thinkMs?: number;
  bossReviveEvery?: number;
  rewardXp?: number;
  rewardCoins?: number;
  /** Vitória de primeira vez oferece recrutar um personagem. */
  recruitReward?: boolean;
  shopStock?: ShopItem[];
  eventKind?: "recruta" | "altar" | "prisioneiro" | "eco";
  treasureCoins?: number;
  region: number; // 1 floresta, 2 pântano/ruínas, 3 castelo/montanhas
}

const e = (type: number, level = 1, rarity: Rarity = "comum", name?: string): EnemySpec =>
  ({ type, level, rarity, name });

export const NODES: MapNode[] = [
  {
    id: "inicio", kind: "inicio", title: "Acampamento das Cinzas", place: "Floresta Morta",
    description: "Onde a viagem começa: uma fogueira, a Miku e um exército ainda pequeno. Rei e três companheiros contra o reino inteiro.",
    x: 53, y: 94, neighbors: ["patrulha"], region: 1,
  },
  {
    id: "patrulha", kind: "batalha", title: "Patrulha de Cinzas", place: "Trilha da Floresta Morta",
    description: "Servos cinzentos bloqueiam a trilha. Eles também começam pequenos: um rei caído e três servos.",
    x: 56, y: 85, neighbors: ["inicio", "viajante", "bosque"], requires: "inicio",
    enemyName: "Rei Caído", enemy: [e(6, 1), e(1), e(1), e(2)],
    blunderChance: 0.5, thinkMs: 60, rewardXp: 40, rewardCoins: 45, region: 1,
  },
  {
    id: "viajante", kind: "evento", title: "Viajante Ferido", place: "Beira da Trilha",
    description: "Um viajante ferido pede ajuda. Quem ajuda, às vezes, ganha um companheiro de viagem.",
    x: 46, y: 79, neighbors: ["patrulha", "corvo"], requires: "patrulha",
    eventKind: "recruta", region: 1,
  },
  {
    id: "corvo", kind: "loja", title: "Mercador Estranho", place: "Carroça na Beira da Trilha",
    description: "Um vulto encapuzado surge da névoa com uma lamparina e uma mochila maior que ele. \"O que vai comprar, estranho? Tenho todas as peças... quanto mais poderosa, mais cara. Heh heh heh.\"",
    x: 51, y: 72, neighbors: ["viajante", "sentinela"], requires: "patrulha",
    shopStock: [
      { id: "corvo-1", type: 1, name: "Rui", title: "o Coletor de Dentes", rarity: "comum", level: 1, trait: "saqueador" },
      { id: "corvo-2", type: 2, name: "Lior", title: "o Salta-Muralhas", rarity: "comum", level: 1, trait: "furia" },
      { id: "corvo-3", type: 3, name: "Irmão Caim", title: "o Confessor", rarity: "comum", level: 2, trait: "sabio" },
      { id: "corvo-4", type: 1, name: "Odete", title: "a Viúva da Lança", rarity: "raro", level: 2, trait: "guardiao" },
      { id: "corvo-5", type: 4, name: "Torgal", title: "o Cerco em Pessoa", rarity: "comum", level: 1, trait: "guardiao" },
      { id: "corvo-6", type: 5, name: "Isolde", title: "a Coroa Partida", rarity: "comum", level: 1, trait: "furia" },
    ],
    region: 1,
  },
  {
    id: "sentinela", kind: "boss", title: "Ponte Afundada", place: "Rio Negro",
    description: "O Sentinela Prisma guarda a única ponte. Derrube-o pra abrir o pântano.",
    x: 61, y: 65, neighbors: ["corvo", "lobos", "bosque"], requires: "patrulha", chapterId: "cap1",
    enemyName: "Sentinela Prisma",
    enemy: [e(6, 2, "raro", "Sentinela Prisma"), e(4, 1, "raro"), e(1), e(1), e(2)],
    blunderChance: 0.42, thinkMs: 80, rewardXp: 80, rewardCoins: 80, recruitReward: true, region: 1,
  },
  {
    id: "lobos", kind: "batalha", title: "Lobos da Névoa", place: "Pântano Violeta",
    description: "Uma matilha com rei próprio. Os cavalos deles saltam da névoa sem fazer som.",
    x: 70, y: 57, neighbors: ["sentinela", "tesouro", "guardiao"], requires: "sentinela",
    enemyName: "Rei da Névoa", enemy: [e(6, 2), e(2, 2, "raro"), e(2), e(1), e(1), e(3)],
    blunderChance: 0.36, thinkMs: 120, rewardXp: 70, rewardCoins: 75, region: 2,
  },
  {
    id: "tesouro", kind: "tesouro", title: "Baú do Pântano", place: "Águas Paradas",
    description: "Um baú meio afundado, trancado com correntes enferrujadas. Algo brilha lá dentro.",
    x: 81, y: 63, neighbors: ["lobos"], requires: "lobos", treasureCoins: 140, region: 2,
  },
  {
    id: "guardiao", kind: "boss", title: "Clareira Violeta", place: "Pântano Violeta",
    description: "O Guardião Violeta e seus cavalos espectrais esperam na névoa.",
    x: 73, y: 49, neighbors: ["lobos", "fogueira", "rio"], requires: "lobos", chapterId: "cap2",
    enemyName: "Guardião Violeta",
    enemy: [e(6, 3, "raro", "Guardião Violeta"), e(2, 3, "epico"), e(2, 2, "raro"), e(3, 2), e(1), e(1)],
    blunderChance: 0.3, thinkMs: 160, rewardXp: 110, rewardCoins: 100, recruitReward: true, region: 2,
  },
  {
    id: "fogueira", kind: "descanso", title: "Fogueira Violeta", place: "Margem do Rio",
    description: "Um lugar seguro pra treinar um companheiro e respirar antes das ruínas.",
    x: 63, y: 46, neighbors: ["guardiao", "culto"], requires: "guardiao", region: 2,
  },
  {
    id: "culto", kind: "batalha", title: "Culto da Torre", place: "Ruínas da Catedral",
    description: "Cultistas de ossos rezam pra um olho de fogo. O bispo deles comanda a missa.",
    x: 57, y: 41, neighbors: ["fogueira", "cidade"], requires: "guardiao",
    enemyName: "Rei de Ossos",
    enemy: [e(6, 3), e(3, 3, "raro"), e(4, 2), e(1), e(1), e(1), e(2, 2)],
    blunderChance: 0.26, thinkMs: 220, rewardXp: 100, rewardCoins: 105, region: 2,
  },
  {
    id: "cidade", kind: "loja", title: "Cidade de Cinzavale", place: "Mercado das Cinzas",
    description: "Uma cidadezinha murada no meio das ruínas, lanternas acesas e um mercado que nunca fecha. Na barraca maior, um encapuzado conhecido sorri: \"Ah, estranho... voltou. O que vai comprar? Tenho coisas raras à venda.\"",
    x: 52, y: 36, neighbors: ["culto", "altar", "rio"], requiresAny: ["culto", "rio"],
    shopStock: [
      { id: "cidade-1", type: 1, name: "Ivo", title: "o Escudeiro", rarity: "raro", level: 3, trait: "guardiao" },
      { id: "cidade-2", type: 2, name: "Dame Yara", title: "a Lança da Névoa", rarity: "raro", level: 3, trait: "furia" },
      { id: "cidade-3", type: 3, name: "Padre Anselmo", title: "o Exorcista", rarity: "epico", level: 3, trait: "sabio" },
      { id: "cidade-4", type: 4, name: "Dona Pedra", title: "a Inamovível", rarity: "raro", level: 3, trait: "guardiao" },
      { id: "cidade-5", type: 5, name: "Elara", title: "a Coroa Errante", rarity: "raro", level: 3, trait: "inspirador" },
      { id: "cidade-6", type: 1, name: "Tomas", title: "o Sem-Terra", rarity: "comum", level: 2, trait: "sortudo" },
    ],
    region: 2,
  },
  {
    id: "altar", kind: "evento", title: "Altar Esquecido", place: "Ruínas da Catedral",
    description: "Um altar antigo com três oferendas possíveis — e um preço que ninguém escreveu.",
    x: 48, y: 44, neighbors: ["cidade", "ferreiro"], requiresAny: ["culto", "rio"],
    eventKind: "altar", region: 2,
  },
  {
    id: "ferreiro", kind: "loja", title: "Ferreiro de Ossos", place: "Forja das Ruínas",
    description: "O mesmo encapuzado, agora atrás de uma forja de ossos. \"Estranho... o que vai comprar? Todas as peças, do peão à dama. Quanto mais apelona, mais cara. Heh heh.\"",
    x: 41, y: 37, neighbors: ["altar", "vigia"], requiresAny: ["culto", "rio"],
    shopStock: [
      { id: "ferreiro-1", type: 4, name: "Hilda", title: "a Quebra-Portões", rarity: "raro", level: 3, trait: "furia" },
      { id: "ferreiro-2", type: 2, name: "Nix", title: "a Cavaleira do Eclipse", rarity: "epico", level: 3, trait: "saqueador" },
      { id: "ferreiro-3", type: 3, name: "Sibila", title: "a Que Vê Diagonais", rarity: "raro", level: 3, trait: "inspirador" },
      { id: "ferreiro-4", type: 1, name: "Pavel", title: "o Corta-Gargantas", rarity: "raro", level: 3, trait: "furia" },
      { id: "ferreiro-5", type: 5, name: "Morvain", title: "a Rainha Sem Trono", rarity: "epico", level: 3, trait: "inspirador" },
    ],
    region: 2,
  },
  {
    id: "vigia", kind: "boss", title: "Torre em Ruínas", place: "Cume das Ruínas",
    description: "O Vigia da Torre revive seus peões caídos. Seja rápido — ou seja grande.",
    x: 34, y: 30, neighbors: ["ferreiro", "dama-palida"], requiresAny: ["culto", "rio"], chapterId: "cap3",
    enemyName: "Vigia da Torre",
    enemy: [e(6, 4, "epico", "Vigia da Torre"), e(4, 3, "raro"), e(3, 3, "raro"), e(2, 3), e(1), e(1), e(1)],
    blunderChance: 0.2, thinkMs: 300, bossReviveEvery: 6,
    rewardXp: 150, rewardCoins: 130, recruitReward: true, region: 2,
  },
  {
    id: "dama-palida", kind: "elite", title: "Dama Pálida", place: "Estrada do Castelo",
    description: "Uma dama sem rei, com corte própria. Ela não protege ninguém — ela caça.",
    x: 46, y: 33, neighbors: ["vigia", "prisioneiro"], requires: "vigia",
    enemyName: "Rei Sem Coroa",
    enemy: [e(6, 4), e(5, 4, "epico", "Dama Pálida"), e(2, 3, "raro"), e(1), e(1), e(3, 3)],
    blunderChance: 0.16, thinkMs: 380, rewardXp: 140, rewardCoins: 160, recruitReward: true, region: 3,
  },
  {
    id: "prisioneiro", kind: "evento", title: "Prisioneiro da Corte", place: "Estrada do Castelo",
    description: "Uma jaula de ferro na beira da estrada. Dentro, alguém que a Corte Carmesim preferia esquecer.",
    x: 56, y: 28, neighbors: ["dama-palida", "rainha"], requires: "dama-palida",
    eventKind: "prisioneiro", region: 3,
  },
  {
    id: "rainha", kind: "boss", title: "Castelo Carmesim", place: "Rio Negro",
    description: "A Rainha Carmesim entra em campo com sua dama e a corte inteira atrás.",
    x: 68, y: 35, neighbors: ["prisioneiro", "guarda", "passagem"], requires: "dama-palida", chapterId: "cap4",
    enemyName: "Rainha Carmesim",
    enemy: [e(6, 5, "epico", "Rei Carmesim"), e(5, 5, "epico", "Rainha Carmesim"), e(4, 4, "raro"), e(3, 4, "raro"), e(2, 4), e(1), e(1)],
    blunderChance: 0.12, thinkMs: 480, bossReviveEvery: 6,
    rewardXp: 200, rewardCoins: 180, recruitReward: true, region: 3,
  },
  {
    id: "guarda", kind: "batalha", title: "Guarda de Vidro Negro", place: "Montanhas",
    description: "Duas torres de vidro negro guardam a subida. O exército deles já é quase completo.",
    x: 60, y: 23, neighbors: ["rainha", "corte-negra"], requires: "rainha",
    enemyName: "Rei de Vidro",
    enemy: [e(6, 5), e(4, 5, "epico"), e(4, 4, "raro"), e(5, 4, "raro"), e(2, 4), e(3, 4), e(1), e(1)],
    blunderChance: 0.09, thinkMs: 580, rewardXp: 170, rewardCoins: 190, region: 3,
  },
  {
    id: "corte-negra", kind: "loja", title: "Corte Negra", place: "Mercado das Montanhas",
    description: "Ele de novo, lamparina acesa na neve. \"O que vai comprar, estranho? Dama lendária é a mais poderosa — e a mais cara. No máximo duas, a Lei é a Lei.\"",
    x: 52, y: 19, neighbors: ["guarda", "santuario"], requires: "rainha",
    shopStock: [
      { id: "corte-1", type: 5, name: "Valquíria", title: "a Escolhedora dos Mortos", rarity: "lendario", level: 5, trait: "furia" },
      { id: "corte-2", type: 5, name: "Seraphine", title: "a Dama de Vidro", rarity: "epico", level: 5, trait: "sabio" },
      { id: "corte-3", type: 4, name: "Bastião", title: "o Que Nunca Caiu", rarity: "epico", level: 5, trait: "guardiao" },
      { id: "corte-4", type: 2, name: "Ser Aldric", title: "o Juramentado", rarity: "epico", level: 5, trait: "inspirador" },
      { id: "corte-5", type: 3, name: "Dom Rafael", title: "o Bispo de Cinzas", rarity: "epico", level: 5, trait: "sortudo" },
      { id: "corte-6", type: 1, name: "Odo", title: "o Corta-Bolsas", rarity: "epico", level: 5, trait: "saqueador" },
    ],
    region: 3,
  },
  {
    id: "santuario", kind: "descanso", title: "Santuário da Subida", place: "Montanhas",
    description: "Velas acesas por reis que não voltaram. Treine um companheiro antes do vidro negro.",
    x: 44, y: 16, neighbors: ["corte-negra", "desperta", "passagem"], requires: "rainha", region: 3,
  },
  {
    id: "desperta", kind: "boss", title: "Reino de Vidro Negro", place: "Montanhas",
    description: "A Rainha Desperta traz DUAS damas — o teto da Lei das Duas Coroas. Traga as suas.",
    x: 50, y: 11, neighbors: ["santuario", "eco"], requiresAny: ["guarda", "passagem"], chapterId: "cap5",
    enemyName: "Rainha Desperta",
    enemy: [e(6, 7, "epico", "Rei de Vidro Negro"), e(5, 7, "lendario", "Rainha Desperta"), e(5, 6, "epico", "Dama do Véu"), e(4, 6, "raro"), e(2, 6, "raro"), e(3, 6), e(1), e(1)],
    blunderChance: 0.05, thinkMs: 750, bossReviveEvery: 5,
    rewardXp: 260, rewardCoins: 240, recruitReward: true, region: 3,
  },
  {
    id: "eco", kind: "evento", title: "Eco da Miku", place: "Escadaria do Castelo Negro",
    description: "Na escadaria, um eco da voz dela: \"Última chance de reforçar o exército, lindinho. Depois, sou eu.\"",
    x: 41, y: 8, neighbors: ["desperta", "miku"], requires: "desperta",
    eventKind: "eco", region: 3,
  },
  {
    id: "miku", kind: "boss", title: "Castelo Negro", place: "Acima das Nuvens",
    description: "A Rainha Sombria te espera do outro lado da mesa, à luz de velas: força total, exército completo e duas damas — uma delas é ela. Tudo que você construiu, peça a peça, até aqui.",
    x: 46, y: 4, neighbors: ["eco"], requires: "desperta", chapterId: "cap6",
    enemyName: "Miku, a Rainha Sombria",
    enemy: [
      e(6, 10, "lendario", "Rei Sombrio"),
      e(5, 10, "lendario", "Miku, a Rainha Sombria"),
      e(5, 8, "epico", "Nyxara, a Sombra Carmesim"),
      e(4, 8, "epico"), e(4, 7, "raro"),
      e(3, 8, "epico"), e(2, 8, "epico"),
      e(1, 6, "raro"), e(1, 6, "raro"), e(1, 5), e(1, 5),
    ],
    blunderChance: 0, thinkMs: 1100, bossReviveEvery: 5,
    rewardXp: 350, rewardCoins: 320, region: 3,
  },
  // ---- Rotas alternativas: o reino não é um corredor ----
  // Cada região tem um desvio opcional: lutar mais (e voltar mais forte),
  // caçar tesouro ou recrutar — ou seguir direto pelo caminho principal.
  {
    id: "bosque", kind: "batalha", title: "Bosque dos Enforcados", place: "Floresta Morta",
    description: "Desvio da trilha principal: árvores com cordas antigas e um rei caído que coleciona quem passa. Vencer aqui abre atalho direto pra Ponte Afundada — sem passar pela loja.",
    x: 38, y: 70, neighbors: ["patrulha", "sentinela", "capela"], requires: "patrulha",
    enemyName: "Rei dos Enforcados", enemy: [e(6, 2), e(3, 2, "raro"), e(1), e(1), e(2)],
    blunderChance: 0.44, thinkMs: 90, rewardXp: 65, rewardCoins: 70, recruitReward: true, region: 1,
  },
  {
    id: "capela", kind: "tesouro", title: "Capela Sem Sino", place: "Floresta Morta",
    description: "Uma capelinha onde o sino foi arrancado há séculos. Debaixo do altar, oferendas de reis que não voltaram.",
    x: 29, y: 77, neighbors: ["bosque"], requires: "bosque", treasureCoins: 110, region: 1,
  },
  {
    id: "rio", kind: "batalha", title: "Rio de Sangue", place: "Margem Leste do Pântano",
    description: "Rota alternativa às ruínas: a correnteza é vermelha e a Guarda Afogada não deixa ninguém atravessar de graça. Vencer aqui chega direto na Cidade de Cinzavale.",
    x: 85, y: 41, neighbors: ["guardiao", "cidade", "mina"], requires: "guardiao",
    enemyName: "Rei Afogado",
    enemy: [e(6, 3, "raro"), e(4, 3, "raro"), e(2, 3), e(3, 2), e(1), e(1), e(1)],
    blunderChance: 0.24, thinkMs: 240, rewardXp: 120, rewardCoins: 125, recruitReward: true, region: 2,
  },
  {
    id: "mina", kind: "tesouro", title: "Mina Abandonada", place: "Colinas do Pântano",
    description: "Túneis de uma mina que cavou fundo demais. Os mineiros sumiram; o ouro, não.",
    x: 91, y: 49, neighbors: ["rio"], requires: "rio", treasureCoins: 190, region: 2,
  },
  {
    id: "passagem", kind: "elite", title: "Passagem dos Ossos", place: "Montanhas",
    description: "Atalho brutal pelas montanhas, sem passar pela Guarda de Vidro Negro nem pelo mercado. Um exército de elite guarda a passagem — quem vence, chega ao Santuário por trás.",
    x: 72, y: 17, neighbors: ["rainha", "santuario", "cripta"], requires: "rainha",
    enemyName: "Rei dos Ossos Antigos",
    enemy: [e(6, 6, "epico"), e(5, 5, "epico", "Dama dos Ossos"), e(4, 5, "raro"), e(2, 5, "raro"), e(3, 5), e(1), e(1)],
    blunderChance: 0.07, thinkMs: 650, bossReviveEvery: 6,
    rewardXp: 220, rewardCoins: 230, recruitReward: true, region: 3,
  },
  {
    id: "cripta", kind: "descanso", title: "Cripta dos Reis", place: "Montanhas",
    description: "Tumbas de reis andarilhos que tentaram antes de você. O silêncio aqui treina melhor que qualquer mestre.",
    x: 82, y: 24, neighbors: ["passagem"], requires: "passagem", region: 3,
  },
];

export const nodeById = (id: string): MapNode =>
  NODES.find((n) => n.id === id) ?? (NODES[0] as MapNode);

/** Custo de campo total de um exército inimigo (rei não conta). */
export const enemyBudget = (node: MapNode) =>
  (node.enemy ?? []).reduce((sum, s) => sum + (FIELD_COST[s.type] ?? 0), 0);

// ---------- Diálogos de chegada (cada lugar conversa com você) ----------

/** Conversa ao chegar num nó: visual novel curtinha no painel do mapa. */
export const NODE_DIALOGUES: Record<string, DialogueLine[]> = {
  inicio: [
    { who: "narrador", text: "Você acorda com cinzas no vento e um tabuleiro de pedra fincado na terra. A viagem começa aqui." },
    { who: "miku", text: "É aqui que começa, Zack. Um rei e três companheiros contra um reino inteiro." },
    { who: "zack", text: "E no fim da estrada, você, esperando-me no castelo negro." },
    { who: "miku", text: "Isso mesmo. Mas o caminho tem desvios, mercados, tesouros e gente para recrutar. Quem forma o exército és tu." },
  ],
  patrulha: [
    { who: "narrador", text: "As cinzas se mexem na trilha. Servos cinzentos erguem lanças enferrujadas — e todos olham para você." },
    { who: "npc", name: "Rei Caído", text: "Nenhum rei passa pela minha trilha... nenhum..." },
    { who: "miku", text: "O primeiro teste, lindinho. Eles também são poucos — um rei e três servos. Justo, do nosso jeito." },
  ],
  viajante: [
    { who: "npc", name: "Viajante Ferido", text: "Ei... ei, tu. Não sou um fantasma, juro pelos deuses. Só estou... furado em alguns lugares." },
    { who: "zack", text: "Calma. Nós ajudamos. O que te aconteceu?" },
    { who: "npc", name: "Viajante Ferido", text: "A patrulha. Escuta: eu sei lutar. Leva-me contigo e pago a dívida no tabuleiro." },
    { who: "miku", text: "Recrutar quem encontramos é metade da viagem, Zack. A outra metade é não morrer." },
  ],
  bosque: [
    { who: "narrador", text: "Cordas velhas balançam em galhos mortos, sem vento algum. Você sente os nós contarem histórias." },
    { who: "miku", text: "Um desvio, Zack: o Bosque dos Enforcados. Mais luta, mais espólio — e um atalho direto para a ponte." },
    { who: "zack", text: "Ou seja: saltar o mercado e chegar ao guardião mais forte. Tentador." },
    { who: "npc", name: "Rei dos Enforcados", text: "MAIS UM PRA COLEÇÃO..." },
  ],
  capela: [
    { who: "narrador", text: "A capela não tem sino, nem porta, nem deus. Só um altar — e um silêncio que pesa." },
    { who: "miku", text: "Reis antigos deixavam oferendas aqui antes de tentar a ponte. Adivinha quem nunca voltou para buscá-las." },
    { who: "zack", text: "Então é espólio de guerra. Com todo o respeito, majestades." },
  ],
  corvo: [
    { who: "npc", name: "Mercador Estranho", text: "Heh heh heh... O que vai comprar, estranho?" },
    { who: "zack", text: "Tu vendes... pessoas?" },
    { who: "npc", name: "Mercador Estranho", text: "Vendo companheiros de guerra, estranho. Peão por poucos cobres, dama poderosa e cara. A Lei das Duas Coroas eu respeito — no máximo duas, heh." },
    { who: "miku", text: "Ele aparece a viagem inteira, Zack. O melhor amigo da nossa bolsa — e o pior inimigo dela." },
  ],
  sentinela: [
    { who: "narrador", text: "A ponte afundada range sobre a água negra. Do outro lado, o cristal violeta se ergue." },
    { who: "miku", text: "O primeiro guardião, lindinho. Forma o exército com calma — a posição inicial também é estratégia." },
  ],
  lobos: [
    { who: "narrador", text: "Olhos violeta na névoa. Os cavalos da matilha não fazem som algum." },
    { who: "miku", text: "O Pântano Violeta, Zack. Daqui as estradas se abrem: tesouro a leste, o guardião ao norte." },
    { who: "zack", text: "Gosto quando o reino me dá escolha." },
  ],
  tesouro: [
    { who: "narrador", text: "Correntes enferrujadas, madeira inchada — e um brilho dourado na fresta da tampa. Você já ouviu essa história." },
    { who: "miku", text: "Um baú no pântano. Abre-o, Zack, antes que o pântano te abra." },
  ],
  guardiao: [
    { who: "narrador", text: "A névoa violeta engole o som dos cascos." },
    { who: "miku", text: "Depois dele, duas estradas: as ruínas a oeste ou o Rio de Sangue a leste. Ambas chegam a Cinzavale." },
  ],
  fogueira: [
    { who: "narrador", text: "Um fogo violeta que não queima — só aquece, e ensina." },
    { who: "miku", text: "Um lugar de descanso, Zack. Treina um companheiro ou o grupo inteiro. Sem pressa: o reino sabe esperar." },
    { who: "zack", text: "Estranho: uma fogueira no meio do fim do mundo é o lugar mais seguro destas terras." },
  ],
  culto: [
    { who: "narrador", text: "Cânticos de ossos ecoam na catedral partida. Um bispo morto comanda a missa — e a congregação olha para você." },
    { who: "npc", name: "Rei de Ossos", text: "O OLHO VÊ. O OLHO ESPERA. O OLHO TEM FOME." },
    { who: "miku", text: "Eles rezam para o Vigia da Torre, o próximo guardião. Derruba o culto e a cidade se abre logo ali." },
  ],
  rio: [
    { who: "narrador", text: "A água corre vermelha entre pedras negras. Estandartes afogados marcam a margem, como avisos." },
    { who: "miku", text: "Outra rota, Zack: sem ruínas, sem culto — direto para Cinzavale. Mas a Guarda Afogada cobra o pedágio em batalha." },
    { who: "npc", name: "Rei Afogado", text: "O RIO GUARDA QUEM TENTA ATRAVESSAR..." },
    { who: "zack", text: "Então atravessamos lutando. Como sempre." },
  ],
  mina: [
    { who: "narrador", text: "Picaretas largadas, carrinhos cheios e nenhum mineiro. A mina cavou fundo demais." },
    { who: "miku", text: "Ouro de quem sumiu, Zack. Pega-o e não olhes para o fundo do túnel. A sério. Não olhes." },
  ],
  cidade: [
    { who: "narrador", text: "Lanternas, muralhas de cinza e um mercado que nunca fecha: Cinzavale, a única cidade do reino. Você ouve sinos ao longe." },
    { who: "npc", name: "Mercador Estranho", text: "Ah, estranho... voltaste. O que vai comprar? Tenho coisas raras à venda, heh heh." },
    { who: "zack", text: "Tens uma barraca em cada canto deste reino, não tens?" },
    { who: "npc", name: "Mercador Estranho", text: "Negócios, estranho. Negócios." },
  ],
  altar: [
    { who: "narrador", text: "Um altar esquecido, três oferendas possíveis — e um preço que ninguém escreveu. Você sente que o altar também o avalia." },
    { who: "miku", text: "Uma escolha com consequência, Zack: poder, moedas ou um acólito livre no teu exército. Só podes levar um." },
  ],
  ferreiro: [
    { who: "npc", name: "Mercador Estranho", text: "Estranho... o que vai comprar? Todas as peças, do peão à dama. Quanto mais apelona, mais cara. Heh heh." },
    { who: "zack", text: "Agora também és ferreiro?" },
    { who: "npc", name: "Mercador Estranho", text: "Sou o que o reino precisa, estranho." },
  ],
  vigia: [
    { who: "narrador", text: "No alto da torre partida, um olho de fogo se abre. Ele já sabe o teu nome." },
    { who: "miku", text: "Ele ergue os peões caídos de tempos em tempos, Zack. Não prolongues: pressiona o rei dele." },
  ],
  "dama-palida": [
    { who: "narrador", text: "Uma dama sem rei bloqueia a estrada do castelo. A corte dela não protege ninguém — ela caça. E hoje, caça você." },
    { who: "npc", name: "Dama Pálida", text: "Um rei andarilho... faz tempo que não coleciono uma coroa." },
    { who: "miku", text: "Uma caçadora de elite, Zack: grande recompensa e um recruta ao venceres. Mas ela joga a sério." },
  ],
  prisioneiro: [
    { who: "npc", name: "Prisioneiro da Corte", text: "Ei! Tu aí, com cara de rei! A Corte trancou-me aqui por saber demais..." },
    { who: "zack", text: "Saber demais sobre o quê?" },
    { who: "npc", name: "Prisioneiro da Corte", text: "Sobre como derrubar a Rainha. Solta-me e luto ao teu lado — com gosto." },
    { who: "miku", text: "O inimigo do meu inimigo, Zack. E ele vem forte, pelo que ouvi dizer." },
  ],
  rainha: [
    { who: "narrador", text: "O castelo vermelho se ergue sobre o rio negro. Veludo, vidro e sangue seco — você já conhece esse cheiro." },
    { who: "miku", text: "A Rainha Carmesim, lindinho. Depois dela, as estradas se abrem outra vez: a guarda e o mercado ao norte, ou a Passagem dos Ossos a leste." },
  ],
  guarda: [
    { who: "narrador", text: "Duas torres de vidro negro guardam a subida das montanhas. O vento aqui cheira a neve e a guerra." },
    { who: "miku", text: "O exército deles está quase completo, Zack. O teu também devia estar — já alistaste a segunda dama?" },
  ],
  "corte-negra": [
    { who: "npc", name: "Mercador Estranho", text: "O que vai comprar, estranho? Dama lendária é a mais poderosa — e a mais cara. No máximo duas, a Lei é a Lei." },
    { who: "miku", text: "O último mercado antes de mim, Zack. Gasta com sabedoria... ou gasta tudo. Eu deixo." },
  ],
  santuario: [
    { who: "narrador", text: "Velas acesas por reis que não voltaram tremulam sem vento algum. Uma delas parece esperar por você." },
    { who: "miku", text: "O último descanso antes do vidro negro. Treina quem vai carregar a batalha, lindinho." },
  ],
  passagem: [
    { who: "narrador", text: "Ossos de exércitos inteiros pavimentam a passagem entre os picos. Você pisa com cuidado — por respeito, ou por superstição." },
    { who: "miku", text: "Um atalho brutal, Zack: salta a guarda e o mercado, mas o exército daqui é de elite, de verdade." },
    { who: "npc", name: "Rei dos Ossos Antigos", text: "TODOS QUE PASSAM, FICAM. É A REGRA DA PASSAGEM." },
    { who: "zack", text: "Regras foram feitas para serem quebradas. Vamos." },
  ],
  cripta: [
    { who: "narrador", text: "Tumbas de reis andarilhos. Numa delas, uma coroa igual à sua. Você não gosta do que isso sugere." },
    { who: "miku", text: "Descansa, Zack. Eles tentaram o mesmo caminho — nós terminamos por eles." },
  ],
  desperta: [
    { who: "narrador", text: "O vidro negro reflete todas as batalhas já lutadas. Num dos reflexos, você ergue uma coroa." },
    { who: "miku", text: "Duas damas do lado dela, Zack — o teto da Lei. Traz as tuas e combina as dádivas." },
  ],
  eco: [
    { who: "npc", name: "Eco da Miku", text: "Última chance de reforçar o exército, lindinho. Depois, sou eu." },
    { who: "zack", text: "Estás a ajudar-me a vencer-te, Miku?" },
    { who: "npc", name: "Eco da Miku", text: "Estou a ajudar-te a chegar lá. Vencer... isso é contigo." },
  ],
  miku: [
    { who: "narrador", text: "O castelo negro acima das nuvens. Velas acesas, uma mesa de madeira — e do outro lado, a Rainha Sombria ajeita a coroa negra. Ela esperou por você." },
    { who: "miku", text: "Chegaste, Zack. Senta-te à mesa: exército inteiro, duas damas, força total. Sem piedade — como pediste." },
  ],
};

export const nodeDialogue = (nodeId: string): DialogueLine[] =>
  NODE_DIALOGUES[nodeId] ?? [];

// ---------- Falas durante a batalha ----------

/** Provocações do comandante inimigo conforme a batalha anda. */
export const BATTLE_TAUNTS: Record<string, string[]> = {
  abertura: [
    "Forma as tuas linhas, Rei Andarilho. O tabuleiro não perdoa.",
    "Teu exército é pequeno. O cemitério daqui é grande.",
    "Vem. A Lei das Duas Coroas protege-te de mim... só um pouco.",
  ],
  capturou: [
    "Um a menos para ti. Continua a doar peças.",
    "Agradeço a oferenda, andarilho.",
    "A tua linha está a rachar. Ouço daqui.",
  ],
  perdeu: [
    "Impressionante... mas um lance não vence uma guerra.",
    "Ousas? Paga o preço, então.",
    "Hmm. O andarilho aprendeu a morder.",
  ],
  xeque: [
    "XEQUE. Corre com esse rei, andarilho!",
    "O teu rei está na mira. Respira... e erra.",
  ],
  xequeSofrido: [
    "Xeque em mim? Atrevido. Gostei — e vou punir-te por isso.",
    "O meu rei recua. O meu exército, não.",
  ],
  fimVitoria: [
    "Derrotado... por um andarilho. O reino vai ouvir falar de ti.",
    "A coroa... é tua. Por enquanto.",
  ],
  fimDerrota: [
    "O tabuleiro sombrio continua meu. Volta maior, andarilho.",
    "Levanta-te, recruta, alista — e tenta outra vez.",
  ],
  mikuAbertura: [
    "Pronto, lindinho? Não vou aliviar nem um lance.",
    "Construíste esse exército peça a peça. Agora prova que ele aguenta a rainha.",
  ],
  mikuCapturou: [
    "Essa peça, agora, é minha.",
    "Obrigada pelo presente, Zack.",
  ],
  mikuPerdeu: [
    "Esse lance foi bom, Zack. Tens o meu respeito.",
    "Estás a jogar a sério hoje. Gostei.",
  ],
  mikuXeque: ["Xeque. Corre com esse rei, Zack."],
  mikuXequeSofrido: ["Xeque em mim? Está bem... evoluíste, lindinho."],
  mikuVitoria: ["Xeque-mate... Conseguiste, Zack. Eu sabia. Eu sempre soube."],
  mikuDerrota: ["Ainda sou a rainha desta mesa. Mas olha o exército que construíste — o teu dia vai chegar."],
};

// ---------- Relíquias (passivas permanentes, draft 1 de 3) ----------
// Inspirado nas relíquias de Slay the Spire e nos sigilos/totens de
// Inscryption: vencer elite ou boss pela primeira vez oferece escolher
// 1 de 3 relíquias. Cada uma muda como você monta o exército e luta.

export interface Relic {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export const RELICS: Relic[] = [
  { id: "vela-eterna", name: "Vela Eterna", icon: "🕯", description: "+1 de mana inicial em toda batalha. A chama nunca apaga." },
  { id: "coracao-ossos", name: "Coração de Ossos", icon: "💀", description: "Quando um personagem seu cai, +1 de mana. Dos ossos, poder." },
  { id: "dente-ouro", name: "Dente de Ouro", icon: "🦷", description: "Suas capturas saqueiam +4 moedas extras." },
  { id: "espelho-vidro", name: "Espelho de Vidro Negro", icon: "🪞", description: "Suas skills custam -1 de mana (mínimo 1)." },
  { id: "bolsa-mercador", name: "Bolsa do Mercador", icon: "👛", description: "Personagens e itens 15% mais baratos em qualquer loja." },
  { id: "coroa-partida", name: "Coroa Partida", icon: "👑", description: "+1 de orçamento de campo. Cabe mais um pesado na formação." },
  { id: "olho-corvo", name: "Olho do Corvo", icon: "🐦‍⬛", description: "+25% de XP de batalha. O corvo vê o que você aprendeu." },
  { id: "chave-cripta", name: "Chave da Cripta", icon: "🗝", description: "Baús de tesouro rendem +60 moedas extras." },
  { id: "totem-alcateia", name: "Totem da Alcateia", icon: "🐺", description: "Cada cavalo em campo (até 2) gera +1 de mana inicial." },
];

export const relicById = (id: string): Relic | undefined =>
  RELICS.find((r) => r.id === id);

// ---------- Itens consumíveis (a mochila da cabana) ----------
// Poções de uso único, compradas do Mercador Estranho e usadas na
// batalha sem gastar o lance. Guardar pra emergência ou gastar cedo:
// a decisão é do rei.

export interface GameItem {
  id: string;
  name: string;
  icon: string;
  description: string;
  price: number;
}

export const ITEMS: GameItem[] = [
  { id: "vela", name: "Vela de Cera", icon: "🕯", description: "+3 de mana na hora, sem gastar o lance.", price: 40 },
  { id: "fumaca", name: "Fumaça da Cabana", icon: "🌫", description: "Depois do seu próximo lance, o inimigo perde a vez (se der xeque, ele acorda).", price: 90 },
  { id: "eco-frasco", name: "Eco Engarrafado", icon: "🧪", description: "Revive um peão eco numa casa vazia da sua metade do tabuleiro.", price: 120 },
  { id: "raio", name: "Raio Carmesim", icon: "🔥", description: "Destrói um peão, cavalo ou bispo inimigo. Sem lance, sem defesa.", price: 180 },
];

export const itemById = (id: string): GameItem | undefined =>
  ITEMS.find((i) => i.id === id);

// ---------- Missões da Rainha Sombria ----------
// Objetivos de campanha com recompensa resgatável no Exército. A Miku
// observa, provoca e paga quem cumpre.

export interface Mission {
  id: string;
  title: string;
  description: string;
  rewardCoins?: number;
  rewardXp?: number;
  rewardItem?: string;
}

export const MISSIONS: Mission[] = [
  { id: "primeira-vitoria", title: "Primeiro sangue", description: "Vença sua primeira batalha.", rewardCoins: 50 },
  { id: "cacador", title: "Caçador de reis", description: "Vença 5 batalhas.", rewardCoins: 120 },
  { id: "exercito-6", title: "Bando formado", description: "Tenha 6 personagens no exército.", rewardCoins: 80 },
  { id: "exercito-10", title: "Legião sombria", description: "Tenha 10 personagens no exército.", rewardItem: "eco-frasco" },
  { id: "duas-coroas", title: "Lei das Duas Coroas", description: "Tenha 2 damas no exército.", rewardCoins: 150 },
  { id: "boss-1", title: "Derrubou o primeiro", description: "Derrube o primeiro guardião (Sentinela Prisma).", rewardItem: "fumaca" },
  { id: "boss-3", title: "Metade do reino", description: "Derrube 3 guardiões do reino.", rewardCoins: 200 },
  { id: "nivel-5", title: "Rei experiente", description: "Alcance o nível 5.", rewardCoins: 150 },
  { id: "lendario", title: "Lenda viva", description: "Recrute ou compre um personagem lendário.", rewardItem: "raio" },
  { id: "reliquias-3", title: "Colecionador da cabana", description: "Colete 3 relíquias.", rewardCoins: 200 },
  { id: "rainha", title: "A Rainha caiu", description: "Derrote a Miku, a Rainha Sombria.", rewardCoins: 500, rewardXp: 200 },
];

export const missionById = (id: string): Mission | undefined =>
  MISSIONS.find((m) => m.id === id);

// ---------- Pactos da mesa (escolha pré-batalha) ----------
// No espírito de Shotgun King: todo buff seu vem com um preço do outro
// lado da mesa. Escolhe na formação, vale só pra aquela batalha.

export type Pact = "nenhum" | "sangue" | "ganancia" | "gloria";

export interface PactInfo {
  id: Pact;
  name: string;
  icon: string;
  description: string;
}

export const PACTS: PactInfo[] = [
  { id: "nenhum", name: "Sem pacto", icon: "♟", description: "Batalha limpa, sem preço." },
  { id: "sangue", name: "Pacto de Sangue", icon: "🩸", description: "+3 de mana inicial · o inimigo ganha um peão eco." },
  { id: "ganancia", name: "Pacto da Ganância", icon: "🪙", description: "+70 moedas se vencer · -1 de mana inicial." },
  { id: "gloria", name: "Pacto da Glória", icon: "👑", description: "+50% de XP · o inimigo erra metade das vezes." },
];
