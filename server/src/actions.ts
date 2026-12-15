import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

const scoreSchema = z.object({
  zackWins: z.number(),
  mikuWins: z.number(),
  draws: z.number(),
});

const gameSchema = z.object({
  gameId: z.string(),
  playerColor: z.enum(["white", "black"]),
  moves: z.array(z.string()),
  status: z.enum(["playing", "finished"]),
  result: z.enum(["zack", "miku", "draw"]).nullable(),
  endReason: z.string().nullable(),
});

const characterSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.number().int().min(1).max(6),
  name: z.string().min(1).max(60),
  title: z.string().max(80),
  rarity: z.enum(["comum", "raro", "epico", "lendario"]),
  level: z.number().int().min(1).max(99),
  xp: z.number().int().min(0).max(1_000_000),
  trait: z.string().min(1).max(40),
});

const mapSchema = z.object({
  currentNode: z.string().min(1).max(40),
  cleared: z.array(z.string().max(40)).max(80),
  claimed: z.array(z.string().max(80)).max(200),
});

// A Saga do Jogador: a memória que o reino guarda de Zack (visitas,
// sequências, revanches, aprovação, feitos, escolhas). Mora no meta_json,
// com defaults em tudo — saves antigos ganham a saga sem perder nada.
const sagaSchema = z.object({
  visits: z.number().int().min(0).max(100_000).default(0),
  lastSeenDay: z.string().max(10).default(""),
  winStreak: z.number().int().min(0).max(100_000).default(0),
  bestStreak: z.number().int().min(0).max(100_000).default(0),
  losses: z.number().int().min(0).max(100_000).default(0),
  draws: z.number().int().min(0).max(100_000).default(0),
  flees: z.number().int().min(0).max(100_000).default(0),
  captures: z
    .record(z.string().max(40), z.number().int().min(0).max(100_000))
    .default({}),
  checksPassed: z.number().int().min(0).max(100_000).default(0),
  checksFailed: z.number().int().min(0).max(100_000).default(0),
  inspiration: z.number().int().min(0).max(4).default(0),
  approval: z
    .record(z.string().max(40), z.number().int().min(-100).max(100))
    .default({ miku: 10 }),
  deeds: z.array(z.string().max(40)).max(40).default([]),
  virtues: z
    .record(z.string().max(40), z.number().int().min(0).max(100_000))
    .default({}),
  nodeLosses: z
    .record(z.string().max(40), z.number().int().min(0).max(100_000))
    .default({}),
  lastNodeId: z.string().max(40).default(""),
  lastResult: z.string().max(10).default(""),
  rematchesWon: z.number().int().min(0).max(100_000).default(0),
});

const SAGA_DEFAULT = sagaSchema.parse({});

const rpgSchema = z.object({
  xp: z.number().int().min(0).max(1_000_000),
  coins: z.number().int().min(0).max(1_000_000),
  completed: z.array(z.string().max(40)).max(40),
  equippedSet: z.string().min(1).max(40),
  ownedSets: z.array(z.string().max(40)).max(20),
  unlockedSkills: z.array(z.string().max(40)).max(20),
  equippedSkills: z.array(z.string().max(40)).max(4),
  battles: z.number().int().min(0).max(100_000),
  wins: z.number().int().min(0).max(100_000),
  army: z.array(characterSchema).max(60),
  map: mapSchema,
  relics: z.array(z.string().max(40)).max(24),
  items: z.record(z.string().max(40), z.number().int().min(0).max(99)),
  missions: z.array(z.string().max(40)).max(40),
  ascension: z.number().int().min(0).max(3),
  saga: sagaSchema,
});

const RPG_DEFAULT = {
  xp: 0,
  coins: 60,
  completed: [] as string[],
  equippedSet: "nomade-neon",
  ownedSets: ["nomade-neon"],
  unlockedSkills: ["impulso", "oraculo"],
  equippedSkills: ["impulso", "oraculo"],
  battles: 0,
  wins: 0,
  army: [] as z.infer<typeof characterSchema>[],
  map: { currentNode: "inicio", cleared: [] as string[], claimed: [] as string[] },
  relics: [] as string[],
  items: { vela: 1 } as Record<string, number>,
  missions: [] as string[],
  ascension: 0,
  saga: SAGA_DEFAULT,
};

const metaSchema = z.object({
  relics: z.array(z.string().max(40)).max(24).default([]),
  items: z
    .record(z.string().max(40), z.number().int().min(0).max(99))
    .default({}),
  missions: z.array(z.string().max(40)).max(40).default([]),
  ascension: z.number().int().min(0).max(3).default(0),
  saga: sagaSchema.default(SAGA_DEFAULT),
});

function parseMeta(json: string): z.infer<typeof metaSchema> {
  try {
    const result = metaSchema.safeParse(JSON.parse(json));
    if (result.success) return result.data;
  } catch {
    // cai no meta vazio: sem relíquias/itens/missões ainda
  }
  return { relics: [], items: {}, missions: [], ascension: 0, saga: SAGA_DEFAULT };
}

function parseArmy(json: string): z.infer<typeof characterSchema>[] {
  try {
    const parsed: unknown = JSON.parse(json);
    const result = z.array(characterSchema).max(60).safeParse(parsed);
    if (result.success) return result.data;
  } catch {
    // cai no exército vazio: o cliente oferece a escolha dos companheiros
  }
  return [];
}

function parseMap(json: string): z.infer<typeof mapSchema> {
  try {
    const parsed: unknown = JSON.parse(json);
    const result = mapSchema.safeParse(parsed);
    if (result.success) return result.data;
  } catch {
    // cai no mapa inicial
  }
  return { currentNode: "inicio", cleared: [], claimed: [] };
}

