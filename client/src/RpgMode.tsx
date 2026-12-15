import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { OneScreen } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();
import { ChessTable } from "./ChessTable";
import { api } from "./api";
import mikuQueenImg from "./assets/miku-rainha-sombria.webp";
import mesaImg from "./assets/mesa-cabana.webp";
import arenaImg from "./assets/campo-batalha.webp";
import guardiaoImg from "./assets/guardiao-violeta.webp";
import rainhaImg from "./assets/rainha-carmesim.webp";
import { Storybook } from "./Storybook";
import { districts, type Answer } from "./chronicles";
import {
  APPROVAL_NAMES,
  CLASS_LABEL,
  DEEDS,
  VIRTUE_LABEL,
  applyApproval,
  approvalLabel,
  checkModifier,
  cleanPlayerName,
  epithetFor,
  favoriteClass,
  named,
  narratorGreeting,
  realmSays,
  recordDeeds,
  sanitizeSaga,
  tendencyFor,
  type Saga,
  type SagaView,
} from "./saga";
import { CampaignMap } from "./CampaignMap";
import { PortraitPanel } from "./PortraitPanel";
import mercadorImg from "./assets/mercador.webp";
import retratoPeao from "./assets/retrato-peao.webp";
import retratoCavalo from "./assets/retrato-cavalo.webp";
import retratoBispo from "./assets/retrato-bispo.webp";
import retratoTorre from "./assets/retrato-torre.webp";
import retratoDama from "./assets/retrato-dama.webp";
import retratoRei from "./assets/retrato-rei.webp";
import {
  BISHOP,
  KING,
  KNIGHT,
  PAWN,
  QUEEN,
  ROOK,
  clonePosition,
  findBestMove,
  inCheck,
  kingSquare,
  legalMoves,
  makeMove,
  moveToSan,
  outcome,
  squareName,
  type Color,
  type Move,
  type Position,
} from "./chess";
import {
  BATTLE_TAUNTS,
  ITEMS,
  MISSIONS,
  PACTS,
  RELICS,
  CHAPTERS,
  CLASS_NAME,
  DEFAULT_PROGRESS,
  ENEMY_NAMES,
  FIELD_COST,
  MAX_QUEENS,
  NAME_POOL,
  NODES,
  RARITY_COLOR,
  RARITY_LABEL,
  SETS,
  SKILLS,
  STARTERS,
  chapterById,
  charLevelFromXp,
  charXpForLevel,
  enemyBudget,
  fieldBudget,
  itemById,
  fieldSlots,
  levelFromXp,
  nodeById,
  nodeDialogue,
  priceOf,
  relicById,
  setById,
  skillById,
  skillSlots,
  traitById,
  xpForLevel,
  type Character,
  type Chapter,
  type MapNode,
  type Mission,
  type Pact,
  type Rarity,
  type RpgProgress,
  type Skill,
} from "./rpg-data";

const GLYPH: Record<number, string> = {
  [PAWN]: "♟︎",
  [KNIGHT]: "♞︎",
  [BISHOP]: "♝︎",
  [ROOK]: "♜︎",
  [QUEEN]: "♛︎",
  [KING]: "♚︎",
};

const PORTRAIT: Record<number, string> = {
  [PAWN]: retratoPeao,
  [KNIGHT]: retratoCavalo,
  [BISHOP]: retratoBispo,
  [ROOK]: retratoTorre,
  [QUEEN]: retratoDama,
  [KING]: retratoRei,
};

/**
 * Foco vertical de cada retrato nas miniaturas quadradas (token no
 * tabuleiro, chips): a janela quadrada mostra só parte da arte vertical,
 * então o foco desce até o rosto em vez de cortar o queixo. Nas cartas
 * grandes o retrato é 4:5 ancorado no topo — cabeça inteira, sempre.
 */
const PORTRAIT_FOCUS: Record<number, string> = {
  [PAWN]: "50% 18%",
  [KNIGHT]: "50% 16%",
  [BISHOP]: "50% 28%",
  [ROOK]: "50% 6%",
  [QUEEN]: "50% 10%",
  [KING]: "50% 16%",
};

const BOSS_IMG: Record<Chapter["bossImage"], string> = {
  guardiao: guardiaoImg,
  rainha: rainhaImg,
  arena: arenaImg,
  miku: mikuQueenImg,
};

const NODE_ICON: Record<MapNode["kind"], string> = {
  inicio: "⛺",
  batalha: "⚔",
  elite: "☠",
  boss: "♚",
  loja: "🪙",
  evento: "✦",
  tesouro: "💎",
  descanso: "🔥",
};

// Paleta da cabana da Rainha Sombria: madeira escura, vela âmbar,
// verde-fósforo e cartas de pergaminho (referência visual: Inscryption).
const INK = "#070503";
const PANEL = "#171008";
const PANEL2 = "#211709";
const BONE = "#ecdfc2";
const DIM = "#b7a37e";
const GOLD = "#d9a441";
const BLOOD = "#b91c2e";
const LINE = "#453218";
const GLOW = "#57e6a3";
const INK_TEXT = "#2b1a0b";
const INK_DIM = "#6f5133";
const CABIN_BG =
  "radial-gradient(ellipse 90% 42% at 50% -6%, rgba(217,164,65,0.16), transparent 70%), radial-gradient(ellipse 70% 50% at 110% 110%, rgba(47,107,74,0.14), transparent 70%)";

/** Pergaminho de cada raridade: lendário é a carta dourada da mesa. */
const PARCHMENT: Record<Rarity, [string, string]> = {
  comum: ["#d29a58", "#b57a3e"],
  raro: ["#dcb26a", "#bd8c40"],
  epico: ["#d8a86a", "#9c6472"],
  lendario: ["#f0c75e", "#d99a2b"],
};

interface RewardSummary {
  xp: number;
  coins: number;
  levelBefore: number;
  levelAfter: number;
  unlockedSkill: string | null;
  unlockedSet: boolean;
  firstClear: boolean;
  charGains: Array<{ name: string; xp: number; levelUp: number | null }>;
  recruit: boolean;
  /** Feitos que esta batalha registrou na crônica do jogador. */
  deeds: Array<{ title: string; chronicle: string }>;
  epithet: string;
}

interface Battle {
  nodeId: string;
  board: number[];
  ids: Array<string | null>;
  enemies: Character[];
  deployedIds: string[];
  turn: Color;
  ep: number;
  halfmove: number;
  sanList: string[];
  mana: number;
  maxMana: number;
  cooldowns: Record<string, number>;
  extraArmed: boolean;
  freezeArmed: boolean;
  hint: { from: number; to: number } | null;
  log: string[];
  status: "playing" | "won" | "lost" | "draw";
  endReason: string | null;
  rewarded: boolean;
  reward: RewardSummary | null;
  coinBonus: number;
  lootCoins: number;
  bossMoves: number;
  playerMoves: number;
  lastMove: { from: number; to: number } | null;
  capturesById: Record<string, number>;
  fallenIds: string[];
  promoted: Record<string, number>;
  pact: Pact;
  /** Reserva já entrou nesta batalha (1x por batalha, 4 de mana). */
  reserveUsed: boolean;
  /** Casas especiais do terreno: quadrado -> "ouro" | "mana" | "sangue". */
  terrain: Record<number, string>;
  captureStreak: number;
  bossEnraged: boolean;
}

type View = "map" | "army" | "shop" | "cronica" | "story" | "deploy" | "battle";


const BATTLE_KEY = "xadrez-rpg-batalha-v2";

