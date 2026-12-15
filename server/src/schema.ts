import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// The single game in progress (id is always 1). Moves are stored as a JSON
// array of UCI strings ("e2e4", "e7e8q"); the client replays them through
// its chess engine to rebuild the position, so the board itself never needs
// a column. `counted` guards the score tally: a finished game increments
// the score exactly once, however many times it is re-saved.
export const currentGame = sqliteTable("current_game", {
  id: integer("id").primaryKey(),
  gameId: text("game_id").notNull(),
  playerColor: text("player_color", { enum: ["white", "black"] }).notNull(),
  movesJson: text("moves_json").notNull(),
  status: text("status", { enum: ["playing", "finished"] }).notNull(),
  result: text("result", { enum: ["zack", "miku", "draw"] }),
  endReason: text("end_reason"),
  counted: integer("counted").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Progressão do modo RPG 2.0 (id é sempre 1): XP, moedas, capítulos
// concluídos, set equipado/comprados, skills desbloqueadas/equipadas,
// o exército de personagens (army_json) e o estado do mapa point-and-click
// (map_json: nó atual, nós vencidos e recompensas já coletadas).
// Listas guardadas como JSON; o cliente valida contra o catálogo do jogo.
export const rpgProgress = sqliteTable("rpg_progress", {
  id: integer("id").primaryKey(),
  xp: integer("xp").notNull().default(0),
  coins: integer("coins").notNull().default(0),
  completedJson: text("completed_json").notNull().default("[]"),
  equippedSet: text("equipped_set").notNull().default("nomade-neon"),
  ownedSetsJson: text("owned_sets_json").notNull().default('["nomade-neon"]'),
  unlockedSkillsJson: text("unlocked_skills_json")
    .notNull()
    .default('["impulso","oraculo"]'),
  equippedSkillsJson: text("equipped_skills_json")
    .notNull()
    .default('["impulso","oraculo"]'),
  battles: integer("battles").notNull().default(0),
  wins: integer("wins").notNull().default(0),
  armyJson: text("army_json").notNull().default("[]"),
  mapJson: text("map_json").notNull().default("{}"),
  // Relíquias, itens consumíveis, missões resgatadas e ascensão (Vela Negra).
  metaJson: text("meta_json").notNull().default("{}"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Zack-vs-Miku lifetime tally (id is always 1).
export const score = sqliteTable("score", {
  id: integer("id").primaryKey(),
  zackWins: integer("zack_wins").notNull().default(0),
  mikuWins: integer("miku_wins").notNull().default(0),
  draws: integer("draws").notNull().default(0),
});
