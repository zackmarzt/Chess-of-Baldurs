CREATE TABLE rpg_progress (
  id INTEGER PRIMARY KEY,
  xp INTEGER NOT NULL DEFAULT 0,
  coins INTEGER NOT NULL DEFAULT 0,
  completed_json TEXT NOT NULL DEFAULT '[]',
  equipped_set TEXT NOT NULL DEFAULT 'nomade-neon',
  owned_sets_json TEXT NOT NULL DEFAULT '["nomade-neon"]',
  unlocked_skills_json TEXT NOT NULL DEFAULT '["impulso","oraculo"]',
  equipped_skills_json TEXT NOT NULL DEFAULT '["impulso","oraculo"]',
  battles INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
