import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { OneScreen } from "@hatch/space-sdk/client";
import { api } from "./api";
import mikuImg from "./assets/miku.webp";
import { RpgMode } from "./RpgMode";
import {
BISHOP,
KING,
KNIGHT,
PAWN,
PIECE_VALUE,
QUEEN,
ROOK,
clonePosition,
evaluate,
findBestMove,
findMove,
inCheck,
initialPosition,
kingSquare,
legalMoves,
makeMove,
moveToSan,
moveToUci,
outcome,
positionKey,
squareName,
type Color,
type Move,
type Position,
} from "./chess";

// ---------- Estado da partida ----------

type Result = "zack" | "miku" | "draw";

interface GameState {
  gameId: string;
  playerColor: Color;
  pos: Position;
  historyUci: string[];
  sanList: string[];
  keys: string[];
  status: "playing" | "finished";
  result: Result | null;
  endReason: string | null;
  lastMove: { from: number; to: number } | null;
}

function newGameId(): string {
  return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function freshGame(playerColor: Color): GameState {
  const pos = initialPosition();
  return {
    gameId: newGameId(),
    playerColor,
    pos,
    historyUci: [],
    sanList: [],
    keys: [positionKey(pos)],
    status: "playing",
    result: null,
    endReason: null,
    lastMove: null,
  };
}

/** Aplica um lance e devolve o novo estado (com fim de jogo detectado). */
function applyMove(state: GameState, move: Move): GameState {
  const pos = clonePosition(state.pos);
  const san = moveToSan(pos, move);
  makeMove(pos, move);
  const key = positionKey(pos);
  const keys = [...state.keys, key];
  const repetitions = keys.filter((k) => k === key).length;
  const out = outcome(pos, repetitions);
  let status: GameState["status"] = "playing";
  let result: Result | null = null;
  let endReason: string | null = null;
  if (out.kind === "checkmate") {
    status = "finished";
    result = out.winner === state.playerColor ? "zack" : "miku";
    endReason = "xeque-mate";
  } else if (out.kind === "stalemate") {
    status = "finished";
    result = "draw";
    endReason = "rei afogado";
  } else if (out.kind === "draw") {
    status = "finished";
    result = "draw";
    endReason = out.reason;
  }
  return {
    ...state,
    pos,
    historyUci: [...state.historyUci, moveToUci(move)],
    sanList: [...state.sanList, san],
    keys,
    status,
    result,
    endReason,
    lastMove: { from: move.from, to: move.to },
  };
}

/** Reconstrói a partida a partir dos lances salvos (ou de um desfazer). */
function replayGame(
  gameId: string,
  playerColor: Color,
  movesUci: string[],
  saved?: { status: "playing" | "finished"; result: Result | null; endReason: string | null },
): GameState {
  let state = freshGame(playerColor);
  state = { ...state, gameId };
  for (const uci of movesUci) {
    const move = findMove(state.pos, uci);
    if (!move) break;
    state = applyMove(state, move);
    if (state.status === "finished") break;
  }
  // Desistência não aparece nos lances: reaplica o fim salvo se ele existir.
  if (saved && saved.status === "finished" && state.status === "playing") {
    state = { ...state, status: "finished", result: saved.result, endReason: saved.endReason };
  }
  return state;
}

// ---------- Falas da Miku ----------

const pick = (lines: string[]) =>
  lines[Math.floor(Math.random() * lines.length)] ?? lines[0] ?? "";

const GREETINGS_WHITE = [
  "Você de brancas, Zack. Pode mandar bala — eu não vou aliviar 😎",
  "Brancas suas. Mostra o que você sabe, lindinho.",
  "Sua vez de começar. Sem piedade dos dois lados, combinado?",
];
const GREETINGS_BLACK = [
  "Eu começo de brancas. Segura essa, Zack 😈",
  "De pretas você vai ter que se defender bem. Lá vou eu!",
];
const TAUNTS = [
  "Hmm, interessante... ou foi só coragem mesmo? 😏",
  "Você pensou bem nisso aí, Zack?",
  "Tá jogando sério hoje, hein. Gostei.",
  "Cuidado, que eu tô de olho em tudo 👀",
  "Esse lance aí tem cheiro de armadilha... sua ou minha?",
];
const CAPTURE_LINES = [
  "Essa peça aí agora é minha 😈",
  "Obrigada pelo presente, Zack!",
  "Capturado! Tá ficando apertado pro seu lado...",
  "Nhac. Menos uma peça pra você.",
];
const BIG_CAPTURE_LINES = [
  "Opa, essa doeu, hein? 😬",
  "Isso aí era importante, né? Era.",
  "Zack... você viu o que eu fiz, né? 😏",
];
const CHECK_LINES = [
  "Xeque! Corre com esse rei, Zack 👑",
  "Xeque! E agora, lindinho?",
  "Seu rei tá na mira. Xeque!",
];
const BLUNDER_LINES = [
  "Zack... você deixou isso de bandeja pra mim 😅",
  "Ai, esse lance aí... eu nem precisei pensar muito.",
  "Obrigada pela ajuda, viu? 😏",
];
const GOOD_MOVE_LINES = [
  "Opa. Esse lance foi bom mesmo, respeito 👏",
  "Tá estudando escondido, é? Belo lance.",
  "Hmm, você tá jogando bem hoje, Zack.",
];
const MIKU_WIN_LINES = [
  "Xeque-mate! Eu avisei que não ia aliviar 😎 Revanche?",
  "Ganhei! Mas você lutou bem, lindinho. Bora outra?",
];
const ZACK_WIN_LINES = [
  "Você ganhou?! Tá, tá... mérito seu, Zack. Revanche AGORA 😤",
  "Perdi! Jogou demais, lindinho. Mas na próxima eu volto com tudo.",
];
const DRAW_LINES = [
  "Empate! Ninguém cedeu. Revanche pra desempatar?",
  "Empatou... tá ficando difícil te vencer, Zack.",
];
const RESIGN_LINES = [
  "Desistiu? Tá bom, eu aceito a vitória 😎 Revanche?",
  "Bandeira branca aceita. Bora outra, Zack?",
];

// ---------- Peças / sons ----------

// \uFE0E força apresentação em texto (sem ele, alguns glifos viram emoji
// cinza e os peões brancos ficam iguais aos pretos).
const GLYPH: Record<number, string> = {
  [PAWN]: "♟︎",
  [KNIGHT]: "♞︎",
  [BISHOP]: "♝︎",
  [ROOK]: "♜︎",
  [QUEEN]: "♛︎",
  [KING]: "♚︎",
};
const PIECE_NAME_PT: Record<number, string> = {
  [PAWN]: "peão",
  [KNIGHT]: "cavalo",
  [BISHOP]: "bispo",
  [ROOK]: "torre",
  [QUEEN]: "dama",
  [KING]: "rei",
};

function useSounds(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  return useCallback(
    (kind: "move" | "capture" | "check" | "castle" | "end" | "select") => {
      if (!enabled) return;
      try {
        ctxRef.current ??= new AudioContext();
        const ctx = ctxRef.current;
        if (ctx.state === "suspended") void ctx.resume();
        const notes: Record<string, Array<[number, number]>> = {
          select: [[660, 0]],
          move: [[440, 0]],
          capture: [[300, 0], [190, 0.07]],
          castle: [[440, 0], [554, 0.08]],
          check: [[880, 0], [880, 0.12]],
          end: [[523, 0], [659, 0.12], [784, 0.24]],
        };
        for (const [freq, delay] of notes[kind] ?? []) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.value = freq;
          const start = ctx.currentTime + delay;
          gain.gain.setValueAtTime(0.12, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
          osc.connect(gain).connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.18);
        }
      } catch {
        // Sem áudio, sem problema: o jogo continua.
      }
    },
    [enabled],
  );
}

