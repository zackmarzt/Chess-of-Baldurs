// Motor de xadrez completo + a Miku jogando forte (sem nível fácil, como pedido).
//
// Tabuleiro: array de 64, índice 0 = a8 ... 63 = h1.
// Peças: 1 peão, 2 cavalo, 3 bispo, 4 torre, 5 dama, 6 rei.
// Sinal: positivo = brancas, negativo = pretas. Vez: 1 brancas, -1 pretas.

export type Color = 1 | -1;

export interface Move {
  from: number;
  to: number;
  promo: number; // tipo da peça promovida (5/4/3/2) ou 0
  captured: number; // peça capturada (com sinal) ou 0; en passant guarda o peão
  ep: boolean;
  castle: 0 | 1 | -1; // 1 = roque pequeno, -1 = roque grande
  double: boolean;
}

export interface Position {
  board: number[];
  turn: Color;
  castling: number; // bits: 1 rei branco, 2 dama branca, 4 rei preto, 8 dama preta
  ep: number; // casa de en passant ou -1
  halfmove: number;
}

export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

export const PIECE_VALUE: Record<number, number> = {
  [PAWN]: 100,
  [KNIGHT]: 320,
  [BISHOP]: 330,
  [ROOK]: 500,
  [QUEEN]: 900,
  [KING]: 0,
};

export function initialPosition(): Position {
  const back = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
  const board = new Array<number>(64).fill(0);
  for (let f = 0; f < 8; f++) {
    board[f] = -(back[f] ?? 0);
    board[8 + f] = -PAWN;
    board[48 + f] = PAWN;
    board[56 + f] = back[f] ?? 0;
  }
  return { board, turn: 1, castling: 0b1111, ep: -1, halfmove: 0 };
}

export function clonePosition(pos: Position): Position {
  return {
    board: [...pos.board],
    turn: pos.turn,
    castling: pos.castling,
    ep: pos.ep,
    halfmove: pos.halfmove,
  };
}

const fileOf = (sq: number) => sq & 7;
const rowOf = (sq: number) => sq >> 3; // 0 = fileira 8, 7 = fileira 1
export const squareName = (sq: number) =>
  `${"abcdefgh"[fileOf(sq)] ?? "?"}${8 - rowOf(sq)}`;
export const squareFromName = (name: string) =>
  (8 - Number(name[1] ?? "1")) * 8 + "abcdefgh".indexOf(name[0] ?? "a");

export function moveToUci(move: Move): string {
  const promo =
    move.promo === QUEEN
      ? "q"
      : move.promo === ROOK
        ? "r"
        : move.promo === BISHOP
          ? "b"
          : move.promo === KNIGHT
            ? "n"
            : "";
  return `${squareName(move.from)}${squareName(move.to)}${promo}`;
}

