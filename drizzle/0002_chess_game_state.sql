DROP TABLE entry_details;
--> statement-breakpoint
DROP TABLE entries;
--> statement-breakpoint
CREATE TABLE current_game (
  id INTEGER PRIMARY KEY,
  game_id TEXT NOT NULL,
  player_color TEXT NOT NULL,
  moves_json TEXT NOT NULL,
  status TEXT NOT NULL,
  result TEXT,
  end_reason TEXT,
  counted INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE score (
  id INTEGER PRIMARY KEY,
  zack_wins INTEGER NOT NULL DEFAULT 0,
  miku_wins INTEGER NOT NULL DEFAULT 0,
  draws INTEGER NOT NULL DEFAULT 0
);