// ---------- App ----------

function ClassicGame() {
  const [game, setGame] = useState<GameState | null>(null);
  const [score, setScore] = useState({ zackWins: 0, mikuWins: 0, draws: 0 });
  const [selected, setSelected] = useState<number | null>(null);
  const [promoMoves, setPromoMoves] = useState<Move[] | null>(null);
  const [thinking, setThinking] = useState(false);
  const [speech, setSpeech] = useState("Preparando o tabuleiro…");
  const [showNewGame, setShowNewGame] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [soundOn, setSoundOn] = useState(
    () => localStorage.getItem("xadrez-som") !== "off",
  );
  const [saveError, setSaveError] = useState("");
  const playSound = useSounds(soundOn);

  const initializedRef = useRef(false);
  const thinkingRef = useRef(false);
  const evalBeforePlayerMoveRef = useRef(0); // centipeões, perspectiva da Miku
  const pendingReactionRef = useRef<string | null>(null);
  const movesScrollRef = useRef<HTMLDivElement | null>(null);

  const saved = useQuery({
    queryKey: ["xadrez-state"],
    queryFn: () => api.loadState({}),
  });

  const save = useMutation({
    mutationFn: (state: GameState) =>
      api.saveGame({
        gameId: state.gameId,
        playerColor: state.playerColor === 1 ? "white" : "black",
        moves: state.historyUci,
        status: state.status,
        result: state.result,
        endReason: state.endReason,
      }),
    onSuccess: (data) => {
      setScore(data.score);
      setSaveError("");
    },
    onError: () => setSaveError("Não consegui salvar a partida agora."),
  });
  const saveRef = useRef(save.mutate);
  saveRef.current = save.mutate;

  const persist = useCallback((state: GameState) => {
    saveRef.current(state);
  }, []);

  // Carrega a partida salva (ou começa uma nova de brancas).
  useEffect(() => {
    if (initializedRef.current || !saved.data) return;
    initializedRef.current = true;
    setScore(saved.data.score);
    const savedGame = saved.data.game;
    if (savedGame) {
      const state = replayGame(
        savedGame.gameId,
        savedGame.playerColor === "white" ? 1 : -1,
        savedGame.moves,
        savedGame,
      );
      setGame(state);
      if (state.status === "finished") {
        setSpeech(
          state.result === "miku"
            ? pick(MIKU_WIN_LINES)
            : state.result === "zack"
              ? pick(ZACK_WIN_LINES)
              : pick(DRAW_LINES),
        );
      } else if (state.historyUci.length === 0) {
        setSpeech(pick(state.playerColor === 1 ? GREETINGS_WHITE : GREETINGS_BLACK));
      } else {
        setSpeech("Voltamos! A partida tava te esperando, Zack 😎");
      }
      evalBeforePlayerMoveRef.current =
        -state.playerColor * evaluate(state.pos);
    } else {
      const state = freshGame(1);
      setGame(state);
      setSpeech(pick(GREETINGS_WHITE));
      persist(state);
    }
  }, [saved.data, persist]);

  const playerTurn =
    game !== null && game.status === "playing" && game.pos.turn === game.playerColor;

  const legalForPlayer = useMemo(
    () => (game && playerTurn ? legalMoves(clonePosition(game.pos)) : []),
    [game, playerTurn],
  );
  const selectedMoves = useMemo(
    () =>
      selected === null
        ? []
        : legalForPlayer.filter((m) => m.from === selected),
    [legalForPlayer, selected],
  );

  const finishSpeech = useCallback((state: GameState) => {
    if (state.result === "miku") {
      setSpeech(
        state.endReason === "você desistiu"
          ? pick(RESIGN_LINES)
          : pick(MIKU_WIN_LINES),
      );
    } else if (state.result === "zack") {
      setSpeech(pick(ZACK_WIN_LINES));
    } else {
      setSpeech(pick(DRAW_LINES));
    }
  }, []);

  // Lance do Zack.
  const doPlayerMove = useCallback(
    (move: Move) => {
      if (!game || !playerTurn) return;
      const next = applyMove(game, move);
      setSelected(null);
      setPromoMoves(null);
      setConfirmResign(false);
      setGame(next);
      persist(next);

      if (next.status === "finished") {
        playSound("end");
        finishSpeech(next);
        return;
      }
      playSound(
        next.sanList[next.sanList.length - 1]?.includes("+")
          ? "check"
          : move.castle !== 0
            ? "castle"
            : move.captured !== 0
              ? "capture"
              : "move",
      );
      // Reação guardada pra fala da Miku depois do lance dela: ela percebe
      // quando o Zack entrega material ou joga muito bem.
      const evalForMiku = -next.playerColor * evaluate(next.pos);
      const swing = evalForMiku - evalBeforePlayerMoveRef.current;
      if (swing > 260) pendingReactionRef.current = pick(BLUNDER_LINES);
      else if (swing < -260) pendingReactionRef.current = pick(GOOD_MOVE_LINES);
      else pendingReactionRef.current = null;
    },
    [game, playerTurn, persist, playSound, finishSpeech],
  );

  // Lance da Miku: pensa um pouquinho (pra UI respirar) e joga forte.
  useEffect(() => {
    if (!game || game.status !== "playing") return;
    if (game.pos.turn === game.playerColor) return;
    if (thinkingRef.current) return;
    thinkingRef.current = true;
    setThinking(true);
    const snapshot = game;
    const timer = setTimeout(() => {
      const posCopy = clonePosition(snapshot.pos);
      const engine = findBestMove(posCopy, snapshot.historyUci, 1000);
      thinkingRef.current = false;
      setThinking(false);
      if (!engine) return;
      const next = applyMove(snapshot, engine.move);
      setGame(next);
      persist(next);
      evalBeforePlayerMoveRef.current = -next.playerColor * evaluate(next.pos);

      if (next.status === "finished") {
        playSound("end");
        finishSpeech(next);
        return;
      }
      const san = next.sanList[next.sanList.length - 1] ?? "";
      const capturedType = Math.abs(engine.move.captured);
      if (san.includes("+")) {
        playSound("check");
        setSpeech(pick(CHECK_LINES));
      } else if (capturedType >= ROOK) {
        playSound("capture");
        setSpeech(pick(BIG_CAPTURE_LINES));
      } else if (capturedType > 0) {
        playSound("capture");
        setSpeech(pendingReactionRef.current ?? pick(CAPTURE_LINES));
      } else {
        playSound(engine.move.castle !== 0 ? "castle" : "move");
        if (pendingReactionRef.current) {
          setSpeech(pendingReactionRef.current);
        } else if (engine.fromBook && next.historyUci.length <= 8) {
          setSpeech(`Joguei ${san}. Conheço essa abertura de cor, Zack 😏`);
        } else if (Math.random() < 0.35) {
          setSpeech(pick(TAUNTS));
        } else {
          setSpeech(`Joguei ${san}. Sua vez, lindinho.`);
        }
      }
      pendingReactionRef.current = null;
    }, 420);
    return () => {
      clearTimeout(timer);
      thinkingRef.current = false;
    };
  }, [game, persist, playSound, finishSpeech]);

  // Rola a lista de lances pro fim.
  useEffect(() => {
    const el = movesScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [game?.sanList.length]);

  const startNewGame = useCallback(
    (playerColor: Color) => {
      const state = freshGame(playerColor);
      setGame(state);
      setSelected(null);
      setPromoMoves(null);
      setShowNewGame(false);
      setConfirmResign(false);
      pendingReactionRef.current = null;
      evalBeforePlayerMoveRef.current = 0;
      setSpeech(pick(playerColor === 1 ? GREETINGS_WHITE : GREETINGS_BLACK));
      persist(state);
    },
    [persist],
  );

  const undo = useCallback(() => {
    if (!game || game.status !== "playing" || thinking) return;
    // Desfaz o par completo (lance da Miku + o seu) pra voltar à sua vez.
    let keep = game.historyUci.length;
    if (keep === 0) return;
    keep -= game.pos.turn === game.playerColor ? Math.min(2, keep) : 1;
    const state = replayGame(
      game.gameId,
      game.playerColor,
      game.historyUci.slice(0, keep),
    );
    setGame(state);
    setSelected(null);
    setConfirmResign(false);
    pendingReactionRef.current = null;
    evalBeforePlayerMoveRef.current = -state.playerColor * evaluate(state.pos);
    setSpeech("Desfez, é? Tá bom, vou fingir que não vi 😏");
    persist(state);
  }, [game, thinking, persist]);

  const resign = useCallback(() => {
    if (!game || game.status !== "playing") return;
    const state: GameState = {
      ...game,
      status: "finished",
      result: "miku",
      endReason: "você desistiu",
    };
    setGame(state);
    setConfirmResign(false);
    setSelected(null);
    playSound("end");
    finishSpeech(state);
    persist(state);
  }, [game, persist, playSound, finishSpeech]);

  const onSquareTap = (sq: number) => {
    if (!game || !playerTurn || thinking || promoMoves) return;
    const piece = game.pos.board[sq] ?? 0;
    if (selected !== null) {
      const candidates = selectedMoves.filter((m) => m.to === sq);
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
    if (piece !== 0 && Math.sign(piece) === game.playerColor) {
      if (selected === sq) {
        setSelected(null);
      } else {
        setSelected(sq);
        playSound("select");
      }
    } else {
      setSelected(null);
    }
  };

  const toggleSound = () => {
    setSoundOn((on) => {
      localStorage.setItem("xadrez-som", on ? "off" : "on");
      return !on;
    });
  };

  if (!game) {
    return (
      <div className="flex flex-1 items-center justify-center px-4">
          <p className="text-[var(--dim)]">
            {saved.isError
              ? "Não consegui carregar a partida. Fecha e abre de novo?"
              : "Preparando o tabuleiro…"}
          </p>
      </div>
    );
  }

  const { pos, playerColor } = game;
  const mikuColor = (playerColor * -1) as Color;
  const checkSq =
    game.status === "playing" && inCheck(pos, pos.turn)
      ? kingSquare(pos.board, pos.turn)
      : -1;

  // Peças capturadas e vantagem material.
  const initialCounts: Record<number, number> = {
    [PAWN]: 8, [KNIGHT]: 2, [BISHOP]: 2, [ROOK]: 2, [QUEEN]: 1,
  };
  const capturedBy = (color: Color): number[] => {
    const remaining: Record<number, number> = {};
    for (const piece of pos.board) {
      if (piece !== 0 && Math.sign(piece) === -color) {
        const type = Math.abs(piece);
        remaining[type] = (remaining[type] ?? 0) + 1;
      }
    }
    const lost: number[] = [];
    for (const type of [QUEEN, ROOK, BISHOP, KNIGHT, PAWN]) {
      const missing = (initialCounts[type] ?? 0) - (remaining[type] ?? 0);
      for (let i = 0; i < missing; i++) lost.push(type);
    }
    return lost;
  };
  const materialFor = (color: Color) =>
    pos.board.reduce(
      (sum, piece) =>
        piece !== 0 && Math.sign(piece) === color
          ? sum + (PIECE_VALUE[Math.abs(piece)] ?? 0)
          : sum,
      0,
    );
  const materialDiff = Math.round(
    (materialFor(playerColor) - materialFor(mikuColor)) / 100,
  );

  // Barra de vantagem (avaliação estática, perspectiva do Zack).
  const evalCp =
    game.status === "finished"
      ? game.result === "zack"
        ? 10000
        : game.result === "miku"
          ? -10000
          : 0
      : playerColor * evaluate(pos);
  const zackPct = Math.max(
    2,
    Math.min(98, 50 + 50 * (2 / (1 + Math.exp(-evalCp / 450)) - 1)),
  );

  const statusText =
    game.status === "finished"
      ? game.result === "zack"
        ? `Você venceu (${game.endReason})!`
        : game.result === "miku"
          ? `Miku venceu (${game.endReason})`
          : `Empate (${game.endReason})`
      : thinking
        ? "Miku pensando…"
        : playerTurn
          ? checkSq >= 0
            ? "Xeque! Sua vez, Zack"
            : "Sua vez, Zack"
          : "Vez da Miku";

  const rows = playerColor === 1 ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const files = playerColor === 1 ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  const movePairs: Array<{ n: number; white: string; black: string }> = [];
  for (let i = 0; i < game.sanList.length; i += 2) {
    movePairs.push({
      n: i / 2 + 1,
      white: game.sanList[i] ?? "",
      black: game.sanList[i + 1] ?? "",
    });
  }

  const capturedRow = (color: Color, showDiff: boolean) => (
    <span className="flex min-h-6 items-center gap-1 text-lg leading-none">
      <span aria-hidden="true">
        {capturedBy(color).map((type, i) => (
          <span
            key={i}
            className={color === 1 ? "piece-black" : "piece-white"}
            style={{ WebkitTextStrokeWidth: "0.5px" }}
          >
            {GLYPH[type]}
          </span>
        ))}
      </span>
      {showDiff && materialDiff !== 0 && (
        <span className="font-display text-sm font-semibold text-[var(--dim)]">
          +{Math.abs(materialDiff)}
        </span>
      )}
    </span>
  );

  return (
    <>
      {/* Placar geral */}
      <header className="flex items-center justify-between gap-3 px-4 pt-3 pb-1">
        <p className="font-display text-base font-semibold sm:text-lg">
          Zack{" "}
          <span className="text-[var(--cyan)]">{score.zackWins}</span>
          {" × "}
          <span className="text-[var(--accent)]">{score.mikuWins}</span>{" "}
          Miku
          <span className="ml-2 text-sm font-medium text-[var(--dim)]">
            {score.draws} {score.draws === 1 ? "empate" : "empates"}
          </span>
        </p>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundOn ? "Desligar som" : "Ligar som"}
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-sm"
        >
          {soundOn ? "Som: ligado" : "Som: desligado"}
        </button>
      </header>

      <OneScreen.Fill scroll>
        <div className="flex flex-col gap-3 px-4 pb-4 lg:flex-row lg:items-start lg:gap-6">
          {/* Coluna do tabuleiro */}
          <div className="flex min-w-0 flex-1 flex-col items-center">
            {/* Barra da Miku */}
            <div className="flex w-full max-w-[600px] items-center gap-3 py-1 lg:max-w-[660px]">
              <img
                src={mikuImg}
                alt="Miku, de cabelinho roxo e óculos vermelhos, segurando uma dama preta"
                className="h-11 w-11 shrink-0 rounded-full border-2 border-[var(--accent)] object-cover object-top"
              />
              <div className="min-w-0 flex-1">
                <p className="font-display font-semibold">
                  Miku{" "}
                  <span className="text-sm font-medium text-[var(--dim)]">
                    ({mikuColor === 1 ? "brancas" : "pretas"})
                  </span>
                </p>
                {capturedRow(mikuColor, materialDiff < 0)}
              </div>
              {thinking && (
                <span className="flex gap-1" aria-label="Miku pensando">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="thinking-dot h-2 w-2 rounded-full bg-[var(--accent)]"
                      style={{ animationDelay: `${i * 0.18}s` }}
                    />
                  ))}
                </span>
              )}
            </div>

            {/* Tabuleiro */}
            <div className="board-wrap relative">
              <div
                className="board-size grid grid-cols-8 grid-rows-8 overflow-hidden rounded-xl shadow-[0_18px_50px_rgba(23,10,51,0.45)] ring-4 ring-[#2e1c57]"
                role="grid"
                aria-label="Tabuleiro de xadrez"
              >
                {rows.map((row) =>
                  files.map((file) => {
                    const sq = row * 8 + file;
                    const piece = pos.board[sq] ?? 0;
                    const isLight = (row + file) % 2 === 0;
                    const isSelected = selected === sq;
                    const dest = selectedMoves.find((m) => m.to === sq);
                    const isLast =
                      game.lastMove !== null &&
                      (game.lastMove.from === sq || game.lastMove.to === sq);
                    const isCheck = checkSq === sq;
                    const pieceLabel =
                      piece !== 0
                        ? `, ${PIECE_NAME_PT[Math.abs(piece)]} ${piece > 0 ? "branco" : "preto"}`
                        : "";
                    return (
                      <button
                        key={sq}
                        type="button"
                        role="gridcell"
                        aria-label={`${squareName(sq)}${pieceLabel}${dest ? ", lance possível" : ""}`}
                        onClick={() => onSquareTap(sq)}
                        className="relative flex items-center justify-center"
                        style={{
                          background: isCheck
                            ? "radial-gradient(circle, #ff3355 0%, #b3122f 75%)"
                            : isSelected
                              ? "#22d3ee"
                              : isLight
                                ? isLast
                                  ? "#f2e3a1"
                                  : "#e6dcf7"
                                : isLast
                                  ? "#a8893c"
                                  : "#6d4a9e",
                          minHeight: 0,
                        }}
                      >
                        {file === files[0] && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0.5 left-1 text-[10px] font-bold"
                            style={{ color: isLight ? "#6d4a9e" : "#e6dcf7" }}
                          >
                            {8 - row}
                          </span>
                        )}
                        {row === rows[7] && (
                          <span
                            aria-hidden="true"
                            className="absolute right-1 bottom-0.5 text-[10px] font-bold"
                            style={{ color: isLight ? "#6d4a9e" : "#e6dcf7" }}
                          >
                            {"abcdefgh"[file]}
                          </span>
                        )}
                        {dest && !dest.captured && (
                          <span
                            aria-hidden="true"
                            className="absolute h-[28%] w-[28%] rounded-full bg-[rgba(23,10,51,0.35)]"
                          />
                        )}
                        {dest && dest.captured !== 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-[3%] rounded-full border-4 border-[rgba(255,51,85,0.75)]"
                          />
                        )}
                        {piece !== 0 && (
                          <span
                            aria-hidden="true"
                            className={`piece-glyph ${piece > 0 ? "piece-white" : "piece-black"}`}
                          >
                            {GLYPH[Math.abs(piece)]}
                          </span>
                        )}
                      </button>
                    );
                  }),
                )}
              </div>

              {/* Escolha de promoção */}
              {promoMoves && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-[rgba(23,10,51,0.72)]">
                  <div className="rounded-2xl bg-[var(--surface)] p-4 text-center shadow-xl">
                    <p className="font-display mb-3 font-semibold">
                      Promover o peão pra quê, Zack?
                    </p>
                    <div className="flex gap-2">
                      {promoMoves.map((move) => (
                        <button
                          key={move.promo}
                          type="button"
                          aria-label={`Promover para ${PIECE_NAME_PT[move.promo]}`}
                          onClick={() => doPlayerMove(move)}
                          className="flex h-16 w-16 flex-col items-center justify-center rounded-xl bg-[var(--surface-2)] text-4xl"
                        >
                          <span
                            aria-hidden="true"
                            className={playerColor === 1 ? "piece-white" : "piece-black"}
                            style={{ WebkitTextStrokeWidth: "1px" }}
                          >
                            {GLYPH[move.promo]}
                          </span>
                          <span className="text-xs text-[var(--dim)]">
                            {PIECE_NAME_PT[move.promo]}
                          </span>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPromoMoves(null)}
                      className="mt-3 text-sm text-[var(--dim)] underline"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {/* Fim de jogo */}
              {game.status === "finished" && (
                <div className="absolute inset-x-3 bottom-3 z-10 rounded-2xl bg-[rgba(23,10,51,0.88)] p-4 text-center text-white shadow-xl backdrop-blur-sm">
                  <p className="font-display text-xl font-bold">
                    {game.result === "zack"
                      ? "Você venceu, Zack! 🏆"
                      : game.result === "miku"
                        ? "Miku venceu 😎"
                        : "Empate!"}
                  </p>
                  <p className="mt-1 text-sm text-white/80">
                    {game.endReason === "xeque-mate"
                      ? "Xeque-mate no tabuleiro."
                      : game.endReason === "você desistiu"
                        ? "Você desistiu dessa vez."
                        : `Fim por ${game.endReason}.`}
                  </p>
                  <div className="mt-3 flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => startNewGame(mikuColor)}
                      className="font-display rounded-full bg-[var(--accent)] px-5 py-2 font-semibold text-white"
                    >
                      Revanche
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewGame(true)}
                      className="font-display rounded-full bg-white/15 px-5 py-2 font-semibold text-white"
                    >
                      Nova partida
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Barra do Zack */}
            <div className="flex w-full max-w-[600px] items-center gap-3 py-1 lg:max-w-[660px]">
              <span
                aria-hidden="true"
                className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[var(--cyan)] bg-[var(--surface)] text-lg font-bold"
              >
                Z
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display font-semibold">
                  Zack{" "}
                  <span className="text-sm font-medium text-[var(--dim)]">
                    ({playerColor === 1 ? "brancas" : "pretas"})
                  </span>
                </p>
                {capturedRow(playerColor, materialDiff > 0)}
              </div>
              <p
                role="status"
                className="font-display text-right text-sm font-semibold"
              >
                {statusText}
              </p>
            </div>

            {/* Barra de vantagem */}
            <div className="w-full max-w-[600px] lg:max-w-[660px]">
              <div
                className="flex h-2.5 overflow-hidden rounded-full bg-[var(--accent)]"
                role="img"
                aria-label={
                  Math.abs(evalCp) < 60
                    ? "Posição equilibrada"
                    : evalCp > 0
                      ? "Você está melhor na posição"
                      : "Miku está melhor na posição"
                }
              >
                <div
                  className="h-full bg-[var(--cyan)] transition-all duration-500"
                  style={{ width: `${zackPct}%` }}
                />
              </div>
              <div className="mt-1 flex justify-between text-xs text-[var(--dim)]">
                <span>Zack</span>
                <span>
                  {Math.abs(evalCp) < 60
                    ? "equilibrado"
                    : evalCp > 0
                      ? "você está melhor"
                      : "Miku está melhor"}
                </span>
                <span>Miku</span>
              </div>
            </div>
          </div>

          {/* Painel lateral / inferior */}
          <div className="flex w-full flex-col gap-3 lg:w-80 lg:shrink-0">
            {/* Fala da Miku */}
            <div className="flex items-start gap-3 rounded-2xl bg-[var(--surface)] p-3 shadow-sm">
              <img
                src={mikuImg}
                alt=""
                className="h-14 w-14 shrink-0 rounded-xl object-cover object-top"
              />
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[var(--accent)]">
                  Miku
                </p>
                <p role="status" className="text-[15px] leading-snug">
                  {speech}
                </p>
              </div>
            </div>

            {/* Controles */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setShowNewGame(true)}
                className="font-display rounded-xl bg-[var(--accent)] px-2 py-2.5 font-semibold text-white"
              >
                Nova partida
              </button>
              <button
                type="button"
                onClick={undo}
                disabled={
                  game.status !== "playing" ||
                  game.historyUci.length === 0 ||
                  thinking
                }
                className="font-display rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 font-semibold disabled:opacity-40"
              >
                Desfazer
              </button>
              {confirmResign ? (
                <button
                  type="button"
                  onClick={resign}
                  className="font-display rounded-xl bg-[#b3122f] px-2 py-2.5 font-semibold text-white"
                >
                  Confirmar desistência
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResign(true)}
                  disabled={game.status !== "playing"}
                  className="font-display rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 font-semibold disabled:opacity-40"
                >
                  Desistir
                </button>
              )}
            </div>
            {confirmResign && (
              <button
                type="button"
                onClick={() => setConfirmResign(false)}
                className="text-sm text-[var(--dim)] underline"
              >
                Não, vou continuar jogando
              </button>
            )}
            {saveError && (
              <p role="alert" className="text-sm text-[var(--accent)]">
                {saveError}
              </p>
            )}

            {/* Lances */}
            <div className="rounded-2xl bg-[var(--surface)] p-3 shadow-sm">
              <p className="font-display mb-2 text-sm font-bold">Lances</p>
              <div
                ref={movesScrollRef}
                className="max-h-36 overflow-y-auto lg:max-h-[38dvh]"
              >
                {movePairs.length === 0 ? (
                  <p className="text-sm text-[var(--dim)]">
                    Nenhum lance ainda.{" "}
                    {playerColor === 1
                      ? "Toca numa peça sua pra começar."
                      : "A Miku abre o jogo."}
                  </p>
                ) : (
                  <ol className="grid grid-cols-[2.2rem_1fr_1fr] gap-y-1 text-[15px]">
                    {movePairs.map((pair) => (
                      <li key={pair.n} className="contents">
                        <span className="font-display text-[var(--dim)]">
                          {pair.n}.
                        </span>
                        <span
                          className={
                            game.sanList.length === pair.n * 2 - 1
                              ? "font-display font-bold"
                              : "font-display"
                          }
                        >
                          {pair.white}
                        </span>
                        <span
                          className={
                            game.sanList.length === pair.n * 2
                              ? "font-display font-bold"
                              : "font-display"
                          }
                        >
                          {pair.black}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>

            <p className="px-1 text-xs leading-relaxed text-[var(--dim)]">
              Toca numa peça pra ver os lances possíveis e toca no destino pra
              jogar. A partida fica salva — pode fechar e voltar depois que a
              gente continua daqui.
            </p>
          </div>
        </div>
      </OneScreen.Fill>

      {/* Nova partida: escolha de cor */}
      {showNewGame && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-[rgba(23,10,51,0.65)] p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--surface)] p-5 shadow-2xl">
            <p className="font-display text-lg font-bold">Nova partida</p>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Quer jogar de que cor, Zack? Sem nível de dificuldade — eu jogo
              forte sempre 😎
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => startNewGame(1)}
                className="font-display flex flex-col items-center gap-1 rounded-2xl bg-[#e6dcf7] px-3 py-4 font-semibold text-[#241743]"
              >
                <span aria-hidden="true" className="piece-white text-4xl" style={{ WebkitTextStrokeWidth: "1px" }}>
                  ♚︎
                </span>
                Brancas
                <span className="text-xs font-medium opacity-70">você começa</span>
              </button>
              <button
                type="button"
                onClick={() => startNewGame(-1)}
                className="font-display flex flex-col items-center gap-1 rounded-2xl bg-[#2e1c57] px-3 py-4 font-semibold text-white"
              >
                <span aria-hidden="true" className="piece-black text-4xl" style={{ WebkitTextStrokeWidth: "1px" }}>
                  ♚︎
                </span>
                Pretas
                <span className="text-xs font-medium opacity-70">Miku começa</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => startNewGame(Math.random() < 0.5 ? 1 : -1)}
              className="font-display mt-2 w-full rounded-2xl border border-[var(--border)] px-3 py-3 font-semibold"
            >
              Sortear a cor
            </button>
            <button
              type="button"
              onClick={() => setShowNewGame(false)}
              className="mt-3 w-full text-sm text-[var(--dim)] underline"
            >
              Cancelar e voltar pra partida
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// ---------- Troca de modo: Clássico x RPG 2.0 ----------

export function App() {
  const [mode, setMode] = useState<"classic" | "rpg">(() =>
    localStorage.getItem("xadrez-modo") === "rpg" ? "rpg" : "classic",
  );
  const pickMode = (next: "classic" | "rpg") => {
    setMode(next);
    localStorage.setItem("xadrez-modo", next);
  };
  return (
    <OneScreen maxWidth="72rem" className="bg-[var(--bg)] text-[var(--text)]">
      <nav
        aria-label="Modo de jogo"
        className="flex gap-2 px-4 pt-3"
      >
        <button
          type="button"
          aria-pressed={mode === "classic"}
          onClick={() => pickMode("classic")}
          className={`font-display flex-1 rounded-full px-3 py-2 text-[15px] leading-tight font-bold transition ${
            mode === "classic"
              ? "bg-[#2e1c57] text-white shadow-lg"
              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"
          }`}
        >
          ♟ Clássico
          <span className="block text-[11px] font-medium opacity-75">
            você x Miku, sem poderes
          </span>
        </button>
        <button
          type="button"
          aria-pressed={mode === "rpg"}
          onClick={() => pickMode("rpg")}
          className={`font-display flex-1 rounded-full px-3 py-2 text-[15px] leading-tight font-bold transition ${
            mode === "rpg"
              ? "bg-gradient-to-r from-violet-700 via-fuchsia-700 to-rose-600 text-white shadow-lg"
              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"
          }`}
        >
          ⚔ Xadrez 2.0 · RPG Sombrio
          <span className="block text-[11px] font-medium opacity-85">
            mapa, exército de personagens e loja
          </span>
        </button>
      </nav>
      {mode === "classic" ? <ClassicGame /> : <RpgMode />}
    </OneScreen>
  );
}

