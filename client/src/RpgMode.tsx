import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { OneScreen } from "@hatch/space-sdk/client";
import { api } from "./api";
import mikuImg from "./assets/miku.webp";
import arenaImg from "./assets/campo-batalha.webp";
import guardiaoImg from "./assets/guardiao-violeta.webp";
import rainhaImg from "./assets/rainha-carmesim.webp";
import mapaImg from "./assets/mapa-sombrio.webp";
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
  fieldSlots,
  levelFromXp,
  nodeById,
  priceOf,
  setById,
  skillById,
  skillSlots,
  traitById,
  xpForLevel,
  type Character,
  type Chapter,
  type MapNode,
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

const BOSS_IMG: Record<Chapter["bossImage"], string> = {
  guardiao: guardiaoImg,
  rainha: rainhaImg,
  arena: arenaImg,
  miku: mikuImg,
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

// Paleta sombria do modo RPG (o clássico mantém o roxo neon).
const INK = "#0b0910";
const PANEL = "#171221";
const PANEL2 = "#201830";
const BONE = "#ece2cf";
const DIM = "#a99bc0";
const GOLD = "#c9a227";
const BLOOD = "#c81e3a";
const LINE = "#3a2b4d";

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
}

type View = "map" | "army" | "shop" | "story" | "deploy" | "battle";
type Buff = "mana" | "coins";

const BATTLE_KEY = "xadrez-rpg-batalha-v2";