const KNIGHT_DELTAS: Array<[number, number]> = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];
const KING_DELTAS: Array<[number, number]> = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1],
  [0, 1], [1, -1], [1, 0], [1, 1],
];
const DIAGONALS: Array<[number, number]> = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const STRAIGHTS: Array<[number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function inside(row: number, file: number): boolean {
  return row >= 0 && row < 8 && file >= 0 && file < 8;
}

/** A casa `sq` está atacada por alguma peça da cor `by`? */
export function isAttacked(board: number[], sq: number, by: Color): boolean {
  const row = rowOf(sq);
  const file = fileOf(sq);
  // Peões: um peão branco ataca "para cima" (row menor), então ele está uma
  // fileira abaixo da casa atacada; o preto, uma acima.
  const pawnRow = by === 1 ? row + 1 : row - 1;
  for (const df of [-1, 1]) {
    if (inside(pawnRow, file + df) && board[pawnRow * 8 + file + df] === by * PAWN) {
      return true;
    }
  }
  for (const [dr, df] of KNIGHT_DELTAS) {
    if (inside(row + dr, file + df) && board[(row + dr) * 8 + file + df] === by * KNIGHT) {
      return true;
    }
  }
  for (const [dr, df] of KING_DELTAS) {
    if (inside(row + dr, file + df) && board[(row + dr) * 8 + file + df] === by * KING) {
      return true;
    }
  }
  for (const [dr, df] of DIAGONALS) {
    let r = row + dr;
    let f = file + df;
    while (inside(r, f)) {
      const piece = board[r * 8 + f] ?? 0;
      if (piece !== 0) {
        if (piece === by * BISHOP || piece === by * QUEEN) return true;
        break;
      }
      r += dr;
      f += df;
    }
  }
  for (const [dr, df] of STRAIGHTS) {
    let r = row + dr;
    let f = file + df;
    while (inside(r, f)) {
      const piece = board[r * 8 + f] ?? 0;
      if (piece !== 0) {
        if (piece === by * ROOK || piece === by * QUEEN) return true;
        break;
      }
      r += dr;
      f += df;
    }
  }
  return false;
}

export function kingSquare(board: number[], color: Color): number {
  return board.indexOf(color * KING);
}

export function inCheck(pos: Position, color: Color): boolean {
  const sq = kingSquare(pos.board, color);
  return sq >= 0 && isAttacked(pos.board, sq, (color * -1) as Color);
}

function pseudoMoves(pos: Position, capturesOnly = false): Move[] {
  const moves: Move[] = [];
  const { board, turn } = pos;
  const push = (
    from: number,
    to: number,
    extra: Partial<Move> = {},
  ) => {
    moves.push({
      from,
      to,
      promo: 0,
      captured: board[to] ?? 0,
      ep: false,
      castle: 0,
      double: false,
      ...extra,
    });
  };

  for (let from = 0; from < 64; from++) {
    const piece = board[from] ?? 0;
    if (piece === 0 || Math.sign(piece) !== turn) continue;
    const type = Math.abs(piece);
    const row = rowOf(from);
    const file = fileOf(from);

    if (type === PAWN) {
      const dir = turn === 1 ? -1 : 1;
      const startRow = turn === 1 ? 6 : 1;
      const promoRow = turn === 1 ? 0 : 7;
      const oneRow = row + dir;
      if (inside(oneRow, file) && board[oneRow * 8 + file] === 0) {
        if (!capturesOnly || oneRow === promoRow) {
          if (oneRow === promoRow) {
            for (const promo of [QUEEN, KNIGHT, ROOK, BISHOP]) {
              push(from, oneRow * 8 + file, { promo });
            }
          } else {
            push(from, oneRow * 8 + file);
          }
        }
        const twoRow = row + dir * 2;
        if (!capturesOnly && row === startRow && board[twoRow * 8 + file] === 0) {
          push(from, twoRow * 8 + file, { double: true });
        }
      }
      for (const df of [-1, 1]) {
        const r = row + dir;
        const f = file + df;
        if (!inside(r, f)) continue;
        const to = r * 8 + f;
        const target = board[to] ?? 0;
        if (target !== 0 && Math.sign(target) !== turn) {
          if (r === promoRow) {
            for (const promo of [QUEEN, KNIGHT, ROOK, BISHOP]) {
              push(from, to, { promo });
            }
          } else {
            push(from, to);
          }
        } else if (to === pos.ep) {
          push(from, to, { ep: true, captured: -turn * PAWN });
        }
      }
    } else if (type === KNIGHT || type === KING) {
      const deltas = type === KNIGHT ? KNIGHT_DELTAS : KING_DELTAS;
      for (const [dr, df] of deltas) {
        const r = row + dr;
        const f = file + df;
        if (!inside(r, f)) continue;
        const to = r * 8 + f;
        const target = board[to] ?? 0;
        if (target === 0) {
          if (!capturesOnly) push(from, to);
        } else if (Math.sign(target) !== turn) {
          push(from, to);
        }
      }
      if (type === KING && !capturesOnly) {
        addCastling(pos, from, push);
      }
    } else {
      const dirs =
        type === BISHOP ? DIAGONALS : type === ROOK ? STRAIGHTS : [...DIAGONALS, ...STRAIGHTS];
      for (const [dr, df] of dirs) {
        let r = row + dr;
        let f = file + df;
        while (inside(r, f)) {
          const to = r * 8 + f;
          const target = board[to] ?? 0;
          if (target === 0) {
            if (!capturesOnly) push(from, to);
          } else {
            if (Math.sign(target) !== turn) push(from, to);
            break;
          }
          r += dr;
          f += df;
        }
      }
    }
  }
  return moves;
}

function addCastling(
  pos: Position,
  from: number,
  push: (from: number, to: number, extra?: Partial<Move>) => void,
) {
  const { board, turn, castling } = pos;
  const enemy = (turn * -1) as Color;
  const home = turn === 1 ? 60 : 4; // e1 / e8
  if (from !== home || isAttacked(board, home, enemy)) return;
  const kingSide = turn === 1 ? 1 : 4;
  const queenSide = turn === 1 ? 2 : 8;
  if (
    castling & kingSide &&
    board[home + 1] === 0 &&
    board[home + 2] === 0 &&
    board[home + 3] === turn * ROOK &&
    !isAttacked(board, home + 1, enemy) &&
    !isAttacked(board, home + 2, enemy)
  ) {
    push(from, home + 2, { castle: 1 });
  }
  if (
    castling & queenSide &&
    board[home - 1] === 0 &&
    board[home - 2] === 0 &&
    board[home - 3] === 0 &&
    board[home - 4] === turn * ROOK &&
    !isAttacked(board, home - 1, enemy) &&
    !isAttacked(board, home - 2, enemy)
  ) {
    push(from, home - 2, { castle: -1 });
  }
}

interface Undo {
  castling: number;
  ep: number;
  halfmove: number;
}

export function makeMove(pos: Position, move: Move): Undo {
  const undo: Undo = { castling: pos.castling, ep: pos.ep, halfmove: pos.halfmove };
  const piece = pos.board[move.from] ?? 0;
  const color = Math.sign(piece) as Color;

  pos.board[move.from] = 0;
  if (move.ep) {
    pos.board[move.to + (color === 1 ? 8 : -8)] = 0;
  }
  pos.board[move.to] = move.promo ? color * move.promo : piece;

  if (move.castle === 1) {
    pos.board[move.to - 1] = pos.board[move.to + 1] ?? 0;
    pos.board[move.to + 1] = 0;
  } else if (move.castle === -1) {
    pos.board[move.to + 1] = pos.board[move.to - 2] ?? 0;
    pos.board[move.to - 2] = 0;
  }

  // Direitos de roque somem quando rei/torre mexem ou torre é capturada.
  if (Math.abs(piece) === KING) {
    pos.castling &= color === 1 ? ~0b0011 : ~0b1100;
  }
  const rookHomes: Array<[number, number]> = [
    [63, 1], [56, 2], [7, 4], [0, 8],
  ];
  for (const [sq, bit] of rookHomes) {
    if (move.from === sq || move.to === sq) pos.castling &= ~bit;
  }

  pos.ep = move.double ? (move.from + move.to) / 2 : -1;
  pos.halfmove =
    Math.abs(piece) === PAWN || move.captured !== 0 ? 0 : pos.halfmove + 1;
  pos.turn = (pos.turn * -1) as Color;
  return undo;
}

export function unmakeMove(pos: Position, move: Move, undo: Undo): void {
  pos.turn = (pos.turn * -1) as Color;
  const color = pos.turn;
  const piece = move.promo ? color * PAWN : (pos.board[move.to] ?? 0);
  pos.board[move.from] = piece;
  pos.board[move.to] = move.ep ? 0 : move.captured;
  if (move.ep) {
    pos.board[move.to + (color === 1 ? 8 : -8)] = move.captured;
  }
  if (move.castle === 1) {
    pos.board[move.to + 1] = pos.board[move.to - 1] ?? 0;
    pos.board[move.to - 1] = 0;
  } else if (move.castle === -1) {
    pos.board[move.to - 2] = pos.board[move.to + 1] ?? 0;
    pos.board[move.to + 1] = 0;
  }
  pos.castling = undo.castling;
  pos.ep = undo.ep;
  pos.halfmove = undo.halfmove;
}

export function legalMoves(pos: Position, capturesOnly = false): Move[] {
  const result: Move[] = [];
  for (const move of pseudoMoves(pos, capturesOnly)) {
    const undo = makeMove(pos, move);
    // Depois do lance, quem jogou não pode ter deixado o próprio rei em xeque.
    if (!inCheck(pos, (pos.turn * -1) as Color)) result.push(move);
    unmakeMove(pos, move, undo);
  }
  return result;
}

export function findMove(pos: Position, uci: string): Move | null {
  const from = squareFromName(uci.slice(0, 2));
  const to = squareFromName(uci.slice(2, 4));
  const promoChar = uci[4] ?? "";
  const promo =
    promoChar === "q" ? QUEEN : promoChar === "r" ? ROOK : promoChar === "b" ? BISHOP : promoChar === "n" ? KNIGHT : 0;
  return (
    legalMoves(pos).find(
      (m) => m.from === from && m.to === to && (promo === 0 || m.promo === promo),
    ) ?? null
  );
}

export function positionKey(pos: Position): string {
  return `${pos.board.join(",")}|${pos.turn}|${pos.castling}|${pos.ep}`;
}

export type GameOutcome =
  | { kind: "playing" }
  | { kind: "checkmate"; winner: Color }
  | { kind: "stalemate" }
  | { kind: "draw"; reason: string };

export function outcome(pos: Position, repetitions: number): GameOutcome {
  const moves = legalMoves(pos);
  if (moves.length === 0) {
    if (inCheck(pos, pos.turn)) {
      return { kind: "checkmate", winner: (pos.turn * -1) as Color };
    }
    return { kind: "stalemate" };
  }
  if (pos.halfmove >= 100) return { kind: "draw", reason: "regra dos 50 lances" };
  if (repetitions >= 3) return { kind: "draw", reason: "repetição tripla" };
  if (insufficientMaterial(pos.board)) {
    return { kind: "draw", reason: "material insuficiente" };
  }
  return { kind: "playing" };
}

function insufficientMaterial(board: number[]): boolean {
  const pieces: Array<{ type: number; sq: number }> = [];
  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq] ?? 0;
    if (piece !== 0 && Math.abs(piece) !== KING) {
      pieces.push({ type: Math.abs(piece), sq });
    }
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1) {
    const only = pieces[0];
    return only !== undefined && (only.type === BISHOP || only.type === KNIGHT);
  }
  if (pieces.length === 2 && pieces.every((p) => p.type === BISHOP)) {
    const [a, b] = pieces;
    if (a && b) {
      const colorA = (rowOf(a.sq) + fileOf(a.sq)) % 2;
      const colorB = (rowOf(b.sq) + fileOf(b.sq)) % 2;
      return colorA === colorB;
    }
  }
  return false;
}

