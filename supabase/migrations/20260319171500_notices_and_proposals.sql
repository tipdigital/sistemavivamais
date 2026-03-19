-- 1. Create Proposal Status Enum
CREATE TYPE public.proposal_status AS ENUM (
  'submitted',
  'in_review',
  'approved',
  'rejected'
);

-- 2. Create notices table (Editais)
CREATE TABLE public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  budget numeric CHECK (budget >= 0),
  registration_start timestamp with time zone NOT NULL,
  registration_end timestamp with time zone NOT NULL,
  status text NOT NULL DEFAULT 'draft', -- draft, open, closed, finished
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 3. Create proposals table (Projetos)
CREATE TABLE public.proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id uuid NOT NULL REFERENCES public.notices(id) ON DELETE CASCADE,
  agent_id uuid NOT NULL REFERENCES public.cultural_agents(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  status public.proposal_status NOT NULL DEFAULT 'submitted',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 4. Add triggers for updated_at
CREATE TRIGGER update_notices_updated_at
BEFORE UPDATE ON public.notices
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_proposals_updated_at
BEFORE UPDATE ON public.proposals
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. Add audit triggers
CREATE TRIGGER audit_notices
AFTER INSERT OR UPDATE OR DELETE ON public.notices
FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

CREATE TRIGGER audit_proposals
AFTER INSERT OR UPDATE OR DELETE ON public.proposals
FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

-- 6. Enable RLS
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies for notices
-- Admins can do anything
CREATE POLICY "Admins can manage notices" 
ON public.notices FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Everyone can view non-draft notices
CREATE POLICY "Public can view active notices" 
ON public.notices FOR SELECT 
USING (status != 'draft');

-- 8. RLS Policies for proposals
-- Proponents can see/create their own proposals
CREATE POLICY "Agents can manage own proposals" 
ON public.proposals FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.cultural_agents 
    WHERE id = agent_id AND profile_id = auth.uid()
  )
);

-- Avaliadores / Admins can review all proposals
CREATE POLICY "Authorized can view all proposals" 
ON public.proposals FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('admin', 'avaliador', 'gabinete')
  )
);
