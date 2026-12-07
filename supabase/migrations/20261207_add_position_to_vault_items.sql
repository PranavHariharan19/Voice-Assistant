-- Migration: Add position column to vault_items to persist user drag-and-drop card ordering across devices
ALTER TABLE public.vault_items ADD COLUMN IF NOT EXISTS position INTEGER DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_vault_items_user_position
    ON public.vault_items(user_id, position ASC, created_at DESC);