// ---------- Notação em português (Cf3, Dxd5, O-O...) ----------

const PT_LETTER: Record<number, string> = {
  [KNIGHT]: "C",
  [BISHOP]: "B",
  [ROOK]: "T",
  [QUEEN]: "D",
  [KING]: "R",
};

/** SAN em português do lance, calculado ANTES de executá-lo. */
export function moveToSan(pos: Position, move: Move): string {
  if (move.castle === 1) return withCheckSuffix(pos, move, "O-O");
  if (move.castle === -1) return withCheckSuffix(pos, move, "O-O-O");
  const piece = Math.abs(pos.board[move.from] ?? 0);
  const isCapture = move.captured !== 0;
  let san = "";
  if (piece === PAWN) {
    if (isCapture) san += `${"abcdefgh"[fileOf(move.from)] ?? ""}x`;
    san += squareName(move.to);
    if (move.promo) san += `=${PT_LETTER[move.promo] ?? "D"}`;
  } else {
    san += PT_LETTER[piece] ?? "";
    // Desambiguação: outra peça igual também alcança o destino?
    const rivals = legalMoves(pos).filter(
      (m) =>
        m.to === move.to &&
        m.from !== move.from &&
        Math.abs(pos.board[m.from] ?? 0) === piece,
    );
    if (rivals.length > 0) {
      const sameFile = rivals.some((m) => fileOf(m.from) === fileOf(move.from));
      const sameRow = rivals.some((m) => rowOf(m.from) === rowOf(move.from));
      if (!sameFile) san += "abcdefgh"[fileOf(move.from)] ?? "";
      else if (!sameRow) san += String(8 - rowOf(move.from));
      else san += squareName(move.from);
    }
    if (isCapture) san += "x";
    san += squareName(move.to);
  }
  return withCheckSuffix(pos, move, san);
}

