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
  playerName: z.string().trim().min(1).max(24),
  portraitKey: z.string().max(200).nullable().default(null),
  portraitUrl: z.string().max(500).nullable().default(null),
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
  playerName: "Zack",
  portraitKey: null,
  portraitUrl: null,
  saga: SAGA_DEFAULT,
};

const metaSchema = z.object({
  relics: z.array(z.string().max(40)).max(24).default([]),
  items: z
    .record(z.string().max(40), z.number().int().min(0).max(99))
    .default({}),
  missions: z.array(z.string().max(40)).max(40).default([]),
  ascension: z.number().int().min(0).max(3).default(0),
  playerName: z.string().trim().min(1).max(24).default("Zack"),
  portraitKey: z.string().max(200).nullable().default(null),
  saga: sagaSchema.default(SAGA_DEFAULT),
});

function parseMeta(json: string): z.infer<typeof metaSchema> {
  try {
    const result = metaSchema.safeParse(JSON.parse(json));
    if (result.success) return result.data;
  } catch {
    // cai no meta vazio: sem relíquias/itens/missões ainda
  }
  return { relics: [], items: {}, missions: [], ascension: 0, playerName: "Zack", portraitKey: null, saga: SAGA_DEFAULT };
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
      const meta = parseMeta(row.metaJson);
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
          ...meta,
          portraitUrl: meta.portraitKey
            ? await ctx.blobs.getUrl(meta.portraitKey)
            : null,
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
          playerName: p.playerName,
          portraitKey: p.portraitKey,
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

  createPortrait: defineAction({
    description:
      "Transforms the player's uploaded photo into a painted royal profile portrait following the game's king card guideline (golden crown, black-and-gold armor, purple cloak) and saves it as their profile image.",
    request: z.object({
      dataBase64: z.string().min(1).max(6_000_000),
      mimeType: z.string().max(60),
    }),
    response: z.object({
      ok: z.boolean(),
      message: z.string(),
      portraitKey: z.string().nullable(),
      portraitUrl: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const fail = (message: string) => ({
        ok: false,
        message,
        portraitKey: null,
        portraitUrl: null,
      });
      if (args.mimeType !== "image/jpeg" && args.mimeType !== "image/png") {
        return fail("Essa foto não chegou num formato que a mesa aceita. Tenta outra, rei.");
      }
      // 1) A crônica estuda o rosto: só traços visíveis, sem identificar ninguém.
      let appearance = "";
      try {
        const seen = await ctx.inference.complete(
          "A player uploaded this photo of themselves so the game can paint their portrait. " +
            "Describe ONLY the visible physical appearance traits a portrait painter needs for a recognizable likeness: " +
            "apparent age range, skin tone, hair color, length, style and texture, facial hair, eyebrows, " +
            "eye shape and color if visible, face shape, nose and lips, glasses or head accessories, expression, " +
            "and any distinctive visible marks. Do not identify the person and do not guess name, ethnicity, " +
            "nationality, religion or health. If no clear human face is visible, set hasFace to false and " +
            "appearance to an empty string. Write appearance as one compact English paragraph of visual traits only.",
          {
            schema: z.object({
              hasFace: z.boolean(),
              appearance: z.string().max(1200),
            }),
            images: [
              {
                dataBase64: args.dataBase64,
                mimeType: args.mimeType as "image/jpeg" | "image/png",
                filename: "foto-do-jogador",
              },
            ],
            timeout_secs: 120,
          },
        );
        if (!seen.hasFace || !seen.appearance.trim()) {
          return fail(
            "A Rainha olhou a foto e não achou um rosto claro nela. Manda uma foto de frente, com o rosto bem visível.",
          );
        }
        appearance = seen.appearance.trim();
      } catch {
        return fail("A vela apagou enquanto a crônica estudava tua foto. Tenta de novo daqui a pouco.");
      }
      // 2) A pintura segue rigorosamente o guideline DO REI (a carta
      // retrato-rei do jogo), não um guideline geral de viajante: coroa
      // dourada com rubis, armadura negra e dourada, manto roxo, espada,
      // fundo escuro esfumaçado com volutas carmesim. Nada de pose frontal
      // chapada contra parede — isso lia como foto de preso/documento.
      let painted;
      try {
        painted = await ctx.tool.generate_media(
          `Regal dark fantasy oil painting, bust portrait of a noble king with this exact appearance: ${appearance}. ` +
            "Painted strictly following the king card guideline of the game Chess of Baldurs, matching its royal portraits: " +
            "an ornate golden crown with fleur-de-lis points and deep red ruby gems worn over their own visible hair, " +
            "black ceremonial armor richly trimmed with engraved gold filigree and fleur-de-lis motifs, a high gold-embroidered collar, " +
            "a deep purple velvet cloak fastened at the shoulder with a round golden lion brooch, " +
            "and an ornate longsword with a golden hilt resting diagonally across the chest. " +
            "Three-quarter pose with shoulders turned, chin slightly raised, dignified and commanding noble bearing, " +
            "calm confident expression with the warmth of their natural expression preserved, gaze directed just past the viewer like a monarch surveying his realm. " +
            "Background: dark smoky charcoal-black void with faint crimson smoke wisps and shadowy dark red roses, warm amber candlelight chiaroscuro sculpting the face from one side, " +
            "visible painterly brushstrokes, film grain, heavy vignette. " +
            "Face clearly visible and recognizable from the appearance description, crown fully inside the frame with space above it. " +
            "Absolutely not a mugshot, not an ID photo, not a prisoner portrait: no flat frontal pose, no plain wall backdrop, no simple or plain clothing, no bare traveler's cloak, no table, no cabin interior. " +
            "No text, no letters, no watermark, no logo, no modern objects, no photograph look.",
          { orientation: "portrait" },
        );
      } catch {
        return fail("O pincel quebrou no meio da pintura. Tenta de novo, rei — a mesa espera.");
      }
      // 3) Guarda o retrato como imagem de perfil (meta_json) e apaga o antigo.
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.rpgProgress)
        .where(eq(schema.rpgProgress.id, 1));
      const meta = row ? parseMeta(row.metaJson) : parseMeta("{}");
      const oldKey = meta.portraitKey;
      const nextMeta = JSON.stringify({ ...meta, portraitKey: painted.blobKey });
      if (row) {
        await db
          .update(schema.rpgProgress)
          .set({ metaJson: nextMeta, updatedAt: new Date() })
          .where(eq(schema.rpgProgress.id, 1));
      } else {
        await db.insert(schema.rpgProgress).values({
          id: 1,
          metaJson: nextMeta,
          updatedAt: new Date(),
        });
      }
      if (oldKey && oldKey !== painted.blobKey) {
        try {
          await ctx.blobs.delete(oldKey);
        } catch {
          // retrato antigo órfão não atrapalha ninguém
        }
      }
      ctx.invalidateQueries();
      return {
        ok: true,
        message: "Retrato pintado e pendurado na crônica — coroa, armadura e manto de rei. Agora o reino conhece teu rosto, majestade.",
        portraitKey: painted.blobKey,
        portraitUrl: painted.url,
      };
    },
  }),

  removePortrait: defineAction({
    description:
      "Removes the player's painted profile portrait, returning to the default wandering-king artwork.",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const [row] = await db
        .select()
        .from(schema.rpgProgress)
        .where(eq(schema.rpgProgress.id, 1));
      if (row) {
        const meta = parseMeta(row.metaJson);
        if (meta.portraitKey) {
          try {
            await ctx.blobs.delete(meta.portraitKey);
          } catch {
            // já sumiu; segue o jogo
          }
        }
        await db
          .update(schema.rpgProgress)
          .set({
            metaJson: JSON.stringify({ ...meta, portraitKey: null }),
            updatedAt: new Date(),
          })
          .where(eq(schema.rpgProgress.id, 1));
      }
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
