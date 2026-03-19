-- ============================================================
-- MIGRATION: Schema Evolution — Viva+ Santos
-- Adiciona campos reais para operação governamental
-- ============================================================

-- 1. Evolução da tabela profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS department text,
  ADD COLUMN IF NOT EXISTS cpf text;

-- 2. Evolução da tabela spaces (espaços culturais)
ALTER TABLE public.spaces
  ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'outro',
  ADD COLUMN IF NOT EXISTS amenities text[],
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS responsible_name text,
  ADD COLUMN IF NOT EXISTS responsible_phone text,
  ADD COLUMN IF NOT EXISTS area_sqm numeric,
  ADD COLUMN IF NOT EXISTS accessibility boolean DEFAULT false;

-- 3. Evolução da tabela notices (editais)
ALTER TABLE public.notices
  ADD COLUMN IF NOT EXISTS notice_number text,
  ADD COLUMN IF NOT EXISTS notice_type text NOT NULL DEFAULT 'chamamento_publico',
  ADD COLUMN IF NOT EXISTS result_date timestamp with time zone,
  ADD COLUMN IF NOT EXISTS total_slots integer CHECK (total_slots > 0),
  ADD COLUMN IF NOT EXISTS max_budget_per_proposal numeric CHECK (max_budget_per_proposal >= 0),
  ADD COLUMN IF NOT EXISTS target_audience text,
  ADD COLUMN IF NOT EXISTS criteria text,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users ON DELETE SET NULL;

-- Adicionar UNIQUE constraint no número do edital
CREATE UNIQUE INDEX IF NOT EXISTS idx_notices_number ON public.notices (notice_number) WHERE notice_number IS NOT NULL;

-- 4. Evolução da tabela proposals (projetos/propostas)
ALTER TABLE public.proposals
  ADD COLUMN IF NOT EXISTS budget_requested numeric CHECK (budget_requested >= 0),
  ADD COLUMN IF NOT EXISTS execution_months integer CHECK (execution_months > 0),
  ADD COLUMN IF NOT EXISTS score numeric CHECK (score >= 0 AND score <= 10),
  ADD COLUMN IF NOT EXISTS evaluator_id uuid REFERENCES auth.users ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS evaluator_notes text,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS submitted_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamp with time zone;

-- 5. Evolução da tabela events (eventos)
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS organizer_id uuid REFERENCES auth.users ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_public boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS max_attendees integer,
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS tags text[];

-- 6. Nova tabela: notifications (sistema de notificações)
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  type text NOT NULL DEFAULT 'info', -- info, warning, success, error
  entity_type text, -- notices, proposals, events, spaces
  entity_id uuid,
  read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now()
);

CREATE INDEX idx_notifications_user_read ON public.notifications (user_id, read);

-- 7. Nova tabela: space_bookings (reservas de espaços)
CREATE TABLE IF NOT EXISTS public.space_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  space_id uuid NOT NULL REFERENCES public.spaces(id) ON DELETE CASCADE,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  purpose text NOT NULL,
  start_time timestamp with time zone NOT NULL,
  end_time timestamp with time zone NOT NULL,
  attendees_expected integer,
  status text NOT NULL DEFAULT 'pending', -- pending, approved, rejected, cancelled
  notes text,
  approved_by uuid REFERENCES auth.users ON DELETE SET NULL,
  approved_at timestamp with time zone,
  rejection_reason text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT booking_end_after_start CHECK (end_time > start_time)
);

CREATE INDEX idx_space_bookings_space ON public.space_bookings (space_id);
CREATE INDEX idx_space_bookings_status ON public.space_bookings (status);

-- Trigger para updated_at
CREATE TRIGGER update_space_bookings_updated_at
BEFORE UPDATE ON public.space_bookings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger de auditoria
CREATE TRIGGER audit_space_bookings
AFTER INSERT OR UPDATE OR DELETE ON public.space_bookings
FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

-- 8. Função: verificar conflito de reserva de espaço
CREATE OR REPLACE FUNCTION public.check_space_booking_conflict(
  p_space_id uuid,
  p_start_time timestamp with time zone,
  p_end_time timestamp with time zone,
  p_exclude_booking_id uuid DEFAULT NULL
)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.space_bookings
    WHERE space_id = p_space_id
      AND status IN ('pending', 'approved')
      AND id != COALESCE(p_exclude_booking_id, '00000000-0000-0000-0000-000000000000')
      AND (start_time, end_time) OVERLAPS (p_start_time, p_end_time)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Função: verificar se edital está dentro do prazo de inscrição
CREATE OR REPLACE FUNCTION public.notice_is_open_for_registration(p_notice_id uuid)
RETURNS boolean AS $$
DECLARE
  v_notice public.notices;
BEGIN
  SELECT * INTO v_notice FROM public.notices WHERE id = p_notice_id;
  RETURN (
    v_notice.status = 'open'
    AND now() BETWEEN v_notice.registration_start AND v_notice.registration_end
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. RLS para novas tabelas
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.space_bookings ENABLE ROW LEVEL SECURITY;

-- Policies: notifications
CREATE POLICY "Users see own notifications"
ON public.notifications FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users update own notifications"
ON public.notifications FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admins see all notifications"
ON public.notifications FOR SELECT
USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Policies: space_bookings
CREATE POLICY "Users see own bookings"
ON public.space_bookings FOR SELECT
USING (auth.uid() = requested_by);

CREATE POLICY "Users insert own bookings"
ON public.space_bookings FOR INSERT
WITH CHECK (auth.uid() = requested_by);

CREATE POLICY "Users cancel own bookings"
ON public.space_bookings FOR UPDATE
USING (auth.uid() = requested_by AND status = 'pending');

CREATE POLICY "Admins manage all bookings"
ON public.space_bookings FOR ALL
USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- 11. Adicionar triggers de auditoria em novas tabelas
CREATE TRIGGER audit_notifications
AFTER INSERT OR UPDATE OR DELETE ON public.notifications
FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();
