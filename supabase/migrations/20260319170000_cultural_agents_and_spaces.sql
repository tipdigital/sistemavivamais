-- 1. Create audit function (to be used across all tables)
CREATE OR REPLACE FUNCTION public.audit_trigger()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id uuid;
BEGIN
  v_user_id := auth.uid();
  
  IF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_logs (user_id, action, table_name, old_data)
    VALUES (v_user_id, TG_OP, TG_TABLE_NAME, row_to_json(OLD)::jsonb);
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_logs (user_id, action, table_name, old_data, new_data)
    VALUES (v_user_id, TG_OP, TG_TABLE_NAME, row_to_json(OLD)::jsonb, row_to_json(NEW)::jsonb);
    RETURN NEW;
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_logs (user_id, action, table_name, new_data)
    VALUES (v_user_id, TG_OP, TG_TABLE_NAME, row_to_json(NEW)::jsonb);
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Attach audit trigger to profiles (historical data)
CREATE TRIGGER audit_profiles
AFTER INSERT OR UPDATE OR DELETE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

-- 3. Create Agent Types
CREATE TYPE public.agent_type AS ENUM ('PF', 'PJ');

-- 4. Create cultural_agents table
CREATE TABLE public.cultural_agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type public.agent_type NOT NULL DEFAULT 'PF',
  document_number text NOT NULL,
  legal_name text, -- Razão Social ou Nome completo divergente
  bio text,
  verified boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 5. Create spaces table
CREATE TABLE public.spaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  capacity integer CHECK (capacity >= 0),
  description text,
  latitude numeric,
  longitude numeric,
  address text,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 6. Add triggers for updated_at in new tables
CREATE TRIGGER update_cultural_agents_updated_at
BEFORE UPDATE ON public.cultural_agents
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_spaces_updated_at
BEFORE UPDATE ON public.spaces
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 7. Add audit triggers to new tables
CREATE TRIGGER audit_cultural_agents
AFTER INSERT OR UPDATE OR DELETE ON public.cultural_agents
FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

CREATE TRIGGER audit_spaces
AFTER INSERT OR UPDATE OR DELETE ON public.spaces
FOR EACH ROW EXECUTE FUNCTION public.audit_trigger();

-- 8. Enable RLS
ALTER TABLE public.cultural_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spaces ENABLE ROW LEVEL SECURITY;

-- 9. RLS Policies for cultural_agents
-- Proponentes can CRUD their own profile
CREATE POLICY "Agents can view own agent profile" 
ON public.cultural_agents FOR SELECT 
USING (auth.uid() = profile_id);

CREATE POLICY "Agents can update own agent profile" 
ON public.cultural_agents FOR UPDATE 
USING (auth.uid() = profile_id)
WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "Agents can insert own agent profile" 
ON public.cultural_agents FOR INSERT 
WITH CHECK (auth.uid() = profile_id);

-- Admins can view all agents
CREATE POLICY "Admins can view all agent profiles" 
ON public.cultural_agents FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- 10. RLS Policies for spaces
-- Admins can CRUD spaces
CREATE POLICY "Admins can manage spaces" 
ON public.spaces FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Everyone (authenticated or public depending on future needs) can view spaces
CREATE POLICY "Public can view active spaces" 
ON public.spaces FOR SELECT 
USING (is_active = true);
