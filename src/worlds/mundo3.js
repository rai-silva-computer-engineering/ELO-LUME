-- ============================================================================
-- EloLume — Mundo Educação (Supabase + RLS)
-- Tabelas:
--   1. public.edu_node_progress  (progresso no Mapa pela Raiz + Teste Feynman)
--   2. public.edu_flashcards     (Caderno Vivo + Revisão Espaçada na nuvem)
--   3. public.edu_study_rooms    (Salas de Foco abertas pela comunidade)
-- ============================================================================

-- 1. Progresso dos nós no Mapa pela Raiz
CREATE TABLE IF NOT EXISTS public.edu_node_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id text NOT NULL,
  node_id text NOT NULL,
  mastered boolean NOT NULL DEFAULT false,
  feynman_answer text,
  feynman_feedback text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT edu_node_progress_unique UNIQUE (user_id, track_id, node_id)
);

CREATE INDEX IF NOT EXISTS idx_edu_node_progress_user
  ON public.edu_node_progress (user_id, track_id);

ALTER TABLE public.edu_node_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "edu_node_progress_select_own" ON public.edu_node_progress;
CREATE POLICY "edu_node_progress_select_own"
  ON public.edu_node_progress FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "edu_node_progress_insert_own" ON public.edu_node_progress;
CREATE POLICY "edu_node_progress_insert_own"
  ON public.edu_node_progress FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "edu_node_progress_update_own" ON public.edu_node_progress;
CREATE POLICY "edu_node_progress_update_own"
  ON public.edu_node_progress FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 2. Caderno Vivo & Cartões de Revisão Espaçada (Flashcards)
CREATE TABLE IF NOT EXISTS public.edu_flashcards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  track_title text NOT NULL DEFAULT 'Geral',
  front text NOT NULL,
  back text NOT NULL,
  interval_days integer NOT NULL DEFAULT 1,
  next_review_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_edu_flashcards_user
  ON public.edu_flashcards (user_id, next_review_at);

ALTER TABLE public.edu_flashcards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "edu_flashcards_select_own" ON public.edu_flashcards;
CREATE POLICY "edu_flashcards_select_own"
  ON public.edu_flashcards FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "edu_flashcards_insert_own" ON public.edu_flashcards;
CREATE POLICY "edu_flashcards_insert_own"
  ON public.edu_flashcards FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "edu_flashcards_update_own" ON public.edu_flashcards;
CREATE POLICY "edu_flashcards_update_own"
  ON public.edu_flashcards FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "edu_flashcards_delete_own" ON public.edu_flashcards;
CREATE POLICY "edu_flashcards_delete_own"
  ON public.edu_flashcards FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. Salas de Foco da Comunidade
CREATE TABLE IF NOT EXISTS public.edu_study_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  creator_name text NOT NULL DEFAULT 'Membro EloLume',
  title text NOT NULL,
  topic text NOT NULL DEFAULT 'Estudo livre',
  focus_minutes integer NOT NULL DEFAULT 25,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_edu_study_rooms_created
  ON public.edu_study_rooms (created_at DESC);

ALTER TABLE public.edu_study_rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "edu_study_rooms_select_all" ON public.edu_study_rooms;
CREATE POLICY "edu_study_rooms_select_all"
  ON public.edu_study_rooms FOR SELECT
  TO authenticated, anon
  USING (true);

DROP POLICY IF EXISTS "edu_study_rooms_insert_own" ON public.edu_study_rooms;
CREATE POLICY "edu_study_rooms_insert_own"
  ON public.edu_study_rooms FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "edu_study_rooms_delete_own" ON public.edu_study_rooms;
CREATE POLICY "edu_study_rooms_delete_own"
  ON public.edu_study_rooms FOR DELETE
  TO authenticated
  USING (auth.uid() = creator_id);