function loadSavedBattle(): Battle | null {
  try {
    const raw = localStorage.getItem(BATTLE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Battle;
    if (!Array.isArray(parsed.board) || parsed.board.length !== 64) return null;
    if (!Array.isArray(parsed.ids) || parsed.ids.length !== 64) return null;
    if (!NODES.some((n) => n.id === parsed.nodeId)) return null;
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
  const army = (p.army ?? []).filter(
    (c) => c && c.type >= 1 && c.type <= 6 && typeof c.name === "string",
  );
  if (army.length > 0 && !army.some((c) => c.type === KING)) {
    army.unshift({
      id: "rei-zack", type: KING, name: "Zack", title: "o Rei Andarilho",
      rarity: "lendario", level: 1, xp: 0, trait: "inspirador",
    });
  }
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
    map: {
      currentNode: NODES.some((n) => n.id === map.currentNode) ? map.currentNode : "inicio",
      cleared,
      claimed: map.claimed ?? [],
    },
  };
}

export function RpgMode() {
  const [progress, setProgress] = useState<RpgProgress>(DEFAULT_PROGRESS);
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
    buff: Buff;
  } | null>(null);
  const [deployPick, setDeployPick] = useState<string | null>(null);
  const [starterPick, setStarterPick] = useState<string[]>([]);
  const [recruit, setRecruit] = useState<{
    candidates: Character[];
    claimId: string | null;
    nodeId: string | null;
    skipCoins: number;
    title: string;
  } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [promoMoves, setPromoMoves] = useState<Move[] | null>(null);
  const [targeting, setTargeting] = useState<{ skill: Skill; first: number | null } | null>(null);
  const [inspect, setInspect] = useState<Character | null>(null);
  const [thinking, setThinking] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmFlee, setConfirmFlee] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [tilt, setTilt] = useState(() => {
    const saved = Number(localStorage.getItem("xadrez-rpg-camera"));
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

  useEffect(() => {
    if (initializedRef.current || !saved.data) return;
    initializedRef.current = true;
    const clean = sanitizeProgress(saved.data.progress);
    progressRef.current = clean;
    setProgress(clean);
    setPanelNodeId(clean.map.currentNode);
    setLoaded(true);
  }, [saved.data]);

  useEffect(() => {
    if (battle) localStorage.setItem(BATTLE_KEY, JSON.stringify(battle));
    else localStorage.removeItem(BATTLE_KEY);
  }, [battle]);

  const level = levelFromXp(progress.xp);
  const equippedSet = setById(progress.equippedSet);
  const bossesCleared = progress.completed.length;
  const budget = fieldBudget(level, bossesCleared);
  const slots = fieldSlots(bossesCleared);
  const ownQueens = progress.army.filter((c) => c.type === QUEEN).length;
  const currentNode = nodeById(progress.map.currentNode);
  const battleNode = battle ? nodeById(battle.nodeId) : null;

  const nodeUnlocked = useCallback(
    (node: MapNode) =>
      progress.map.cleared.includes(node.id) ||
      !node.requires ||
      progress.map.cleared.includes(node.requires),
    [progress.map.cleared],
  );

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
      const req = node.requires ? nodeById(node.requires) : null;
      setMessage(
        req
          ? `Caminho bloqueado: vença "${req.title}" primeiro pra abrir essa estrada.`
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
    const king: Character = {
      id: "rei-zack", type: KING, name: "Zack", title: "o Rei Andarilho",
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
      army: [king, ...companions],
      map: { ...p.map, currentNode: current, cleared: [...cleared] },
    });
    setPanelNodeId(current);
    setMessage("Exército formado: rei e três companheiros. A viagem começa, Zack ⚔");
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
      ? { army: [...p.army, chosen] }
      : { coins: p.coins + recruit.skipCoins };
    if (node && recruit.claimId) {
      claimNode(node, patch, recruit.claimId);
    } else {
      updateProgress({ ...p, ...patch });
    }
    setMessage(
      chosen
        ? `${chosen.name}, ${chosen.title} (${CLASS_NAME[chosen.type]}), juntou-se ao seu exército!`
        : `Você dispensou os recrutas e ficou com ${recruit.skipCoins} moedas de espólio.`,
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
      claimNode(node, { xp: p.xp + 120 }, `event:${node.id}`);
      setMessage("O altar aceita a oferenda: +120 XP. Algo antigo aprova você.");
    } else if (choice === "altar-moedas" || choice === "eco-moedas") {
      const coins = choice === "eco-moedas" ? 200 : 150;
      claimNode(node, { coins: p.coins + coins }, `event:${node.id}`);
      setMessage(`+${coins} moedas. O reino sombrio paga bem quem sobrevive.`);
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
    const coins = node.treasureCoins ?? 100;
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

  // ---------- Loja ----------

  const buyCharacter = (itemId: string) => {
    const p = progressRef.current;
    const node = nodeById(p.map.currentNode);
    const item = node.shopStock?.find((i) => i.id === itemId);
    if (!item) return;
    const price = priceOf(item.type, item.rarity, item.level);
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
    });
    setMessage(`${character.name} foi dispensado por ${price} moedas. Que os deuses o guardem.`);
  };

  // ---------- Formação do exército (deployment) ----------

  const openDeploy = useCallback((node: MapNode) => {
    const p = progressRef.current;
    const king = p.army.find((c) => c.type === KING);
    setDeploy({
      nodeId: node.id,
      placed: king ? { 60: king.id } : {},
      buff: "mana",
    });
    setDeployPick(null);
    setMessage("");
    setStory(null);
    setView("deploy");
  }, []);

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
    const p = progressRef.current;
    const lvl = levelFromXp(p.xp);
    const maxBudget = fieldBudget(lvl, p.completed.length);
    const maxSlots = fieldSlots(p.completed.length);
    const king = p.army.find((c) => c.type === KING);
    if (!king) return;
    const sorted = [...p.army]
      .filter((c) => c.type !== KING)
      .sort((a, b) => (FIELD_COST[b.type] ?? 0) - (FIELD_COST[a.type] ?? 0) || b.level - a.level);
    const squad: Character[] = [king];
    let cost = 0;
    let queens = 0;
    for (const c of sorted) {
      const cCost = FIELD_COST[c.type] ?? 0;
      if (squad.length >= maxSlots) break;
      if (cost + cCost > maxBudget) continue;
      if (c.type === QUEEN && queens >= MAX_QUEENS) continue;
      squad.push(c);
      cost += cCost;
      if (c.type === QUEEN) queens++;
    }
    // Garante o mínimo de rei + 3 mesmo se o orçamento apertar.
    if (squad.length < 4) {
      for (const c of [...sorted].reverse()) {
        if (squad.length >= 4) break;
        if (!squad.some((s) => s.id === c.id)) squad.push(c);
      }
    }
    const ordered = [...squad].sort((a, b) => priority(a.type) - priority(b.type));
    const squares = formationSquares(ordered.map((c) => c.type), 1);
    const placed: Record<number, string> = {};
    ordered.forEach((c, i) => {
      const sq = squares[i];
      if (sq !== undefined) placed[sq] = c.id;
    });
    setDeploy({ ...deploy, placed });
    setDeployPick(null);
    setMessage("Formação automática pronta. Ajusta como quiser antes de começar.");
  };

  const onDeploySquare = (sq: number) => {
    if (!deploy) return;
    const p = progressRef.current;
    const occupantId = deploy.placed[sq];
    const occupant = occupantId ? p.army.find((c) => c.id === occupantId) : undefined;
    if (deployPick) {
      const picked = p.army.find((c) => c.id === deployPick);
      if (!picked) return;
      const alreadyPlaced = Object.entries(deploy.placed).find(([, id]) => id === picked.id);
      if (!alreadyPlaced) {
        if (Object.keys(deploy.placed).length >= slots && !occupant) {
          setMessage(`Seu exército em campo cabe ${slots} personagens (rei incluído). Vença bosses pra abrir mais vagas.`);
          return;
        }
        if (picked.type === QUEEN && deployQueens >= MAX_QUEENS) {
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
      placed[sq] = picked.id;
      setDeploy({ ...deploy, placed });
      setDeployPick(null);
      setMessage("");
      return;
    }
    if (occupant) {
      if (occupant.type === KING) {
        setDeployPick(occupant.id);
        setMessage("Rei selecionado: toca numa casa das suas duas fileiras pra mover ele.");
      } else {
        const placed = { ...deploy.placed };
        delete placed[sq];
        setDeploy({ ...deploy, placed });
      }
    }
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
    const set = setById(p.equippedSet);
    const lvl = levelFromXp(p.xp);
    const maxMana = 6 + set.manaMaxBonus + Math.floor((lvl - 1) / 2);
    const inspiradores = Math.min(2, chars.filter((c) => c.trait === "inspirador").length);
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
      mana: Math.min(maxMana, 3 + set.startManaBonus + inspiradores + (deploy.buff === "mana" ? 2 : 0)),
      maxMana,
      cooldowns: {},
      extraArmed: false,
      freezeArmed: false,
      hint: null,
      log: [
        `⚔ ${node.title} — ${node.enemyName ?? "O inimigo"} entrou em campo com ${enemies.length} personagens.`,
        `Seu exército: ${chars.length} personagens, custo ${deployCost}/${budget}, ${deployQueens} dama(s).`,
        deploy.buff === "mana" ? "Estratégia agressiva: +2 de mana inicial." : "Estratégia cautelosa: +30 moedas se vencer.",
      ],
      status: "playing",
      endReason: null,
      rewarded: false,
      reward: null,
      coinBonus: deploy.buff === "coins" ? 30 : 0,
      lootCoins: 0,
      bossMoves: 0,
      playerMoves: 0,
      lastMove: null,
      capturesById: {},
      fallenIds: [],
      promoted: {},
    };
    updateProgress({ ...p, battles: p.battles + 1 });
    setBattle(b);
    setDeploy(null);
    setSelected(null);
    setTargeting(null);
    setPromoMoves(null);
    setInspect(null);
    setConfirmFlee(false);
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
      if (status === "won") {
        const factor = firstClear ? 1 : 0.4;
        xp = Math.round((node.rewardXp ?? 60) * factor * (1 + set.xpBonusPct / 100));
        const sortudos = b.deployedIds.filter(
          (id) => p.army.find((c) => c.id === id)?.trait === "sortudo",
        ).length;
        coins += Math.round((node.rewardCoins ?? 60) * factor) + b.coinBonus + sortudos * 15;
      } else if (status === "draw") {
        xp = Math.round((node.rewardXp ?? 60) * 0.25);
        coins += Math.round((node.rewardCoins ?? 60) * 0.25);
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
      const next: RpgProgress = {
        ...p,
        xp: nextXp,
        coins: p.coins + coins,
        army,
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
      updateProgress(next);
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
        },
      };
    },
    [updateProgress],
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
      if (move.captured !== 0 && moverId) {
        capturesById[moverId] = (capturesById[moverId] ?? 0) + 1;
        if (mover?.trait === "furia") manaGain += 1;
        if (mover?.trait === "saqueador") loot += 6;
      }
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
    [checkEnd, charOf],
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
      if (Math.random() < (node.blunderChance ?? 0.2)) {
        move = legal[Math.floor(Math.random() * legal.length)];
      } else {
        const engine = findBestMove(clonePosition(pos), ["rpg"], node.thinkMs ?? 300);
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
      let next: Battle = {
        ...withPos(snapshot, pos),
        ids,
        sanList: [...snapshot.sanList, san],
        bossMoves: snapshot.bossMoves + 1,
        lastMove: { from: move.from, to: move.to },
        fallenIds,
      };
      next = pushLog(
        next,
        `${mover?.name ?? node.enemyName ?? "Inimigo"}: ${san}${capturedChar ? ` 💥 derrubou ${capturedChar.name}` : ""}`,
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
      if (
        next.status === "playing" &&
        (node.bossReviveEvery ?? 0) > 0 &&
        next.bossMoves % (node.bossReviveEvery ?? 1) === 0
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
  }, [battle, view, checkEnd, charOf, filterQueenPromo]);

  // ---------- Skills ----------

  const skillCost = (skill: Skill) =>
    Math.max(1, skill.manaCost - equippedSet.skillDiscount);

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
    const cost = skillCost(skill);
    const board = [...b.board];
    const ids = [...b.ids];
    const promoted = { ...b.promoted };
    let logLine = "";
    if (skill.id === "reviver") {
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
    let next: Battle = {
      ...b,
      board,
      ids,
      promoted,
      ep: -1,
      mana: b.mana - cost,
      cooldowns: { ...b.cooldowns, [skill.id]: skill.cooldown },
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
        else setMessage("Eco do Peão: escolha uma casa vazia da sua metade do tabuleiro.");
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
        } else setMessage("Tempestade Carmesim só atinge peão, cavalo ou bispo inimigo.");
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
    if (enemy && c.name.startsWith("Miku")) return mikuImg;
    if (enemy && c.name.includes("Rainha Carmesim")) return rainhaImg;
    if (
      enemy &&
      (c.name.includes("Sentinela") || c.name.includes("Guardião") || c.name.includes("Vigia"))
    )
      return guardiaoImg;
    return PORTRAIT[c.type] ?? retratoPeao;
  };

  const characterCard = (
    c: Character,
    opts: { enemy?: boolean; action?: ReactNode; dimmed?: boolean } = {},
  ) => {
    const trait = traitById(c.trait);
    const xpNow = c.xp - charXpForLevel(c.level);
    const xpNext = charXpForLevel(c.level + 1) - charXpForLevel(c.level);
    return (
      <div
        className="flex gap-3 rounded-xl border p-2.5"
        style={{
          background: PANEL,
          borderColor: RARITY_COLOR[c.rarity],
          opacity: opts.dimmed ? 0.55 : 1,
        }}
      >
        <img
          src={portraitOf(c, opts.enemy ?? false)}
          alt={`Retrato de ${c.name}`}
          className="h-16 w-14 shrink-0 rounded-lg object-cover object-top"
          style={{
            border: `2px solid ${RARITY_COLOR[c.rarity]}`,
            filter: opts.enemy ? "sepia(0.45) hue-rotate(-18deg) brightness(0.9)" : undefined,
          }}
        />
        <div className="min-w-0 flex-1">
          <p className="font-fantasy truncate text-[15px] font-bold" style={{ color: BONE }}>
            {GLYPH[c.type]} {c.name}
          </p>
          <p className="truncate text-xs" style={{ color: DIM }}>
            {c.title} · {CLASS_NAME[c.type]} Nv. {c.level}
          </p>
          <p className="text-xs font-semibold" style={{ color: RARITY_COLOR[c.rarity] }}>
            {RARITY_LABEL[c.rarity]}
            <span style={{ color: DIM }}>
              {" "}· custo de campo {FIELD_COST[c.type] ?? 0} · {trait.icon} {trait.name}
            </span>
          </p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full" style={{ background: LINE }}>
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(100, (xpNow / Math.max(1, xpNext)) * 100)}%`,
                background: GOLD,
              }}
            />
          </div>
          {opts.action}
        </div>
      </div>
    );
  };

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
        className="rounded-2xl border p-4"
        style={{ background: PANEL, borderColor: LINE }}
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
                  className="flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 text-xs"
                  style={{ borderColor: LINE, background: PANEL2, color: BONE }}
                  title={`${c.name} — ${CLASS_NAME[c.type]} Nv. ${c.level}`}
                >
                  <img
                    src={portraitOf(c, true)}
                    alt=""
                    className="h-6 w-6 rounded-full object-cover object-top"
                    style={{ filter: "sepia(0.45) hue-rotate(-18deg) brightness(0.9)" }}
                  />
                  {GLYPH[c.type]} {c.name} · Nv. {c.level}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs" style={{ color: DIM }}>
              Recompensa{panelCleared ? " de revanche (40%)" : ""}: {node.rewardXp} XP ·{" "}
              {node.rewardCoins} moedas
              {node.recruitReward && !panelCleared ? " · recruta um personagem ao vencer" : ""}
              {(node.bossReviveEvery ?? 0) > 0
                ? ` · poder do boss: revive um peão eco a cada ${node.bossReviveEvery} lances`
                : ""}
            </p>
          </div>
        )}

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
                  style={{ background: `linear-gradient(135deg, #4c1d95, ${BLOOD})` }}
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
                        <img src={portraitOf(c, false)} alt="" className="h-6 w-6 rounded-full object-cover object-top" />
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

  const renderMap = () => {
    const tokenNode = travelTo ? nodeById(travelTo) : currentNode;
    const edges: Array<[MapNode, MapNode]> = [];
    const seen = new Set<string>();
    for (const node of NODES) {
      for (const nb of node.neighbors) {
        const key = [node.id, nb].sort().join("-");
        if (seen.has(key)) continue;
        seen.add(key);
        edges.push([node, nodeById(nb)]);
      }
    }
    return (
      <div className="flex flex-col gap-3">
        <div
          ref={mapScrollRef}
          className="overflow-auto rounded-2xl border"
          style={{ borderColor: LINE, maxHeight: "62dvh", background: INK }}
          aria-label="Mapa das terras sombrias — clique num nó vizinho pra viajar"
        >
          <div
            className="relative"
            style={{ width: "min(1150px, 270%)", aspectRatio: "3 / 2" }}
          >
            <img
              src={mapaImg}
              alt="Mapa sombrio: floresta morta, pântano, ruínas, castelo carmesim e castelo negro nas montanhas"
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
            />
            <div className="absolute inset-0" style={{ background: "rgba(11,9,16,0.18)" }} />
            <svg
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 100 66.667"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {edges.map(([a, b]) => {
                const open = nodeUnlocked(a) && nodeUnlocked(b);
                return (
                  <line
                    key={`${a.id}-${b.id}`}
                    x1={a.x}
                    y1={(a.y * 66.667) / 100}
                    x2={b.x}
                    y2={(b.y * 66.667) / 100}
                    stroke={open ? GOLD : "#5b4a73"}
                    strokeWidth={open ? 0.55 : 0.4}
                    strokeDasharray="1.6 1.1"
                    opacity={open ? 0.9 : 0.55}
                  />
                );
              })}
            </svg>
            {NODES.map((node) => {
              const unlocked = nodeUnlocked(node);
              const cleared = progress.map.cleared.includes(node.id);
              const isCurrent = node.id === currentNode.id;
              const reachable = currentNode.neighbors.includes(node.id) && unlocked && !travelTo;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => onNodeClick(node)}
                  aria-label={`${node.title}${cleared ? ", concluído" : ""}${unlocked ? "" : ", bloqueado"}${isCurrent ? ", você está aqui" : reachable ? ", viajar até aqui" : ""}`}
                  className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                  style={{ left: `${node.x}%`, top: `${node.y}%`, minHeight: 0 }}
                >
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-full text-lg shadow-lg"
                    style={{
                      background: isCurrent
                        ? GOLD
                        : node.kind === "boss"
                          ? BLOOD
                          : cleared
                            ? "#2e4a2e"
                            : PANEL,
                      color: isCurrent ? "#1a1206" : BONE,
                      border: `2px solid ${reachable ? GOLD : isCurrent ? BONE : LINE}`,
                      opacity: unlocked ? 1 : 0.45,
                      boxShadow: reachable ? `0 0 14px ${GOLD}` : undefined,
                    }}
                  >
                    {cleared && !isCurrent ? "✓" : unlocked ? NODE_ICON[node.kind] : "🔒"}
                  </span>
                  <span
                    className="mt-0.5 rounded px-1.5 py-px text-[10px] leading-tight font-bold whitespace-nowrap"
                    style={{ background: "rgba(11,9,16,0.78)", color: BONE }}
                  >
                    {node.title}
                  </span>
                </button>
              );
            })}
            {/* Token do Zack viajando pelo mapa */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-20 -translate-x-1/2"
              style={{
                left: `${tokenNode.x}%`,
                top: `calc(${tokenNode.y}% - 44px)`,
                transition: "left 0.75s ease-in-out, top 0.75s ease-in-out",
              }}
            >
              <img
                src={retratoRei}
                alt=""
                className="h-11 w-11 rounded-full object-cover object-top shadow-xl"
                style={{ border: `3px solid ${GOLD}` }}
              />
            </div>
          </div>
        </div>
        <p className="text-xs" style={{ color: DIM }}>
          Clique num nó vizinho brilhando pra viajar pela estrada. Arraste o mapa pra explorar —
          o castelo negro, lá no topo, é onde a Miku espera.
        </p>
        {renderNodePanel()}
      </div>
    );
  };

  const renderSetsAndSkills = () => (
    <>
      <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>Sets do Rei</h3>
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

      <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
          Skills <span className="text-sm" style={{ color: DIM }}>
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
                        setMessage(`Você só equipa ${skillSlots(levelFromXp(p.xp))} skills. Desequipa uma primeiro.`);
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
      <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
        <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
          Seu exército · {progress.army.length} personagens
        </h3>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: DIM }}>
          Em campo cabem <strong style={{ color: BONE }}>{slots} personagens</strong> com custo
          total até <strong style={{ color: BONE }}>{budget}</strong> — e no máximo{" "}
          <strong style={{ color: GOLD }}>2 damas</strong> (Lei das Duas Coroas, vale pros dois
          lados). Você tem {ownQueens} dama(s). Compre mais na loja e recrute pela viagem pra
          crescer.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {[...progress.army]
            .sort((a, b) => priority(a.type) - priority(b.type) || b.level - a.level)
            .map((c) => (
              <div key={c.id}>
                {characterCard(c, {
                  action: (
                    <p className="mt-1 text-xs" style={{ color: DIM }}>
                      {traitById(c.trait).icon} {traitById(c.trait).description}
                    </p>
                  ),
                })}
              </div>
            ))}
        </div>
      </section>
      {renderSetsAndSkills()}
      <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
        <p className="text-sm" style={{ color: DIM }}>
          Batalhas: {progress.battles} · Vitórias: {progress.wins} · Bosses vencidos:{" "}
          {progress.completed.length}/6
        </p>
        {confirmReset ? (
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                updateProgress({ ...DEFAULT_PROGRESS, map: { currentNode: "inicio", cleared: ["inicio"], claimed: [] } });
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
        <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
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
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {stock.map((item) => {
                const price = priceOf(item.type, item.rarity, item.level);
                const asChar: Character = {
                  id: item.id, type: item.type, name: item.name, title: item.title,
                  rarity: item.rarity, level: item.level, xp: charXpForLevel(item.level),
                  trait: item.trait,
                };
                return (
                  <div key={item.id}>
                    {characterCard(asChar, {
                      action: (
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="text-xs" style={{ color: DIM }}>
                            {traitById(item.trait).icon} {traitById(item.trait).description}
                          </span>
                          <button
                            type="button"
                            onClick={() => buyCharacter(item.id)}
                            disabled={progress.coins < price}
                            className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-bold disabled:opacity-40"
                            style={{ background: GOLD, color: "#1a1206" }}
                          >
                            Alistar · {price} 🪙
                          </button>
                        </div>
                      ),
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
          <h3 className="font-fantasy text-lg font-bold" style={{ color: BONE }}>
            "O que vai vender, estranho?"
          </h3>
          <p className="mt-1 text-sm" style={{ color: DIM }}>
            O mercador compra qualquer companheiro por metade do valor. O rei nunca sai, e o
            exército nunca fica abaixo de rei + 3.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {progress.army
              .filter((c) => c.type !== KING)
              .map((c) => (
                <div key={c.id}>
                  {characterCard(c, {
                    action: (
                      <button
                        type="button"
                        onClick={() => sellCharacter(c)}
                        className="mt-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold"
                        style={{ borderColor: LINE, color: BONE }}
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
    <span className="relative flex items-center justify-center" aria-hidden="true">
      <img
        src={portraitOf(c, enemy)}
        alt=""
        draggable={false}
        className="rounded-full object-cover object-top shadow-md"
        style={{
          width: opts.small ? "78%" : "86%",
          aspectRatio: "1",
          border: `2px solid ${enemy ? BLOOD : GOLD}`,
          filter: enemy ? "sepia(0.45) hue-rotate(-18deg) brightness(0.92)" : undefined,
          transform: tilt > 0 ? `rotateX(${-tilt * 0.55}deg)` : undefined,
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
          className="absolute -top-0.5 -left-0.5 rounded-full px-1 text-[9px] font-black"
          style={{ background: "rgba(11,9,16,0.85)", color: BONE }}
        >
          {c.level}
        </span>
      )}
    </span>
  );

  const boardShell = (children: ReactNode, label: string) => (
    <div className="board-wrap relative mx-auto" style={{ perspective: "900px" }}>
      <div
        className="board-size grid grid-cols-8 grid-rows-8 overflow-hidden rounded-lg"
        role="grid"
        aria-label={label}
        style={{
          transform: tilt > 0 ? `rotateX(${tilt}deg)` : undefined,
          transformStyle: "preserve-3d",
          boxShadow: "0 24px 60px rgba(0,0,0,0.75)",
          outline: `4px solid #241a30`,
        }}
      >
        {children}
      </div>
    </div>
  );

  const squareBg = (row: number, file: number, highlight: string | null) => {
    if (highlight) return highlight;
    return (row + file) % 2 === 0 ? "#a89a7d" : "#3b2f4a";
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
    const placedIds = new Set(Object.values(deploy.placed));
    const bench = progress.army.filter((c) => !placedIds.has(c.id));
    const ready =
      deployChars.length >= 4 && deployCost <= budget && deployQueens <= MAX_QUEENS;
    return (
      <div className="flex flex-col gap-3">
        <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
          <p className="text-xs font-semibold tracking-wide uppercase" style={{ color: BLOOD }}>
            ⚔ {node.place}
          </p>
          <h3 className="font-fantasy text-xl font-bold" style={{ color: BONE }}>
            Formação contra {node.enemyName ?? node.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed" style={{ color: DIM }}>
            Monte seu exército nas suas duas fileiras: rei obrigatório, mínimo de 3 companheiros,
            custo até <strong style={{ color: BONE }}>{budget}</strong>, até{" "}
            <strong style={{ color: BONE }}>{slots} personagens</strong> e no máximo{" "}
            <strong style={{ color: GOLD }}>2 damas</strong> — o inimigo segue a mesma lei (
            {enemies.length} personagens, custo {enemyBudget(node)}).
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-bold">
            <span
              className="rounded-full border px-3 py-1"
              style={{
                borderColor: deployCost > budget ? BLOOD : LINE,
                color: deployCost > budget ? "#fda4af" : BONE,
              }}
            >
              Custo {deployCost}/{budget}
            </span>
            <span className="rounded-full border px-3 py-1" style={{ borderColor: LINE, color: BONE }}>
              Em campo {deployChars.length}/{slots}
            </span>
            <span
              className="rounded-full border px-3 py-1"
              style={{ borderColor: deployQueens > MAX_QUEENS ? BLOOD : GOLD, color: GOLD }}
            >
              ♛ Damas {deployQueens}/{MAX_QUEENS}
            </span>
            <span className="rounded-full border px-3 py-1" style={{ borderColor: LINE, color: DIM }}>
              No acampamento: {bench.length}
            </span>
          </div>
        </section>

        <div
          className="rounded-2xl border p-3"
          style={{
            borderColor: LINE,
            backgroundImage: `linear-gradient(rgba(11,9,16,0.72), rgba(11,9,16,0.88)), url(${arenaImg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {boardShell(
            Array.from({ length: 64 }, (_, sq) => {
              const row = sq >> 3;
              const file = sq & 7;
              const enemy = enemyAt.get(sq);
              const ownId = deploy.placed[sq];
              const own = ownId ? progress.army.find((c) => c.id === ownId) : undefined;
              const isDeployZone = sq >= 48;
              const highlight = deployPick && isDeployZone
                ? (row + file) % 2 === 0
                  ? "#cbbd8f"
                  : "#57456e"
                : null;
              return (
                <button
                  key={sq}
                  type="button"
                  role="gridcell"
                  aria-label={`${squareName(sq)}${enemy ? `, inimigo ${enemy.name}` : ""}${own ? `, seu ${own.name}` : ""}${isDeployZone ? ", zona de formação" : ""}`}
                  onClick={() => isDeployZone && onDeploySquare(sq)}
                  className="relative flex items-center justify-center"
                  style={{ background: squareBg(row, file, highlight), minHeight: 0 }}
                >
                  {file === 0 && (
                    <span aria-hidden="true" className="absolute top-0.5 left-1 text-[10px] font-bold" style={{ color: (row + file) % 2 === 0 ? "#3b2f4a" : "#a89a7d" }}>
                      {8 - row}
                    </span>
                  )}
                  {enemy && tokenView(enemy, true)}
                  {own && tokenView(own, false)}
                </button>
              );
            }),
            "Tabuleiro de formação do exército",
          )}
          <p className="mt-2 text-center text-xs" style={{ color: DIM }}>
            Toque num companheiro do acampamento e depois numa casa das suas duas fileiras.
            Toque num personagem em campo pra tirar ele (o rei fica).
          </p>
        </div>

        <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
          <h4 className="font-fantasy font-bold" style={{ color: BONE }}>
            Acampamento {deployPick ? "· escolha a casa no tabuleiro" : ""}
          </h4>
          {bench.length === 0 ? (
            <p className="mt-1 text-sm" style={{ color: DIM }}>
              Todo mundo em campo. Compre ou recrute mais personagens pra ter reserva.
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {bench.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={deployPick === c.id}
                  onClick={() => setDeployPick(deployPick === c.id ? null : c.id)}
                  className="flex items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 text-xs font-semibold"
                  style={{
                    borderColor: deployPick === c.id ? GOLD : RARITY_COLOR[c.rarity],
                    background: deployPick === c.id ? "#2a2110" : PANEL2,
                    color: BONE,
                  }}
                >
                  <img src={portraitOf(c, false)} alt="" className="h-7 w-7 rounded-full object-cover object-top" />
                  {GLYPH[c.type]} {c.name} · Nv. {c.level} · custo {FIELD_COST[c.type]}
                </button>
              ))}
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
            <div className="flex overflow-hidden rounded-xl border" style={{ borderColor: LINE }} role="group" aria-label="Estratégia inicial">
              <button
                type="button"
                aria-pressed={deploy.buff === "mana"}
                onClick={() => setDeploy({ ...deploy, buff: "mana" })}
                className="px-3 py-2.5 text-sm font-semibold"
                style={{
                  background: deploy.buff === "mana" ? BLOOD : PANEL2,
                  color: deploy.buff === "mana" ? "#fff" : DIM,
                }}
              >
                Agressiva +2 mana
              </button>
              <button
                type="button"
                aria-pressed={deploy.buff === "coins"}
                onClick={() => setDeploy({ ...deploy, buff: "coins" })}
                className="px-3 py-2.5 text-sm font-semibold"
                style={{
                  background: deploy.buff === "coins" ? GOLD : PANEL2,
                  color: deploy.buff === "coins" ? "#1a1206" : DIM,
                }}
              >
                Cautelosa +30 🪙
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={startBattle}
            disabled={!ready}
            className="font-fantasy mt-3 w-full rounded-xl px-5 py-3 text-lg font-black text-white disabled:opacity-40"
            style={{ background: `linear-gradient(135deg, ${BLOOD}, #7f1d1d)` }}
          >
            ⚔ Começar a batalha ({deployChars.length} x {enemies.length})
          </button>
          {!ready && (
            <p className="mt-1 text-center text-xs" style={{ color: DIM }}>
              {deployChars.length < 4
                ? "Falta gente: rei + no mínimo 3 companheiros."
                : deployCost > budget
                  ? "Custo acima do orçamento de campo."
                  : "Lei das Duas Coroas: tire a terceira dama."}
            </p>
          )}
          <button
            type="button"
            onClick={() => setView("map")}
            className="mt-2 w-full text-sm underline"
            style={{ color: DIM }}
          >
            Voltar ao mapa sem lutar
          </button>
        </section>
      </div>
    );
  };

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

    return (
      <div className="flex flex-col gap-3">
        <section
          className="rounded-2xl border p-3"
          style={{
            borderColor: LINE,
            backgroundImage: `linear-gradient(rgba(11,9,16,0.66), rgba(11,9,16,0.9)), url(${arenaImg})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-fantasy font-bold" style={{ color: BONE }}>
              {node.title}
              <span className="ml-2 text-sm font-semibold" style={{ color: DIM }}>
                {aliveOwn} x {aliveEnemy} em campo · ♛ {queensOnBoard(b, 1)} x {queensOnBoard(b, -1)}
              </span>
            </p>
            <p role="status" className="text-sm font-bold" style={{ color: GOLD }}>
              {b.status === "won"
                ? "Vitória!"
                : b.status === "lost"
                  ? "Derrota"
                  : b.status === "draw"
                    ? "Empate"
                    : thinking
                      ? `${node.enemyName ?? "Inimigo"} pensando…`
                      : b.turn === 1
                        ? checkSq >= 0
                          ? "Xeque! Sua vez"
                          : "Sua vez, Zack"
                        : "Vez do inimigo"}
            </p>
          </div>

          {boardShell(
            Array.from({ length: 64 }, (_, sq) => {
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
                    ? "#8a6d1f"
                    : isHint
                      ? "#14532d"
                      : isLast
                        ? (row + file) % 2 === 0
                          ? "#cbbd8f"
                          : "#57456e"
                        : null;
              return (
                <button
                  key={sq}
                  type="button"
                  role="gridcell"
                  aria-label={`${squareName(sq)}${character ? `, ${character.name}, ${CLASS_NAME[Math.abs(piece)]} ${piece > 0 ? "seu" : "inimigo"}` : ""}${dest ? ", lance possível" : ""}`}
                  onClick={() => onBattleSquare(sq)}
                  className="relative flex items-center justify-center"
                  style={{ background: squareBg(row, file, highlight), minHeight: 0 }}
                >
                  {file === 0 && (
                    <span aria-hidden="true" className="absolute top-0.5 left-1 text-[10px] font-bold" style={{ color: (row + file) % 2 === 0 ? "#3b2f4a" : "#a89a7d" }}>
                      {8 - row}
                    </span>
                  )}
                  {row === 7 && (
                    <span aria-hidden="true" className="absolute right-1 bottom-0.5 text-[10px] font-bold" style={{ color: (row + file) % 2 === 0 ? "#3b2f4a" : "#a89a7d" }}>
                      {"abcdefgh"[file]}
                    </span>
                  )}
                  {dest && !dest.captured && (
                    <span aria-hidden="true" className="absolute h-[26%] w-[26%] rounded-full" style={{ background: "rgba(11,9,16,0.45)" }} />
                  )}
                  {dest && dest.captured !== 0 && (
                    <span aria-hidden="true" className="absolute inset-[2%] rounded-full border-4" style={{ borderColor: "rgba(200,30,58,0.85)" }} />
                  )}
                  {character && piece !== 0 && tokenView(
                    { ...character, type: Math.abs(piece) },
                    piece < 0,
                  )}
                </button>
              );
            }),
            "Tabuleiro de batalha",
          )}

          {/* Promoção (Lei das Duas Coroas pode barrar a dama) */}
          {promoMoves && (
            <div className="mt-3 rounded-xl border p-3 text-center" style={{ background: PANEL, borderColor: GOLD }}>
              <p className="font-fantasy font-bold" style={{ color: BONE }}>
                Ascensão do peão — vira o quê?
              </p>
              {queensOnBoard(b, 1) >= MAX_QUEENS && (
                <p className="text-xs" style={{ color: GOLD }}>
                  Lei das Duas Coroas: você já tem 2 damas em campo, promoção pra dama está barrada.
                </p>
              )}
              <div className="mt-2 flex justify-center gap-2">
                {promoMoves.map((move) => (
                  <button
                    key={move.promo}
                    type="button"
                    aria-label={`Promover para ${CLASS_NAME[move.promo]}`}
                    onClick={() => doPlayerMove(move)}
                    className="flex w-16 flex-col items-center gap-1 rounded-xl border p-2"
                    style={{ borderColor: LINE, background: PANEL2, color: BONE }}
                  >
                    <img src={PORTRAIT[move.promo]} alt="" className="h-10 w-10 rounded-full object-cover object-top" style={{ border: `2px solid ${GOLD}` }} />
                    <span className="text-xs font-semibold">{CLASS_NAME[move.promo]}</span>
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setPromoMoves(null)} className="mt-2 text-sm underline" style={{ color: DIM }}>
                Cancelar
              </button>
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-2">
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
                  className="px-3 py-1.5 text-xs font-bold"
                  style={{
                    background: tilt === cam.value ? GOLD : PANEL,
                    color: tilt === cam.value ? "#1a1206" : DIM,
                  }}
                >
                  {cam.label}
                </button>
              ))}
            </div>
            {fallenNames.length > 0 && (
              <p className="text-right text-xs" style={{ color: DIM }}>
                Caídos: {fallenNames.join(", ")} (voltam ao acampamento)
              </p>
            )}
          </div>
        </section>

        {inspect && (
          <section aria-label={`Ficha de ${inspect.name}`}>
            {characterCard(inspect, {
              enemy: b.enemies.some((c) => c.id === inspect.id),
              action: (
                <p className="mt-1 text-xs" style={{ color: DIM }}>
                  {traitById(inspect.trait).icon} {traitById(inspect.trait).name}:{" "}
                  {traitById(inspect.trait).description}
                </p>
              ),
            })}
          </section>
        )}

        {/* Mana e skills */}
        <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
          <div className="flex items-center justify-between">
            <p className="font-fantasy font-bold" style={{ color: BONE }}>
              Mana {b.mana}/{b.maxMana}
              {b.extraArmed ? " · ⚡ impulso armado" : ""}
              {b.freezeArmed ? " · ❄ congelamento armado" : ""}
            </p>
            <p className="text-xs" style={{ color: DIM }}>+1 por lance seu, +1 ao capturar</p>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full" style={{ background: LINE }}>
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${(b.mana / Math.max(1, b.maxMana)) * 100}%`, background: "#7c3aed" }}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                  className="rounded-xl border p-2.5 text-left disabled:opacity-40"
                  style={{
                    borderColor: targeting?.skill.id === id ? GOLD : LINE,
                    background: PANEL2,
                    color: BONE,
                  }}
                >
                  <span className="font-fantasy block text-sm font-bold">
                    {skill.icon} {skill.name}
                  </span>
                  <span className="text-xs" style={{ color: DIM }}>
                    {cd > 0 ? `recarga: ${cd} lance(s)` : `${cost} mana`}
                  </span>
                </button>
              );
            })}
          </div>
          {targeting && (
            <button
              type="button"
              onClick={() => {
                setTargeting(null);
                setMessage("");
              }}
              className="mt-2 text-sm underline"
              style={{ color: DIM }}
            >
              Cancelar {targeting.skill.name}
            </button>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {b.status === "playing" &&
              (confirmFlee ? (
                <>
                  <button type="button" onClick={flee} className="rounded-xl px-4 py-2.5 font-bold text-white" style={{ background: BLOOD }}>
                    Confirmar fuga (conta como derrota)
                  </button>
                  <button type="button" onClick={() => setConfirmFlee(false)} className="rounded-xl border px-4 py-2.5 font-semibold" style={{ borderColor: LINE, color: BONE }}>
                    Continuar lutando
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setConfirmFlee(true)} className="rounded-xl border px-4 py-2.5 font-semibold" style={{ borderColor: LINE, color: BONE }}>
                  Fugir da batalha
                </button>
              ))}
          </div>
        </section>

        {/* Registro da batalha */}
        <section className="rounded-2xl border p-4" style={{ background: PANEL, borderColor: LINE }}>
          <h4 className="font-fantasy font-bold" style={{ color: BONE }}>Crônica da batalha</h4>
          <ol className="mt-1 flex max-h-36 flex-col gap-0.5 overflow-y-auto text-sm" style={{ color: DIM }}>
            {[...b.log].reverse().map((line, i) => (
              <li key={`${i}-${line}`} style={i === 0 ? { color: BONE } : undefined}>
                {line}
              </li>
            ))}
          </ol>
        </section>

        {/* Fim de batalha */}
        {b.status !== "playing" && reward && (
          <section
            className="rounded-2xl border-2 p-4 text-center"
            style={{ background: PANEL, borderColor: b.status === "won" ? GOLD : BLOOD }}
            aria-label="Resultado da batalha"
          >
            <p className="font-fantasy text-2xl font-black" style={{ color: BONE }}>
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
                Nova skill desbloqueada: {skillById(reward.unlockedSkill)?.icon}{" "}
                {skillById(reward.unlockedSkill)?.name} — equipa no Exército!
              </p>
            )}
            {reward.unlockedSet && (
              <p className="mt-1 font-semibold" style={{ color: GOLD }}>
                Set Lenda Roxa desbloqueado! Equipa no Exército, campeão.
              </p>
            )}
            {reward.charGains.length > 0 && (
              <p className="mt-2 text-sm" style={{ color: DIM }}>
                {reward.charGains
                  .map((g) => `${g.name} +${g.xp} XP${g.levelUp ? ` (Nv. ${g.levelUp}!)` : ""}`)
                  .join(" · ")}
              </p>
            )}
            <div className="mt-3 flex flex-wrap justify-center gap-2">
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
                style={{ background: `linear-gradient(135deg, #4c1d95, ${BLOOD})` }}
              >
                Voltar ao mapa
              </button>
            </div>
          </section>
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
      line?.who === "miku"
        ? "Miku"
        : line?.who === "boss"
          ? story.chapter.bossName
          : line?.who === "zack"
            ? "Zack"
            : "Crônica";
    const speakerImg =
      line?.who === "miku"
        ? mikuImg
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
        <div className="relative">
          <img
            src={BOSS_IMG[story.chapter.bossImage]}
            alt={story.chapter.bossName}
            className="h-64 w-full object-cover object-top sm:h-80"
          />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(to top, rgba(11,9,16,0.95), transparent 55%)" }}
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
                <p className="leading-relaxed" style={{ color: BONE }}>{line.text}</p>
              </div>
            </div>
          )}
          <div className="mt-4 flex gap-2">
            {story.line < lines.length - 1 ? (
              <button
                type="button"
                onClick={() => setStory({ ...story, line: story.line + 1 })}
                className="font-fantasy flex-1 rounded-xl px-4 py-3 font-bold text-white"
                style={{ background: `linear-gradient(135deg, #4c1d95, ${BLOOD})` }}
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
            <img src={mapaImg} alt="As terras sombrias" className="h-44 w-full object-cover object-bottom sm:h-56" />
            <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(11,9,16,0.96), transparent 60%)" }} />
            <div className="absolute right-4 bottom-3 left-4">
              <h3 className="font-fantasy text-2xl font-black text-white">
                Crônicas do Tabuleiro Sombrio
              </h3>
              <p className="text-sm" style={{ color: BONE }}>
                Ninguém começa com o exército completo, Zack. Você é o rei — escolha{" "}
                <strong>3 companheiros</strong> pra começar a viagem. O resto a gente compra na
                loja e recruta pelo caminho. E a Lei das Duas Coroas vale pra todo mundo: no
                máximo 2 damas em campo.
              </p>
            </div>
          </div>
        </section>
        <div className="grid gap-2 sm:grid-cols-2">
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
                className="rounded-xl text-left"
                style={{
                  outline: picked ? `3px solid ${GOLD}` : "none",
                  outlineOffset: 2,
                  minHeight: 0,
                }}
              >
                {characterCard(asChar, {
                  action: (
                    <p className="mt-1 text-xs" style={{ color: picked ? GOLD : DIM }}>
                      {picked ? "✓ No seu exército · " : ""}{s.flavor}
                    </p>
                  ),
                })}
              </button>
            );
          })}
        </div>
        <section className="rounded-2xl border p-4 text-center" style={{ background: PANEL, borderColor: LINE }}>
          <p className="font-semibold" style={{ color: BONE }}>
            Escolhidos: {starterPick.length}/3 · custo de campo {cost}/10
            {cost > 10 ? " — acima do orçamento inicial, troca alguém pesado" : ""}
          </p>
          <button
            type="button"
            disabled={starterPick.length !== 3 || cost > 10}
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
              : "Acendendo as tochas do castelo…"}
          </p>
        </div>
      </OneScreen.Fill>
    );
  }

  const xpInLevel = progress.xp - xpForLevel(level);
  const xpToNext = xpForLevel(level + 1) - xpForLevel(level);
  const atShop = currentNode.kind === "loja";
  const tabs: Array<{ id: View; label: string }> = [
    { id: "map", label: "🗺 Mapa" },
    { id: "army", label: `⚔ Exército (${progress.army.length})` },
    { id: "shop", label: atShop ? "🪙 Loja" : "🪙 Loja (viaje até uma)" },
  ];

  return (
    <OneScreen.Fill scroll>
      <div className="min-h-full px-3 pt-3 pb-6 sm:px-4" style={{ background: INK, color: BONE }}>
        <header className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-fantasy text-xl leading-tight font-black sm:text-2xl">
                Crônicas do Tabuleiro Sombrio
              </h2>
              <p className="text-xs" style={{ color: DIM }}>
                Xadrez 2.0 · cada peça é um personagem · Lei das Duas Coroas: máx. 2 damas em campo
              </p>
            </div>
            <div className="text-right text-sm font-bold">
              <p>
                Nv. {level} · {progress.coins} 🪙 · ♛ {ownQueens}/{MAX_QUEENS}
              </p>
              <p className="text-xs font-semibold" style={{ color: DIM }}>
                campo: {slots} vagas · custo até {budget}
              </p>
            </div>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full" style={{ background: LINE }} aria-label={`XP: ${xpInLevel} de ${xpToNext} pro nível ${level + 1}`}>
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, (xpInLevel / Math.max(1, xpToNext)) * 100)}%`, background: GOLD }}
            />
          </div>

          {progress.army.length > 0 && view !== "battle" && view !== "deploy" && view !== "story" && (
            <nav aria-label="Seções do RPG" className="mt-3 flex gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={view === tab.id}
                  onClick={() => {
                    setView(tab.id);
                    setMessage("");
                  }}
                  className="font-fantasy flex-1 rounded-xl border px-2 py-2.5 text-sm font-bold"
                  style={{
                    borderColor: view === tab.id ? GOLD : LINE,
                    background: view === tab.id ? "#2a2110" : PANEL,
                    color: view === tab.id ? GOLD : DIM,
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          )}

          {message && (
            <p role="status" className="mt-3 rounded-xl border px-3 py-2 text-sm font-semibold" style={{ borderColor: GOLD, background: "#2a2110", color: BONE }}>
              {message}
            </p>
          )}
          {saveError && (
            <p role="alert" className="mt-2 text-sm" style={{ color: "#fda4af" }}>
              {saveError}
            </p>
          )}

          <main className="mt-3">
            {progress.army.length === 0
              ? renderStarter()
              : view === "map"
                ? renderMap()
                : view === "army"
                  ? renderArmy()
                  : view === "shop"
                    ? renderShop()
                    : view === "deploy"
                      ? renderDeploy()
                      : view === "battle"
                        ? renderBattle()
                        : renderStory()}
          </main>
        </header>

        {/* Escolha de recrutamento */}
        {recruit && (
          <div className="fixed inset-0 z-30 flex items-end justify-center p-3 sm:items-center" style={{ background: "rgba(5,3,10,0.82)" }}>
            <div
              className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl border p-4"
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
                      action: (
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="text-xs" style={{ color: DIM }}>
                            {traitById(c.trait).icon} {traitById(c.trait).description}
                          </span>
                          <button
                            type="button"
                            onClick={() => resolveRecruit(c)}
                            className="font-fantasy shrink-0 rounded-lg px-3 py-1.5 text-sm font-bold text-white"
                            style={{ background: `linear-gradient(135deg, #4c1d95, ${BLOOD})` }}
                          >
                            Recrutar {c.name}
                          </button>
                        </div>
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
        )}
      </div>
    </OneScreen.Fill>
  );
}
