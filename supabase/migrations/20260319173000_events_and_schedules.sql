-- 1. Create events table
CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid REFERENCES public.proposals(id) ON DELETE SET NULL, -- Optional if event is avulso
  space_id uuid NOT NULL REFERENCES public.spaces(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  start_time timestamp with time zone NOT NULL,
  end_time timestamp with time zone NOT NULL,
  status text NOT NULL DEFAULT 'draft', -- draft, confirmed, cancelled
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT end_after_start CHECK (end_time > start_time)
);

-- 2. Add triggers for updated_at
CREATE TRIGGER update_events_updated_at
BEFORE UPDATE ON public.events
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Add audit triggers
CREATE TRIGGER audit_events
AFTER INSERT OR UPDATE OR DELETE ON public.events
FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

-- 4. Enable RLS
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for events
-- Admins can do anything
CREATE POLICY "Admins can manage events" 
ON public.events FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Everyone can view confirmed events
CREATE POLICY "Public can view confirmed events" 
ON public.events FOR SELECT 
USING (status = 'confirmed');

-- Proponents can view their own event if it is attached to their proposal
CREATE POLICY "Agents can view own events" 
ON public.events FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.proposals p
    JOIN public.cultural_agents c ON p.agent_id = c.id
    WHERE p.id = proposal_id AND c.profile_id = auth.uid()
  )
);
