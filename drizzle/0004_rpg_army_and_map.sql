ALTER TABLE rpg_progress ADD COLUMN army_json TEXT NOT NULL DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE rpg_progress ADD COLUMN map_json TEXT NOT NULL DEFAULT '{}';