function withCheckSuffix(pos: Position, move: Move, san: string): string {
  const undo = makeMove(pos, move);
  const opponent = pos.turn;
  let suffix = "";
  if (inCheck(pos, opponent)) {
    suffix = legalMoves(pos).length === 0 ? "#" : "+";
  }
  unmakeMove(pos, move, undo);
  return san + suffix;
}

// ---------- Avaliação ----------

// Tabelas posição-peça (perspectiva das brancas, a8 -> h1).
const PST: Record<number, number[]> = {
  [PAWN]: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  [KNIGHT]: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  [BISHOP]: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  [ROOK]: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  [QUEEN]: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  [KING]: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
};

const KING_ENDGAME = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
];

/** Avaliação em centipeões, perspectiva das brancas (positivo = brancas melhor). */
export function evaluate(pos: Position): number {
  const { board } = pos;
  let phase = 0; // material não-peão: 24 = abertura completa
  for (let sq = 0; sq < 64; sq++) {
    const type = Math.abs(board[sq] ?? 0);
    if (type === KNIGHT || type === BISHOP) phase += 1;
    else if (type === ROOK) phase += 2;
    else if (type === QUEEN) phase += 4;
  }
  const endgame = phase <= 6;

  let score = 0;
  const pawnFiles: Record<number, number[]> = { 1: new Array(8).fill(0), [-1]: new Array(8).fill(0) };
  for (let sq = 0; sq < 64; sq++) {
    const piece = board[sq] ?? 0;
    if (piece === 0) continue;
    const type = Math.abs(piece);
    const color = Math.sign(piece);
    const table =
      type === KING && endgame ? KING_ENDGAME : (PST[type] ?? []);
    const pstSq = color === 1 ? sq : sq ^ 56;
    score += color * ((PIECE_VALUE[type] ?? 0) + (table[pstSq] ?? 0));
    if (type === PAWN) {
      const files = pawnFiles[color];
      if (files) files[fileOf(sq)] = (files[fileOf(sq)] ?? 0) + 1;
    }
  }
  // Peões dobrados/isolados: penalidade leve.
  for (const color of [1, -1] as const) {
    const files = pawnFiles[color] ?? [];
    for (let f = 0; f < 8; f++) {
      const count = files[f] ?? 0;
      if (count > 1) score -= color * 12 * (count - 1);
      if (count > 0 && (files[f - 1] ?? 0) === 0 && (files[f + 1] ?? 0) === 0) {
        score -= color * 10;
      }
    }
  }
  // Par de bispos.
  let whiteBishops = 0;
  let blackBishops = 0;
  for (const piece of board) {
    if (piece === BISHOP) whiteBishops++;
    else if (piece === -BISHOP) blackBishops++;
  }
  if (whiteBishops >= 2) score += 30;
  if (blackBishops >= 2) score -= 30;
  return score;
}