function loadSavedBattle(): Battle | null {
  try {
    const raw = localStorage.getItem(BATTLE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Battle;
    if (!Array.isArray(parsed.board) || parsed.board.length !== 64) return null;
    if (!Array.isArray(parsed.ids) || parsed.ids.length !== 64) return null;
    if (!NODES.some((n) => n.id === parsed.nodeId)) return null;
    if (!parsed.pact) parsed.pact = "nenhum";
    if (parsed.reserveUsed === undefined) parsed.reserveUsed = false;
    if (!parsed.terrain) parsed.terrain = {};
    if (!parsed.captureStreak) parsed.captureStreak = 0;
    if (parsed.bossEnraged === undefined) parsed.bossEnraged = false;
    return parsed;
  } catch {
    return null;
  }
}

const posOf = (b: Battle): Position => ({
  board: [...b.board],
  turn: b.turn,
  castling: 0, // exércitos de campanha não fazem roque
  ep: b.ep,
  halfmove: b.halfmove,
});

const withPos = (b: Battle, pos: Position): Battle => ({
  ...b,
  board: [...pos.board],
  turn: pos.turn,
  ep: pos.ep,
  halfmove: pos.halfmove,
});

const pushLog = (b: Battle, line: string): Battle => ({
  ...b,
  log: [...b.log.slice(-29), line],
});

const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

// RNG com semente: candidatos de recrutamento estáveis ao reabrir a tela.
function seededRng(seedText: string) {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const TRAIT_IDS = ["furia", "saqueador", "inspirador", "sabio", "guardiao", "sortudo"];

/** Gera candidatos de recrutamento (loja não: lá o estoque é fixo). */
function genCandidates(
  seedText: string,
  region: number,
  army: Character[],
  count = 3,
  rarityBoost = 0,
): Character[] {
  const rng = seededRng(seedText);
  const ownQueens = army.filter((c) => c.type === QUEEN).length;
  const typePool =
    region === 1
      ? [1, 1, 1, 2, 3, 2, 4]
      : region === 2
        ? [1, 2, 3, 2, 3, 4, 1, 5]
        : [2, 3, 4, 5, 3, 2, 4, 1, 5];
  const usedNames = new Set(army.map((c) => c.name));
  const out: Character[] = [];
  for (let i = 0; i < count; i++) {
    let type = typePool[Math.floor(rng() * typePool.length)] ?? 1;
    if (type === QUEEN && ownQueens >= MAX_QUEENS) type = ROOK;
    const roll = rng() + rarityBoost;
    const rarity: Rarity =
      roll > 0.97 ? "lendario" : roll > 0.82 ? "epico" : roll > 0.5 ? "raro" : "comum";
    const names = (NAME_POOL[type] ?? []).filter((n) => !usedNames.has(n.name));
    const picked =
      names[Math.floor(rng() * names.length)] ??
      (NAME_POOL[type] ?? [])[0] ?? { name: "Andarilho", title: "o Sem Nome" };
    usedNames.add(picked.name);
    const level = Math.max(1, region + Math.floor(rng() * 3) - 1);
    out.push({
      id: newId("recruta"),
      type,
      name: picked.name,
      title: picked.title,
      rarity,
      level,
      xp: charXpForLevel(level),
      trait: TRAIT_IDS[Math.floor(rng() * TRAIT_IDS.length)] ?? "furia",
    });
  }
  return out;
}

/** Personagens inimigos de um nó, com nomes e ids estáveis. */
function enemyCharacters(node: MapNode): Character[] {
  const counters: Record<number, number> = {};
  return (node.enemy ?? []).map((spec, i) => {
    const idx = counters[spec.type] ?? 0;
    counters[spec.type] = idx + 1;
    const pool = ENEMY_NAMES[spec.type] ?? ["Servo Sombrio"];
    return {
      id: `enemy-${node.id}-${i}`,
      type: spec.type,
      name: spec.name ?? pool[idx % pool.length] ?? "Servo Sombrio",
      title: CLASS_NAME[spec.type] ?? "",
      rarity: spec.rarity,
      level: spec.level,
      xp: charXpForLevel(spec.level),
      trait: TRAIT_IDS[(i + spec.type) % TRAIT_IDS.length] ?? "furia",
    };
  });
}

/**
 * Casas de formação: rei no centro, damas ao lado (a 2ª na fileira da
 * frente), torres nas pontas, peões na linha de frente. Espelhado pros dois
 * lados. `types` deve vir ordenado por prioridade (rei, dama, torre...).
 */
function formationSquares(types: number[], side: Color): number[] {
  const whitePrefs: Record<number, number[]> = {
    [KING]: [60],
    [QUEEN]: [59, 51],
    [ROOK]: [56, 63, 48, 55],
    [BISHOP]: [58, 61, 50, 53],
    [KNIGHT]: [57, 62, 49, 54],
    [PAWN]: [51, 52, 50, 53, 49, 54, 48, 55],
  };
  const used = new Set<number>();
  const rows = side === 1 ? [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63]
    : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  return types.map((type) => {
    const prefs = (whitePrefs[type] ?? []).map((sq) => (side === 1 ? sq : sq ^ 56));
    const sq = prefs.find((s) => !used.has(s)) ?? rows.find((s) => !used.has(s)) ?? 60;
    used.add(sq);
    return sq;
  });
}

const priority = (type: number) =>
  type === KING ? 0 : type === QUEEN ? 1 : type === ROOK ? 2 : type === BISHOP ? 3 : type === KNIGHT ? 4 : 5;

function sanitizeProgress(p: RpgProgress): RpgProgress {
  const ownedSets = p.ownedSets.filter((id) => SETS.some((s) => s.id === id));
  if (!ownedSets.includes("nomade-neon")) ownedSets.push("nomade-neon");
  const unlockedSkills = p.unlockedSkills.filter((id) => skillById(id));
  for (const id of ["impulso", "oraculo"]) {
    if (!unlockedSkills.includes(id)) unlockedSkills.push(id);
  }
  const playerName = cleanPlayerName(p.playerName);
  const army = (p.army ?? [])
    .filter((c) => c && c.type >= 1 && c.type <= 6 && typeof c.name === "string")
    .map((c) => (c.type === KING ? { ...c, name: playerName } : c));
  if (army.length > 0 && !army.some((c) => c.type === KING)) {
    army.unshift({
      id: "rei-zack", type: KING, name: playerName, title: "o Rei Andarilho",
      rarity: "lendario", level: 1, xp: 0, trait: "inspirador",
    });
  }
  const relics = (p.relics ?? []).filter((id) => relicById(id));
  const items: Record<string, number> = {};
  for (const item of ITEMS) {
    const n = p.items?.[item.id] ?? 0;
    if (n > 0) items[item.id] = Math.min(99, n);
  }
  const missions = (p.missions ?? []).filter((id) =>
    MISSIONS.some((m) => m.id === id),
  );
  const ascension = Math.max(0, Math.min(3, p.ascension ?? 0));
  const map = p.map ?? { currentNode: "inicio", cleared: [], claimed: [] };
  const cleared = (map.cleared ?? []).filter((id) => NODES.some((n) => n.id === id));
  if (!cleared.includes("inicio")) cleared.push("inicio");
  return {
    ...p,
    completed: p.completed.filter((id) => CHAPTERS.some((c) => c.id === id)),
    ownedSets,
    equippedSet: ownedSets.includes(p.equippedSet) ? p.equippedSet : "nomade-neon",
    unlockedSkills,
    equippedSkills: p.equippedSkills.filter((id) => unlockedSkills.includes(id)),
    army,
    relics,
    items,
    missions,
    ascension,
    playerName,
    saga: sanitizeSaga(p.saga),
    map: {
      currentNode: NODES.some((n) => n.id === map.currentNode) ? map.currentNode : "inicio",
      cleared,
      claimed: map.claimed ?? [],
    },
  };
}

export function RpgMode() {
  const [progress, setProgress] = useState<RpgProgress>(DEFAULT_PROGRESS);
  const playerName = progress.playerName;
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<View>("map");
  const [battle, setBattle] = useState<Battle | null>(() => loadSavedBattle());
  const [story, setStory] = useState<{
    chapter: Chapter;
    phase: "intro" | "win" | "lose";
    line: number;
    nodeId: string;
  } | null>(null);
  const [panelNodeId, setPanelNodeId] = useState<string | null>(null);
  const [travelTo, setTravelTo] = useState<string | null>(null);
  const [deploy, setDeploy] = useState<{
    nodeId: string;
    placed: Record<number, string>;
    pact: Pact;
  } | null>(null);
  const [relicDraft, setRelicDraft] = useState<{
    nodeId: string;
    options: string[];
  } | null>(null);
  const [deployPick, setDeployPick] = useState<string | null>(null);
  const [starterPick, setStarterPick] = useState<string[]>([]);
  // O nome do jogador é variável: rascunho na tela inicial e na Crônica.
  const [starterName, setStarterName] = useState<string | null>(null);
  const [cronicaName, setCronicaName] = useState<string | null>(null);
  const [nameError, setNameError] = useState("");
  const [recruit, setRecruit] = useState<{
    candidates: Character[];
    claimId: string | null;
    nodeId: string | null;
    skipCoins: number;
    title: string;
  } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [promoMoves, setPromoMoves] = useState<Move[] | null>(null);
  const [targeting, setTargeting] = useState<{
    skill: Skill;
    first: number | null;
    itemId?: string;
    reserveCharId?: string;
  } | null>(null);
  const [reservePick, setReservePick] = useState(false);
  const [fusion, setFusion] = useState<{ donorId: string | null }>({ donorId: null });
  const [soundOn, setSoundOn] = useState(
    () => localStorage.getItem("xadrez-rpg-som") !== "off",
  );
  const audioRef = useRef<AudioContext | null>(null);
  const playTone = useCallback(
    (freq: number, dur = 0.09, type: OscillatorType = "triangle", delay = 0) => {
      if (localStorage.getItem("xadrez-rpg-som") === "off") return;
      try {
        if (!audioRef.current) {
          const AC = window.AudioContext ??
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext;
          if (!AC) return;
          audioRef.current = new AC();
        }
        const ctx = audioRef.current;
        if (ctx.state === "suspended") void ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + delay;
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.06, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur);
      } catch {
        // sem som, sem drama
      }
    },
    [],
  );
  const [inspect, setInspect] = useState<Character | null>(null);
  const [thinking, setThinking] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmFlee, setConfirmFlee] = useState(false);
  const [battleTab, setBattleTab] = useState<"skills" | "cronica" | "ficha">("skills");
  const [book, setBook] = useState<"district" | "arrival" | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [sellConfirmId, setSellConfirmId] = useState<string | null>(null);
  const [armyFilter, setArmyFilter] = useState<string | null>(null);
  const [daysAway, setDaysAway] = useState(0);
  const [tilt, setTilt] = useState(() => {
    const saved = Number(localStorage.getItem("xadrez-rpg-camera") ?? 20);
    return [0, 20, 38].includes(saved) ? saved : 20;
  });
  const [saveError, setSaveError] = useState("");

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const battleRef = useRef(battle);
  battleRef.current = battle;
  const thinkingRef = useRef(false);
  const initializedRef = useRef(false);
  const mapScrollRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const travelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saved = useQuery({
    queryKey: ["xadrez-rpg"],
    queryFn: () => api.loadRpg({}),
  });
  const save = useMutation({
    mutationFn: (p: RpgProgress) => api.saveRpg({ progress: p }),
    onSuccess: () => setSaveError(""),
    onError: () => setSaveError("Não consegui salvar a progressão agora."),
  });
  const saveRef = useRef(save.mutate);
  saveRef.current = save.mutate;

  const updateProgress = useCallback((next: RpgProgress) => {
    progressRef.current = next;
    setProgress(next);
    saveRef.current(next);
  }, []);

  const sagaViewOf = useCallback(
    (p: RpgProgress): SagaView => ({
      xp: p.xp,
      battles: p.battles,
      wins: p.wins,
      completed: p.completed,
      army: p.army,
      relics: p.relics,
      clearedCount: p.map.cleared.length,
      ascension: p.ascension,
    }),
    [],
  );

  /** Escolha de diálogo entra na saga: aprovação, virtude, teste, inspiração. */
  const onDialogueChoice = useCallback(
    (
      answer: Answer,
      outcome: { passed?: boolean; spentInspiration?: boolean },
    ) => {
      const p = progressRef.current;
      let saga: Saga = { ...p.saga };
      if (answer.approval) saga = applyApproval(saga, answer.approval);
      if (answer.virtue) {
        saga = {
          ...saga,
          virtues: {
            ...saga.virtues,
            [answer.virtue]: (saga.virtues[answer.virtue] ?? 0) + 1,
          },
        };
      }
      if (outcome.passed !== undefined) {
        saga = {
          ...saga,
          checksPassed: saga.checksPassed + (outcome.passed ? 1 : 0),
          checksFailed: saga.checksFailed + (outcome.passed ? 0 : 1),
          inspiration: Math.max(
            0,
            saga.inspiration - (outcome.spentInspiration ? 1 : 0),
          ),
        };
      }
      const next = { ...p, saga };
      const recorded = recordDeeds(sagaViewOf(next), next.saga);
      updateProgress({ ...next, saga: recorded.saga });
      if (recorded.fresh.length > 0) {
        const deed = recorded.fresh[0];
        if (deed) {
          setMessage(
            `Feito registrado na crônica: ${deed.title}. ${deed.chronicle} (+1 inspiração)`,
          );
        }
      }
    },
    [sagaViewOf, updateProgress],
  );

  useEffect(() => {
    if (initializedRef.current || !saved.data) return;
    initializedRef.current = true;
    let clean = sanitizeProgress(saved.data.progress);
    if (!clean.map.claimed.includes("gift:vela")) {
      clean = {
        ...clean,
        items: { ...clean.items, vela: (clean.items["vela"] ?? 0) + 1 },
        map: { ...clean.map, claimed: [...clean.map.claimed, "gift:vela"] },
      };
      if (clean.army.length > 0) {
        setMessage(
          "A Rainha Sombria deixou uma Vela de Cera na sua mochila. Relíquias, itens e missões chegaram à mesa.",
        );
      }
    }
    // A crônica reconhece quem senta à mesa: conta a visita, nota a
    // ausência e registra retroativamente os feitos já cumpridos.
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const last = clean.saga.lastSeenDay;
    const away = last
      ? Math.max(
          0,
          Math.round(
            (new Date(`${today}T00:00:00`).getTime() -
              new Date(`${last}T00:00:00`).getTime()) /
              86_400_000,
          ),
        )
      : 0;
    setDaysAway(away);
    clean = {
      ...clean,
      saga: { ...clean.saga, visits: clean.saga.visits + 1, lastSeenDay: today },
    };
    const retro = recordDeeds(sagaViewOf(clean), clean.saga);
    if (retro.fresh.length > 0) {
      clean = { ...clean, saga: retro.saga };
      if (clean.army.length > 0) {
        setMessage(
          `A crônica reconhece você, Zack: ${retro.fresh.length} ${retro.fresh.length === 1 ? "feito registrado" : "feitos registrados"} e inspiração na bolsa. Veja a aba Crônica.`,
        );
      }
    }
    saveRef.current(clean);
    progressRef.current = clean;
    setProgress(clean);
    setPanelNodeId(clean.map.currentNode);
    setLoaded(true);
  }, [saved.data, sagaViewOf]);

  useEffect(() => {
    if (battle) localStorage.setItem(BATTLE_KEY, JSON.stringify(battle));
    else localStorage.removeItem(BATTLE_KEY);
  }, [battle]);

  const level = levelFromXp(progress.xp);
  const equippedSet = setById(progress.equippedSet);
  const bossesCleared = progress.completed.length;
  const budget =
    fieldBudget(level, bossesCleared) +
    (progress.relics.includes("coroa-partida") ? 1 : 0);
  const ascensionActive = progress.completed.includes("cap6")
    ? progress.ascension
    : 0;
  const slots = fieldSlots(bossesCleared);
  const ownQueens = progress.army.filter((c) => c.type === QUEEN).length;
  const currentNode = nodeById(progress.map.currentNode);
  const battleNode = battle ? nodeById(battle.nodeId) : null;

  const nodeUnlocked = useCallback(
    (node: MapNode) =>
      progress.map.cleared.includes(node.id) ||
      (!node.requires && !node.requiresAny) ||
      (node.requires !== undefined &&
        progress.map.cleared.includes(node.requires)) ||
      (node.requiresAny?.some((id) => progress.map.cleared.includes(id)) ??
        false),
    [progress.map.cleared],
  );

  const hasRelic = useCallback(
    (id: string) => progressRef.current.relics.includes(id),
    [],
  );
  const shopPrice = useCallback(
    (base: number) =>
      progressRef.current.relics.includes("bolsa-mercador")
        ? Math.round((base * 0.85) / 5) * 5
        : base,
    [],
  );
  const missionProgress = useCallback(
    (m: Mission, p: RpgProgress): { done: boolean; label: string } => {
      const lvl = levelFromXp(p.xp);
      const queens = p.army.filter((c) => c.type === QUEEN).length;
      const legendary = p.army.some((c) => c.type !== KING && c.rarity === "lendario");
      switch (m.id) {
        case "primeira-vitoria":
          return { done: p.wins >= 1, label: `${Math.min(p.wins, 1)}/1 vitória` };
        case "cacador":
          return { done: p.wins >= 5, label: `${Math.min(p.wins, 5)}/5 vitórias` };
        case "exercito-6":
          return { done: p.army.length >= 6, label: `${Math.min(p.army.length, 6)}/6 personagens` };
        case "exercito-10":
          return { done: p.army.length >= 10, label: `${Math.min(p.army.length, 10)}/10 personagens` };
        case "duas-coroas":
          return { done: queens >= 2, label: `${Math.min(queens, 2)}/2 damas` };
        case "boss-1":
          return { done: p.completed.length >= 1, label: `${Math.min(p.completed.length, 1)}/1 boss` };
        case "boss-3":
          return { done: p.completed.length >= 3, label: `${Math.min(p.completed.length, 3)}/3 bosses` };
        case "nivel-5":
          return { done: lvl >= 5, label: `nível ${Math.min(lvl, 5)}/5` };
        case "lendario":
          return { done: legendary, label: legendary ? "lendário no exército" : "nenhum lendário ainda" };
        case "reliquias-3":
          return { done: p.relics.length >= 3, label: `${Math.min(p.relics.length, 3)}/3 relíquias` };
        case "rainha":
          return {
            done: p.completed.includes("cap6"),
            label: p.completed.includes("cap6") ? "a Rainha caiu 👑" : "ela espera no Castelo Negro",
          };
        default:
          return { done: false, label: "" };
      }
    },
    [],
  );
  const claimMission = (m: Mission) => {
    const p = progressRef.current;
    if (p.missions.includes(m.id) || !missionProgress(m, p).done) return;
    const items = { ...p.items };
    if (m.rewardItem) items[m.rewardItem] = (items[m.rewardItem] ?? 0) + 1;
    updateProgress({
      ...p,
      coins: p.coins + (m.rewardCoins ?? 0),
      xp: p.xp + (m.rewardXp ?? 0),
      items,
      missions: [...p.missions, m.id],
    });
    const parts = [
      m.rewardCoins ? `+${m.rewardCoins} moedas` : "",
      m.rewardXp ? `+${m.rewardXp} XP` : "",
      m.rewardItem ? `+1 ${itemById(m.rewardItem)?.name ?? "item"}` : "",
    ].filter(Boolean);
    setMessage(`Missão cumprida: ${m.title} — ${parts.join(" · ")}. A Rainha aprova.`);
  };
  const openRelicDraft = (node: MapNode) => {
    const p = progressRef.current;
    const available = RELICS.filter((r) => !p.relics.includes(r.id));
    if (available.length === 0) return;
    const rng = seededRng(`relic-${node.id}-${p.battles}-${p.relics.length}`);
    const shuffled = [...available].sort(() => rng() - 0.5);
    setRelicDraft({ nodeId: node.id, options: shuffled.slice(0, 3).map((r) => r.id) });
  };
  const resolveRelicDraft = (relicId: string | null) => {
    if (!relicDraft) return;
    const p = progressRef.current;
    const claimId = `relic:${relicDraft.nodeId}`;
    updateProgress({
      ...p,
      coins: p.coins + (relicId ? 0 : 60),
      relics: relicId && !p.relics.includes(relicId) ? [...p.relics, relicId] : p.relics,
      map: {
        ...p.map,
        claimed: p.map.claimed.includes(claimId)
          ? p.map.claimed
          : [...p.map.claimed, claimId],
      },
    });
    const relic = relicId ? relicById(relicId) : undefined;
    setMessage(
      relic
        ? `Relíquia conquistada: ${relic.icon} ${relic.name} — ${relic.description}`
        : "Você recusou as relíquias e ficou com 60 moedas de espólio.",
    );
    setRelicDraft(null);
  };
  const buyItem = (itemId: string) => {
    const item = itemById(itemId);
    if (!item) return;
    const p = progressRef.current;
    const price = shopPrice(item.price);
    if (p.coins < price) {
      setMessage(`Moedas insuficientes: ${item.name} custa ${price}, você tem ${p.coins}.`);
      return;
    }
    updateProgress({
      ...p,
      coins: p.coins - price,
      items: { ...p.items, [item.id]: (p.items[item.id] ?? 0) + 1 },
    });
    setMessage(`${item.icon} ${item.name} na mochila (${(p.items[item.id] ?? 0) + 1}). Usa na batalha, sem gastar o lance.`);
  };
  const consumeItem = useCallback((itemId: string) => {
    const p = progressRef.current;
    const count = p.items[itemId] ?? 0;
    if (count <= 0) return false;
    updateProgress({
      ...p,
      items: { ...p.items, [itemId]: count - 1 },
    });
    return true;
  }, [updateProgress]);

  const scrollMapTo = useCallback((node: MapNode) => {
    const el = mapScrollRef.current;
    if (!el) return;
    el.scrollTo({
      left: (el.scrollWidth * node.x) / 100 - el.clientWidth / 2,
      top: (el.scrollHeight * node.y) / 100 - el.clientHeight / 2,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    if (view === "map" && loaded && progress.army.length > 0) {
      const t = setTimeout(() => scrollMapTo(nodeById(progressRef.current.map.currentNode)), 80);
      return () => clearTimeout(t);
    }
  }, [view, loaded, scrollMapTo, progress.map.currentNode, progress.army.length]);

  // ---------- Viagem no mapa (point-and-click) ----------

  const onNodeClick = (node: MapNode) => {
    if (travelTo) return;
    setMessage("");
    if (node.id === currentNode.id) {
      setPanelNodeId(node.id);
      return;
    }
    if (!currentNode.neighbors.includes(node.id)) {
      setPanelNodeId(node.id);
      setMessage("Sem caminho direto até lá — viaje pelos nós vizinhos, seguindo as estradas do mapa.");
      return;
    }
    if (!nodeUnlocked(node)) {
      setPanelNodeId(node.id);
      const reqs = node.requiresAny
        ? node.requiresAny.map((id) => `"${nodeById(id).title}"`).join(" ou ")
        : node.requires
          ? `"${nodeById(node.requires).title}"`
          : null;
      setMessage(
        reqs
          ? `Caminho bloqueado: vença ${reqs} primeiro pra abrir essa estrada.`
          : "Caminho bloqueado.",
      );
      return;
    }
    setTravelTo(node.id);
    setPanelNodeId(node.id);
    scrollMapTo(node);
    if (travelTimerRef.current) clearTimeout(travelTimerRef.current);
    travelTimerRef.current = setTimeout(() => {
      const p = progressRef.current;
      updateProgress({ ...p, map: { ...p.map, currentNode: node.id } });
      setTravelTo(null);
    }, 750);
  };

  // ---------- Companheiros iniciais ----------

  const confirmStarters = () => {
    const p = progressRef.current;
    const playerName = cleanPlayerName(starterName ?? p.playerName);
    const king: Character = {
      id: "rei-zack", type: KING, name: playerName, title: "o Rei Andarilho",
      rarity: "lendario", level: 1, xp: 0, trait: "inspirador",
    };
    const companions: Character[] = starterPick
      .map((key) => STARTERS.find((s) => s.key === key))
      .filter((s): s is NonNullable<typeof s> => s !== undefined)
      .map((s) => ({
        id: newId(s.key), type: s.type, name: s.name, title: s.title,
        rarity: s.rarity, level: 1, xp: 0, trait: s.trait,
      }));
    // Quem já tinha vencido bosses na campanha antiga não recomeça do zero:
    // o mapa abre até o boss mais distante já vencido.
    const cleared = new Set(p.map.cleared);
    cleared.add("inicio");
    let current = "inicio";
    const bossOrder = NODES.filter((n) => n.kind === "boss");
    for (const boss of bossOrder) {
      if (boss.chapterId && p.completed.includes(boss.chapterId)) {
        const idx = NODES.findIndex((n) => n.id === boss.id);
        for (const n of NODES.slice(0, idx + 1)) cleared.add(n.id);
        current = boss.id;
      }
    }
    updateProgress({
      ...p,
      playerName,
      army: [king, ...companions],
      map: { ...p.map, currentNode: current, cleared: [...cleared] },
    });
    setPanelNodeId(current);
    setMessage(`Exército formado: rei e três companheiros. A viagem começa, ${playerName} ⚔`);
  };

  // Renomear o rei: a crônica reescreve o nome e o reino inteiro aprende.
  const renamePlayer = () => {
    const draft = (cronicaName ?? "").trim();
    if (!draft) {
      setNameError("A crônica precisa de um nome — escreve o teu.");
      return;
    }
    const playerName = cleanPlayerName(draft);
    const p = progressRef.current;
    updateProgress({
      ...p,
      playerName,
      army: p.army.map((c) => (c.type === KING ? { ...c, name: playerName } : c)),
    });
    setCronicaName(null);
    setNameError("");
    setMessage(`A crônica agora te chama de ${playerName}. O reino inteiro vai aprender.`);
  };

  // O retrato pintado a partir da foto do jogador vira a imagem de perfil.
  const applyPortrait = (key: string, url: string) => {
    updateProgress({ ...progressRef.current, portraitKey: key, portraitUrl: url });
  };
  const clearPortrait = () => {
    updateProgress({ ...progressRef.current, portraitKey: null, portraitUrl: null });
  };

  // ---------- Recompensas de nó (evento, tesouro, descanso) ----------

  const claimNode = useCallback(
    (node: MapNode, patch: Partial<RpgProgress>, claimId: string) => {
      const p = progressRef.current;
      updateProgress({
        ...p,
        ...patch,
        map: {
          ...p.map,
          cleared: p.map.cleared.includes(node.id)
            ? p.map.cleared
            : [...p.map.cleared, node.id],
          claimed: p.map.claimed.includes(claimId)
            ? p.map.claimed
            : [...p.map.claimed, claimId],
        },
      });
    },
    [updateProgress],
  );

  const openRecruit = (
    node: MapNode,
    title: string,
    rarityBoost = 0,
    claimId: string | null = `event:${node.id}`,
  ) => {
    const p = progressRef.current;
    setRecruit({
      candidates: genCandidates(
        `${node.id}-${p.battles}-${p.army.length}`,
        node.region,
        p.army,
        3,
        rarityBoost,
      ),
      claimId,
      nodeId: node.id,
      skipCoins: 40,
      title,
    });
  };

  const resolveRecruit = (chosen: Character | null) => {
    if (!recruit) return;
    const p = progressRef.current;
    const node = recruit.nodeId ? nodeById(recruit.nodeId) : null;
    const patch: Partial<RpgProgress> = chosen
      ? {
          army: [...p.army, chosen],
          saga: applyApproval(
            { ...p.saga, virtues: { ...p.saga.virtues, compaixao: (p.saga.virtues["compaixao"] ?? 0) + 1 } },
            { miku: 1 },
          ),
        }
      : {
          coins: p.coins + recruit.skipCoins,
          saga: applyApproval(
            { ...p.saga, virtues: { ...p.saga.virtues, ganancia: (p.saga.virtues["ganancia"] ?? 0) + 1 } },
            { miku: -1 },
          ),
        };
    if (node && recruit.claimId) {
      claimNode(node, patch, recruit.claimId);
    } else {
      updateProgress({ ...p, ...patch });
    }
    setMessage(
      chosen
        ? `${chosen.name}, ${chosen.title} (${CLASS_NAME[chosen.type]}), juntou-se ao seu exército. Miku aprova.`
        : `Você dispensou os recrutas e ficou com ${recruit.skipCoins} moedas de espólio. Miku desaprova.`,
    );
    setRecruit(null);
  };

  const onEventAction = (node: MapNode, choice: string) => {
    const p = progressRef.current;
    if (choice === "recruta") {
      openRecruit(node, node.title, node.eventKind === "prisioneiro" ? 0.18 : 0);
    } else if (choice === "eco-recruta") {
      openRecruit(node, "Eco da Miku", 0.3);
    } else if (choice === "altar-xp") {
      claimNode(
        node,
        {
          xp: p.xp + 120,
          saga: applyApproval(
            { ...p.saga, virtues: { ...p.saga.virtues, ousadia: (p.saga.virtues["ousadia"] ?? 0) + 1 } },
            { miku: 1 },
          ),
        },
        `event:${node.id}`,
      );
      setMessage("O altar aceita a oferenda: +120 XP. Algo antigo aprova você. Miku aprova.");
    } else if (choice === "altar-moedas" || choice === "eco-moedas") {
      const coins = choice === "eco-moedas" ? 200 : 150;
      claimNode(
        node,
        {
          coins: p.coins + coins,
          saga: applyApproval(
            { ...p.saga, virtues: { ...p.saga.virtues, ganancia: (p.saga.virtues["ganancia"] ?? 0) + 1 } },
            { miku: choice === "altar-moedas" ? -2 : 0, mercador: 1 },
          ),
        },
        `event:${node.id}`,
      );
      setMessage(
        choice === "altar-moedas"
          ? `+${coins} moedas do altar saqueado. Miku desaprova.`
          : `+${coins} moedas. O reino sombrio paga bem quem sobrevive.`,
      );
    } else if (choice === "eco-treino") {
      const army = p.army.map((c) => {
        const xp = c.xp + 25;
        return { ...c, xp, level: charLevelFromXp(xp) };
      });
      claimNode(node, { army }, `event:${node.id}`);
      setMessage("O eco da Miku treina o exército inteiro: +25 XP pra cada personagem.");
    }
  };

  const onTreasure = (node: MapNode) => {
    const p = progressRef.current;
    const coins =
      (node.treasureCoins ?? 100) + (p.relics.includes("chave-cripta") ? 60 : 0);
    claimNode(node, { coins: p.coins + coins }, `node:${node.id}`);
    setMessage(`Baú aberto: +${coins} moedas de ouro antigo!`);
  };

  const onRest = (node: MapNode, charId: string | null) => {
    const p = progressRef.current;
    const army = p.army.map((c) => {
      const gain = charId === null ? 15 : c.id === charId ? 50 : 0;
      if (gain === 0) return c;
      const xp = c.xp + gain;
      return { ...c, xp, level: charLevelFromXp(xp) };
    });
    claimNode(node, { army }, `node:${node.id}`);
    setMessage(
      charId === null
        ? "Descanso em grupo: +15 XP pra cada personagem."
        : "Treino focado na fogueira: +50 XP pro escolhido.",
    );
  };

  /** Forja da fogueira: risco calculado — 70% de glória, 30% de fumaça. */
  const onRestForge = (node: MapNode, charId: string) => {
    const p = progressRef.current;
    const target = p.army.find((c) => c.id === charId);
    if (!target) return;
    const success = Math.random() < 0.7;
    const gain = success ? 90 : 10;
    const army = p.army.map((c) => {
      if (c.id !== charId) return c;
      const xp = c.xp + gain;
      return { ...c, xp, level: charLevelFromXp(xp) };
    });
    claimNode(node, { army }, `node:${node.id}`);
    setMessage(
      success
        ? `🔥 A forja aceita ${target.name}: +90 XP! O fogo reconhece quem merece.`
        : `🌫 A forja cospe fumaça em ${target.name}: só +10 XP. O risco era real.`,
    );
  };

  // ---------- Loja ----------

  const buyCharacter = (itemId: string) => {
    const p = progressRef.current;
    const node = nodeById(p.map.currentNode);
    const item = node.shopStock?.find((i) => i.id === itemId);
    if (!item) return;
    const price = shopPrice(priceOf(item.type, item.rarity, item.level));
    if (item.type === QUEEN && ownQueens >= MAX_QUEENS) {
      setMessage("A Lei das Duas Coroas: você já tem duas damas. Ninguém coloca uma terceira em campo.");
      return;
    }
    if (p.coins < price) {
      setMessage(`Moedas insuficientes: ${item.name} custa ${price}, você tem ${p.coins}. Vença batalhas ou abra tesouros.`);
      return;
    }
    const character: Character = {
      id: newId(item.id), type: item.type, name: item.name, title: item.title,
      rarity: item.rarity, level: item.level, xp: charXpForLevel(item.level),
      trait: item.trait,
    };
    updateProgress({
      ...p,
      coins: p.coins - price,
      army: [...p.army, character],
      map: { ...p.map, claimed: [...p.map.claimed, `shop:${item.id}`] },
    });
    setMessage(`${item.name} (${CLASS_NAME[item.type]}) alistou-se ao seu exército por ${price} moedas!`);
  };

  const sellCharacter = (character: Character) => {
    const p = progressRef.current;
    if (character.type === KING) return;
    if (p.army.length <= 4) {
      setMessage("Seu exército precisa de pelo menos rei + 3 companheiros. Recrute alguém antes de dispensar.");
      return;
    }
    const price = Math.floor(priceOf(character.type, character.rarity, character.level) / 2);
    updateProgress({
      ...p,
      coins: p.coins + price,
      army: p.army.filter((c) => c.id !== character.id),
      saga: applyApproval(p.saga, { miku: -1 }),
    });
    setMessage(`${character.name} foi dispensado por ${price} moedas. Que os deuses o guardem. Miku desaprova.`);
  };

  /**
   * Ritual de Fusão (os micologistas da cabana): sacrifica um companheiro
   * pra outro herdar o PODER dele e metade da experiência. Irreversível —
   * sacrifícios devem ser feitos.
   */
  const fuseCharacters = (donorId: string, recipientId: string) => {
    const p = progressRef.current;
    const donor = p.army.find((c) => c.id === donorId);
    const recipient = p.army.find((c) => c.id === recipientId);
    if (!donor || !recipient || donor.type === KING || recipient.type === KING) return;
    if (p.army.length <= 4) {
      setMessage("O ritual exige exército maior que rei + 3. Recruta alguém antes de sacrificar.");
      return;
    }
    const inheritedXp = Math.floor(donor.xp / 2) + 30;
    const army = p.army
      .filter((c) => c.id !== donorId)
      .map((c) => {
        if (c.id !== recipientId) return c;
        const xp = c.xp + inheritedXp;
        return { ...c, trait: donor.trait, xp, level: charLevelFromXp(xp) };
      });
    updateProgress({ ...p, army });
    setFusion({ donorId: null });
    setMessage(
      `🕯 Ritual concluído: ${donor.name} virou memória. ${recipient.name} herdou o poder ${traitById(donor.trait).icon} ${traitById(donor.trait).name} e +${inheritedXp} XP.`,
    );
    playTone(392, 0.2);
    playTone(587, 0.3, "triangle", 0.15);
  };

  /** Serviços do Mercador Estranho: treino pago e relíquia misteriosa. */
  const merchantService = (kind: "treino" | "reliquia") => {
    const p = progressRef.current;
    if (kind === "treino") {
      const price = shopPrice(100);
      if (p.coins < price) {
        setMessage(`Moedas insuficientes: o treino custa ${price}, você tem ${p.coins}.`);
        return;
      }
      const army = p.army.map((c) => {
        const xp = c.xp + 20;
        return { ...c, xp, level: charLevelFromXp(xp) };
      });
      updateProgress({ ...p, coins: p.coins - price, army });
      setMessage("⚔ O mercador treina o exército inteiro: +20 XP pra cada personagem. Heh heh.");
      return;
    }
    const available = RELICS.filter((r) => !p.relics.includes(r.id));
    if (available.length === 0) {
      setMessage("Você já tem todas as relíquias, estranho. Coleção completa.");
      return;
    }
    const price = shopPrice(600);
    if (p.coins < price) {
      setMessage(`A relíquia misteriosa custa ${price} moedas — você tem ${p.coins}.`);
      return;
    }
    const relic = available[Math.floor(Math.random() * available.length)];
    if (!relic) return;
    updateProgress({
      ...p,
      coins: p.coins - price,
      relics: [...p.relics, relic.id],
    });
    setMessage(`✦ Relíquia misteriosa revelada: ${relic.icon} ${relic.name} — ${relic.description}`);
  };

  // ---------- Formação do exército (deployment) ----------

  /**
   * Melhor formação automática dentro do orçamento/vagas/Lei das Duas
   * Coroas. A tela de formação já abre montada com ela — o Zack ajusta
   * se quiser, ou começa a batalha direto, sem montar peça por peça.
   */
  const autoPlacedFor = useCallback((p: RpgProgress): Record<number, string> => {
    const maxBudget =
      fieldBudget(levelFromXp(p.xp), p.completed.length) +
      (p.relics.includes("coroa-partida") ? 1 : 0);
    const maxSlots = fieldSlots(p.completed.length);
    const king = p.army.find((c) => c.type === KING);
    if (!king) return {};
    const companions = p.army.filter((c) => c.type !== KING);
    // Busca a melhor combinação válida (orçamento, vagas, Lei das Duas
    // Coroas, rei + 3 no mínimo): uma dama pesada não pode travar a
    // formação acima do orçamento nem deixar o exército curto demais.
    interface SquadState {
      count: number;
      cost: number;
      queens: number;
      score: number;
      ids: string[];
    }
    let states = new Map<string, SquadState>([
      ["0|0|0", { count: 0, cost: 0, queens: 0, score: 0, ids: [] }],
    ]);
    for (const c of companions) {
      const cCost = FIELD_COST[c.type] ?? 0;
      const next = new Map(states);
      for (const st of states.values()) {
        const count = st.count + 1;
        const cost = st.cost + cCost;
        const queens = st.queens + (c.type === QUEEN ? 1 : 0);
        if (count + 1 > maxSlots || cost > maxBudget || queens > MAX_QUEENS) continue;
        const score = st.score + cCost * 100 + (c.type === QUEEN ? 15 : 0) + c.level;
        const key = `${count}|${cost}|${queens}`;
        const prev = next.get(key);
        if (!prev || score > prev.score) {
          next.set(key, { count, cost, queens, score, ids: [...st.ids, c.id] });
        }
      }
      states = next;
    }
    let best: SquadState | null = null;
    for (const st of states.values()) {
      if (st.count < 3) continue;
      if (!best || st.score > best.score) best = st;
    }
    const chosenIds = best
      ? best.ids
      : [...companions]
          .sort((a, b) => (FIELD_COST[a.type] ?? 0) - (FIELD_COST[b.type] ?? 0))
          .slice(0, 3)
          .map((c) => c.id);
    const squad = [
      king,
      ...chosenIds
        .map((id) => companions.find((c) => c.id === id))
        .filter((c): c is Character => c !== undefined),
    ];
    const ordered = [...squad].sort((a, b) => priority(a.type) - priority(b.type));
    const squares = formationSquares(ordered.map((c) => c.type), 1);
    const placed: Record<number, string> = {};
    ordered.forEach((c, i) => {
      const sq = squares[i];
      if (sq !== undefined) placed[sq] = c.id;
    });
    return placed;
  }, []);

  const openDeploy = useCallback((node: MapNode) => {
    const p = progressRef.current;
    setDeploy({
      nodeId: node.id,
      placed: autoPlacedFor(p),
      pact: "nenhum",
    });
    setDeployPick(null);
    setMessage("");
    setStory(null);
    setView("deploy");
  }, [autoPlacedFor]);

  const deployChars = useMemo(() => {
    if (!deploy) return [];
    return Object.values(deploy.placed)
      .map((id) => progress.army.find((c) => c.id === id))
      .filter((c): c is Character => c !== undefined);
  }, [deploy, progress.army]);

  const deployCost = deployChars.reduce((s, c) => s + (FIELD_COST[c.type] ?? 0), 0);
  const deployQueens = deployChars.filter((c) => c.type === QUEEN).length;

  const autoFormation = () => {
    if (!deploy) return;
    setDeploy({ ...deploy, placed: autoPlacedFor(progressRef.current) });
    setDeployPick(null);
    setMessage("Formação automática pronta. Ajusta como quiser antes de começar.");
  };

  const onDeploySquare = (sq: number) => {
    if (!deploy) return;
    const p = progressRef.current;
    const occupantId = deploy.placed[sq];
    const occupant = occupantId ? p.army.find((c) => c.id === occupantId) : undefined;
    if (!deployPick) {
      // Toque numa peça em campo pega ela pra mover (nada some por acidente).
      if (occupant) {
        setDeployPick(occupant.id);
        setMessage(
          `${occupant.name} na mão: toca numa casa pra mover, ou toca nele de novo pra tirar de campo${occupant.type === KING ? " (o rei fica em campo)" : ""}.`,
        );
      }
      return;
    }
    const picked = p.army.find((c) => c.id === deployPick);
    if (!picked) return;
    // Toque de novo na peça pega: tira de campo (rei só desseleciona).
    if (occupant && occupant.id === picked.id) {
      if (picked.type !== KING) {
        const placed = { ...deploy.placed };
        delete placed[sq];
        setDeploy({ ...deploy, placed });
        setMessage(`${picked.name} voltou pro acampamento.`);
      } else {
        setMessage("");
      }
      setDeployPick(null);
      return;
    }
    const alreadyPlaced = Object.entries(deploy.placed).find(([, id]) => id === picked.id);
    if (!alreadyPlaced) {
      if (Object.keys(deploy.placed).length >= slots && !occupant) {
        setMessage(`Seu exército em campo cabe ${slots} personagens (rei incluído). Vença bosses pra abrir mais vagas.`);
        return;
      }
      if (picked.type === QUEEN && deployQueens >= MAX_QUEENS && occupant?.type !== QUEEN) {
        setMessage("Lei das Duas Coroas: no máximo 2 damas em campo. A terceira fica no acampamento.");
        return;
      }
    }
    if (occupant && occupant.type === KING && picked.type !== KING) {
      setMessage("O rei não sai de campo — ele é obrigatório. Move ele pra outra casa das suas duas fileiras.");
      return;
    }
    const placed = { ...deploy.placed };
    if (alreadyPlaced) delete placed[Number(alreadyPlaced[0])];
    // Troca de lugar quando a peça pega já estava em campo.
    if (occupant && alreadyPlaced) placed[Number(alreadyPlaced[0])] = occupant.id;
    placed[sq] = picked.id;
    setDeploy({ ...deploy, placed });
    setDeployPick(null);
    setMessage("");
  };

  const startBattle = () => {
    if (!deploy) return;
    const p = progressRef.current;
    const node = nodeById(deploy.nodeId);
    const chars = deployChars;
    if (!chars.some((c) => c.type === KING)) {
      setMessage("O rei é obrigatório em campo.");
      return;
    }
    if (chars.length < 4) {
      setMessage("Exército mínimo: rei + 3 companheiros. Coloca mais gente em campo.");
      return;
    }
    if (deployCost > budget) {
      setMessage(`Orçamento de campo estourado: ${deployCost}/${budget}. Tira alguém pesado ou sobe de nível.`);
      return;
    }
    if (deployQueens > MAX_QUEENS) {
      setMessage("Lei das Duas Coroas: no máximo 2 damas em campo.");
      return;
    }
    const enemies = enemyCharacters(node);
    const board = new Array<number>(64).fill(0);
    const ids: Array<string | null> = new Array<string | null>(64).fill(null);
    for (const [sqText, id] of Object.entries(deploy.placed)) {
      const sq = Number(sqText);
      const c = p.army.find((a) => a.id === id);
      if (!c) continue;
      board[sq] = c.type;
      ids[sq] = c.id;
    }
    const orderedEnemies = [...enemies].sort((a, b) => priority(a.type) - priority(b.type));
    const enemySquares = formationSquares(orderedEnemies.map((c) => c.type), -1);
    orderedEnemies.forEach((c, i) => {
      const sq = enemySquares[i];
      if (sq === undefined) return;
      board[sq] = -c.type;
      ids[sq] = c.id;
    });
    const pos: Position = { board: [...board], turn: 1, castling: 0, ep: -1, halfmove: 0 };
    if (inCheck(pos, 1) || inCheck(pos, -1)) {
      setMessage("Formação inválida: um dos reis já começaria em xeque. Reposiciona seus personagens.");
      return;
    }
    // Pacto de Sangue / Vela Negra alta: o outro lado ganha um peão eco.
    const asc = p.completed.includes("cap6") ? p.ascension : 0;
    const extraPawn =
      deploy.pact === "sangue" ||
      (asc >= 2 && (node.kind === "boss" || node.kind === "elite"));
    if (extraPawn) {
      const pos0: Position = { board: [...board], turn: 1, castling: 0, ep: -1, halfmove: 0 };
      for (let sq = 8; sq < 24; sq++) {
        if (board[sq] !== 0) continue;
        board[sq] = -PAWN;
        pos0.board[sq] = -PAWN;
        if (!inCheck(pos0, 1) && !inCheck(pos0, -1)) {
          ids[sq] = newId("eco-inimigo");
          break;
        }
        board[sq] = 0;
        pos0.board[sq] = 0;
      }
    }
    // Terreno: casas especiais sorteadas por batalha (ouro/mana/sangue).
    const terrain: Record<number, string> = {};
    {
      const rng = seededRng(`terrain-${node.id}-${p.battles}`);
      const kinds = ["ouro", "ouro", "mana", "mana", "sangue"];
      let guard = 0;
      while (Object.keys(terrain).length < kinds.length && guard++ < 200) {
        const sq = 16 + Math.floor(rng() * 32); // fileiras centrais
        if (board[sq] !== 0 || terrain[sq]) continue;
        terrain[sq] = kinds[Object.keys(terrain).length] ?? "mana";
      }
    }
    const set = setById(p.equippedSet);
    const lvl = levelFromXp(p.xp);
    const maxMana = 6 + set.manaMaxBonus + Math.floor((lvl - 1) / 2);
    const inspiradores = Math.min(2, chars.filter((c) => c.trait === "inspirador").length);
    const traitCounts = new Map<string, number>();
    for (const c of chars) traitCounts.set(c.trait, (traitCounts.get(c.trait) ?? 0) + 1);
    const synergyPairs = [...traitCounts.values()].filter((n) => n >= 2).length;
    const synergyMana = Math.min(2, synergyPairs);
    const totemMana = p.relics.includes("totem-alcateia")
      ? Math.min(2, chars.filter((c) => c.type === KNIGHT).length)
      : 0;
    const startMana =
      3 +
      set.startManaBonus +
      inspiradores +
      synergyMana +
      totemMana +
      (p.relics.includes("vela-eterna") ? 1 : 0) +
      (deploy.pact === "sangue" ? 3 : deploy.pact === "ganancia" ? -1 : 0);
    const b: Battle = {
      nodeId: node.id,
      board,
      ids,
      enemies,
      deployedIds: chars.map((c) => c.id),
      turn: 1,
      ep: -1,
      halfmove: 0,
      sanList: [],
      mana: Math.max(0, Math.min(maxMana, startMana)),
      maxMana,
      cooldowns: {},
      extraArmed: false,
      freezeArmed: false,
      hint: null,
      log: [
        `⚔ ${node.title} — ${node.enemyName ?? "O inimigo"} entrou em campo com ${enemies.length} personagens.`,
        `Seu exército: ${chars.length} personagens, custo ${deployCost}/${budget}, ${deployQueens} dama(s).`,
        deploy.pact === "sangue"
          ? "🩸 Pacto de Sangue: +3 de mana, mas um peão eco reforça o inimigo."
          : deploy.pact === "ganancia"
            ? "🪙 Pacto da Ganância: +70 moedas se vencer, -1 de mana inicial."
            : deploy.pact === "gloria"
              ? "👑 Pacto da Glória: +50% de XP, e o inimigo quase não erra."
              : "Sem pacto: batalha limpa.",
        ...(synergyMana > 0
          ? [`✦ Sinergia de poderes (${synergyPairs} par(es)): +${synergyMana} de mana inicial.`]
          : []),
        "Casas especiais no centro: 🪙 ouro (+12 moedas) · ✦ mana (+1) · 🩸 sangue (capturar nela +1 mana).",
        ...(asc > 0 ? [`🕯 Vela Negra ${asc}: inimigo mais afiado, recompensas +${asc * 25}%.`] : []),
      ],
      status: "playing",
      endReason: null,
      rewarded: false,
      reward: null,
      coinBonus: deploy.pact === "ganancia" ? 70 : 0,
      lootCoins: 0,
      bossMoves: 0,
      playerMoves: 0,
      lastMove: null,
      capturesById: {},
      fallenIds: [],
      promoted: {},
      pact: deploy.pact,
      reserveUsed: false,
      terrain,
      captureStreak: 0,
      bossEnraged: false,
    };
    updateProgress({ ...p, battles: p.battles + 1 });
    setBattle(b);
    setDeploy(null);
    setSelected(null);
    setTargeting(null);
    setPromoMoves(null);
    setInspect(null);
    setConfirmFlee(false);
    setBattleTab("skills");
    setMessage("");
    setView("battle");
  };

  // ---------- Fim de batalha / recompensas ----------

  const finishBattle = useCallback(
    (b: Battle, status: Battle["status"], reason: string): Battle => {
      if (b.rewarded) return { ...b, status, endReason: reason };
      const node = nodeById(b.nodeId);
      const p = progressRef.current;
      const set = setById(p.equippedSet);
      const firstClear = status === "won" && !p.map.cleared.includes(node.id);
      let xp = 10;
      let coins = b.lootCoins;
      const asc = p.completed.includes("cap6") ? p.ascension : 0;
      const xpMult =
        (1 + set.xpBonusPct / 100) *
        (p.relics.includes("olho-corvo") ? 1.25 : 1) *
        (b.pact === "gloria" ? 1.5 : 1) *
        (1 + asc * 0.25);
      if (status === "won") {
        const factor = firstClear ? 1 : 0.4;
        xp = Math.round((node.rewardXp ?? 60) * factor * xpMult);
        const sortudos = b.deployedIds.filter(
          (id) => p.army.find((c) => c.id === id)?.trait === "sortudo",
        ).length;
        coins +=
          Math.round((node.rewardCoins ?? 60) * factor * (1 + asc * 0.25)) +
          b.coinBonus +
          sortudos * 15;
      } else if (status === "draw") {
        xp = Math.round((node.rewardXp ?? 60) * 0.25 * xpMult);
        coins += Math.round((node.rewardCoins ?? 60) * 0.25 * (1 + asc * 0.25));
      }
      const levelBefore = levelFromXp(p.xp);
      const nextXp = p.xp + xp;
      const chapter = node.chapterId ? chapterById(node.chapterId) : null;
      const unlockedSkill =
        firstClear && chapter?.unlockSkill && !p.unlockedSkills.includes(chapter.unlockSkill)
          ? chapter.unlockSkill
          : null;
      const unlockedSet =
        firstClear && chapter?.id === "cap6" && !p.ownedSets.includes("lenda-roxa");
      // XP de personagem + evolução permanente de quem sobreviveu promovido.
      const charGains: RewardSummary["charGains"] = [];
      const army = p.army.map((c) => {
        if (!b.deployedIds.includes(c.id)) return c;
        const fallen = b.fallenIds.includes(c.id);
        let gain = (fallen ? 8 : 22) + (b.capturesById[c.id] ?? 0) * 10;
        if (c.trait === "sabio") gain = Math.round(gain * 1.5);
        const newXp = c.xp + gain;
        const newLevel = charLevelFromXp(newXp);
        charGains.push({
          name: c.name,
          xp: gain,
          levelUp: newLevel > c.level ? newLevel : null,
        });
        const evolved = !fallen && b.promoted[c.id] ? b.promoted[c.id] : undefined;
        return { ...c, xp: newXp, level: newLevel, type: evolved ?? c.type };
      });
      // A saga do jogador: sequência, revanche, peça favorita, aprovação.
      const fled = reason.includes("fugiu");
      const rematch =
        status === "won" && (p.saga.nodeLosses[node.id] ?? 0) > 0;
      const captures = { ...p.saga.captures };
      for (const [charId, count] of Object.entries(b.capturesById)) {
        const type = charId.startsWith("eco-")
          ? PAWN
          : p.army.find((c) => c.id === charId)?.type;
        if (type) captures[String(type)] = (captures[String(type)] ?? 0) + count;
      }
      const winStreak = status === "won" ? p.saga.winStreak + 1 : 0;
      let sagaNext: Saga = {
        ...p.saga,
        winStreak,
        bestStreak: Math.max(p.saga.bestStreak, winStreak),
        losses: p.saga.losses + (status === "lost" ? 1 : 0),
        draws: p.saga.draws + (status === "draw" ? 1 : 0),
        flees: p.saga.flees + (fled ? 1 : 0),
        captures,
        nodeLosses:
          status === "lost"
            ? {
                ...p.saga.nodeLosses,
                [node.id]: (p.saga.nodeLosses[node.id] ?? 0) + 1,
              }
            : p.saga.nodeLosses,
        lastNodeId: node.id,
        lastResult: status,
        rematchesWon: p.saga.rematchesWon + (rematch ? 1 : 0),
      };
      sagaNext = applyApproval(sagaNext, {
        miku:
          status === "won"
            ? (chapter ? 3 : 1) + (rematch ? 2 : 0)
            : fled
              ? -3
              : status === "lost"
                ? -1
                : 0,
      });
      const next: RpgProgress = {
        ...p,
        xp: nextXp,
        coins: p.coins + coins,
        army,
        saga: sagaNext,
        completed:
          firstClear && chapter && !p.completed.includes(chapter.id)
            ? [...p.completed, chapter.id]
            : p.completed,
        wins: p.wins + (status === "won" ? 1 : 0),
        unlockedSkills: unlockedSkill
          ? [...p.unlockedSkills, unlockedSkill]
          : p.unlockedSkills,
        ownedSets: unlockedSet ? [...p.ownedSets, "lenda-roxa"] : p.ownedSets,
        map: {
          ...p.map,
          cleared:
            status === "won" && !p.map.cleared.includes(node.id)
              ? [...p.map.cleared, node.id]
              : p.map.cleared,
        },
      };
      const recorded = recordDeeds(sagaViewOf(next), next.saga);
      const finalNext = { ...next, saga: recorded.saga };
      updateProgress(finalNext);
      if (status === "won") {
        playTone(523, 0.12);
        playTone(659, 0.12, "triangle", 0.1);
        playTone(784, 0.2, "triangle", 0.2);
      } else if (status === "lost") {
        playTone(220, 0.25, "sawtooth");
        playTone(165, 0.35, "sawtooth", 0.15);
      }
      return {
        ...b,
        status,
        endReason: reason,
        rewarded: true,
        reward: {
          xp,
          coins,
          levelBefore,
          levelAfter: levelFromXp(nextXp),
          unlockedSkill,
          unlockedSet,
          firstClear,
          charGains,
          recruit: Boolean(firstClear && node.recruitReward),
          deeds: recorded.fresh.map((d) => ({
            title: d.title,
            chronicle: d.chronicle,
          })),
          epithet: epithetFor(sagaViewOf(finalNext), finalNext.saga),
        },
      };
    },
    [updateProgress, playTone, sagaViewOf],
  );

  const checkEnd = useCallback(
    (b: Battle): Battle => {
      const pos = posOf(b);
      const out = outcome(pos, 1);
      if (out.kind === "checkmate") {
        return finishBattle(
          b,
          out.winner === 1 ? "won" : "lost",
          out.winner === 1 ? "xeque-mate no rei inimigo" : "xeque-mate no seu rei",
        );
      }
      if (out.kind === "stalemate") return finishBattle(b, "draw", "rei afogado");
      if (out.kind === "draw") return finishBattle(b, "draw", out.reason);
      return b;
    },
    [finishBattle],
  );

  const charOf = useCallback(
    (b: Battle, id: string | null): Character | null => {
      if (!id) return null;
      if (id.startsWith("eco-")) {
        return {
          id, type: PAWN, name: "Eco do Peão", title: "espírito convocado",
          rarity: "comum", level: 1, xp: 0, trait: "guardiao",
        };
      }
      return (
        progressRef.current.army.find((c) => c.id === id) ??
        b.enemies.find((c) => c.id === id) ??
        null
      );
    },
    [],
  );

  const queensOnBoard = (b: Battle, color: Color) =>
    b.board.filter((piece) => piece === color * QUEEN).length;

  /** Lei das Duas Coroas também vale pra promoção de peão. */
  const filterQueenPromo = useCallback(
    (b: Battle, moves: Move[], color: Color) =>
      queensOnBoard(b, color) >= MAX_QUEENS
        ? moves.filter((m) => m.promo !== QUEEN)
        : moves,
    [],
  );

  // ---------- Lance do Zack ----------

  const playerLegal = useMemo(() => {
    if (!battle || battle.status !== "playing" || battle.turn !== 1) return [];
    return filterQueenPromo(
      battle,
      legalMoves(posOf(battle)).filter((m) => Math.abs(m.captured) !== KING),
      1,
    );
  }, [battle, filterQueenPromo]);

  const doPlayerMove = useCallback(
    (move: Move) => {
      const b = battleRef.current;
      if (!b || b.status !== "playing" || b.turn !== 1) return;
      const pos = posOf(b);
      const san = moveToSan(pos, move);
      const moverId = b.ids[move.from] ?? null;
      const capturedId = move.ep
        ? b.ids[move.to + 8] ?? null
        : b.ids[move.to] ?? null;
      const mover = charOf(b, moverId);
      makeMove(pos, move);
      const ids = [...b.ids];
      ids[move.from] = null;
      if (move.ep) ids[move.to + 8] = null;
      ids[move.to] = moverId;
      let manaGain = 1 + (move.captured !== 0 ? 1 : 0);
      let loot = b.lootCoins;
      const capturesById = { ...b.capturesById };
      const terrain = { ...b.terrain };
      const terrainKind = terrain[move.to];
      let streak = move.captured !== 0 ? b.captureStreak + 1 : 0;
      const extraLogs: string[] = [];
      if (move.captured !== 0 && moverId) {
        capturesById[moverId] = (capturesById[moverId] ?? 0) + 1;
        if (mover?.trait === "furia") manaGain += 1;
        if (mover?.trait === "saqueador") loot += 6;
        if (hasRelic("dente-ouro")) loot += 4;
        // Aura do rei: quem luta colado no Zack captura com fúria real.
        const kSq = kingSquare(b.board, 1);
        const adjacentToKing =
          kSq >= 0 &&
          Math.abs((move.from >> 3) - (kSq >> 3)) <= 1 &&
          Math.abs((move.from & 7) - (kSq & 7)) <= 1;
        if (adjacentToKing) {
          manaGain += 1;
          extraLogs.push("👑 Aura do rei: captura ao lado do Zack gera +1 de mana.");
        }
        if (streak >= 2) {
          manaGain += 1;
          extraLogs.push(`🔥 Combo de capturas ×${streak}: +1 de mana${streak >= 3 ? " e +20 moedas" : ""}!`);
          if (streak >= 3) loot += 20;
        }
        if (terrainKind === "sangue") {
          manaGain += 1;
          delete terrain[move.to];
          extraLogs.push("🩸 Casa de sangue: a captura alimenta a mana (+1).");
        }
      }
      if (terrainKind === "ouro") {
        loot += 12;
        delete terrain[move.to];
        extraLogs.push("🪙 Casa de ouro: +12 moedas saqueadas do terreno.");
      } else if (terrainKind === "mana") {
        manaGain += 1;
        delete terrain[move.to];
        extraLogs.push("✦ Casa de mana: o terreno sussurra poder (+1).");
      }
      if (move.captured === 0) streak = 0;
      const promoted = { ...b.promoted };
      if (move.promo && moverId && !moverId.startsWith("eco-")) {
        promoted[moverId] = move.promo;
      }
      let next: Battle = {
        ...withPos(b, pos),
        ids,
        sanList: [...b.sanList, san],
        playerMoves: b.playerMoves + 1,
        mana: Math.min(b.maxMana, b.mana + manaGain),
        lootCoins: loot,
        capturesById,
        promoted,
        terrain,
        captureStreak: streak,
        hint: null,
        lastMove: { from: move.from, to: move.to },
        cooldowns: Object.fromEntries(
          Object.entries(b.cooldowns).map(([k, v]) => [k, Math.max(0, v - 1)]),
        ),
      };
      const capturedChar = charOf(b, capturedId);
      next = pushLog(
        next,
        `${mover?.name ?? "Você"}: ${san}${capturedChar ? ` 💥 derrubou ${capturedChar.name}` : ""}`,
      );
      for (const line of extraLogs) next = pushLog(next, line);
      // Fúria do boss: metade do exército dele caiu, ele para de brincar.
      {
        const node = nodeById(b.nodeId);
        const aliveEnemy = next.board.filter((piece) => piece < 0).length;
        if (
          !next.bossEnraged &&
          (node.kind === "boss" || node.kind === "elite") &&
          aliveEnemy <= Math.ceil(b.enemies.length / 2)
        ) {
          next = pushLog(
            { ...next, bossEnraged: true },
            `😈 ${node.enemyName ?? "O boss"} entrou em FÚRIA: quase não erra mais e revive mais rápido!`,
          );
        }
      }
      playTone(move.captured !== 0 ? 880 : 440, move.captured !== 0 ? 0.14 : 0.07);
      setSelected(null);
      setPromoMoves(null);
      setInspect(null);
      setMessage("");

      next = checkEnd(next);
      if (next.status === "playing" && (next.extraArmed || next.freezeArmed)) {
        const givesCheck = inCheck(posOf(next), -1);
        if (givesCheck) {
          next = pushLog(
            { ...next, extraArmed: false, freezeArmed: false },
            "Xeque! O poder armado se dissipou — o inimigo precisa responder.",
          );
        } else if (next.extraArmed) {
          next = pushLog({ ...next, extraArmed: false, turn: 1 }, "⚡ Impulso Sombrio! Você joga de novo.");
        } else {
          next = pushLog({ ...next, freezeArmed: false, turn: 1 }, "❄ Congelado! O inimigo perdeu a vez.");
        }
      }
      setBattle(next);
    },
    [checkEnd, charOf, hasRelic, playTone],
  );

  // ---------- Lance do inimigo ----------

  useEffect(() => {
    if (view !== "battle" || !battle || battle.status !== "playing") return;
    if (battle.turn !== -1 || thinkingRef.current) return;
    thinkingRef.current = true;
    setThinking(true);
    const snapshot = battle;
    const node = nodeById(snapshot.nodeId);
    const timer = setTimeout(() => {
      thinkingRef.current = false;
      setThinking(false);
      if (battleRef.current !== snapshot) return;
      const pos = posOf(snapshot);
      const legal = filterQueenPromo(
        snapshot,
        legalMoves(pos).filter((m) => Math.abs(m.captured) !== KING),
        -1,
      );
      if (legal.length === 0) return;
      let move: Move | undefined;
      const asc = progressRef.current.completed.includes("cap6")
        ? progressRef.current.ascension
        : 0;
      const blunder =
        (node.blunderChance ?? 0.2) *
        (snapshot.pact === "gloria" ? 0.5 : 1) *
        (snapshot.bossEnraged ? 0.35 : 1) *
        (1 - asc * 0.2);
      if (Math.random() < blunder) {
        move = legal[Math.floor(Math.random() * legal.length)];
      } else {
        const engine = findBestMove(
          clonePosition(pos),
          ["rpg"],
          (node.thinkMs ?? 300) + asc * 120 + (snapshot.bossEnraged ? 150 : 0),
        );
        if (engine) {
          move =
            legal.find(
              (m) => m.from === engine.move.from && m.to === engine.move.to && m.promo === engine.move.promo,
            ) ??
            // Promoção pra dama barrada pela Lei: vira cavalo no mesmo lance.
            legal.find((m) => m.from === engine.move.from && m.to === engine.move.to);
        }
      }
      if (!move) move = legal[0];
      if (!move) return;
      const san = moveToSan(pos, move);
      const moverId = snapshot.ids[move.from] ?? null;
      const capturedId = move.ep
        ? snapshot.ids[move.to - 8] ?? null
        : snapshot.ids[move.to] ?? null;
      const mover = charOf(snapshot, moverId);
      const capturedChar = charOf(snapshot, capturedId);
      makeMove(pos, move);
      const ids = [...snapshot.ids];
      ids[move.from] = null;
      if (move.ep) ids[move.to - 8] = null;
      ids[move.to] = moverId;
      const fallenIds =
        capturedId && snapshot.deployedIds.includes(capturedId)
          ? [...snapshot.fallenIds, capturedId]
          : snapshot.fallenIds;
      const terrain = { ...snapshot.terrain };
      if (terrain[move.to] === "ouro" || terrain[move.to] === "mana") {
        delete terrain[move.to];
      }
      let next: Battle = {
        ...withPos(snapshot, pos),
        ids,
        sanList: [...snapshot.sanList, san],
        bossMoves: snapshot.bossMoves + 1,
        lastMove: { from: move.from, to: move.to },
        fallenIds,
        terrain,
        captureStreak: move.captured !== 0 ? 0 : snapshot.captureStreak,
      };
      if (
        capturedId &&
        snapshot.deployedIds.includes(capturedId) &&
        hasRelic("coracao-ossos")
      ) {
        next = {
          ...next,
          mana: Math.min(next.maxMana, next.mana + 1),
        };
      }
      playTone(move.captured !== 0 ? 196 : 330, move.captured !== 0 ? 0.16 : 0.06, move.captured !== 0 ? "sawtooth" : "triangle");
      next = pushLog(
        next,
        `${mover?.name ?? node.enemyName ?? "Inimigo"}: ${san}${capturedChar ? ` 💥 derrubou ${capturedChar.name}` : ""}${
          capturedId && snapshot.deployedIds.includes(capturedId) && hasRelic("coracao-ossos")
            ? " · 💀 Coração de Ossos: +1 de mana"
            : ""
        }`,
      );
      next = checkEnd(next);

      // Traço Guardião: xeque no seu rei gera mana.
      if (next.status === "playing" && inCheck(posOf(next), 1)) {
        const guardiao = next.deployedIds.some(
          (id) =>
            !next.fallenIds.includes(id) &&
            progressRef.current.army.find((c) => c.id === id)?.trait === "guardiao",
        );
        if (guardiao) {
          next = pushLog(
            { ...next, mana: Math.min(next.maxMana, next.mana + 1) },
            "🛡 Guardião: seu rei em xeque gera +1 de mana.",
          );
        }
      }

      // Poder de boss: revive um peão eco de tempos em tempos.
      const reviveEvery = Math.max(
        3,
        (node.bossReviveEvery ?? 0) -
          (next.bossEnraged ? 1 : 0) -
          (asc >= 3 ? 1 : 0),
      );
      if (
        next.status === "playing" &&
        (node.bossReviveEvery ?? 0) > 0 &&
        next.bossMoves % reviveEvery === 0
      ) {
        const blackPawns = next.board.filter((piece) => piece === -PAWN).length;
        const empty: number[] = [];
        for (let sq = 8; sq < 32; sq++) {
          if (next.board[sq] === 0) empty.push(sq);
        }
        if (blackPawns < 8 && empty.length > 0) {
          const sq = empty[Math.floor(Math.random() * empty.length)] ?? -1;
          if (sq >= 0) {
            const board = [...next.board];
            const nextIds = [...next.ids];
            board[sq] = -PAWN;
            nextIds[sq] = newId("eco-inimigo");
            next = pushLog(
              { ...next, board, ids: nextIds, ep: -1 },
              `✦ ${node.enemyName ?? "O boss"} reviveu um peão eco em ${squareName(sq)}!`,
            );
            next = checkEnd(next);
          }
        }
      }
      setBattle(next);
    }, 520);
    return () => {
      clearTimeout(timer);
      thinkingRef.current = false;
      setThinking(false);
    };
  }, [battle, view, checkEnd, charOf, filterQueenPromo, hasRelic, playTone]);

  // ---------- Skills ----------

  const skillCost = (skill: Skill) =>
    Math.max(
      1,
      skill.manaCost -
        equippedSet.skillDiscount -
        (progress.relics.includes("espelho-vidro") ? 1 : 0),
    );

  /** Itens consumíveis: efeito imediato ou mira no tabuleiro, sem gastar lance. */
  const useItem = (itemId: string) => {
    const b = battleRef.current;
    const item = itemById(itemId);
    if (!b || !item || b.status !== "playing" || b.turn !== 1 || thinking) return;
    if ((progressRef.current.items[itemId] ?? 0) <= 0) {
      setMessage(`Sem ${item.name} na mochila. O Mercador Estranho vende, estranho.`);
      return;
    }
    if (itemId === "vela") {
      if (!consumeItem(itemId)) return;
      setBattle(
        pushLog(
          { ...b, mana: Math.min(b.maxMana, b.mana + 3) },
          "🕯 Vela de Cera acesa: +3 de mana.",
        ),
      );
      playTone(659, 0.12);
      return;
    }
    if (itemId === "fumaca") {
      if (b.freezeArmed) {
        setMessage("A fumaça já está no ar pro próximo lance 🌫");
        return;
      }
      if (!consumeItem(itemId)) return;
      setBattle(pushLog({ ...b, freezeArmed: true }, "🌫 Fumaça da Cabana: o inimigo vai perder a vez."));
      setMessage("Fumaça armada: depois do seu lance, o inimigo perde a vez.");
      return;
    }
    if (itemId === "eco-frasco") {
      if (ownPawnCount >= 8) {
        setMessage("O campo já tem 8 peões seus — nenhum eco cabe.");
        return;
      }
      setTargeting({
        skill: {
          id: "reviver", name: item.name, icon: item.icon,
          description: item.description, manaCost: 0, cooldown: 0,
          target: "empty-own-half", unlockText: "",
        },
        first: null,
        itemId,
      });
      setSelected(null);
      setMessage("🧪 Eco Engarrafado: toca numa casa vazia da sua metade.");
      return;
    }
    if (itemId === "raio") {
      setTargeting({
        skill: {
          id: "tempestade", name: item.name, icon: item.icon,
          description: item.description, manaCost: 0, cooldown: 0,
          target: "enemy-minor", unlockText: "",
        },
        first: null,
        itemId,
      });
      setSelected(null);
      setMessage("🔥 Raio Carmesim: toca num peão, cavalo ou bispo inimigo.");
    }
  };

  /** Reserva: um companheiro do acampamento entra no meio da batalha (4 mana, 1x). */
  const startReserve = (charId: string) => {
    const b = battleRef.current;
    const c = progressRef.current.army.find((a) => a.id === charId);
    if (!b || !c || b.status !== "playing" || b.turn !== 1 || thinking) return;
    if (b.reserveUsed) {
      setMessage("A reserva já entrou nesta batalha.");
      return;
    }
    if (b.mana < 4) {
      setMessage(`Chamar a reserva custa 4 de mana — você tem ${b.mana}.`);
      return;
    }
    if (c.type === QUEEN && queensOnBoard(b, 1) >= MAX_QUEENS) {
      setMessage("Lei das Duas Coroas: já há 2 damas suas em campo.");
      return;
    }
    const aliveOwn = b.board.filter((piece) => piece > 0).length;
    if (aliveOwn >= slots) {
      setMessage(`Campo cheio: ${aliveOwn}/${slots} personagens. Alguém precisa cair primeiro.`);
      return;
    }
    setReservePick(false);
    setTargeting({
      skill: {
        id: "reserva", name: `Reserva: ${c.name}`, icon: "⚔",
        description: "", manaCost: 4, cooldown: 0,
        target: "empty-own-half", unlockText: "",
      },
      first: null,
      reserveCharId: charId,
    });
    setSelected(null);
    setMessage(`⚔ ${c.name} a caminho: toca numa casa vazia da sua metade pra ele entrar.`);
  };

  const ownPawnCount = battle?.board.filter((piece) => piece === PAWN).length ?? 8;

  const activateSkill = (skill: Skill) => {
    const b = battleRef.current;
    if (!b || b.status !== "playing" || b.turn !== 1 || thinking) return;
    const cost = skillCost(skill);
    const cd = b.cooldowns[skill.id] ?? 0;
    if (cd > 0) {
      setMessage(`${skill.name} recarregando: ${cd} lance(s) seus.`);
      return;
    }
    if (b.mana < cost) {
      setMessage(`Mana insuficiente: ${skill.name} custa ${cost}, você tem ${b.mana}.`);
      return;
    }
    if (skill.id === "impulso" && b.extraArmed) {
      setMessage("Impulso já está armado pro próximo lance ⚡");
      return;
    }
    if (skill.id === "congelar" && b.freezeArmed) {
      setMessage("Congelamento já está armado pro próximo lance ❄");
      return;
    }
    if (skill.id === "reviver" && ownPawnCount >= 8) {
      setMessage("O campo já tem 8 peões seus — nenhum eco cabe.");
      return;
    }
    if (skill.target !== "none") {
      setTargeting({ skill, first: null });
      setSelected(null);
      setMessage(
        skill.target === "two-own"
          ? "Troca Quântica: toca no primeiro personagem seu."
          : `${skill.name}: toca no alvo no tabuleiro.`,
      );
      return;
    }
    let next: Battle = {
      ...b,
      mana: b.mana - cost,
      cooldowns: { ...b.cooldowns, [skill.id]: skill.cooldown },
    };
    if (skill.id === "impulso") {
      next = pushLog({ ...next, extraArmed: true }, "⚡ Impulso Sombrio armado!");
      setMessage("Impulso armado: seu próximo lance não passa a vez.");
    } else if (skill.id === "congelar") {
      next = pushLog({ ...next, freezeArmed: true }, "❄ Congelar o Tempo armado!");
      setMessage("Congelamento armado: depois do seu lance, o inimigo perde a vez.");
    } else if (skill.id === "oraculo") {
      const engine = findBestMove(posOf(b), ["rpg"], 650);
      if (!engine) return;
      const legal = filterQueenPromo(b, legalMoves(posOf(b)), 1);
      const hintMove =
        legal.find(
          (m) => m.from === engine.move.from && m.to === engine.move.to && m.promo === engine.move.promo,
        ) ?? legal.find((m) => m.from === engine.move.from && m.to === engine.move.to);
      if (!hintMove) return;
      const san = moveToSan(posOf(b), hintMove);
      next = pushLog(
        { ...next, hint: { from: hintMove.from, to: hintMove.to } },
        `👁 Miku sussurra: ${san}`,
      );
      setMessage(`Miku sussurra: joga ${san} 👁`);
    }
    setBattle(next);
  };

  const applyTargetedSkill = (skill: Skill, first: number, second?: number) => {
    const b = battleRef.current;
    if (!b) return;
    const itemId = targeting?.itemId;
    const reserveCharId = targeting?.reserveCharId;
    const cost = itemId ? 0 : reserveCharId ? 4 : skillCost(skill);
    const board = [...b.board];
    const ids = [...b.ids];
    const promoted = { ...b.promoted };
    let logLine = "";
    if (skill.id === "reserva" && reserveCharId) {
      const c = progressRef.current.army.find((a) => a.id === reserveCharId);
      if (!c) return;
      board[first] = c.type;
      ids[first] = c.id;
      logLine = `⚔ Reserva em campo: ${c.name} entrou em ${squareName(first)}!`;
    } else if (skill.id === "reviver") {
      board[first] = PAWN;
      ids[first] = newId("eco");
      logLine = `✦ Eco do Peão reviveu em ${squareName(first)}!`;
    } else if (skill.id === "promocao") {
      board[first] = KNIGHT;
      const id = ids[first];
      if (id && !id.startsWith("eco-")) promoted[id] = KNIGHT;
      logLine = `♞ Promoção Precoce: ${charOf(b, id ?? null)?.name ?? "peão"} virou cavalo!`;
    } else if (skill.id === "tempestade") {
      const victim = charOf(b, ids[first] ?? null);
      board[first] = 0;
      ids[first] = null;
      logLine = `🔥 Tempestade Carmesim destruiu ${victim?.name ?? "o inimigo"} em ${squareName(first)}!`;
    } else if (skill.id === "troca" && second !== undefined) {
      const tmpPiece = board[first] ?? 0;
      board[first] = board[second] ?? 0;
      board[second] = tmpPiece;
      const tmpId = ids[first] ?? null;
      ids[first] = ids[second] ?? null;
      ids[second] = tmpId;
      logLine = `🌀 Troca Quântica: ${squareName(first)} ⇄ ${squareName(second)}!`;
    } else {
      return;
    }
    if (itemId && !consumeItem(itemId)) return;
    let next: Battle = {
      ...b,
      board,
      ids,
      promoted,
      ep: -1,
      mana: b.mana - cost,
      cooldowns: itemId || reserveCharId
        ? b.cooldowns
        : { ...b.cooldowns, [skill.id]: skill.cooldown },
      reserveUsed: reserveCharId ? true : b.reserveUsed,
      deployedIds:
        reserveCharId && !b.deployedIds.includes(reserveCharId)
          ? [...b.deployedIds, reserveCharId]
          : b.deployedIds,
    };
    next = pushLog(next, logLine);
    setTargeting(null);
    setMessage("");
    next = checkEnd(next);
    setBattle(next);
  };

  const onBattleSquare = (sq: number) => {
    const b = battleRef.current;
    if (!b || b.status !== "playing" || thinking || promoMoves) return;
    const piece = b.board[sq] ?? 0;
    if (targeting) {
      const { skill, first } = targeting;
      if (skill.target === "empty-own-half") {
        if (piece === 0 && sq >= 32) applyTargetedSkill(skill, sq);
        else setMessage(`${skill.name}: escolha uma casa vazia da sua metade do tabuleiro.`);
        return;
      }
      if (skill.target === "own-pawn") {
        if (piece === PAWN) applyTargetedSkill(skill, sq);
        else setMessage("Promoção Precoce: escolha um peão seu.");
        return;
      }
      if (skill.target === "enemy-minor") {
        if (piece < 0 && [PAWN, KNIGHT, BISHOP].includes(Math.abs(piece))) {
          applyTargetedSkill(skill, sq);
        } else setMessage(`${skill.name} só atinge peão, cavalo ou bispo inimigo.`);
        return;
      }
      if (skill.target === "two-own") {
        if (piece > 0 && Math.abs(piece) !== KING) {
          if (first === null) {
            setTargeting({ skill, first: sq });
            setMessage("Troca Quântica: agora toca no segundo personagem seu.");
          } else if (first !== sq) {
            applyTargetedSkill(skill, first, sq);
          }
        } else setMessage("Troca Quântica: escolha personagens seus (menos o rei).");
        return;
      }
    }
    if (b.turn !== 1) return;
    if (selected !== null) {
      const candidates = playerLegal.filter((m) => m.from === selected && m.to === sq);
      if (candidates.length > 1) {
        setPromoMoves(candidates);
        return;
      }
      const only = candidates[0];
      if (only) {
        doPlayerMove(only);
        return;
      }
    }
    if (piece !== 0) {
      setInspect(charOf(b, b.ids[sq] ?? null));
      if (piece < 0) setBattleTab("ficha");
    }
    if (piece > 0) {
      setSelected(selected === sq ? null : sq);
    } else {
      setSelected(null);
    }
  };

  const flee = () => {
    const b = battleRef.current;
    if (!b || b.status !== "playing") return;
    setConfirmFlee(false);
    setBattle(finishBattle(b, "lost", "você fugiu da batalha"));
  };

  // ---------- Peças de UI ----------

  const portraitOf = (c: Character, enemy: boolean) => {
    // A carta do rei usa o retrato pintado do próprio jogador, se houver.
    if (!enemy && c.type === KING && progress.portraitUrl) return progress.portraitUrl;
    if (enemy && c.name.startsWith("Miku")) return mikuQueenImg;
    if (enemy && c.name.includes("Rainha Carmesim")) return rainhaImg;
    if (
      enemy &&
      (c.name.includes("Sentinela") || c.name.includes("Guardião") || c.name.includes("Vigia"))
    )
      return guardiaoImg;
    return PORTRAIT[c.type] ?? retratoPeao;
  };

  /**
   * Cada personagem é uma carta na mesa da cabana: banner com o nome,
   * retrato emoldurado, o PODER dele em destaque (é isso que monta a
   * equipe) e o custo de campo no rodapé. `compact` é a versão deitada
   * pra ficha da batalha e pro recrutamento.
   */
  const characterCard = (
    c: Character,
    opts: { enemy?: boolean; action?: ReactNode; dimmed?: boolean; compact?: boolean } = {},
  ) => {
    const trait = traitById(c.trait);
    const xpNow = c.xp - charXpForLevel(c.level);
    const xpNext = charXpForLevel(c.level + 1) - charXpForLevel(c.level);
    const [parch1, parch2] = PARCHMENT[c.rarity];
    const parchVars = {
      "--parch-1": parch1,
      "--parch-2": parch2,
      opacity: opts.dimmed ? 0.55 : 1,
    } as CSSProperties;
    const powerBlock = (
      <div className="flex items-start gap-1.5 px-0.5">
        <span
          aria-hidden="true"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px]"
          style={{
            background: "rgba(58,38,18,0.88)",
            border: "1px solid rgba(255,244,214,0.5)",
          }}
        >
          {trait.icon}
        </span>
        <p className="text-[11px] leading-tight" style={{ color: INK_TEXT }}>
          <strong className="font-fantasy tracking-wide uppercase">
            Poder · {trait.name}.{" "}
          </strong>
          {trait.description}
        </p>
      </div>
    );
    const footer = (
      <div className="flex items-center justify-between gap-1.5">
        <span
          className="rounded-sm px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap"
          style={{ background: "rgba(58,38,18,0.88)", color: "#f3e3bb" }}
          title="Custo de campo"
        >
          {GLYPH[c.type]} custo {FIELD_COST[c.type] ?? 0}
        </span>
        <span
          className="rounded-sm px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap"
          style={{ background: "rgba(20,12,4,0.85)", color: RARITY_COLOR[c.rarity] }}
        >
          {RARITY_LABEL[c.rarity]}
        </span>
      </div>
    );
    const xpBar = (
      <div
        className="h-1.5 overflow-hidden rounded-full"
        style={{ background: "rgba(58,38,18,0.4)" }}
        aria-hidden="true"
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${Math.min(100, (xpNow / Math.max(1, xpNext)) * 100)}%`,
            background: "#7a4a12",
          }}
        />
      </div>
    );
    if (opts.compact) {
      return (
        <div
          className="parchment flex gap-2.5 rounded-md border-2 p-2"
          style={{ ...parchVars, borderColor: "#3a2612" }}
        >
          <img
            src={portraitOf(c, opts.enemy ?? false)}
            alt={`Retrato de ${c.name}`}
            className="h-[84px] w-16 shrink-0 rounded-sm object-cover object-top"
            style={{
              border: `2px solid ${RARITY_COLOR[c.rarity]}`,
              filter: opts.enemy ? "sepia(0.45) hue-rotate(-18deg) brightness(0.9)" : undefined,
            }}
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p
              className="font-fantasy truncate text-[15px] leading-tight font-bold tracking-wide uppercase"
              style={{ color: INK_TEXT }}
            >
              {c.name}
            </p>
            <p className="truncate text-xs leading-tight" style={{ color: INK_DIM }}>
              {c.title} · {CLASS_NAME[c.type]} Nv. {c.level}
            </p>
            {powerBlock}
            {footer}
            {opts.action}
          </div>
        </div>
      );
    }
    return (
      <div
        className="parchment flex h-full flex-col overflow-hidden rounded-md border-2"
        style={{ ...parchVars, borderColor: "#3a2612" }}
      >
        <div
          className="flex items-center justify-between gap-1 border-b-2 px-2 py-1"
          style={{
            borderColor: "rgba(58,38,18,0.55)",
            background: "rgba(58,38,18,0.16)",
          }}
        >
          <p
            className="font-fantasy min-w-0 truncate text-[13px] leading-tight font-bold tracking-wide uppercase sm:text-[15px]"
            style={{ color: INK_TEXT }}
          >
            {c.name}
          </p>
          <span
            aria-hidden="true"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm"
            style={{ background: "rgba(58,38,18,0.88)", color: "#f3e3bb" }}
          >
            {GLYPH[c.type]}
          </span>
        </div>
        <div className="px-2 pt-2">
          <img
            src={portraitOf(c, opts.enemy ?? false)}
            alt={`Retrato de ${c.name}`}
            className="aspect-[4/5] w-full rounded-sm object-cover object-top sm:aspect-[5/6]"
            style={{
              border: `2px solid ${RARITY_COLOR[c.rarity]}`,
              filter: opts.enemy ? "sepia(0.45) hue-rotate(-18deg) brightness(0.9)" : undefined,
            }}
          />
        </div>
        <p
          className="px-2 pt-1.5 text-center text-xs leading-tight"
          style={{ color: INK_DIM }}
        >
          {c.title} · {CLASS_NAME[c.type]} Nv. {c.level}
        </p>
        <div className="px-2 pt-1.5">{powerBlock}</div>
        <div className="mt-auto flex flex-col gap-1.5 px-2 pt-2 pb-2">
          {xpBar}
          {footer}
          {opts.action}
        </div>
      </div>
    );
  };

  const dialogueImg = (line: { who: string; name?: string }, node: MapNode) => {
    if (line.who === "miku") return mikuQueenImg;
    if (line.who === "zack") return retratoRei;
    if (line.who === "boss" && node.chapterId)
      return BOSS_IMG[chapterById(node.chapterId).bossImage];
    if (line.name?.includes("Eco da Miku")) return mikuQueenImg;
    if (line.name?.includes("Mercador")) return mercadorImg;
    if (line.name?.includes("Dama")) return retratoDama;
    if (line.name?.includes("Rei")) return retratoRei;
    if (line.who === "npc") return retratoPeao;
    return arenaImg;
  };

  const panelClearedMemory = (nodeId: string) =>
    progressRef.current.map.cleared.includes(nodeId);
  const panelNode = panelNodeId ? nodeById(panelNodeId) : currentNode;
  const panelIsCurrent = panelNode.id === currentNode.id && !travelTo;
  const panelCleared = progress.map.cleared.includes(panelNode.id);
  const panelClaimed = progress.map.claimed.includes(`event:${panelNode.id}`) ||
    progress.map.claimed.includes(`node:${panelNode.id}`);

  const nodeAction = (node: MapNode) => {
    if (node.kind === "boss" && node.chapterId) {
      const chapter = chapterById(node.chapterId);
      if (!progress.map.cleared.includes(node.id)) {
        setStory({ chapter, phase: "intro", line: 0, nodeId: node.id });
        setView("story");
        return;
      }
    }
    openDeploy(node);
  };

  const renderNodePanel = () => {
    const node = panelNode;
    const enemies = node.enemy ? enemyCharacters(node) : [];
    const enemyQueens = enemies.filter((c) => c.type === QUEEN).length;
    return (
      <section
        ref={panelRef}
        className="scroll-mt-3 border-t pt-3"
        style={{ borderColor: LINE }}
        aria-label={node.title}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wide uppercase" style={{ color: GOLD }}>
              {NODE_ICON[node.kind]} {node.place}
              {panelCleared ? " · concluído ✓" : ""}
            </p>
            <h3 className="font-fantasy text-xl font-bold" style={{ color: BONE }}>
              {node.title}
            </h3>
          </div>
          {node.kind === "boss" && node.chapterId && (
            <img
              src={BOSS_IMG[chapterById(node.chapterId).bossImage]}
              alt={chapterById(node.chapterId).bossName}
              className="h-16 w-14 shrink-0 rounded-lg object-cover object-top"
              style={{ border: `2px solid ${BLOOD}` }}
            />
          )}
        </div>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: DIM }}>
          {node.description}
        </p>
        {(() => {
          const lossesHere = progress.saga.nodeLosses[node.id] ?? 0;
          if (lossesHere === 0) return null;
          return (
            <p className="mt-1 text-sm italic" style={{ color: "#e8d5ae" }}>
              {panelCleared
                ? `Você sangrou aqui ${lossesHere} ${lossesHere === 1 ? "vez" : "vezes"} antes de vencer. O lugar lembra — e respeita.`
                : `Você já caiu aqui ${lossesHere} ${lossesHere === 1 ? "vez" : "vezes"}. A crônica espera a revanche.`}
            </p>
          );
        })()}

        {nodeDialogue(node.id).length > 0 && (
          <div className="node-conversation">
            <p>{named(nodeDialogue(node.id)[0]?.text ?? "", playerName)}</p>
            <button type="button" onClick={() => setBook("arrival")}>
              Ouvir a conversa ▸
            </button>
            {panelIsCurrent && districts[node.id] && (
              <button type="button" onClick={() => setBook("district")}>
                Explorar {districts[node.id]?.title}
              </button>
            )}
          </div>
        )}

        {enemies.length > 0 && (
          <div className="mt-3">
            <p className="text-sm font-semibold" style={{ color: BONE }}>
              Exército inimigo: {enemies.length} personagens · custo {enemyBudget(node)} ·{" "}
              {enemyQueens} dama(s) em campo
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {enemies.map((c) => (
                <span
                  key={c.id}
                  className="rounded-full border px-2 py-0.5 text-xs"
                  style={{ borderColor: LINE, color: BONE }}
                  title={`${c.name} — ${CLASS_NAME[c.type]} Nv. ${c.level} · Poder: ${traitById(c.trait).name}`}
                >
                  {GLYPH[c.type]} {c.name} · Nv. {c.level} · {traitById(c.trait).icon}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs" style={{ color: DIM }}>
              Recompensa{panelCleared ? " de revanche (40%)" : ""}: {node.rewardXp} XP ·{" "}
              {node.rewardCoins} moedas
              {node.recruitReward && !panelCleared ? " · recruta um personagem ao vencer" : ""}
              {(node.bossReviveEvery ?? 0) > 0
                ? ` · dádiva do guardião: ergue um peão eco a cada ${node.bossReviveEvery} lances`
                : ""}
            </p>
          </div>
        )}

        <div className="mt-3 flex flex-col gap-2">
          {enemies.length > 0 && (
            <p className="text-sm" style={{ color: DIM }}>
              Perigo:{" "}
              <span aria-label={`${Math.max(1, Math.min(5, Math.round(enemyBudget(node) / Math.max(4, budget))))} de 5`}>
                {"☠".repeat(
                  Math.max(
                    1,
                    Math.min(5, Math.round(enemyBudget(node) / Math.max(4, budget))),
                  ),
                )}
              </span>{" "}
              · exército inimigo custo {enemyBudget(node)} contra seu orçamento de{" "}
              {budget}
              {enemyBudget(node) > budget + 6
                ? " — eles são bem maiores; desvio, loja ou recruta antes pode ajudar."
                : enemyBudget(node) > budget
                  ? " — um pouco maiores que você; as dádivas fazem a diferença."
                  : " — seu exército aguenta esse tamanho."}
            </p>
          )}
          <div>
            <p className="text-xs font-semibold tracking-wide uppercase" style={{ color: GOLD }}>
              Estradas ligadas a este lugar
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {node.neighbors.map((id) => {
                const nb = nodeById(id);
                const nbCleared = progress.map.cleared.includes(id);
                const nbUnlocked = nodeUnlocked(nb);
                const nbReachable =
                  currentNode.neighbors.includes(id) && nbUnlocked && !travelTo;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onNodeClick(nb)}
                    aria-label={`${nb.title}${id === currentNode.id ? ", você está aqui" : nbReachable ? ", viajar até aqui" : nbUnlocked ? ", ver no mapa" : ", bloqueado"}`}
                    className="rounded-full border px-2.5 py-1 text-xs font-semibold"
                    style={{
                      borderColor: nbReachable ? GOLD : LINE,
                      background: id === currentNode.id ? "#33240f" : PANEL2,
                      color: nbUnlocked ? BONE : DIM,
                      opacity: nbUnlocked ? 1 : 0.6,
                    }}
                  >
                    {nbCleared ? "✓" : nbUnlocked ? NODE_ICON[nb.kind] : "🔒"}{" "}
                    {nb.title}
                    {id === currentNode.id ? " · você está aqui" : ""}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {!panelIsCurrent && (
          <p className="mt-3 text-sm" style={{ color: GOLD }}>
            {travelTo === node.id
              ? "Viajando até lá…"
              : "Você não está aqui. Clique num nó vizinho no mapa pra viajar pelas estradas."}
          </p>
        )}

        {panelIsCurrent && (
          <div className="mt-3 flex flex-wrap gap-2">
            {(node.kind === "batalha" || node.kind === "elite" || node.kind === "boss") && (
              <>
                <button
                  type="button"
                  onClick={() => nodeAction(node)}
                  className="font-fantasy rounded-xl px-5 py-2.5 font-bold text-white"
                  style={{ background: `linear-gradient(135deg, ${BLOOD}, #7f1d1d)` }}
                >
                  ⚔ {panelCleared ? "Lutar de novo" : "Formar exército e lutar"}
                </button>
                {battle && battle.nodeId === node.id && battle.status === "playing" && (
                  <button
                    type="button"
                    onClick={() => setView("battle")}
                    className="font-fantasy rounded-xl border px-4 py-2.5 font-bold"
                    style={{ borderColor: GOLD, color: GOLD }}
                  >
                    Continuar batalha em andamento
                  </button>
                )}
              </>
            )}
            {node.kind === "loja" && (
              <button
                type="button"
                onClick={() => setView("shop")}
                className="font-fantasy rounded-xl px-5 py-2.5 font-bold"
                style={{ background: GOLD, color: "#1a1206" }}
              >
                🪙 Entrar na loja
              </button>
            )}
            {node.kind === "tesouro" &&
              (panelClaimed ? (
                <p className="text-sm" style={{ color: DIM }}>Baú já aberto. Só restam correntes enferrujadas.</p>
              ) : (
                <button
                  type="button"
                  onClick={() => onTreasure(node)}
                  className="font-fantasy rounded-xl px-5 py-2.5 font-bold"
                  style={{ background: GOLD, color: "#1a1206" }}
                >
                  💎 Abrir o baú
                </button>
              ))}
            {node.kind === "evento" &&
              (panelClaimed ? (
                <p className="text-sm" style={{ color: DIM }}>Este encontro já ficou pra trás na viagem.</p>
              ) : node.eventKind === "altar" ? (
                <>
                  <button type="button" onClick={() => onEventAction(node, "altar-xp")} className="rounded-xl border px-4 py-2.5 font-semibold" style={{ borderColor: LINE, color: BONE }}>
                    Oferenda de sangue: +120 XP
                  </button>
                  <button type="button" onClick={() => onEventAction(node, "altar-moedas")} className="rounded-xl border px-4 py-2.5 font-semibold" style={{ borderColor: LINE, color: BONE }}>
                    Saquear o altar: +150 moedas
                  </button>
                  <button type="button" onClick={() => onEventAction(node, "recruta")} className="rounded-xl border px-4 py-2.5 font-semibold" style={{ borderColor: GOLD, color: GOLD }}>
                    Libertar o acólito: recrutar
                  </button>
                </>
              ) : node.eventKind === "eco" ? (
                <>
                  <button type="button" onClick={() => onEventAction(node, "eco-recruta")} className="rounded-xl border px-4 py-2.5 font-semibold" style={{ borderColor: GOLD, color: GOLD }}>
                    Aceitar o reforço dela: recrutar
                  </button>
                  <button type="button" onClick={() => onEventAction(node, "eco-moedas")} className="rounded-xl border px-4 py-2.5 font-semibold" style={{ borderColor: LINE, color: BONE }}>
                    Pegar o espólio: +200 moedas
                  </button>
                  <button type="button" onClick={() => onEventAction(node, "eco-treino")} className="rounded-xl border px-4 py-2.5 font-semibold" style={{ borderColor: LINE, color: BONE }}>
                    Treinar com o eco: +25 XP pra todos
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onEventAction(node, "recruta")}
                  className="font-fantasy rounded-xl px-5 py-2.5 font-bold text-white"
                  style={{ background: `linear-gradient(135deg, #14532d, ${BLOOD})` }}
                >
                  ✦ {node.eventKind === "prisioneiro" ? "Libertar o prisioneiro" : "Ajudar o viajante"}
                </button>
              ))}
            {node.kind === "descanso" &&
              (panelClaimed ? (
                <p className="text-sm" style={{ color: DIM }}>A fogueira já cumpriu seu papel. A estrada chama.</p>
              ) : (
                <div className="w-full">
                  <p className="mb-2 text-sm font-semibold" style={{ color: BONE }}>
                    Treinar um companheiro (+50 XP) ou descansar em grupo (+15 XP pra todos):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {progress.army.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onRest(node, c.id)}
                        className="flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 text-xs font-semibold"
                        style={{ borderColor: LINE, background: PANEL2, color: BONE }}
                      >
                        <img src={portraitOf(c, false)} alt="" className="h-6 w-6 rounded-full object-cover" style={{ objectPosition: PORTRAIT_FOCUS[c.type] ?? "50% 15%" }} />
                        {c.name}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => onRest(node, null)}
                      className="rounded-full border px-3 py-1 text-xs font-semibold"
                      style={{ borderColor: GOLD, color: GOLD }}
                    >
                      Grupo inteiro
                    </button>
                  </div>
                  <p className="mt-2.5 mb-1.5 text-sm" style={{ color: DIM }}>
                    Ou a <strong style={{ color: "#fda4af" }}>forja da fogueira</strong>:
                    70% de +90 XP, 30% de só +10. O fogo decide.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {progress.army.map((c) => (
                      <button
                        key={`forge-${c.id}`}
                        type="button"
                        onClick={() => onRestForge(node, c.id)}
                        aria-label={`Forjar ${c.name} na fogueira, risco calculado`}
                        className="rounded-full border px-2.5 py-1 text-xs font-semibold"
                        style={{ borderColor: BLOOD, color: "#fda4af" }}
                      >
                        🔥 {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            {node.kind === "inicio" && (
              <button
                type="button"
                onClick={() => setView("army")}
                className="font-fantasy rounded-xl border px-4 py-2.5 font-bold"
                style={{ borderColor: GOLD, color: GOLD }}
              >
                Ver meu exército
              </button>
            )}
          </div>
        )}
      </section>
    );
  };

  /**
   * Barra fixa no rodapé do mapa: a ação principal do lugar onde o Zack
   * está (lutar, entrar na loja, abrir o baú) fica sempre ao alcance do
   * polegar, sem precisar rolar até o painel do nó.
   */
  const renderStickyNodeAction = () => {
    const node = panelNode;
    const scrollToPanel = () =>
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    let cta: ReactNode = null;
    if (travelTo) {
      cta = (
        <span className="shrink-0 text-sm font-bold" style={{ color: GOLD }}>
          Viajando…
        </span>
      );
    } else if (!panelIsCurrent) {
      cta = (
        <button
          type="button"
          onClick={scrollToPanel}
          className="font-fantasy shrink-0 rounded-xl border px-4 py-2.5 font-bold"
          style={{ borderColor: GOLD, color: GOLD }}
        >
          Ver o lugar ▾
        </button>
      );
    } else if (node.kind === "batalha" || node.kind === "elite" || node.kind === "boss") {
      const inProgress =
        battle && battle.nodeId === node.id && battle.status === "playing";
      cta = (
        <button
          type="button"
          onClick={() => (inProgress ? setView("battle") : nodeAction(node))}
          className="font-fantasy shrink-0 rounded-xl px-4 py-2.5 font-bold text-white"
          style={{ background: `linear-gradient(135deg, ${BLOOD}, #7f1d1d)` }}
        >
          ⚔ {inProgress ? "Continuar batalha" : panelCleared ? "Lutar de novo" : "Lutar"}
        </button>
      );
    } else if (districts[node.id]) {
      cta = (
        <button type="button" className="gilded shrink-0" onClick={() => setBook("district")}>
          {node.id === "cidade" ? "Entrar na cidade" : "Explorar"}
        </button>
      );
    } else if (node.kind === "loja") {
      cta = (
        <button
          type="button"
          onClick={() => setView("shop")}
          className="font-fantasy shrink-0 rounded-xl px-4 py-2.5 font-bold"
          style={{ background: GOLD, color: "#1a1206" }}
        >
          🪙 Entrar na loja
        </button>
      );
    } else if (node.kind === "tesouro" && !panelClaimed) {
      cta = (
        <button
          type="button"
          onClick={() => onTreasure(node)}
          className="font-fantasy shrink-0 rounded-xl px-4 py-2.5 font-bold"
          style={{ background: GOLD, color: "#1a1206" }}
        >
          💎 Abrir o baú
        </button>
      );
    } else if (node.kind === "inicio") {
      cta = (
        <button
          type="button"
          onClick={() => setView("army")}
          className="font-fantasy shrink-0 rounded-xl border px-4 py-2.5 font-bold"
          style={{ borderColor: GOLD, color: GOLD }}
        >
          Ver exército
        </button>
      );
    } else {
      cta = (
        <button
          type="button"
          onClick={scrollToPanel}
          className="font-fantasy shrink-0 rounded-xl border px-4 py-2.5 font-bold"
          style={{ borderColor: GOLD, color: GOLD }}
        >
          {panelClaimed ? "Ver o lugar ▾" : "Ver opções ▾"}
        </button>
      );
    }
    return (
      <div
        className="sticky bottom-2 z-20 flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2 shadow-2xl"
        style={{ background: PANEL2, borderColor: GOLD }}
        aria-label={`Ação em ${node.title}`}
      >
        <div className="min-w-0">
          <p className="font-fantasy truncate font-bold" style={{ color: BONE }}>
            {NODE_ICON[node.kind]} {node.title}
            {panelCleared ? " ✓" : ""}
          </p>
          <p className="truncate text-xs" style={{ color: DIM }}>
            {travelTo
              ? "Pela estrada, à luz de velas…"
              : panelIsCurrent
                ? "Você está aqui"
                : `Você está em ${currentNode.title} — viaje pelos nós vizinhos`}
          </p>
        </div>
        {cta}
      </div>
    );
  };

  const renderMap = () => {
    const nextChapter = CHAPTERS.find(
      (c) => !progress.completed.includes(c.id),
    );
    const nextBossNode = nextChapter
      ? NODES.find((n) => n.chapterId === nextChapter.id)
      : undefined;
    const clearedCount = NODES.filter((n) =>
      progress.map.cleared.includes(n.id),
    ).length;
    const greeting = narratorGreeting(sagaViewOf(progress), progress.saga, {
      daysAway,
      lastNodeTitle: progress.saga.lastNodeId
        ? nodeById(progress.saga.lastNodeId).title
        : "",
      currentNodeTitle: currentNode.title,
    });
    return (
      <div className="flex flex-col gap-2 pb-16">
        <p className="px-0.5 text-sm leading-relaxed italic" style={{ color: "#e8d5ae" }}>
          {named(greeting, playerName)}{" "}
          <span className="not-italic" style={{ color: DIM }}>— A Crônica</span>
        </p>
        <div className="flex items-baseline justify-between gap-3 px-0.5">
          <p className="min-w-0 truncate text-sm" style={{ color: DIM }}>
            <span className="font-fantasy font-bold" style={{ color: BONE }}>
              {nextChapter && nextBossNode
                ? `Objetivo: ${nextChapter.bossName} · ${nextBossNode.title}`
                : `Reino conquistado, ${playerName}`}
            </span>{" "}
            · cap. {Math.min(6, progress.completed.length + 1)}/6
            {progress.relics.length > 0
              ? ` · ${progress.relics.map((id) => relicById(id)?.icon ?? "").join(" ")}`
              : ""}
          </p>
          <p className="shrink-0 text-xs font-bold" style={{ color: DIM }}>
            {clearedCount}/{NODES.length} lugares
          </p>
        </div>
        {progress.completed.includes("cap6") && (
          <div className="flex items-center gap-1.5 px-0.5 text-xs" role="group" aria-label="Vela Negra, dificuldade extra">
            <span style={{ color: DIM }}>🕯 Vela Negra:</span>
            {[0, 1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={progress.ascension === n}
                onClick={() =>
                  updateProgress({ ...progressRef.current, ascension: n })
                }
                className="rounded-full border px-2 py-0.5 font-bold"
                style={{
                  borderColor: progress.ascension === n ? BLOOD : LINE,
                  background: progress.ascension === n ? "#2a0a12" : "transparent",
                  color: progress.ascension === n ? "#fda4af" : DIM,
                }}
              >
                {n}
              </button>
            ))}
            <span style={{ color: DIM }}>
              {progress.ascension > 0
                ? `inimigo afiado · recompensas +${progress.ascension * 25}%`
                : "ascensão pós-Miku"}
            </span>
          </div>
        )}
        <CampaignMap
          scrollRef={mapScrollRef}
          current={currentNode}
          travelTo={travelTo}
          cleared={progress.map.cleared}
          unlocked={nodeUnlocked}
          visit={onNodeClick}
          center={() => scrollMapTo(travelTo ? nodeById(travelTo) : currentNode)}
        />
        {renderStickyNodeAction()}
        {renderNodePanel()}
        {book && (
          <Storybook
            node={panelNode}
            mode={book}
            flags={progress.map.claimed}
            portrait={dialogueImg}
            close={() => setBook(null)}
            onShop={() => {
              setBook(null);
              setView("shop");
            }}
            checkMod={(skill) =>
              checkModifier(skill, sagaViewOf(progress), progress.saga)
            }
            inspiration={progress.saga.inspiration}
            playerName={playerName}
            onChoice={onDialogueChoice}
            remember={(keys) => {
              const p = progressRef.current;
              const claimed = [...new Set([...p.map.claimed, ...keys])];
              if (claimed.length !== p.map.claimed.length) {
                updateProgress({ ...p, map: { ...p.map, claimed } });
              }
            }}
          />
        )}
      </div>
    );
  };

  const renderSetsAndSkills = () => (
    <>
      <section aria-label="Trajes do Rei">
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>Trajes do Rei</h3>
        <div className="mt-2 flex flex-col gap-2">
          {SETS.map((set) => {
            const owned = progress.ownedSets.includes(set.id);
            const equipped = progress.equippedSet === set.id;
            return (
              <div
                key={set.id}
                className="flex items-center gap-3 rounded-xl border p-3"
                style={{ borderColor: equipped ? GOLD : LINE, background: PANEL2 }}
              >
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-2xl text-white"
                  style={{ background: set.gradient }}
                >
                  {set.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-fantasy font-bold" style={{ color: BONE }}>{set.name}</p>
                  <p className="text-xs leading-snug" style={{ color: DIM }}>{set.description}</p>
                  <p className="text-xs" style={{ color: DIM }}>
                    {set.pieces.join(" · ")} · mana +{set.manaMaxBonus} (inicial +{set.startManaBonus})
                    {set.skillDiscount > 0 ? ` · skills -${set.skillDiscount} mana` : ""}
                    {set.xpBonusPct > 0 ? ` · +${set.xpBonusPct}% XP` : ""}
                  </p>
                </div>
                {equipped ? (
                  <span className="shrink-0 text-sm font-bold" style={{ color: GOLD }}>Equipado</span>
                ) : owned ? (
                  <button
                    type="button"
                    onClick={() => updateProgress({ ...progressRef.current, equippedSet: set.id })}
                    className="shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold"
                    style={{ borderColor: GOLD, color: GOLD }}
                  >
                    Equipar
                  </button>
                ) : set.price > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      const p = progressRef.current;
                      if (p.coins < set.price) {
                        setMessage(`Moedas insuficientes: ${set.name} custa ${set.price}, você tem ${p.coins}.`);
                        return;
                      }
                      updateProgress({
                        ...p,
                        coins: p.coins - set.price,
                        ownedSets: [...p.ownedSets, set.id],
                        equippedSet: set.id,
                      });
                      setMessage(`${set.name} comprado e equipado!`);
                    }}
                    className="shrink-0 rounded-lg px-3 py-2 text-sm font-bold"
                    style={{ background: GOLD, color: "#1a1206" }}
                  >
                    Comprar · {set.price} 🪙
                  </button>
                ) : (
                  <span className="shrink-0 text-xs" style={{ color: DIM }}>Vença a Miku</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Poderes">
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
          Poderes <span className="text-sm" style={{ color: DIM }}>
            ({progress.equippedSkills.length}/{skillSlots(level)} equipadas)
          </span>
        </h3>
        <div className="mt-2 flex flex-col gap-2">
          {SKILLS.map((skill) => {
            const unlocked = progress.unlockedSkills.includes(skill.id);
            const equipped = progress.equippedSkills.includes(skill.id);
            return (
              <div
                key={skill.id}
                className="flex items-center gap-3 rounded-xl border p-3"
                style={{ borderColor: equipped ? GOLD : LINE, background: PANEL2, opacity: unlocked ? 1 : 0.55 }}
              >
                <span aria-hidden="true" className="text-2xl">{skill.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-fantasy font-bold" style={{ color: BONE }}>
                    {skill.name}{" "}
                    <span className="text-xs font-semibold" style={{ color: DIM }}>
                      {skillCost(skill)} mana · recarga {skill.cooldown}
                    </span>
                  </p>
                  <p className="text-xs leading-snug" style={{ color: DIM }}>
                    {unlocked ? skill.description : `🔒 ${skill.unlockText}`}
                  </p>
                </div>
                {unlocked && (
                  <button
                    type="button"
                    aria-pressed={equipped}
                    onClick={() => {
                      const p = progressRef.current;
                      if (equipped) {
                        updateProgress({
                          ...p,
                          equippedSkills: p.equippedSkills.filter((id) => id !== skill.id),
                        });
                      } else if (p.equippedSkills.length >= skillSlots(levelFromXp(p.xp))) {
                        setMessage(`Só podes equipar ${skillSlots(levelFromXp(p.xp))} poderes. Desequipa um primeiro.`);
                      } else {
                        updateProgress({ ...p, equippedSkills: [...p.equippedSkills, skill.id] });
                      }
                    }}
                    className="shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold"
                    style={{ borderColor: equipped ? BLOOD : GOLD, color: equipped ? "#fda4af" : GOLD }}
                  >
                    {equipped ? "Desequipar" : "Equipar"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );

  const renderArmy = () => (
    <div className="flex flex-col gap-3">
      <section aria-label="Seu exército">
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
          Seu exército · {progress.army.length} personagens
        </h3>
        <p className="mt-0.5 text-sm" style={{ color: DIM }}>
          Em campo: <strong style={{ color: BONE }}>{slots} personagens</strong> · custo até{" "}
          <strong style={{ color: BONE }}>{budget}</strong> · máx.{" "}
          <strong style={{ color: GOLD }}>2 damas</strong> (você tem {ownQueens})
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por poder">
          <button
            type="button"
            aria-pressed={armyFilter === null}
            onClick={() => setArmyFilter(null)}
            className="rounded-full border px-2.5 py-1 text-xs font-bold"
            style={{
              borderColor: armyFilter === null ? GOLD : LINE,
              background: armyFilter === null ? "#33240f" : PANEL,
              color: armyFilter === null ? GOLD : DIM,
            }}
          >
            Todos ({progress.army.length})
          </button>
          {TRAIT_IDS.filter((id) => progress.army.some((c) => c.trait === id)).map((id) => {
            const trait = traitById(id);
            const n = progress.army.filter((c) => c.trait === id).length;
            const active = armyFilter === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setArmyFilter(active ? null : id)}
                className="rounded-full border px-2.5 py-1 text-xs font-bold"
                style={{
                  borderColor: active ? GOLD : LINE,
                  background: active ? "#33240f" : PANEL,
                  color: active ? GOLD : DIM,
                }}
              >
                {trait.icon} {trait.name} ({n})
              </button>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {[...progress.army]
            .filter((c) => !armyFilter || c.trait === armyFilter)
            .sort((a, b) => priority(a.type) - priority(b.type) || b.level - a.level)
            .map((c) => (
              <div key={c.id} className="h-full">{characterCard(c)}</div>
            ))}
        </div>
      </section>
      <section aria-label="Missões da Rainha Sombria">
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
          Missões da Rainha Sombria{" "}
          <span className="text-sm" style={{ color: DIM }}>
            ({progress.missions.length}/{MISSIONS.length} resgatadas)
          </span>
        </h3>
        <div className="mt-2 flex flex-col">
          {MISSIONS.map((m) => {
            const prog = missionProgress(m, progress);
            const claimed = progress.missions.includes(m.id);
            const rewardText = [
              m.rewardCoins ? `${m.rewardCoins} 🪙` : "",
              m.rewardXp ? `${m.rewardXp} XP` : "",
              m.rewardItem ? `${itemById(m.rewardItem)?.icon ?? ""} ${itemById(m.rewardItem)?.name ?? ""}` : "",
            ].filter(Boolean).join(" · ");
            return (
              <div
                key={m.id}
                className="flex items-center gap-2.5 border-b py-2 last:border-b-0"
                style={{ borderColor: LINE, opacity: claimed ? 0.5 : 1 }}
              >
                <span aria-hidden="true" className="w-5 shrink-0 text-center">
                  {claimed ? "✓" : prog.done ? "✦" : "·"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-tight" style={{ color: BONE }}>
                    <strong className="font-fantasy tracking-wide uppercase">{m.title}</strong>{" "}
                    <span style={{ color: DIM }}>— {m.description}</span>
                  </p>
                  <p className="text-xs" style={{ color: DIM }}>
                    {prog.label} · recompensa: {rewardText}
                  </p>
                </div>
                {claimed ? (
                  <span className="shrink-0 text-xs font-bold" style={{ color: DIM }}>Resgatada</span>
                ) : prog.done ? (
                  <button
                    type="button"
                    onClick={() => claimMission(m)}
                    className="font-fantasy shrink-0 rounded-lg px-3 py-1.5 text-sm font-bold"
                    style={{ background: GOLD, color: "#1a1206" }}
                  >
                    Resgatar
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
      <section aria-label="Relíquias e mochila">
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
          Relíquias{" "}
          <span className="text-sm" style={{ color: DIM }}>
            ({progress.relics.length}/{RELICS.length} — vença elites e bosses pra draftar)
          </span>
        </h3>
        {progress.relics.length === 0 ? (
          <p className="mt-1 text-sm" style={{ color: DIM }}>
            Nenhuma ainda. A primeira elite ou boss vencido oferece escolher 1 de 3.
          </p>
        ) : (
          <div className="mt-1.5 flex flex-col gap-1">
            {progress.relics.map((id) => {
              const relic = relicById(id);
              if (!relic) return null;
              return (
                <p key={id} className="text-sm" style={{ color: BONE }}>
                  {relic.icon}{" "}
                  <strong className="font-fantasy tracking-wide uppercase">{relic.name}</strong>{" "}
                  <span style={{ color: DIM }}>— {relic.description}</span>
                </p>
              );
            })}
          </div>
        )}
        <h3 className="font-fantasy mt-3 text-lg font-bold" style={{ color: BONE }}>
          Mochila
        </h3>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {ITEMS.map((item) => {
            const count = progress.items[item.id] ?? 0;
            return (
              <span
                key={item.id}
                className="rounded-full border px-2.5 py-1 text-xs font-semibold"
                style={{
                  borderColor: count > 0 ? GOLD : LINE,
                  color: count > 0 ? BONE : DIM,
                  opacity: count > 0 ? 1 : 0.55,
                }}
                title={item.description}
              >
                {item.icon} {item.name} ×{count}
              </span>
            );
          })}
        </div>
        <p className="mt-1 text-xs" style={{ color: DIM }}>
          Itens usam na batalha sem gastar o lance. O Mercador Estranho vende mais.
        </p>
      </section>
      <section aria-label="Ritual de Fusão">
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
          🕯 Ritual de Fusão
        </h3>
        <p className="mt-0.5 text-sm" style={{ color: DIM }}>
          Sacrifica um companheiro: outro herda o <strong style={{ color: GOLD }}>poder</strong> dele
          e metade da experiência. Irreversível — sacrifícios devem ser feitos.
        </p>
        {fusion.donorId === null ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {progress.army
              .filter((c) => c.type !== KING)
              .map((c) => (
                <button
                  key={`donor-${c.id}`}
                  type="button"
                  onClick={() => setFusion({ donorId: c.id })}
                  className="rounded-full border px-2.5 py-1 text-xs font-semibold"
                  style={{ borderColor: LINE, color: BONE }}
                >
                  {GLYPH[c.type]} {c.name} · {traitById(c.trait).icon} {traitById(c.trait).name}
                </button>
              ))}
          </div>
        ) : (
          <div className="mt-2">
            <p className="text-sm" style={{ color: "#fda4af" }}>
              {progress.army.find((c) => c.id === fusion.donorId)?.name} será sacrificado.
              Quem herda o poder {traitById(progress.army.find((c) => c.id === fusion.donorId)?.trait ?? "furia").icon}?
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {progress.army
                .filter((c) => c.type !== KING && c.id !== fusion.donorId)
                .map((c) => (
                  <button
                    key={`heir-${c.id}`}
                    type="button"
                    onClick={() => fusion.donorId && fuseCharacters(fusion.donorId, c.id)}
                    className="rounded-full border px-2.5 py-1 text-xs font-bold"
                    style={{ borderColor: BLOOD, color: "#fda4af" }}
                  >
                    🕯 {c.name} herda
                  </button>
                ))}
              <button
                type="button"
                onClick={() => setFusion({ donorId: null })}
                className="rounded-full border px-2.5 py-1 text-xs font-semibold"
                style={{ borderColor: LINE, color: DIM }}
              >
                Desistir do ritual
              </button>
            </div>
          </div>
        )}
      </section>
      <section aria-label="Poderes da equipe">
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
          Poderes da equipe
        </h3>
        <div className="mt-2.5 flex flex-col gap-1.5">
          {TRAIT_IDS.map((id) => {
            const trait = traitById(id);
            const holders = progress.army.filter((c) => c.trait === id);
            return (
              <p
                key={id}
                className="flex items-baseline gap-2 text-sm"
                style={{ color: holders.length > 0 ? BONE : DIM, opacity: holders.length > 0 ? 1 : 0.55 }}
              >
                <span aria-hidden="true">{trait.icon}</span>
                <strong className="font-fantasy tracking-wide uppercase">
                  {trait.name} ×{holders.length}
                </strong>
                <span className="min-w-0" style={{ color: DIM }}>
                  {holders.length > 0
                    ? holders.map((c) => c.name).join(", ")
                    : "ninguém ainda — recruta ou compra na loja"}
                </span>
              </p>
            );
          })}
        </div>
      </section>
      {renderSetsAndSkills()}
      <section className="border-t pt-3" style={{ borderColor: LINE }} aria-label="Campanha">
        <p className="text-sm" style={{ color: DIM }}>
          Batalhas: {progress.battles} · Vitórias: {progress.wins}
          {progress.battles > 0
            ? ` (${Math.round((progress.wins / progress.battles) * 100)}%)`
            : ""}{" "}
          · Bosses: {progress.completed.length}/6 · Relíquias: {progress.relics.length} ·
          Missões: {progress.missions.length}/{MISSIONS.length}
          {ascensionActive > 0 ? ` · 🕯 Vela Negra ${ascensionActive}` : ""}
        </p>
        {confirmReset ? (
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                updateProgress({ ...DEFAULT_PROGRESS, playerName: progress.playerName, portraitKey: progress.portraitKey, portraitUrl: progress.portraitUrl, map: { currentNode: "inicio", cleared: ["inicio"], claimed: [] } });
                setBattle(null);
                setConfirmReset(false);
                setPanelNodeId("inicio");
                setView("map");
              }}
              className="rounded-lg px-4 py-2 font-bold text-white"
              style={{ background: BLOOD }}
            >
              Confirmar: apagar exército e recomeçar
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border px-4 py-2 font-semibold"
              style={{ borderColor: LINE, color: BONE }}
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="mt-2 text-sm underline"
            style={{ color: DIM }}
          >
            Recomeçar a campanha do zero
          </button>
        )}
      </section>
    </div>
  );

  // A Crônica: a ficha do jogador, como o reino o conhece.
  const renderCronica = () => {
    const view = sagaViewOf(progress);
    const saga = progress.saga;
    const epithet = epithetFor(view, saga);
    const tendency = tendencyFor(saga);
    const fav = favoriteClass(saga);
    const approvalEntries = Object.entries(saga.approval).sort(
      (a, b) => b[1] - a[1],
    );
    const earned = DEEDS.filter((d) => saga.deeds.includes(d.id));
    const locked = DEEDS.filter((d) => !saga.deeds.includes(d.id));
    const record: Array<[string, string]> = [
      ["Batalhas", String(progress.battles)],
      ["Vitórias", String(progress.wins)],
      ["Derrotas", String(saga.losses)],
      ["Empates", String(saga.draws)],
      ["Sequência atual", saga.winStreak > 0 ? `${saga.winStreak} vitórias` : "—"],
      ["Melhor sequência", saga.bestStreak > 0 ? `${saga.bestStreak} vitórias` : "—"],
      ["Revanches vencidas", String(saga.rematchesWon)],
      ["Fugas", String(saga.flees)],
      ["Visitas à mesa", String(saga.visits)],
      [
        "Testes de perícia",
        `${saga.checksPassed} passados · ${saga.checksFailed} falhos`,
      ],
    ];
    return (
      <div className="flex flex-col gap-4 pb-10">
        <section aria-label="Quem você é neste reino">
          <div className="flex items-start gap-3">
            <img
              src={progress.portraitUrl ?? retratoRei}
              alt={`Retrato de ${playerName}, o Rei Andarilho`}
              className="h-24 w-20 shrink-0 rounded-lg object-cover object-top"
              style={{ border: `2px solid ${GOLD}` }}
            />
            <div className="min-w-0">
              <h3 className="font-fantasy text-2xl font-black" style={{ color: BONE }}>
                {playerName}, {epithet}
              </h3>
              <p className="text-sm" style={{ color: GOLD }}>
                Nível {level} · {tendency.title}
              </p>
              {cronicaName === null ? (
                <button
                  type="button"
                  onClick={() => {
                    setCronicaName(playerName);
                    setNameError("");
                  }}
                  className="mt-1 text-sm underline"
                  style={{ color: DIM }}
                >
                  ✎ Trocar o nome na crônica
                </button>
              ) : (
                <form
                  className="mt-2 flex flex-wrap items-center gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    renamePlayer();
                  }}
                >
                  <label htmlFor="cronica-name" className="sr-only">
                    Teu nome na crônica
                  </label>
                  <input
                    id="cronica-name"
                    {...FIELDS.saveRpg.progress.playerName}
                    value={cronicaName}
                    onChange={(e) => setCronicaName(e.target.value)}
                    autoComplete="off"
                    autoFocus
                    className="font-fantasy min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 font-bold"
                    style={{ borderColor: GOLD, background: "#120b06", color: BONE }}
                  />
                  <button
                    type="submit"
                    className="rounded-lg px-3 py-1.5 font-bold text-white"
                    style={{ background: `linear-gradient(135deg, ${BLOOD}, #7f1d1d)` }}
                  >
                    Gravar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCronicaName(null);
                      setNameError("");
                    }}
                    className="text-sm underline"
                    style={{ color: DIM }}
                  >
                    Cancelar
                  </button>
                  {nameError && (
                    <p role="alert" className="w-full text-sm" style={{ color: "#fda4af" }}>
                      {nameError}
                    </p>
                  )}
                </form>
              )}
              <p className="mt-1 text-sm leading-relaxed" style={{ color: DIM }}>
                {tendency.text}
              </p>
              <p className="mt-2 text-sm" style={{ color: BONE }}>
                <span aria-label={`Inspiração: ${saga.inspiration} de 4`}>
                  {"◆".repeat(saga.inspiration)}
                  <span style={{ color: LINE }}>{"◆".repeat(4 - saga.inspiration)}</span>
                </span>{" "}
                Inspiração{" "}
                <span style={{ color: DIM }}>
                  — gaste para rolar de novo um teste falho; feitos a renovam.
                </span>
              </p>
            </div>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed italic" style={{ color: "#e8d5ae" }}>
            {named(realmSays(view, saga), playerName)}{" "}
            <span className="not-italic" style={{ color: DIM }}>— A Crônica</span>
          </p>
        </section>

        <PortraitPanel
          playerName={playerName}
          portraitUrl={progress.portraitUrl}
          onPortrait={applyPortrait}
          onRemoved={clearPortrait}
        />

        <section aria-label="Registro de batalhas">
          <h4 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
            Registro da estrada
          </h4>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
            {record.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-2 border-b pb-1" style={{ borderColor: LINE }}>
                <dt className="text-xs tracking-wide uppercase" style={{ color: DIM }}>{label}</dt>
                <dd className="font-fantasy font-bold" style={{ color: BONE }}>{value}</dd>
              </div>
            ))}
          </dl>
          {fav && (
            <p className="mt-2 text-sm" style={{ color: DIM }}>
              Peça favorita:{" "}
              <b style={{ color: BONE }}>
                {GLYPH[fav.type]} {CLASS_LABEL[fav.type]}
              </b>{" "}
              · {fav.count} capturas
              {Object.entries(saga.captures)
                .filter(([t, n]) => Number(t) !== fav.type && n > 0)
                .sort((a, b) => b[1] - a[1])
                .map(([t, n]) => ` · ${CLASS_LABEL[Number(t)]} ${n}`)
                .join("")}
            </p>
          )}
          {Object.keys(saga.virtues).length > 0 && (
            <p className="mt-1 text-sm" style={{ color: DIM }}>
              Escolhas:{" "}
              {Object.entries(saga.virtues)
                .filter(([, n]) => n > 0)
                .sort((a, b) => b[1] - a[1])
                .map(([v, n]) => `${VIRTUE_LABEL[v] ?? v} ×${n}`)
                .join(" · ")}
            </p>
          )}
        </section>

        <section aria-label="Aprovação de quem viaja com você">
          <h4 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
            Quem aprova o rei
          </h4>
          <div className="mt-2 flex flex-col gap-2">
            {approvalEntries.map(([who, value]) => (
              <div key={who}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-fantasy font-bold" style={{ color: BONE }}>
                    {APPROVAL_NAMES[who] ?? who}
                  </span>
                  <span style={{ color: value >= 5 ? GLOW : value <= -5 ? "#fda4af" : DIM }}>
                    {approvalLabel(value)} · {value > 0 ? `+${value}` : value}
                  </span>
                </div>
                <div
                  className="mt-0.5 h-1.5 overflow-hidden rounded-full"
                  style={{ background: LINE }}
                  role="img"
                  aria-label={`${APPROVAL_NAMES[who] ?? who}: ${approvalLabel(value)}`}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(value + 100) / 2}%`,
                      background: value >= 0 ? GLOW : BLOOD,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-xs" style={{ color: DIM }}>
            Suas escolhas nos diálogos, nos altares e nas batalhas movem estas
            barras — como em qualquer boa campanha.
          </p>
        </section>

        <section aria-label="Feitos registrados">
          <h4 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
            Feitos da crônica · {earned.length}/{DEEDS.length}
          </h4>
          {earned.length === 0 ? (
            <p className="mt-1 text-sm italic" style={{ color: DIM }}>
              Nenhum feito ainda. A primeira vitória escreve a primeira linha.
            </p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {earned.map((deed) => (
                <li key={deed.id} className="border-l-2 pl-3" style={{ borderColor: GOLD }}>
                  <p className="font-fantasy font-bold" style={{ color: BONE }}>
                    {deed.title}
                  </p>
                  <p className="text-sm italic" style={{ color: "#e8d5ae" }}>
                    {deed.chronicle}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {locked.length > 0 && (
            <p className="mt-3 text-sm" style={{ color: DIM }}>
              Ainda por escrever:{" "}
              {locked.map((d) => d.title).join(" · ")}
            </p>
          )}
        </section>
      </div>
    );
  };

  const renderShop = () => {
    const node = currentNode;
    if (node.kind !== "loja") {
      return (
        <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
          <p style={{ color: BONE }}>
            Nenhuma loja aqui. O Mercador Estranho aparece pela viagem: na carroça da trilha, na
            Cidade de Cinzavale, na Forja das Ruínas e no Mercado das Montanhas.
          </p>
          <button
            type="button"
            onClick={() => setView("map")}
            className="font-fantasy mt-3 rounded-xl border px-4 py-2.5 font-bold"
            style={{ borderColor: GOLD, color: GOLD }}
          >
            Voltar ao mapa
          </button>
        </section>
      );
    }
    const stock = (node.shopStock ?? []).filter(
      (item) => !progress.map.claimed.includes(`shop:${item.id}`),
    );
    return (
      <div className="flex flex-col gap-3">
        <section aria-label={node.title}>
          <div className="flex items-start gap-3">
            <img
              src={mercadorImg}
              alt="O Mercador Estranho, encapuzado, com lamparina e mochila cheia de peças"
              className="h-24 w-20 shrink-0 rounded-xl object-cover object-top"
              style={{ border: `2px solid ${GOLD}` }}
            />
            <div className="min-w-0">
              <h3 className="font-fantasy text-xl font-bold" style={{ color: BONE }}>
                🪙 {node.title}
              </h3>
              <p className="mt-1 text-sm italic" style={{ color: DIM }}>{node.description}</p>
              <p className="mt-1 text-sm font-semibold" style={{ color: BONE }}>
                "O que vai comprar, estranho? ...O que vai vender?"
              </p>
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold" style={{ color: GOLD }}>
            Suas moedas: {progress.coins} 🪙 · Damas no exército: {ownQueens}/{MAX_QUEENS}
          </p>
          <p className="mt-1 text-xs" style={{ color: DIM }}>
            Todas as peças à venda — preço pelo poder: peão a partir de 45 · cavalo 160 · bispo
            170 · torre 260 · dama 450 (a apelona). Raridade e nível encarecem.
          </p>
          {stock.length === 0 ? (
            <p className="mt-3 text-sm" style={{ color: DIM }}>
              Estoque esgotado por aqui. Outras lojas vendem personagens mais fortes adiante na estrada.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {stock.map((item) => {
                const price = shopPrice(priceOf(item.type, item.rarity, item.level));
                const asChar: Character = {
                  id: item.id, type: item.type, name: item.name, title: item.title,
                  rarity: item.rarity, level: item.level, xp: charXpForLevel(item.level),
                  trait: item.trait,
                };
                const queenBlocked = item.type === QUEEN && ownQueens >= MAX_QUEENS;
                const missing = price - progress.coins;
                return (
                  <div key={item.id} className="h-full">
                    {characterCard(asChar, {
                      action: (
                        <button
                          type="button"
                          onClick={() => buyCharacter(item.id)}
                          disabled={missing > 0 || queenBlocked}
                          className="w-full rounded-sm px-3 py-2 text-sm font-bold disabled:opacity-50"
                          style={{ background: "#3a2612", color: "#f3e3bb" }}
                        >
                          {queenBlocked
                            ? "♛ Lei das Duas Coroas"
                            : missing > 0
                              ? `Alistar · ${price} 🪙 · faltam ${missing}`
                              : `Alistar · ${price} 🪙`}
                        </button>
                      ),
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section aria-label="Itens e serviços do mercador">
          <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
            "Coisas raras à venda, estranho…"
          </h3>
          <div className="mt-2 flex flex-col">
            {ITEMS.map((item) => {
              const price = shopPrice(item.price);
              const count = progress.items[item.id] ?? 0;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 border-b py-2 last:border-b-0"
                  style={{ borderColor: LINE }}
                >
                  <span aria-hidden="true" className="text-xl">{item.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-tight" style={{ color: BONE }}>
                      <strong className="font-fantasy tracking-wide uppercase">{item.name}</strong>
                      {count > 0 ? <span style={{ color: GOLD }}> ×{count} na mochila</span> : null}
                    </p>
                    <p className="text-xs" style={{ color: DIM }}>{item.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => buyItem(item.id)}
                    disabled={progress.coins < price}
                    className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-bold disabled:opacity-40"
                    style={{ background: GOLD, color: "#1a1206" }}
                  >
                    {price} 🪙
                  </button>
                </div>
              );
            })}
            <div className="flex items-center gap-2.5 border-b py-2" style={{ borderColor: LINE }}>
              <span aria-hidden="true" className="text-xl">⚔</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-tight" style={{ color: BONE }}>
                  <strong className="font-fantasy tracking-wide uppercase">Treino do mercador</strong>
                </p>
                <p className="text-xs" style={{ color: DIM }}>+20 XP pra cada personagem do exército.</p>
              </div>
              <button
                type="button"
                onClick={() => merchantService("treino")}
                disabled={progress.coins < shopPrice(100)}
                className="shrink-0 rounded-lg border px-3 py-1.5 text-sm font-bold disabled:opacity-40"
                style={{ borderColor: GOLD, color: GOLD }}
              >
                {shopPrice(100)} 🪙
              </button>
            </div>
            <div className="flex items-center gap-2.5 py-2">
              <span aria-hidden="true" className="text-xl">✦</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-tight" style={{ color: BONE }}>
                  <strong className="font-fantasy tracking-wide uppercase">Relíquia misteriosa</strong>
                </p>
                <p className="text-xs" style={{ color: DIM }}>
                  {progress.relics.length >= RELICS.length
                    ? "Coleção completa, estranho."
                    : "Uma relíquia que você ainda não tem. Qual? Surpresa. Heh heh."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => merchantService("reliquia")}
                disabled={
                  progress.coins < shopPrice(600) ||
                  progress.relics.length >= RELICS.length
                }
                className="shrink-0 rounded-lg border px-3 py-1.5 text-sm font-bold disabled:opacity-40"
                style={{ borderColor: GOLD, color: GOLD }}
              >
                {shopPrice(600)} 🪙
              </button>
            </div>
          </div>
          {progress.relics.includes("bolsa-mercador") && (
            <p className="text-xs" style={{ color: GOLD }}>
              👛 Bolsa do Mercador: 15% de desconto aplicado em tudo.
            </p>
          )}
        </section>

        <section aria-label="Vender ao mercador">
          <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
            "O que vai vender, estranho?"
          </h3>
          <p className="mt-1 text-sm" style={{ color: DIM }}>
            O mercador compra qualquer companheiro por metade do valor. O rei nunca sai, e o
            exército nunca fica abaixo de rei + 3.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {progress.army
              .filter((c) => c.type !== KING)
              .map((c) => (
                <div key={c.id} className="h-full">
                  {characterCard(c, {
                    action:
                      sellConfirmId === c.id ? (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              sellCharacter(c);
                              setSellConfirmId(null);
                            }}
                            className="flex-1 rounded-sm px-2 py-2 text-sm font-bold text-white"
                            style={{ background: BLOOD }}
                          >
                            Confirmar +{Math.floor(priceOf(c.type, c.rarity, c.level) / 2)} 🪙
                          </button>
                          <button
                            type="button"
                            onClick={() => setSellConfirmId(null)}
                            className="rounded-sm border-2 px-2.5 py-2 text-sm font-bold"
                            style={{ borderColor: "rgba(58,38,18,0.7)", color: INK_TEXT }}
                          >
                            Fica
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSellConfirmId(c.id)}
                          className="w-full rounded-sm border-2 px-3 py-2 text-sm font-bold"
                          style={{ borderColor: "rgba(58,38,18,0.7)", color: INK_TEXT }}
                        >
                          Dispensar · +{Math.floor(priceOf(c.type, c.rarity, c.level) / 2)} 🪙
                        </button>
                      ),
                  })}
                </div>
              ))}
          </div>
        </section>
        {renderSetsAndSkills()}
      </div>
    );
  };

  // ---------- Tabuleiro (formação e batalha) ----------

  const tokenView = (
    c: Character,
    enemy: boolean,
    opts: { small?: boolean } = {},
  ) => (
    <span className="table-token relative flex items-center justify-center" aria-hidden="true">
      <img
        src={portraitOf(c, enemy)}
        alt=""
        draggable={false}
        className="rounded-full object-cover shadow-md"
        style={{
          objectPosition: PORTRAIT_FOCUS[c.type] ?? "50% 15%",
          width: opts.small ? "78%" : "86%",
          aspectRatio: "1",
          border: `2px solid ${enemy ? BLOOD : GOLD}`,
          filter: enemy ? "sepia(0.45) hue-rotate(-18deg) brightness(0.92)" : undefined,
        }}
      />
      <span
        className="absolute -right-0.5 -bottom-0.5 flex h-[38%] w-[38%] items-center justify-center rounded-full text-[10px] font-black"
        style={{
          background: enemy ? "#2a0a12" : "#241a06",
          color: enemy ? "#fda4af" : GOLD,
          border: `1px solid ${enemy ? BLOOD : GOLD}`,
          fontSize: "clamp(9px, 2.6cqw, 15px)",
        }}
      >
        {GLYPH[c.type]}
      </span>
      {c.level > 1 && (
        <span
          className="piece-level absolute -top-0.5 -left-0.5 rounded-full px-1 text-[9px] font-black"
          style={{ background: "rgba(7,5,3,0.85)", color: BONE }}
        >
          {c.level}
        </span>
      )}
    </span>
  );

  const squareBg = (row: number, file: number, highlight: string | null) => {
    if (highlight) return highlight;
    return (row + file) % 2 === 0 ? "#c8a165" : "#22392b";
  };

  const renderDeploy = () => {
    if (!deploy) return null;
    const node = nodeById(deploy.nodeId);
    const enemies = enemyCharacters(node);
    const orderedEnemies = [...enemies].sort((a, b) => priority(a.type) - priority(b.type));
    const enemySquares = formationSquares(orderedEnemies.map((c) => c.type), -1);
    const enemyAt = new Map<number, Character>();
    orderedEnemies.forEach((c, i) => {
      const sq = enemySquares[i];
      if (sq !== undefined) enemyAt.set(sq, c);
    });
    const ownAt = new Map<number, Character>();
    for (const [sq, id] of Object.entries(deploy.placed)) {
      const c = progress.army.find((a) => a.id === id);
      if (c) ownAt.set(Number(sq), c);
    }
    const placedIds = new Set(Object.values(deploy.placed));
    const bench = progress.army.filter((c) => !placedIds.has(c.id));
    const ready =
      deployChars.length >= 4 && deployCost <= budget && deployQueens <= MAX_QUEENS;
    return (
      <div className="flex flex-col gap-2.5">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <h3 className="font-fantasy text-lg leading-tight font-bold" style={{ color: BONE }}>
              ⚔ Contra {node.enemyName ?? node.title}
            </h3>
            <p className="text-xs font-semibold whitespace-nowrap" style={{ color: DIM }}>
              Inimigo {enemies.length} · custo {enemyBudget(node)}
            </p>
          </div>
          <div className="mt-1.5 flex max-w-full min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto text-[13px] font-bold">
            <span
              className="shrink-0 rounded-full border px-2.5 py-1 whitespace-nowrap"
              style={{
                borderColor: deployCost > budget ? BLOOD : LINE,
                color: deployCost > budget ? "#fda4af" : BONE,
              }}
            >
              Custo {deployCost}/{budget}
            </span>
            <span className="shrink-0 rounded-full border px-2.5 py-1 whitespace-nowrap" style={{ borderColor: LINE, color: BONE }}>
              Campo {deployChars.length}/{slots}
            </span>
            <span
              className="shrink-0 rounded-full border px-2.5 py-1 whitespace-nowrap"
              style={{ borderColor: deployQueens > MAX_QUEENS ? BLOOD : GOLD, color: GOLD }}
            >
              ♛ {deployQueens}/{MAX_QUEENS}
            </span>
            <span className="shrink-0 rounded-full border px-2.5 py-1 whitespace-nowrap" style={{ borderColor: LINE, color: DIM }}>
              Reserva {bench.length}
            </span>
          </div>
          <p className="mt-1.5 text-xs" style={{ color: DIM }}>
            Já vem montada: ajusta tocando nas peças ou começa direto.
          </p>
          {deployChars.length > 0 && (
            <p className="mt-1.5 flex max-w-full min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto text-xs whitespace-nowrap" style={{ color: DIM }}>
              <span className="font-fantasy tracking-wide uppercase" style={{ color: GOLD }}>
                Poderes:
              </span>
              {TRAIT_IDS.filter((id) => deployChars.some((c) => c.trait === id)).map((id) => {
                const trait = traitById(id);
                const n = deployChars.filter((c) => c.trait === id).length;
                return (
                  <span
                    key={id}
                    className="shrink-0 rounded-full border px-2 py-0.5 font-semibold"
                    style={{ borderColor: LINE, background: PANEL2, color: BONE }}
                    title={trait.description}
                  >
                    {trait.icon} {trait.name} ×{n}
                    {n >= 2 ? " ✦sinergia" : ""}
                  </span>
                );
              })}
            </p>
          )}
        </div>

        <div
          className="relative overflow-hidden rounded-xl p-2.5"
          style={{
            backgroundImage: `linear-gradient(rgba(7,5,3,0.62), rgba(7,5,3,0.85)), url(${mesaImg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="candle-flicker absolute inset-0" aria-hidden="true" />
          <ChessTable
            tilt={tilt}
            label="Tabuleiro de formação do exército"
            figures={[
              ...Array.from(enemyAt, ([sq, c]) => ({ id: c.id, sq, piece: -c.type, raised: false })),
              ...Array.from(ownAt, ([sq, c]) => ({
                id: c.id, sq, piece: c.type, raised: c.id === deployPick,
              })),
            ]}
          >
            {Array.from({ length: 64 }, (_, sq) => {
              const row = sq >> 3;
              const file = sq & 7;
              const enemy = enemyAt.get(sq);
              const own = ownAt.get(sq);
              const ownId = own?.id;
              const isDeployZone = sq >= 48;
              const highlight =
                deployPick && ownId === deployPick
                  ? "#9a741f"
                  : deployPick && isDeployZone
                    ? (row + file) % 2 === 0
                      ? "#d8bd8a"
                      : "#2c4636"
                    : null;
              return (
                <button
                  key={sq}
                  type="button"
                  role="gridcell"
                  aria-label={`${squareName(sq)}${enemy ? `, inimigo ${enemy.name}` : ""}${own ? `, seu ${own.name}` : ""}${isDeployZone ? ", zona de formação" : ""}`}
                  onClick={() => isDeployZone && onDeploySquare(sq)}
                  className="relative flex items-center justify-center"
                  data-highlight={highlight ? ownId === deployPick ? "selected" : "zone" : undefined}
                  style={{ background: squareBg(row, file, highlight), minHeight: 0 }}
                >
                  {file === 0 && (
                    <span aria-hidden="true" className="absolute top-0.5 left-1 text-[10px] font-bold" style={{ color: (row + file) % 2 === 0 ? "#22392b" : "#c8a165" }}>
                      {8 - row}
                    </span>
                  )}
                  {enemy && tokenView(enemy, true)}
                  {own && tokenView(own, false)}
                </button>
              );
            })}
          </ChessTable>
          <p className="mt-1.5 px-2 text-center text-xs" style={{ color: DIM }}>
            Toca numa peça em campo pra pegar ela · toca de novo pra tirar · acampamento abaixo
            pra trocar quem entra.
          </p>
        </div>

          <div
            className="rounded-2xl border p-2"
            style={{ background: PANEL, borderColor: ready ? GOLD : LINE }}
          >
            <button
              type="button"
              onClick={startBattle}
              disabled={!ready}
              className="font-fantasy w-full rounded-xl px-5 py-3 text-lg font-black text-white disabled:opacity-40"
              style={{ background: `linear-gradient(135deg, ${BLOOD}, #7f1d1d)` }}
            >
              ⚔ Começar a batalha ({deployChars.length} x {enemies.length})
            </button>
            {!ready && (
              <p className="mt-1 text-center text-xs font-semibold" style={{ color: GOLD }}>
                {deployChars.length < 4
                  ? "Falta gente: rei + no mínimo 3 companheiros."
                  : deployCost > budget
                    ? `Custo ${deployCost}/${budget}: tira alguém pesado ou troca por um leve.`
                    : "Lei das Duas Coroas: tire a terceira dama."}
              </p>
            )}
          </div>

        <section aria-label="Acampamento e início da batalha">
          <h4 className="font-fantasy font-bold" style={{ color: BONE }}>
            Acampamento {deployPick ? "· escolha a casa no tabuleiro" : ""}
          </h4>
          {bench.length === 0 ? (
            <p className="mt-1 text-sm" style={{ color: DIM }}>
              Todo mundo em campo. Compre ou recrute mais personagens pra ter reserva.
            </p>
          ) : (
            <div className="mt-2 flex max-h-[136px] min-h-[44px] flex-wrap content-start gap-1.5 overflow-y-auto">
              {bench.map((c) => {
                const [parch1, parch2] = PARCHMENT[c.rarity];
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={deployPick === c.id}
                    aria-label={`${c.name}, ${CLASS_NAME[c.type]} nível ${c.level}, poder ${traitById(c.trait).name}, custo ${FIELD_COST[c.type]}`}
                    onClick={() => setDeployPick(deployPick === c.id ? null : c.id)}
                    className="parchment flex items-center gap-1.5 rounded-md border-2 py-1 pr-2.5 pl-1 text-xs font-bold"
                    style={
                      {
                        "--parch-1": parch1,
                        "--parch-2": parch2,
                        borderColor: deployPick === c.id ? GLOW : "#3a2612",
                        color: INK_TEXT,
                        boxShadow:
                          deployPick === c.id ? `0 0 12px ${GLOW}` : undefined,
                        transform: deployPick === c.id ? "translateY(-3px)" : undefined,
                      } as CSSProperties
                    }
                  >
                    <img src={portraitOf(c, false)} alt="" className="h-9 w-9 rounded-sm object-cover" style={{ border: `1.5px solid ${RARITY_COLOR[c.rarity]}`, objectPosition: PORTRAIT_FOCUS[c.type] ?? "50% 15%" }} />
                    {GLYPH[c.type]} {c.name} · Nv. {c.level} · {traitById(c.trait).icon} · custo {FIELD_COST[c.type]}
                  </button>
                );
              })}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={autoFormation}
              className="rounded-xl border px-4 py-2.5 font-semibold"
              style={{ borderColor: GOLD, color: GOLD }}
            >
              Formação automática
            </button>
            <button
              type="button"
              onClick={() => {
                const king = progress.army.find((c) => c.type === KING);
                setDeploy({ ...deploy, placed: king ? { 60: king.id } : {} });
                setDeployPick(null);
              }}
              className="rounded-xl border px-4 py-2.5 font-semibold"
              style={{ borderColor: LINE, color: BONE }}
            >
              Limpar
            </button>
          </div>
          <div className="mt-3" role="group" aria-label="Pacto da mesa">
            <p className="font-fantasy text-sm font-bold tracking-wide uppercase" style={{ color: GOLD }}>
              Pacto da mesa
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {PACTS.map((pact) => {
                const active = deploy.pact === pact.id;
                return (
                  <button
                    key={pact.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDeploy({ ...deploy, pact: pact.id })}
                    className="rounded-lg border px-2.5 py-2 text-left"
                    style={{
                      borderColor: active ? GOLD : LINE,
                      background: active ? "#33240f" : "transparent",
                      color: BONE,
                    }}
                  >
                    <span className="font-fantasy block text-[13px] font-bold tracking-wide uppercase">
                      {pact.icon} {pact.name}
                    </span>
                    <span className="block text-[11px] leading-tight" style={{ color: DIM }}>
                      {pact.description}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs" style={{ color: DIM }}>
              Dicas da mesa: pares do mesmo poder geram sinergia (+mana) · capturar
              colado no rei ativa a aura (+mana) · reserva entra no meio da batalha
              por 4 de mana.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setView("map")}
            className="mt-3 w-full text-sm underline"
            style={{ color: DIM }}
          >
            Voltar ao mapa sem lutar
          </button>
        </section>
      </div>
    );
  };

  // Tela de batalha FIXA: nada rola e nada muda de lugar durante a partida.
  // Topo, tabuleiro, fala do comandante e painel de baixo têm altura
  // travada; o que muda é só o conteúdo dentro deles (skills/crônica/ficha
  // trocam no mesmo painel, promoção e resultado abrem por cima).
  const renderBattle = () => {
    if (!battle || !battleNode) {
      return (
        <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
          <p style={{ color: BONE }}>Nenhuma batalha em andamento. Escolha um nó no mapa.</p>
          <button type="button" onClick={() => setView("map")} className="font-fantasy mt-3 rounded-xl border px-4 py-2.5 font-bold" style={{ borderColor: GOLD, color: GOLD }}>
            Voltar ao mapa
          </button>
        </section>
      );
    }
    const b = battle;
    const node = battleNode;
    const checkSq =
      b.status === "playing" && inCheck(posOf(b), b.turn)
        ? kingSquare(b.board, b.turn)
        : -1;
    const selectedMoves =
      selected === null ? [] : playerLegal.filter((m) => m.from === selected);
    const aliveOwn = b.board.filter((piece) => piece > 0).length;
    const aliveEnemy = b.board.filter((piece) => piece < 0).length;
    const fallenNames = b.fallenIds
      .map((id) => progress.army.find((c) => c.id === id)?.name)
      .filter((n): n is string => n !== undefined);
    const reward = b.reward;
    const chapter = node.chapterId ? chapterById(node.chapterId) : null;

    // Fala do comandante inimigo, derivada do estado da batalha.
    const isMiku = node.id === "miku";
    const commander =
      b.enemies.find((c) => c.type === QUEEN) ??
      b.enemies.find((c) => c.type === KING) ??
      b.enemies[0];
    const commanderImg = chapter
      ? BOSS_IMG[chapter.bossImage]
      : commander
        ? portraitOf(commander, true)
        : arenaImg;
    const lastLog = b.log[b.log.length - 1] ?? "";
    const tauntKey =
      b.status === "won"
        ? isMiku
          ? "mikuVitoria"
          : "fimVitoria"
        : b.status === "lost"
          ? isMiku
            ? "mikuDerrota"
            : "fimDerrota"
          : b.status === "draw"
            ? "abertura"
            : checkSq >= 0 && b.turn === 1
              ? isMiku
                ? "mikuXeque"
                : "xeque"
              : checkSq >= 0
                ? isMiku
                  ? "mikuXequeSofrido"
                  : "xequeSofrido"
                : lastLog.includes("derrubou") && b.turn === -1
                  ? isMiku
                    ? "mikuPerdeu"
                    : "perdeu"
                  : lastLog.includes("derrubou") && b.turn === 1
                    ? isMiku
                      ? "mikuCapturou"
                      : "capturou"
                    : isMiku
                      ? "mikuAbertura"
                      : "abertura";
    const taunts = BATTLE_TAUNTS[tauntKey] ?? BATTLE_TAUNTS["abertura"] ?? [];
    const lossesHere = progress.saga.nodeLosses[node.id] ?? 0;
    const recognition =
      b.status === "playing" && b.sanList.length < 2
        ? isMiku
          ? lossesHere > 0
            ? `Voltaste, lindinho. Já caíste diante de mim ${lossesHere} ${lossesHere === 1 ? "vez" : "vezes"} — e mesmo assim sentas-te outra vez. É por isso que eu te guiei até aqui.`
            : (progress.saga.approval["miku"] ?? 0) >= 25
              ? "Olha para ti, Zack. O rei que eu guiei pela estrada inteira. Não me decepciones agora."
              : null
          : lossesHere > 0
            ? `Tu outra vez, andarilho? Já sangraste aqui ${lossesHere} ${lossesHere === 1 ? "vez" : "vezes"}. O lugar lembra — e eu também.`
            : progress.saga.winStreak >= 3
              ? `${progress.saga.winStreak} vitórias seguidas, dizem as estradas. Veremos se a lenda aguenta esta mesa.`
              : panelClearedMemory(node.id)
                ? "Voltaste ao lugar da tua vitória. Queres outra, andarilho? Terás de merecê-la de novo."
                : null
        : null;
    const speech =
      recognition ??
      taunts[Math.floor(b.sanList.length / 2) % Math.max(1, taunts.length)] ??
      "";

    // Intenção do inimigo: o que ele ameaça fazer no próximo lance dele.
    const intentText = (() => {
      if (b.status !== "playing" || b.turn !== 1) return null;
      const pos = posOf(b);
      pos.turn = -1;
      pos.ep = -1;
      const value: Record<number, number> = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 99 };
      let bestCapture: { name: string; value: number } | null = null;
      let givesCheck = false;
      for (const m of legalMoves(pos)) {
        if (Math.abs(m.captured) === KING) continue;
        if (m.captured !== 0) {
          const victimId = m.ep ? b.ids[m.to + 8] ?? null : b.ids[m.to] ?? null;
          const victim = charOf(b, victimId);
          const v = value[Math.abs(m.captured)] ?? 0;
          if (victim && (!bestCapture || v > bestCapture.value)) {
            bestCapture = { name: victim.name, value: v };
          }
        }
        if (!givesCheck) {
          const clone = clonePosition(pos);
          makeMove(clone, m);
          if (inCheck(clone, 1)) givesCheck = true;
        }
      }
      if (bestCapture && bestCapture.value >= 3)
        return `👁 Intenção: caçar ${bestCapture.name}`;
      if (givesCheck) return "👁 Intenção: xeque no seu rei";
      if (bestCapture) return `👁 Intenção: capturar ${bestCapture.name}`;
      return "👁 Intenção: avançar e apertar o cerco";
    })();

    const statusText =
      b.status === "won"
        ? "Vitória!"
        : b.status === "lost"
          ? "Derrota"
          : b.status === "draw"
            ? "Empate"
            : thinking
              ? "Pensando…"
              : b.turn === 1
                ? checkSq >= 0
                  ? "Xeque! Sua vez"
                  : `Sua vez, ${playerName}`
                : "Vez do inimigo";

    return (
      <div className="duel relative flex h-full min-h-0 flex-col">
        {/* Topo fixo */}
        <div className="flex h-9 shrink-0 items-center justify-between gap-2">
          <p className="font-fantasy min-w-0 truncate font-bold" style={{ color: BONE }}>
            {node.title}
            <span className="ml-2 text-sm font-semibold whitespace-nowrap" style={{ color: DIM }}>
              {aliveOwn} x {aliveEnemy}
              {queensOnBoard(b, 1) + queensOnBoard(b, -1) > 0
                ? ` · ♛ ${queensOnBoard(b, 1)}x${queensOnBoard(b, -1)}`
                : ""}
            </span>
          </p>
          <p
            role="status"
            className="shrink-0 text-sm font-bold whitespace-nowrap"
            style={{ color: GOLD }}
          >
            {statusText}
          </p>
          {b.status === "playing" && (
            <button
              type="button"
              onClick={() => setConfirmFlee(true)}
              className="shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold"
              style={{ borderColor: LINE, color: DIM }}
            >
              Fugir
            </button>
          )}
        </div>

        {/* Tabuleiro: ocupa o espaço que sobra, sempre no mesmo lugar */}
        <div
          className="battle-board-zone relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl p-2"
          style={{
            backgroundImage: `linear-gradient(rgba(7,5,3,0.58), rgba(7,5,3,0.88)), url(${mesaImg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="candle-flicker absolute inset-0" aria-hidden="true" />
          <div className="taper left-taper" aria-hidden="true" />
          <div className="taper right-taper" aria-hidden="true" />
          <ChessTable
            fixed
            tilt={tilt}
            label="Tabuleiro de batalha"
            figures={b.board.flatMap((piece, sq) =>
              piece ? [{ id: b.ids[sq] ?? String(sq), sq, piece, raised: selected === sq }] : [],
            )}
          >
            {Array.from({ length: 64 }, (_, sq) => {
              const row = sq >> 3;
              const file = sq & 7;
              const piece = b.board[sq] ?? 0;
              const character = charOf(b, b.ids[sq] ?? null);
              const dest = selectedMoves.find((m) => m.to === sq);
              const isLast =
                b.lastMove !== null && (b.lastMove.from === sq || b.lastMove.to === sq);
              const isHint = b.hint !== null && (b.hint.from === sq || b.hint.to === sq);
              const highlight =
                checkSq === sq
                  ? "radial-gradient(circle, #ff3355 0%, #7f1d1d 78%)"
                  : selected === sq
                    ? "#9a741f"
                    : isHint
                      ? "#14532d"
                      : isLast
                        ? (row + file) % 2 === 0
                          ? "#d8bd8a"
                          : "#2c4636"
                        : null;
              return (
                <button
                  key={sq}
                  type="button"
                  role="gridcell"
                  aria-label={`${squareName(sq)}${character ? `, ${character.name}, ${CLASS_NAME[Math.abs(piece)]} ${piece > 0 ? "seu" : "inimigo"}` : ""}${dest ? ", lance possível" : ""}${b.terrain[sq] ? `, casa especial de ${b.terrain[sq]}` : ""}`}
                  onClick={() => onBattleSquare(sq)}
                  className="relative flex items-center justify-center"
                  data-destination={dest ? "" : undefined}
                  data-highlight={checkSq === sq ? "check" : selected === sq ? "selected" : isHint ? "hint" : isLast ? "last" : undefined}
                  style={{ background: squareBg(row, file, highlight), minHeight: 0 }}
                >
                  {file === 0 && (
                    <span aria-hidden="true" className="absolute top-0.5 left-1 text-[10px] font-bold" style={{ color: (row + file) % 2 === 0 ? "#22392b" : "#c8a165" }}>
                      {8 - row}
                    </span>
                  )}
                  {row === 7 && (
                    <span aria-hidden="true" className="absolute right-1 bottom-0.5 text-[10px] font-bold" style={{ color: (row + file) % 2 === 0 ? "#22392b" : "#c8a165" }}>
                      {"abcdefgh"[file]}
                    </span>
                  )}
                  {dest && !dest.captured && (
                    <span
                      aria-hidden="true"
                      className="absolute h-[26%] w-[26%] rounded-full"
                      style={{
                        background: "rgba(87,230,163,0.75)",
                        boxShadow: `0 0 10px ${GLOW}`,
                      }}
                    />
                  )}
                  {dest && dest.captured !== 0 && (
                    <span aria-hidden="true" className="absolute inset-[2%] rounded-full border-4" style={{ borderColor: "rgba(200,30,58,0.85)" }} />
                  )}
                  {b.terrain[sq] && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 right-1 text-[11px] drop-shadow"
                      title={
                        b.terrain[sq] === "ouro"
                          ? "Casa de ouro: +12 moedas ao pousar"
                          : b.terrain[sq] === "mana"
                            ? "Casa de mana: +1 de mana ao pousar"
                            : "Casa de sangue: capturar aqui +1 de mana"
                      }
                    >
                      {b.terrain[sq] === "ouro" ? "🪙" : b.terrain[sq] === "mana" ? "✦" : "🩸"}
                    </span>
                  )}
                  {character && piece !== 0 && tokenView(
                    { ...character, type: Math.abs(piece) },
                    piece < 0,
                  )}
                </button>
              );
            })}
          </ChessTable>

          {/* Promoção por cima do tabuleiro (não empurra nada) */}
          {promoMoves && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-4" style={{ background: "rgba(4,3,2,0.78)" }}>
              <div className="w-full max-w-sm rounded-2xl border p-4 text-center" style={{ background: PANEL, borderColor: GOLD }}>
                <p className="font-fantasy font-bold" style={{ color: BONE }}>
                  Ascensão do peão — vira o quê?
                </p>
                {queensOnBoard(b, 1) >= MAX_QUEENS && (
                  <p className="text-xs" style={{ color: GOLD }}>
                    Lei das Duas Coroas: você já tem 2 damas em campo, promoção pra dama está barrada.
                  </p>
                )}
                <div className="mt-3 flex justify-center gap-2">
                  {promoMoves.map((move) => (
                    <button
                      key={move.promo}
                      type="button"
                      aria-label={`Promover para ${CLASS_NAME[move.promo]}`}
                      onClick={() => doPlayerMove(move)}
                      className="parchment flex w-16 flex-col items-center gap-1 rounded-md border-2 p-2"
                      style={
                        {
                          "--parch-1": "#dcb26a",
                          "--parch-2": "#bd8c40",
                          borderColor: "#3a2612",
                          color: INK_TEXT,
                        } as CSSProperties
                      }
                    >
                      <img src={PORTRAIT[move.promo]} alt="" className="h-12 w-11 rounded-sm object-cover object-top" style={{ border: `2px solid ${GOLD}` }} />
                      <span className="font-fantasy text-xs font-bold tracking-wide uppercase">{CLASS_NAME[move.promo]}</span>
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => setPromoMoves(null)} className="mt-3 text-sm underline" style={{ color: DIM }}>
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Fala do comandante: altura travada */}
        <div className="battle-voice mt-1.5 flex h-[104px] shrink-0 items-center gap-2.5 px-0.5">
          <img
            src={commanderImg}
            alt=""
            className="h-[100px] w-[80px] shrink-0 rounded-md object-cover object-top"
            style={{ border: `2px solid ${isMiku ? GOLD : BLOOD}` }}
          />
          <div className="min-w-0 flex-1">
            <p
              className="font-fantasy truncate text-sm font-bold"
              style={{ color: isMiku ? GOLD : "#fda4af" }}
            >
              {node.enemyName ?? "Comandante inimigo"}
            </p>
            <p role="status" className="line-clamp-2 text-[15px] leading-snug" style={{ color: BONE }}>
              {named(speech, playerName)}
            </p>
            <p className="truncate text-xs font-semibold" style={{ color: GOLD }}>
              {b.bossEnraged ? "😈 FÚRIA DO BOSS · " : ""}
              {b.captureStreak >= 2 ? `🔥 combo ×${b.captureStreak} · ` : ""}
              {intentText ?? (b.pact !== "nenhum" ? PACTS.find((x) => x.id === b.pact)?.name : "")}
            </p>
          </div>
          {!targeting && (
            <div
              className="roster flex shrink-0 flex-col items-end gap-1.5"
              aria-label={`Exércitos em campo: ${aliveOwn} seus, ${aliveEnemy} inimigos`}
            >
              <div className="flex max-w-[118px] flex-wrap justify-end gap-1">
                {b.deployedIds.map((id) => {
                  const c = progress.army.find((a) => a.id === id);
                  if (!c) return null;
                  const alive = b.ids.includes(id);
                  return (
                    <img
                      key={id}
                      src={portraitOf(c, false)}
                      alt=""
                      title={`${c.name}${alive ? "" : " (caído)"}`}
                      className="h-7 w-7 rounded-full object-cover"
                      style={{
                        objectPosition: PORTRAIT_FOCUS[c.type] ?? "50% 15%",
                        border: `2px solid ${GOLD}`,
                        opacity: alive ? 1 : 0.3,
                        filter: alive ? undefined : "grayscale(1)",
                      }}
                    />
                  );
                })}
              </div>
              <div className="flex max-w-[118px] flex-wrap justify-end gap-1">
                {b.enemies.map((c) => {
                  const alive = b.ids.includes(c.id);
                  return (
                    <img
                      key={c.id}
                      src={portraitOf(c, true)}
                      alt=""
                      title={`${c.name}${alive ? "" : " (caído)"}`}
                      className="h-7 w-7 rounded-full object-cover"
                      style={{
                        objectPosition: PORTRAIT_FOCUS[c.type] ?? "50% 15%",
                        border: `2px solid ${BLOOD}`,
                        opacity: alive ? 1 : 0.3,
                        filter: alive
                          ? "sepia(0.45) hue-rotate(-18deg) brightness(0.92)"
                          : "grayscale(1)",
                      }}
                    />
                  );
                })}
              </div>
            </div>
          )}
          {targeting ? (
            <button
              type="button"
              onClick={() => {
                setTargeting(null);
                setMessage("");
              }}
              className="shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-bold"
              style={{ borderColor: GOLD, color: GOLD }}
            >
              Cancelar {targeting.skill.name}
            </button>
          ) : null}
        </div>

        {/* Painel inferior fixo: skills, crônica e ficha no mesmo lugar */}
        <section
          className="battle-tools mt-1.5 flex h-[196px] shrink-0 flex-col"
          aria-label="Painel da batalha"
        >
          <div className="flex h-9 shrink-0 items-center justify-between gap-2">
            <div className="flex gap-1.5" role="group" aria-label="Painel da batalha">
              {(
                [
                  { id: "skills", label: "Poderes" },
                  { id: "cronica", label: "Crônica" },
                  { id: "ficha", label: "Ficha" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={battleTab === tab.id}
                  onClick={() => setBattleTab(tab.id)}
                  className="rounded-lg border px-2.5 py-1.5 text-xs font-bold"
                  style={{
                    borderColor: battleTab === tab.id ? GOLD : LINE,
                    background: battleTab === tab.id ? "#33240f" : PANEL2,
                    color: battleTab === tab.id ? GOLD : DIM,
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="flex overflow-hidden rounded-lg border" style={{ borderColor: LINE }} role="group" aria-label="Câmera do tabuleiro">
              {[
                { label: "2D", value: 0 },
                { label: "3D", value: 20 },
                { label: "Imersivo", value: 38 },
              ].map((cam) => (
                <button
                  key={cam.value}
                  type="button"
                  aria-pressed={tilt === cam.value}
                  onClick={() => {
                    setTilt(cam.value);
                    localStorage.setItem("xadrez-rpg-camera", String(cam.value));
                  }}
                  className="px-2 py-1.5 text-[11px] font-bold"
                  style={{
                    background: tilt === cam.value ? GOLD : PANEL2,
                    color: tilt === cam.value ? "#1a1206" : DIM,
                  }}
                >
                  {cam.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 min-h-0 flex-1">
            {battleTab === "skills" && (
              <div className="flex h-full flex-col">
                <div className="flex h-6 shrink-0 items-center gap-2">
                  <span className="text-xs font-bold whitespace-nowrap" style={{ color: BONE }}>
                    Mana {b.mana}/{b.maxMana}
                    {b.extraArmed ? " · ⚡ impulso armado" : ""}
                    {b.freezeArmed ? " · ❄ congelamento armado" : ""}
                  </span>
                  <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full" style={{ background: LINE }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${(b.mana / Math.max(1, b.maxMana)) * 100}%`, background: GLOW }}
                    />
                  </div>
                  <span className="hidden text-[11px] whitespace-nowrap sm:block" style={{ color: DIM }}>
                    +1 por lance, +1 ao capturar
                  </span>
                </div>
                <div
                  className="mt-2 grid flex-1 gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(1, Math.min(4, progress.equippedSkills.length))}, minmax(0, 1fr))`,
                  }}
                >
                  {progress.equippedSkills.map((id) => {
                    const skill = skillById(id);
                    if (!skill) return null;
                    const cd = b.cooldowns[id] ?? 0;
                    const cost = skillCost(skill);
                    const disabled =
                      b.status !== "playing" || b.turn !== 1 || thinking || cd > 0 || b.mana < cost;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={disabled}
                        onClick={() => activateSkill(skill)}
                        aria-label={`${skill.name}, ${cd > 0 ? `recarregando, ${cd} lances` : `${cost} de mana`}`}
                        className="parchment flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-md border-2 px-1 py-1 disabled:opacity-40"
                        style={
                          {
                            "--parch-1": "#d8a860",
                            "--parch-2": "#b57a3e",
                            borderColor:
                              targeting?.skill.id === id ? GLOW : "#3a2612",
                            color: INK_TEXT,
                            boxShadow:
                              targeting?.skill.id === id
                                ? `0 0 14px ${GLOW}`
                                : undefined,
                          } as CSSProperties
                        }
                      >
                        <span aria-hidden="true" className="text-xl leading-none">{skill.icon}</span>
                        <span className="font-fantasy w-full truncate text-center text-[12px] font-bold tracking-wide uppercase">
                          {skill.name}
                        </span>
                        <span
                          className="text-[11px] font-bold"
                          style={{ color: cd > 0 ? BLOOD : INK_DIM }}
                        >
                          {cd > 0 ? `recarga ${cd}` : `${"●".repeat(cost)} ${cost} mana`}
                        </span>
                      </button>
                    );
                  })}
                  {progress.equippedSkills.length === 0 && (
                    <p className="flex items-center justify-center text-center text-sm" style={{ color: DIM }}>
                      Nenhuma skill equipada — equipa no Exército antes da próxima batalha.
                    </p>
                  )}
                </div>
                <div
                  className="mt-2 flex h-9 shrink-0 items-center gap-1.5 overflow-x-auto"
                  role="group"
                  aria-label="Itens da mochila e reserva"
                >
                  {ITEMS.map((item) => {
                    const count = progress.items[item.id] ?? 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={
                          count <= 0 ||
                          b.status !== "playing" ||
                          b.turn !== 1 ||
                          thinking
                        }
                        onClick={() => useItem(item.id)}
                        aria-label={`Usar ${item.name}, ${count} na mochila. ${item.description}`}
                        title={`${item.name}: ${item.description}`}
                        className="shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap disabled:opacity-35"
                        style={{
                          borderColor: targeting?.itemId === item.id ? GLOW : LINE,
                          color: BONE,
                          background: PANEL2,
                        }}
                      >
                        {item.icon} {count}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={
                      b.reserveUsed ||
                      b.status !== "playing" ||
                      b.turn !== 1 ||
                      thinking ||
                      b.mana < 4 ||
                      progress.army.every((c) => b.deployedIds.includes(c.id))
                    }
                    onClick={() => setReservePick(true)}
                    aria-label={
                      b.reserveUsed
                        ? "Reserva já entrou nesta batalha"
                        : "Chamar a reserva: um companheiro entra em campo por 4 de mana"
                    }
                    className="shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap disabled:opacity-35"
                    style={{ borderColor: GOLD, color: GOLD, background: PANEL2 }}
                  >
                    ⚔ Reserva {b.reserveUsed ? "usada" : "· 4 mana"}
                  </button>
                  {progress.relics.length > 0 && (
                    <span
                      className="shrink-0 text-xs whitespace-nowrap"
                      style={{ color: DIM }}
                      title={progress.relics
                        .map((id) => relicById(id)?.name ?? "")
                        .join(" · ")}
                    >
                      {progress.relics.map((id) => relicById(id)?.icon ?? "").join(" ")}
                    </span>
                  )}
                </div>
              </div>
            )}
            {battleTab === "cronica" && (
              <ol className="font-typewriter flex h-full flex-col gap-0.5 overflow-y-auto pr-1 text-[13px]" style={{ color: DIM }} aria-label="Crônica da batalha">
                {[...b.log].reverse().map((line, i) => (
                  <li key={`${i}-${line}`} style={i === 0 ? { color: BONE } : undefined}>
                    {named(line, playerName)}
                  </li>
                ))}
              </ol>
            )}
            {battleTab === "ficha" && (
              <div className="flex h-full flex-col gap-1.5 overflow-y-auto">
                {inspect ? (
                  characterCard(inspect, {
                    enemy: b.enemies.some((c) => c.id === inspect.id),
                    compact: true,
                  })
                ) : (
                  <p className="flex flex-1 items-center justify-center px-4 text-center text-sm" style={{ color: DIM }}>
                    Toca num personagem no tabuleiro pra ver a ficha dele aqui.
                  </p>
                )}
                <p className="shrink-0 truncate text-xs" style={{ color: DIM }}>
                  {fallenNames.length > 0
                    ? `Caídos: ${fallenNames.join(", ")} (voltam ao acampamento no fim)`
                    : `Ninguém caiu ainda. Que continue assim, ${playerName}.`}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Escolher quem entra da reserva */}
        {reservePick && b.status === "playing" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4" style={{ background: "rgba(4,3,2,0.82)" }}>
            <section
              className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border-2 p-4"
              style={{ background: PANEL, borderColor: GOLD }}
              aria-label="Chamar a reserva"
            >
              <p className="font-fantasy text-lg font-black" style={{ color: BONE }}>
                ⚔ Quem entra da reserva? <span className="text-sm" style={{ color: GOLD }}>4 de mana</span>
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {progress.army
                  .filter((c) => !b.deployedIds.includes(c.id))
                  .map((c) => (
                    <div key={c.id}>
                      {characterCard(c, {
                        compact: true,
                        action: (
                          <button
                            type="button"
                            onClick={() => startReserve(c.id)}
                            className="font-fantasy w-full rounded-sm px-3 py-1.5 text-sm font-bold text-white"
                            style={{ background: `linear-gradient(135deg, #14532d, ${BLOOD})` }}
                          >
                            {c.name}, entra em campo!
                          </button>
                        ),
                      })}
                    </div>
                  ))}
                {progress.army.every((c) => b.deployedIds.includes(c.id)) && (
                  <p className="text-sm" style={{ color: DIM }}>
                    Ninguém no acampamento — todo mundo já entrou.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setReservePick(false)}
                className="mt-3 w-full rounded-xl border px-4 py-2.5 font-semibold"
                style={{ borderColor: LINE, color: BONE }}
              >
                Agora não
              </button>
            </section>
          </div>
        )}

        {/* Confirmar fuga por cima (não empurra nada) */}
        {confirmFlee && b.status === "playing" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4" style={{ background: "rgba(4,3,2,0.78)" }}>
            <div className="w-full max-w-sm rounded-2xl border p-4 text-center" style={{ background: PANEL, borderColor: BLOOD }} role="dialog" aria-label="Confirmar fuga">
              <p className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
                Fugir da batalha?
              </p>
              <p className="mt-1 text-sm" style={{ color: DIM }}>
                Conta como derrota, mas seu exército volta inteiro pro acampamento.
              </p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={flee} className="flex-1 rounded-xl px-4 py-2.5 font-bold text-white" style={{ background: BLOOD }}>
                  Confirmar fuga
                </button>
                <button type="button" onClick={() => setConfirmFlee(false)} className="flex-1 rounded-xl border px-4 py-2.5 font-semibold" style={{ borderColor: LINE, color: BONE }}>
                  Continuar lutando
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Resultado por cima da tela fixa */}
        {b.status !== "playing" && reward && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-4" style={{ background: "rgba(4,3,2,0.82)" }}>
            <section
              className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl border-2 p-5 text-center"
              style={{ background: PANEL, borderColor: b.status === "won" ? GOLD : BLOOD }}
              aria-label="Resultado da batalha"
            >
              <p className="font-fantasy text-3xl font-black" style={{ color: BONE }}>
                {b.status === "won" ? "⚔ Vitória!" : b.status === "lost" ? "☠ Derrota" : "Empate"}
              </p>
              <p className="mt-1 text-sm" style={{ color: DIM }}>
                {b.endReason} · +{reward.xp} XP · +{reward.coins} moedas
                {reward.levelAfter > reward.levelBefore
                  ? ` · Você subiu pro nível ${reward.levelAfter}! Orçamento de campo maior.`
                  : ""}
              </p>
              {reward.unlockedSkill && (
                <p className="mt-1 font-semibold" style={{ color: GOLD }}>
                  Nova dádiva: {skillById(reward.unlockedSkill)?.icon}{" "}
                  {skillById(reward.unlockedSkill)?.name} — equipa-a no Exército.
                </p>
              )}
              {reward.deeds.map((deed) => (
                <p key={deed.title} className="mt-2 text-sm italic" style={{ color: "#e8d5ae" }}>
                  Feito registrado: <b style={{ color: GOLD }}>{deed.title}</b>.
                  {" "}{deed.chronicle} (+1 inspiração)
                </p>
              ))}
              {reward.unlockedSet && (
                <p className="mt-1 font-semibold" style={{ color: GOLD }}>
                  O Manto da Lenda Roxa é teu. Equipa-o no Exército, campeão.
                </p>
              )}
              {reward.charGains.length > 0 && (
                <p className="mt-2 text-sm" style={{ color: DIM }}>
                  {reward.charGains
                    .map((g) => `${g.name} +${g.xp} XP${g.levelUp ? ` (Nv. ${g.levelUp}!)` : ""}`)
                    .join(" · ")}
                </p>
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {reward.firstClear &&
                  (node.kind === "boss" || node.kind === "elite") &&
                  !progress.map.claimed.includes(`relic:${node.id}`) &&
                  progress.relics.length < RELICS.length && (
                    <button
                      type="button"
                      onClick={() => openRelicDraft(node)}
                      className="font-fantasy rounded-xl px-4 py-2.5 font-black"
                      style={{ background: GOLD, color: "#1a1206" }}
                    >
                      ✦ Escolher uma relíquia (1 de 3)
                    </button>
                  )}
                {reward.recruit &&
                  !progress.map.claimed.includes(`recruit:${node.id}`) && (
                    <button
                      type="button"
                      onClick={() =>
                        openRecruit(node, "Um sobrevivente pede pra se juntar a você", 0.08, `recruit:${node.id}`)
                      }
                      className="font-fantasy rounded-xl px-4 py-2.5 font-bold"
                      style={{ background: GOLD, color: "#1a1206" }}
                    >
                      ✦ Recrutar um personagem
                    </button>
                  )}
                {chapter && (
                  <button
                    type="button"
                    onClick={() => {
                      setStory({
                        chapter,
                        phase: b.status === "won" ? "win" : "lose",
                        line: 0,
                        nodeId: node.id,
                      });
                      setView("story");
                    }}
                    className="rounded-xl border px-4 py-2.5 font-semibold"
                    style={{ borderColor: LINE, color: BONE }}
                  >
                    Ver o desfecho
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openDeploy(node)}
                  className="rounded-xl border px-4 py-2.5 font-semibold"
                  style={{ borderColor: LINE, color: BONE }}
                >
                  Lutar de novo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPanelNodeId(node.id);
                    setView("map");
                  }}
                  className="font-fantasy rounded-xl px-4 py-2.5 font-bold text-white"
                  style={{ background: `linear-gradient(135deg, #14532d, ${BLOOD})` }}
                >
                  Voltar ao mapa
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    );
  };


  const renderStory = () => {
    if (!story) return null;
    const lines =
      story.phase === "intro"
        ? story.chapter.intro
        : story.phase === "win"
          ? story.chapter.outroWin
          : story.chapter.outroLose;
    const line = lines[story.line];
    const speakerName =
      line?.name ??
      (line?.who === "miku"
        ? "Miku"
        : line?.who === "boss"
          ? story.chapter.bossName
          : line?.who === "zack"
            ? playerName
            : "Crônica");
    const speakerImg =
      line?.who === "miku"
        ? mikuQueenImg
        : line?.who === "boss"
          ? BOSS_IMG[story.chapter.bossImage]
          : line?.who === "zack"
            ? retratoRei
            : arenaImg;
    const finish = () => {
      if (story.phase === "intro") {
        openDeploy(nodeById(story.nodeId));
      } else {
        setPanelNodeId(story.nodeId);
        setStory(null);
        setView("map");
      }
    };
    return (
      <section className="overflow-hidden rounded-2xl border" style={{ borderColor: LINE, background: INK }}>
        <div className="relative overflow-hidden" style={{ background: INK }}>
          <img
            src={BOSS_IMG[story.chapter.bossImage]}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-md"
          />
          <img
            src={BOSS_IMG[story.chapter.bossImage]}
            alt={story.chapter.bossName}
            className="relative mx-auto h-[52svh] w-full object-contain object-top"
          />
          <div className="candle-flicker absolute inset-0" aria-hidden="true" />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(to top, rgba(7,5,3,0.95), transparent 55%)" }}
          />
          <div className="absolute right-4 bottom-3 left-4">
            <p className="text-xs font-semibold tracking-wide uppercase" style={{ color: GOLD }}>
              Capítulo {story.chapter.number} · {story.chapter.bossTitle}
            </p>
            <h3 className="font-fantasy text-2xl font-black text-white">{story.chapter.title}</h3>
          </div>
        </div>
        <div className="p-4">
          {line && (
            <div className="flex items-start gap-3">
              <img
                src={speakerImg}
                alt=""
                className="h-14 w-12 shrink-0 rounded-lg object-cover object-top"
                style={{ border: `2px solid ${line.who === "boss" ? BLOOD : GOLD}` }}
              />
              <div>
                <p className="font-fantasy font-bold" style={{ color: line.who === "boss" ? "#fda4af" : GOLD }}>
                  {speakerName}
                </p>
                <p className="leading-relaxed" style={{ color: BONE }}>{named(line.text, playerName)}</p>
              </div>
            </div>
          )}
          <div className="mt-4 flex gap-2">
            {story.line < lines.length - 1 ? (
              <button
                type="button"
                onClick={() => setStory({ ...story, line: story.line + 1 })}
                className="font-fantasy flex-1 rounded-xl px-4 py-3 font-bold text-white"
                style={{ background: `linear-gradient(135deg, #14532d, ${BLOOD})` }}
              >
                Continuar ▸
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="font-fantasy flex-1 rounded-xl px-4 py-3 font-bold text-white"
                style={{ background: `linear-gradient(135deg, ${BLOOD}, #7f1d1d)` }}
              >
                {story.phase === "intro" ? "⚔ Formar o exército" : "Voltar ao mapa"}
              </button>
            )}
            {story.line < lines.length - 1 && (
              <button
                type="button"
                onClick={finish}
                className="rounded-xl border px-4 py-3 font-semibold"
                style={{ borderColor: LINE, color: DIM }}
              >
                Pular
              </button>
            )}
          </div>
        </div>
      </section>
    );
  };

  const renderStarter = () => {
    const cost = starterPick.reduce((sum, key) => {
      const s = STARTERS.find((o) => o.key === key);
      return sum + (s ? (FIELD_COST[s.type] ?? 0) : 0);
    }, 0);
    const toggle = (key: string) => {
      setMessage("");
      setStarterPick((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : prev.length >= 3 ? prev : [...prev, key],
      );
    };
    return (
      <div className="flex flex-col gap-3">
        <section
          className="overflow-hidden rounded-2xl border"
          style={{ borderColor: LINE, background: INK }}
        >
          <div className="relative">
            <img
              src={mesaImg}
              alt="A mesa da cabana à luz de velas, com uma caveira e a floresta escura ao fundo"
              className="h-52 w-full object-cover sm:h-64"
            />
            <div className="candle-flicker absolute inset-0" aria-hidden="true" />
            <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(7,5,3,0.96), transparent 62%)" }} />
            <img
              src={mikuQueenImg}
              alt="Miku, a Rainha Sombria, do outro lado da mesa"
              className="absolute top-3 right-3 h-32 w-24 rounded-md object-cover object-top shadow-2xl sm:h-40 sm:w-28"
              style={{ border: `2px solid ${GOLD}`, transform: "rotate(2deg)" }}
            />
            <div className="absolute right-4 bottom-3 left-4">
              <h3 className="font-fantasy text-2xl font-black text-white">
                Crônicas do Tabuleiro Sombrio
              </h3>
              <p className="text-sm italic" style={{ color: BONE }}>
                Senta à mesa, {cleanPlayerName(starterName ?? playerName)}. A Rainha Sombria já acendeu as velas — e ela
                está esperando no fim da estrada.
              </p>
            </div>
          </div>
          <p className="p-4 text-sm leading-relaxed" style={{ color: DIM }}>
            Ninguém começa com o exército completo. Você é o rei — escolha{" "}
            <strong style={{ color: BONE }}>3 companheiros</strong> pra começar a
            viagem. Cada carta tem um <strong style={{ color: GOLD }}>poder próprio</strong>:
            combina os poderes pra montar a equipe. O resto a gente compra na loja
            e recruta pelo caminho. E a Lei das Duas Coroas vale pra todo mundo:
            no máximo 2 damas em campo.
          </p>
        </section>
        <section
          className="rounded-2xl border p-4"
          style={{ borderColor: LINE, background: INK }}
          aria-label="Teu nome na crônica"
        >
          <label
            htmlFor="player-name"
            className="font-fantasy text-lg font-bold"
            style={{ color: BONE }}
          >
            Como a crônica deve te chamar?
          </label>
          <p className="mt-0.5 text-sm" style={{ color: DIM }}>
            Escreve o teu nome, rei. É assim que a Miku, a narradora e o reino
            inteiro vão te chamar — e dá pra trocar depois, na aba Crônica.
          </p>
          <input
            id="player-name"
            {...FIELDS.saveRpg.progress.playerName}
            value={starterName ?? playerName}
            onChange={(e) => setStarterName(e.target.value)}
            autoComplete="off"
            className="font-fantasy mt-2 w-full rounded-xl border px-3 py-2.5 text-lg font-bold"
            style={{ borderColor: GOLD, background: "#120b06", color: BONE }}
          />
          {!(starterName ?? playerName).trim() && (
            <p role="alert" className="mt-1.5 text-sm" style={{ color: "#fda4af" }}>
              A crônica precisa de um nome — escreve o teu pra começar.
            </p>
          )}
        </section>
        <PortraitPanel
          playerName={cleanPlayerName(starterName ?? playerName)}
          portraitUrl={progress.portraitUrl}
          onPortrait={applyPortrait}
          onRemoved={clearPortrait}
        />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {STARTERS.map((s) => {
            const picked = starterPick.includes(s.key);
            const asChar: Character = {
              id: s.key, type: s.type, name: s.name, title: s.title,
              rarity: s.rarity, level: 1, xp: 0, trait: s.trait,
            };
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={picked}
                onClick={() => toggle(s.key)}
                className="h-full rounded-md text-left"
                style={{
                  outline: picked ? `3px solid ${GLOW}` : "none",
                  outlineOffset: 2,
                  minHeight: 0,
                  transform: picked ? "translateY(-4px)" : undefined,
                }}
              >
                {characterCard(asChar, {
                  action: (
                    <p
                      className="text-xs leading-tight"
                      style={{ color: picked ? "#14532d" : INK_DIM, fontWeight: picked ? 700 : 400 }}
                    >
                      {picked ? "✓ No seu exército · " : ""}{s.flavor}
                    </p>
                  ),
                })}
              </button>
            );
          })}
        </div>
        <section
          className="sticky bottom-2 z-20 rounded-2xl border p-3 text-center shadow-2xl"
          style={{ background: PANEL, borderColor: starterPick.length === 3 && cost <= 10 ? GOLD : LINE }}
        >
          <p className="font-semibold" style={{ color: BONE }}>
            Escolhidos: {starterPick.length}/3 · custo de campo {cost}/10
            {cost > 10 ? " — acima do orçamento inicial, troca alguém pesado" : ""}
          </p>
          <button
            type="button"
            disabled={starterPick.length !== 3 || cost > 10 || !(starterName ?? playerName).trim()}
            onClick={confirmStarters}
            className="font-fantasy mt-2 w-full rounded-xl px-5 py-3 text-lg font-black text-white disabled:opacity-40"
            style={{ background: `linear-gradient(135deg, ${BLOOD}, #7f1d1d)` }}
          >
            ⚔ Começar a viagem
          </button>
        </section>
      </div>
    );
  };

  // ---------- Estrutura principal ----------

  if (!loaded) {
    return (
      <OneScreen.Fill>
        <div className="flex h-full items-center justify-center px-4" style={{ background: INK }}>
          <p style={{ color: DIM }}>
            {saved.isError
              ? "Não consegui carregar a campanha. Fecha e abre de novo?"
              : "Acendendo as velas da cabana…"}
          </p>
        </div>
      </OneScreen.Fill>
    );
  }

  const xpInLevel = progress.xp - xpForLevel(level);
  const xpToNext = xpForLevel(level + 1) - xpForLevel(level);
  const atShop = currentNode.kind === "loja";
  const tabs: Array<{ id: View; label: string }> = [
    { id: "map", label: "Mapa" },
    { id: "army", label: "Exército" },
    { id: "shop", label: atShop ? "Mercado" : "Mercado · longe" },
    { id: "cronica", label: "Crônica" },
  ];

  const recruitModal = recruit ? (
        <div className="fixed inset-0 z-30 flex items-end justify-center p-3 sm:items-center" style={{ background: "rgba(4,3,2,0.82)" }}>
          <div
            className="max-h-[88svh] w-full max-w-lg overflow-y-auto rounded-3xl border p-4"
            style={{ background: PANEL, borderColor: GOLD }}
            role="dialog"
            aria-label={recruit.title}
          >
            <h3 className="font-fantasy text-xl font-black" style={{ color: BONE }}>
              ✦ {recruit.title}
            </h3>
            <p className="mt-1 text-sm" style={{ color: DIM }}>
              Escolha um pra se juntar ao exército — ou dispense todos e fique com{" "}
              {recruit.skipCoins} moedas.
              {ownQueens >= MAX_QUEENS ? " (Sem damas: você já tem duas, a Lei é a Lei.)" : ""}
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {recruit.candidates.map((c) => (
                <div key={c.id}>
                  {characterCard(c, {
                    compact: true,
                    action: (
                      <button
                        type="button"
                        onClick={() => resolveRecruit(c)}
                        className="font-fantasy w-full rounded-sm px-3 py-1.5 text-sm font-bold text-white"
                        style={{ background: `linear-gradient(135deg, #14532d, ${BLOOD})` }}
                      >
                        Recrutar {c.name}
                      </button>
                    ),
                  })}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => resolveRecruit(null)}
              className="mt-3 w-full rounded-xl border px-4 py-2.5 font-semibold"
              style={{ borderColor: LINE, color: BONE }}
            >
              Dispensar todos (+{recruit.skipCoins} 🪙)
            </button>
          </div>
        </div>
  ) : null;

  const relicDraftModal = relicDraft ? (
    <div className="fixed inset-0 z-40 flex items-end justify-center p-3 sm:items-center" style={{ background: "rgba(4,3,2,0.86)" }}>
      <div
        className="max-h-[88svh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 p-4"
        style={{ background: PANEL, borderColor: GOLD }}
        role="dialog"
        aria-label="Escolher uma relíquia"
      >
        <h3 className="font-fantasy text-xl font-black" style={{ color: BONE }}>
          ✦ A mesa oferece três relíquias
        </h3>
        <p className="mt-1 text-sm" style={{ color: DIM }}>
          Escolha uma — ela fica pra sempre e muda como você joga. A Miku observa
          qual você pega 😈
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {relicDraft.options.map((id) => {
            const relic = relicById(id);
            if (!relic) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => resolveRelicDraft(id)}
                className="parchment flex flex-col items-center gap-1 rounded-md border-2 p-3 text-center"
                style={
                  {
                    "--parch-1": "#f0c75e",
                    "--parch-2": "#d99a2b",
                    borderColor: "#3a2612",
                    color: INK_TEXT,
                  } as CSSProperties
                }
              >
                <span aria-hidden="true" className="text-3xl">{relic.icon}</span>
                <span className="font-fantasy font-black tracking-wide uppercase">
                  {relic.name}
                </span>
                <span className="text-xs leading-snug">{relic.description}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => resolveRelicDraft(null)}
          className="mt-3 w-full rounded-xl border px-4 py-2.5 font-semibold"
          style={{ borderColor: LINE, color: BONE }}
        >
          Recusar todas (+60 🪙)
        </button>
      </div>
    </div>
  ) : null;

  // Batalha: tela fixa, sem rolagem — o tabuleiro nunca sai do lugar.
  if (progress.army.length > 0 && view === "battle" && battle) {
    return (
      <OneScreen.Fill>
        <div
          className="pb-safe relative flex h-full min-h-0 flex-col px-2 pt-2 sm:px-4"
          style={{ background: INK, backgroundImage: CABIN_BG, color: BONE }}
        >
          <div className="atmosphere absolute inset-0 z-[60]" aria-hidden="true" />
          <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col pb-3">
            {renderBattle()}
          </div>
          {(message || saveError) && (
            <div
              role="status"
              className="absolute top-12 right-4 left-4 z-40 mx-auto flex max-w-md items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm font-semibold shadow-2xl"
              style={{ borderColor: GOLD, background: "#33240f", color: BONE }}
            >
              <span>{message ? named(message, playerName) : saveError}</span>
              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={() => setMessage("")}
                className="shrink-0 rounded-full px-2 font-black"
                style={{ color: GOLD }}
              >
                ✕
              </button>
            </div>
          )}
          {recruitModal}
          {relicDraftModal}
        </div>
      </OneScreen.Fill>
    );
  }

  return (
    <OneScreen.Fill scroll>
      <div
        className="relative min-h-full overflow-x-clip px-3 pt-3 pb-6 sm:px-4"
        style={{ background: INK, backgroundImage: CABIN_BG, color: BONE }}
      >
        <div className="atmosphere pointer-events-none fixed inset-0 z-[60]" aria-hidden="true" />
        <header className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-[13px] font-bold whitespace-nowrap sm:text-sm">
              Nv. {level} · {progress.coins} 🪙 · ♛ {ownQueens}/{MAX_QUEENS}
              <span className="font-semibold" style={{ color: DIM }}>
                {" "}· campo {slots} · custo {budget}
                {progress.relics.length > 0
                  ? ` · ${progress.relics.map((id) => relicById(id)?.icon ?? "").join(" ")}`
                  : ""}
              </span>
            </p>
            <button
              type="button"
              aria-pressed={soundOn}
              aria-label={soundOn ? "Desligar o som do jogo" : "Ligar o som do jogo"}
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                localStorage.setItem("xadrez-rpg-som", next ? "on" : "off");
                if (next) playTone(659, 0.1);
              }}
              className="shrink-0 rounded-full px-2 py-1 text-sm"
              style={{ color: DIM }}
            >
              {soundOn ? "🔊" : "🔇"}
            </button>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: LINE }} aria-label={`XP: ${xpInLevel} de ${xpToNext} pro nível ${level + 1}`}>
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, (xpInLevel / Math.max(1, xpToNext)) * 100)}%`, background: GOLD }}
            />
          </div>

          {progress.army.length > 0 && view !== "battle" && view !== "deploy" && view !== "story" && (
            <nav aria-label="Seções do jogo" className="mt-2 flex gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={view === tab.id}
                  onClick={() => {
                    setView(tab.id);
                    setMessage("");
                    setSellConfirmId(null);
                  }}
                  className="font-fantasy flex-1 px-2 py-2 text-sm font-bold tracking-wide uppercase"
                  style={{
                    borderBottom: `2px solid ${view === tab.id ? GOLD : LINE}`,
                    color: view === tab.id ? GOLD : DIM,
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          )}

          {message && (
            <p
              role="status"
              className="sticky top-2 z-30 mt-2 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm font-semibold shadow-2xl"
              style={{ borderColor: GOLD, background: "#33240f", color: BONE }}
            >
              <span>{named(message, playerName)}</span>
              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={() => setMessage("")}
                className="shrink-0 rounded-full px-1.5 font-black"
                style={{ color: GOLD }}
              >
                ✕
              </button>
            </p>
          )}
          {saveError && (
            <p role="alert" className="mt-2 text-sm" style={{ color: "#fda4af" }}>
              {saveError}
            </p>
          )}

          <main className="mt-2.5">
            {progress.army.length === 0
              ? renderStarter()
              : view === "map"
                ? renderMap()
                : view === "army"
                  ? renderArmy()
                  : view === "cronica"
                    ? renderCronica()
                    : view === "shop"
                    ? renderShop()
                    : view === "deploy"
                      ? renderDeploy()
                      : view === "battle"
                        ? renderBattle()
                        : renderStory()}
          </main>
        </header>

        {recruitModal}
        {relicDraftModal}
      </div>
    </OneScreen.Fill>
  );
}