function parseList(json: string, fallback: string[]): string[] {
  try {
    const parsed: unknown = JSON.parse(json);
    if (Array.isArray(parsed)) {
      return parsed.filter((v): v is string => typeof v === "string");
    }
  } catch {
    // cai no fallback
  }
  return fallback;
}

export const Actions = {
  loadRpg: defineAction({
    description:
      "Loads the RPG 2.0 campaign progress (XP, coins, chapters, sets and skills).",
    request: z.object({}),
    response: z.object({ progress: rpgSchema }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.rpgProgress)
        .where(eq(schema.rpgProgress.id, 1));
      if (!row) return { progress: RPG_DEFAULT };
      return {
        progress: {
          xp: row.xp,
          coins: row.coins,
          completed: parseList(row.completedJson, []),
          equippedSet: row.equippedSet,
          ownedSets: parseList(row.ownedSetsJson, RPG_DEFAULT.ownedSets),
          unlockedSkills: parseList(
            row.unlockedSkillsJson,
            RPG_DEFAULT.unlockedSkills,
          ),
          equippedSkills: parseList(
            row.equippedSkillsJson,
            RPG_DEFAULT.equippedSkills,
          ),
          battles: row.battles,
          wins: row.wins,
          army: parseArmy(row.armyJson),
          map: parseMap(row.mapJson),
          ...parseMeta(row.metaJson),
        },
      };
    },
  }),

  saveRpg: defineAction({
    description:
      "Saves the RPG 2.0 campaign progress (XP, coins, chapters, sets and skills).",
    request: z.object({ progress: rpgSchema }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const p = args.progress;
      const row = {
        id: 1,
        xp: p.xp,
        coins: p.coins,
        completedJson: JSON.stringify(p.completed),
        equippedSet: p.equippedSet,
        ownedSetsJson: JSON.stringify(p.ownedSets),
        unlockedSkillsJson: JSON.stringify(p.unlockedSkills),
        equippedSkillsJson: JSON.stringify(p.equippedSkills),
        battles: p.battles,
        wins: p.wins,
        armyJson: JSON.stringify(p.army),
        mapJson: JSON.stringify(p.map),
        metaJson: JSON.stringify({
          relics: p.relics,
          items: p.items,
          missions: p.missions,
          ascension: p.ascension,
          saga: p.saga,
        }),
        updatedAt: new Date(),
      };
      await db
        .insert(schema.rpgProgress)
        .values(row)
        .onConflictDoUpdate({ target: schema.rpgProgress.id, set: row });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  loadState: defineAction({
    description:
      "Loads the chess game in progress (if any) and the Zack-vs-Miku score tally.",
    request: z.object({}),
    response: z.object({
      game: gameSchema.nullable(),
      score: scoreSchema,
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [game] = await db
        .select()
        .from(schema.currentGame)
        .where(eq(schema.currentGame.id, 1));
      const [tally] = await db
        .select()
        .from(schema.score)
        .where(eq(schema.score.id, 1));
      let moves: string[] = [];
      if (game) {
        try {
          const parsed: unknown = JSON.parse(game.movesJson);
          if (Array.isArray(parsed)) {
            moves = parsed.filter((m): m is string => typeof m === "string");
          }
        } catch {
          moves = [];
        }
      }
      return {
        game: game
          ? {
              gameId: game.gameId,
              playerColor: game.playerColor,
              moves,
              status: game.status,
              result: game.result,
              endReason: game.endReason,
            }
          : null,
        score: {
          zackWins: tally?.zackWins ?? 0,
          mikuWins: tally?.mikuWins ?? 0,
          draws: tally?.draws ?? 0,
        },
      };
    },
  }),

  saveGame: defineAction({
    description:
      "Saves the current chess game (moves in UCI notation); a finished game updates the score tally exactly once.",
    request: z.object({
      gameId: z.string().min(1).max(64),
      playerColor: z.enum(["white", "black"]),
      moves: z.array(z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/)).max(600),
      status: z.enum(["playing", "finished"]),
      result: z.enum(["zack", "miku", "draw"]).nullable(),
      endReason: z.string().max(120).nullable(),
    }),
    response: z.object({ score: scoreSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [existing] = await db
        .select()
        .from(schema.currentGame)
        .where(eq(schema.currentGame.id, 1));
      const sameGame = existing?.gameId === args.gameId;
      const alreadyCounted = sameGame && existing.counted === 1;
      const shouldCount =
        args.status === "finished" && args.result !== null && !alreadyCounted;

      const row = {
        id: 1,
        gameId: args.gameId,
        playerColor: args.playerColor,
        movesJson: JSON.stringify(args.moves),
        status: args.status,
        result: args.result,
        endReason: args.endReason,
        counted: alreadyCounted || shouldCount ? 1 : 0,
        updatedAt: new Date(),
      };
      await db
        .insert(schema.currentGame)
        .values(row)
        .onConflictDoUpdate({ target: schema.currentGame.id, set: row });

      const [tally] = await db
        .select()
        .from(schema.score)
        .where(eq(schema.score.id, 1));
      const next = {
        id: 1,
        zackWins: (tally?.zackWins ?? 0) + (shouldCount && args.result === "zack" ? 1 : 0),
        mikuWins: (tally?.mikuWins ?? 0) + (shouldCount && args.result === "miku" ? 1 : 0),
        draws: (tally?.draws ?? 0) + (shouldCount && args.result === "draw" ? 1 : 0),
      };
      await db
        .insert(schema.score)
        .values(next)
        .onConflictDoUpdate({ target: schema.score.id, set: next });

      ctx.invalidateQueries();
      return {
        score: {
          zackWins: next.zackWins,
          mikuWins: next.mikuWins,
          draws: next.draws,
        },
      };
    },
  }),
} satisfies ActionsModule;