// ---------- Busca (a Miku sem aliviar) ----------

const MATE = 1_000_000;

interface SearchState {
  nodes: number;
  deadline: number;
  aborted: boolean;
}

function orderMoves(pos: Position, moves: Move[]): Move[] {
  const scored = moves.map((move) => {
    let s = 0;
    if (move.captured !== 0) {
      s +=
        10 * (PIECE_VALUE[Math.abs(move.captured)] ?? 0) -
        (PIECE_VALUE[Math.abs(pos.board[move.from] ?? 0)] ?? 0) / 10;
    }
    if (move.promo) s += PIECE_VALUE[move.promo] ?? 0;
    return { move, s };
  });
  scored.sort((a, b) => b.s - a.s);
  return scored.map((x) => x.move);
}

function quiescence(
  pos: Position,
  alpha: number,
  beta: number,
  ply: number,
  state: SearchState,
): number {
  state.nodes++;
  if ((state.nodes & 2047) === 0 && performance.now() > state.deadline) {
    state.aborted = true;
    return 0;
  }
  const standPat = pos.turn * evaluate(pos);
  if (ply >= 12) return standPat;
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;

  const captures = orderMoves(pos, legalMoves(pos, true));
  for (const move of captures) {
    const undo = makeMove(pos, move);
    const score = -quiescence(pos, -beta, -alpha, ply + 1, state);
    unmakeMove(pos, move, undo);
    if (state.aborted) return 0;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(
  pos: Position,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  state: SearchState,
): number {
  if (depth === 0) return quiescence(pos, alpha, beta, ply, state);
  state.nodes++;
  if ((state.nodes & 2047) === 0 && performance.now() > state.deadline) {
    state.aborted = true;
    return 0;
  }
  if (pos.halfmove >= 100) return 0;

  const moves = orderMoves(pos, legalMoves(pos));
  if (moves.length === 0) {
    return inCheck(pos, pos.turn) ? -MATE + ply : 0;
  }
  let best = -Infinity;
  for (const move of moves) {
    const undo = makeMove(pos, move);
    const score = -negamax(pos, depth - 1, -beta, -alpha, ply + 1, state);
    unmakeMove(pos, move, undo);
    if (state.aborted) return 0;
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

// Livro de aberturas: linhas que a Miku gosta (agressivas, do jeito dela).
const BOOK_LINES: string[][] = [
  ["e2e4", "e7e5", "g1f3", "b8c6", "f1b5", "a7a6", "b5a4", "g8f6", "e1g1", "f8e7", "f1e1", "b7b5", "a4b3", "e8g8"],
  ["e2e4", "c7c5", "g1f3", "d7d6", "d2d4", "c5d4", "f3d4", "g8f6", "b1c3", "a7a6", "f1e2", "e7e5", "d4b3", "f8e7", "e1g1", "e8g8"],
  ["e2e4", "c7c5", "g1f3", "b8c6", "d2d4", "c5d4", "f3d4", "g8f6", "b1c3", "e7e5", "d4b5", "d7d6"],
  ["e2e4", "c7c5", "b1c3", "b8c6", "g2g3", "g7g6", "f1g2", "f8g7"],
  ["e2e4", "e7e6", "d2d4", "d7d5", "b1c3", "g8f6", "e4e5", "f6d7", "f2f4", "c7c5", "g1f3", "b8c6"],
  ["e2e4", "c7c6", "d2d4", "d7d5", "b1c3", "d5e4", "c3e4", "c8f5", "e4g3", "f5g6"],
  ["e2e4", "d7d5", "e4d5", "d8d5", "b1c3", "d5a5", "d2d4", "g8f6", "g1f3", "c7c6"],
  ["e2e4", "g7g6", "d2d4", "f8g7", "b1c3", "d7d6", "f2f4", "g8f6"],
  ["d2d4", "g8f6", "c2c4", "e7e6", "b1c3", "f8b4", "e2e3", "e8g8", "f1d3", "d7d5", "g1f3", "c7c5"],
  ["d2d4", "d7d5", "c2c4", "e7e6", "b1c3", "g8f6", "c1g5", "f8e7", "e2e3", "e8g8", "g1f3", "h7h6"],
  ["d2d4", "g8f6", "c2c4", "g7g6", "b1c3", "f8g7", "e2e4", "d7d6", "g1f3", "e8g8"],
  ["d2d4", "f7f5", "g2g3", "g8f6", "f1g2", "e7e6"],
  ["c2c4", "e7e5", "b1c3", "g8f6", "g2g3", "d7d5", "c4d5", "f6d5", "f1g2", "d5b6"],
  ["g1f3", "d7d5", "d2d4", "g8f6", "c2c4", "e7e6", "b1c3", "f8e7"],
  ["e2e4", "e7e5", "g1f3", "g8f6", "f3e5", "d7d6", "e5f3", "f6e4", "d2d4", "d6d5"],
  ["e2e4", "c7c5", "c2c3", "g8f6", "e4e5", "f6d5", "d2d4", "c5d4"],
];

const BOOK = new Map<string, string[]>();
for (const line of BOOK_LINES) {
  for (let i = 0; i < line.length; i++) {
    const key = line.slice(0, i).join(" ");
    const next = line[i];
    if (!next) continue;
    const existing = BOOK.get(key) ?? [];
    if (!existing.includes(next)) existing.push(next);
    BOOK.set(key, existing);
  }
}

export interface EngineResult {
  move: Move;
  /** Avaliação em centipeões da perspectiva de quem jogou (a Miku). */
  score: number;
  fromBook: boolean;
}

/**
 * Escolhe o lance da Miku: livro de aberturas quando a linha é conhecida,
 * senão busca alfa-beta com aprofundamento iterativo dentro do orçamento
 * de tempo. Força total — sem nível de dificuldade, como pedido.
 */
export function findBestMove(
  pos: Position,
  historyUci: string[],
  timeBudgetMs = 1100,
): EngineResult | null {
  const legal = legalMoves(pos);
  if (legal.length === 0) return null;

  const bookMoves = BOOK.get(historyUci.join(" ")) ?? [];
  const bookLegal = bookMoves
    .map((uci) => legal.find((m) => moveToUci(m) === uci))
    .filter((m): m is Move => m !== undefined);
  if (bookLegal.length > 0 && historyUci.length < 14) {
    const pick = bookLegal[Math.floor(Math.random() * bookLegal.length)];
    if (pick) return { move: pick, score: pos.turn * evaluate(pos), fromBook: true };
  }

  const state: SearchState = {
    nodes: 0,
    deadline: performance.now() + timeBudgetMs,
    aborted: false,
  };
  let bestMove: Move | null = null;
  let bestScore = 0;
  let ordered = orderMoves(pos, legal);

  for (let depth = 2; depth <= 6; depth++) {
    state.aborted = false;
    let alpha = -Infinity;
    let depthBest: Move | null = null;
    let depthScore = -Infinity;
    for (const move of ordered) {
      const undo = makeMove(pos, move);
      const score = -negamax(pos, depth - 1, -Infinity, -alpha, 1, state);
      unmakeMove(pos, move, undo);
      if (state.aborted) break;
      if (score > depthScore) {
        depthScore = score;
        depthBest = move;
      }
      if (score > alpha) alpha = score;
    }
    if (!state.aborted && depthBest) {
      bestMove = depthBest;
      bestScore = depthScore;
      // O melhor lance da iteração anterior vai primeiro na próxima.
      ordered = [depthBest, ...ordered.filter((m) => m !== depthBest)];
      if (Math.abs(bestScore) > MATE - 1000) break;
      if (performance.now() > state.deadline) break;
    } else {
      break;
    }
  }

  if (!bestMove) {
    // Orçamento estourado já na primeira iteração: fica com o lance mais
    // promissor da ordenação (captura boa) em vez de travar.
    bestMove = ordered[0] ?? legal[0] ?? null;
    if (!bestMove) return null;
    bestScore = pos.turn * evaluate(pos);
  }
  return { move: bestMove, score: bestScore, fromBook: false };
}
