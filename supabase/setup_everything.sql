-- ============================================================================
-- Complete 1-Click Setup: Portfolio CMS Schema + Admin User Activation
-- Run this in your Supabase Dashboard SQL Editor (https://supabase.com/dashboard)
-- ============================================================================

-- Enable pgcrypto if needed
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Admin Users Allowlist & Security Helper
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

DROP POLICY IF EXISTS "Admins can view admin_users" ON public.admin_users;
CREATE POLICY "Admins can view admin_users"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (is_admin());

-- ----------------------------------------------------------------------------
-- 2. Portfolio Profile (About Me, Bio, Philosophy, Approach)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.portfolio_profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  greeting text NOT NULL DEFAULT 'Hello! I''m a developer and creative technologist.',
  role text NOT NULL DEFAULT 'Full Stack & 3D Web Engineer',
  education text NOT NULL DEFAULT '[VERIFY / EDIT: Computer Science / Engineering Student]',
  summary text NOT NULL DEFAULT 'Passionate about architecting performant full-stack systems, intelligent productivity applications, and immersive 3D spatial web experiences.',
  philosophy text NOT NULL DEFAULT 'I approach software engineering with a focus on high reliability, elegant user experience, and deep technical curiosity. Whether developing responsive cloud architectures or optimizing procedural WebGL vertex pipelines, I emphasize clean type contracts, modular systems, and measurable performance.',
  location text NOT NULL DEFAULT 'Available for Remote & Hybrid Opportunities',
  bio text NOT NULL DEFAULT 'Specializing in building intuitive web applications, AI-integrated productivity tools, and immersive 3D web experiences.',
  looking_for text NOT NULL DEFAULT 'Open to software engineering internships, collaborative technical projects, and creative web engineering roles.',
  is_looking_for_placeholder boolean NOT NULL DEFAULT true,
  avatar_url text,
  resume_url text,
  approach jsonb NOT NULL DEFAULT '[
    {"title": "Systems & Architecture", "desc": "Structuring modular, scalable codebases with typed boundaries across frontend interfaces, REST/WebSocket APIs, and data layers."},
    {"title": "Fast Prototyping & Iteration", "desc": "Transforming novel ideas and user needs into functional, battle-tested prototypes through rapid iterative cycles."},
    {"title": "End-User Empathy & Polish", "desc": "Ensuring every application is intuitive, accessible, performant, and delightful across desktop and mobile devices."}
  ]'::jsonb,
  what_i_build jsonb NOT NULL DEFAULT '[
    {"area": "Full-Stack Web Applications", "description": "Resilient web platforms featuring responsive modern UI, robust backend services, real-time synchronization, and clean relational/document databases.", "examples": ["StudyBee", "TidelQ", "DevArena"]},
    {"area": "AI-Powered Solutions & Automation", "description": "Productivity tools, adaptive study assistants, and conversational agents leveraging large language models, retrieval (RAG), and agentic task orchestration.", "examples": ["StudyBee Adaptive Planner", "Kookie Pantry Assistant"]},
    {"area": "Interactive 3D & Spatial Web", "description": "Engaging in-browser 3D environments, telemetry dashboards, and voxel worlds built using Three.js, React Three Fiber, and procedural mesh generation.", "examples": ["Minecraft-Inspired Voxel Island", "TideIQ Telemetry Visualizer"]}
  ]'::jsonb,
  currently_exploring jsonb NOT NULL DEFAULT '[
    "Procedural Voxel Shaders & WebGPU Graphics Pipelines",
    "Autonomous Multi-Agent Workflows & Spaced Repetition Algorithms",
    "Real-Time Multiplayer State Synchronization over WebSockets",
    "Performance Optimization & Core Web Vitals for Heavy 3D Canvas Apps"
  ]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.portfolio_profile ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profile read" ON public.portfolio_profile;
CREATE POLICY "Public profile read"
  ON public.portfolio_profile
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin profile update" ON public.portfolio_profile;
CREATE POLICY "Admin profile update"
  ON public.portfolio_profile
  FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin profile insert" ON public.portfolio_profile;
CREATE POLICY "Admin profile insert"
  ON public.portfolio_profile
  FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin profile delete" ON public.portfolio_profile;
CREATE POLICY "Admin profile delete"
  ON public.portfolio_profile
  FOR DELETE
  TO authenticated
  USING (is_admin());

-- ----------------------------------------------------------------------------
-- 3. Projects
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  tagline text NOT NULL,
  description text NOT NULL,
  tech_stack text[] NOT NULL DEFAULT '{}',
  highlights text[] NOT NULL DEFAULT '{}',
  github_url text,
  demo_url text,
  thumbnail_url text,
  is_featured boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_published_sort ON public.projects(is_published, sort_order);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published projects" ON public.projects;
CREATE POLICY "Public read published projects"
  ON public.projects
  FOR SELECT
  USING (is_published = true OR is_admin());

DROP POLICY IF EXISTS "Admin insert projects" ON public.projects;
CREATE POLICY "Admin insert projects"
  ON public.projects
  FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin update projects" ON public.projects;
CREATE POLICY "Admin update projects"
  ON public.projects
  FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin delete projects" ON public.projects;
CREATE POLICY "Admin delete projects"
  ON public.projects
  FOR DELETE
  TO authenticated
  USING (is_admin());

-- ----------------------------------------------------------------------------
-- 4. Achievements
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  award text NOT NULL,
  event text NOT NULL,
  date text NOT NULL,
  description text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  evidence_url text,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_achievements_published_sort ON public.achievements(is_published, sort_order);

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published achievements" ON public.achievements;
CREATE POLICY "Public read published achievements"
  ON public.achievements
  FOR SELECT
  USING (is_published = true OR is_admin());

DROP POLICY IF EXISTS "Admin insert achievements" ON public.achievements;
CREATE POLICY "Admin insert achievements"
  ON public.achievements
  FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin update achievements" ON public.achievements;
CREATE POLICY "Admin update achievements"
  ON public.achievements
  FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin delete achievements" ON public.achievements;
CREATE POLICY "Admin delete achievements"
  ON public.achievements
  FOR DELETE
  TO authenticated
  USING (is_admin());

-- ----------------------------------------------------------------------------
-- 5. Skills
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  level text NOT NULL DEFAULT 'Proficient',
  icon text NOT NULL DEFAULT '✦',
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_skills_category_sort ON public.skills(category, sort_order);

ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published skills" ON public.skills;
CREATE POLICY "Public read published skills"
  ON public.skills
  FOR SELECT
  USING (is_published = true OR is_admin());

DROP POLICY IF EXISTS "Admin insert skills" ON public.skills;
CREATE POLICY "Admin insert skills"
  ON public.skills
  FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin update skills" ON public.skills;
CREATE POLICY "Admin update skills"
  ON public.skills
  FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin delete skills" ON public.skills;
CREATE POLICY "Admin delete skills"
  ON public.skills
  FOR DELETE
  TO authenticated
  USING (is_admin());

-- ----------------------------------------------------------------------------
-- 6. Social Links
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.social_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  url text NOT NULL,
  icon text NOT NULL DEFAULT '🔗',
  is_visible boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_social_links_visible_sort ON public.social_links(is_visible, sort_order);

ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read visible social links" ON public.social_links;
CREATE POLICY "Public read visible social links"
  ON public.social_links
  FOR SELECT
  USING (is_visible = true OR is_admin());

DROP POLICY IF EXISTS "Admin insert social links" ON public.social_links;
CREATE POLICY "Admin insert social links"
  ON public.social_links
  FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin update social links" ON public.social_links;
CREATE POLICY "Admin update social links"
  ON public.social_links
  FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin delete social links" ON public.social_links;
CREATE POLICY "Admin delete social links"
  ON public.social_links
  FOR DELETE
  TO authenticated
  USING (is_admin());

-- ----------------------------------------------------------------------------
-- 7. Site Settings (Key/Value Configuration)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site settings" ON public.site_settings;
CREATE POLICY "Public read site settings"
  ON public.site_settings
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin insert site settings" ON public.site_settings;
CREATE POLICY "Admin insert site settings"
  ON public.site_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin update site settings" ON public.site_settings;
CREATE POLICY "Admin update site settings"
  ON public.site_settings
  FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admin delete site settings" ON public.site_settings;
CREATE POLICY "Admin delete site settings"
  ON public.site_settings
  FOR DELETE
  TO authenticated
  USING (is_admin());

-- ----------------------------------------------------------------------------
-- 8. Storage Bucket & Policies for portfolio-media
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('portfolio-media', 'portfolio-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public Access portfolio-media" ON storage.objects;
CREATE POLICY "Public Access portfolio-media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio-media');

DROP POLICY IF EXISTS "Admin Upload portfolio-media" ON storage.objects;
CREATE POLICY "Admin Upload portfolio-media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'portfolio-media' AND is_admin());

DROP POLICY IF EXISTS "Admin Update portfolio-media" ON storage.objects;
CREATE POLICY "Admin Update portfolio-media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'portfolio-media' AND is_admin())
  WITH CHECK (bucket_id = 'portfolio-media' AND is_admin());

DROP POLICY IF EXISTS "Admin Delete portfolio-media" ON storage.objects;
CREATE POLICY "Admin Delete portfolio-media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'portfolio-media' AND is_admin());

-- ----------------------------------------------------------------------------
-- 9. Automatic Updated At Trigger Function
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_portfolio_profile_updated_at ON public.portfolio_profile;
CREATE TRIGGER set_portfolio_profile_updated_at
  BEFORE UPDATE ON public.portfolio_profile
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_projects_updated_at ON public.projects;
CREATE TRIGGER set_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_achievements_updated_at ON public.achievements;
CREATE TRIGGER set_achievements_updated_at
  BEFORE UPDATE ON public.achievements
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_skills_updated_at ON public.skills;
CREATE TRIGGER set_skills_updated_at
  BEFORE UPDATE ON public.skills
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_social_links_updated_at ON public.social_links;
CREATE TRIGGER set_social_links_updated_at
  BEFORE UPDATE ON public.social_links
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER set_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 10. Seed Initial Portfolio Data
-- ----------------------------------------------------------------------------

INSERT INTO public.portfolio_profile (
  id, greeting, role, education, summary, philosophy, location, bio, looking_for, is_looking_for_placeholder
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Hello! I''m a developer and creative technologist.',
  'Full Stack & 3D Web Engineer',
  '[VERIFY / EDIT: Computer Science / Engineering Student]',
  'Passionate about architecting performant full-stack systems, intelligent productivity applications, and immersive 3D spatial web experiences.',
  'I approach software engineering with a focus on high reliability, elegant user experience, and deep technical curiosity. Whether developing responsive cloud architectures or optimizing procedural WebGL vertex pipelines, I emphasize clean type contracts, modular systems, and measurable performance.',
  'Available for Remote & Hybrid Opportunities',
  'Specializing in building intuitive web applications, AI-integrated productivity tools, and immersive 3D web experiences.',
  'Open to software engineering internships, collaborative technical projects, and creative web engineering roles.',
  true
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.projects (slug, title, tagline, description, tech_stack, highlights, is_featured, is_published, sort_order)
VALUES
  (
    'studybee',
    'StudyBee',
    'AI-Powered Study Tracking & Productivity System',
    'An intelligent study companion that dynamically organizes learning goals, generates adaptive revision schedules, and tracks focus sessions with automated progress metrics.',
    ARRAY['React', 'TypeScript', 'Node.js', 'Python', 'OpenAI API', 'Tailwind CSS'],
    ARRAY['Adaptive study scheduling algorithm based on spaced repetition', 'Context-aware study material summarization & quiz generation', 'Real-time focus tracking with session analytics and heatmaps', 'Winner of 1st Prize in AI Productivity Hackathon'],
    true, true, 0
  ),
  (
    'tidelq',
    'TidelQ',
    'Civic Engagement & Municipal Transparency Platform',
    'A digital public infrastructure platform empowering citizens to report community issues, follow municipal resolution workflows, and visualize city improvements in real time.',
    ARRAY['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Express', 'Leaflet / Maps'],
    ARRAY['Interactive geospatial civic issue mapping with automated geo-tagging', 'Citizen verification and upvoting system for municipal resource prioritization', 'Transparent resolution pipeline tracking for city councils and residents'],
    false, true, 1
  ),
  (
    'tideiq',
    'TideIQ',
    'Coastal Health & Marine Ecology Monitoring Prototype',
    'An environmental sensor and telemetry dashboard built for coastal health monitoring, tracking tidal water quality, microbial risk indicators, and ecological hazards.',
    ARRAY['TypeScript', 'React', 'Three.js / D3', 'Python', 'FastAPI', 'IoT Telemetry'],
    ARRAY['Real-time marine ecosystem sensor telemetry visualization', 'Predictive coastal hazard alerting using hydrological time-series models', 'Awarded 2nd Place in Coastal Health & Climate Hackathon'],
    true, true, 2
  ),
  (
    'devarena',
    'DevArena',
    'Competitive AI Coding & Skill Assessment Platform',
    'A real-time developer arena featuring sandboxed algorithm challenges, multiplayer code duels, and automated AI test evaluation.',
    ARRAY['React', 'TypeScript', 'Node.js', 'Docker', 'WebSockets', 'Redis'],
    ARRAY['Isolated Docker container sandboxes for secure code execution across languages', 'Sub-second multiplayer match synchronization over WebSockets', 'Automated code complexity and edge-case evaluation runner'],
    false, true, 3
  ),
  (
    'kookie',
    'Kookie',
    'Conversational AI Recipe & Pantry Assistant',
    'A zero-waste cooking chatbot that generates creative chef-quality recipes based strictly on currently available pantry ingredients and dietary restrictions.',
    ARRAY['React', 'TypeScript', 'Python', 'LangChain', 'FastAPI', 'Vector DB'],
    ARRAY['Smart pantry inventory parser with allergen and dietary restriction filters', 'Conversational step-by-step interactive cooking guidance', 'Dynamic ingredient substitution engine based on culinary flavor pairing profiles'],
    false, true, 4
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.achievements (title, award, event, date, description, tags, is_published, sort_order)
VALUES
  (
    'StudyBee — 1st Prize Winner',
    '1st Place 🏆',
    'AI & Productivity Innovation Hackathon',
    'Verified Competition Award',
    'Awarded first place among competing teams for architecting StudyBee, an end-to-end intelligent study scheduling and adaptive learning companion praised for UX and practical utility.',
    ARRAY['AI/ML', 'Productivity', 'Full Stack', '1st Prize'],
    true, 0
  ),
  (
    'TideIQ — 2nd Place Winner',
    '2nd Place 🥈',
    'Coastal Health & Environmental Hackathon',
    'Verified Competition Award',
    'Recognized with second place for designing an environmental telemetry dashboard prototype that visualizes coastal ecological data and alerts communities to tidal hazards.',
    ARRAY['IoT', 'Data Visualization', 'Climate Tech', '2nd Place'],
    true, 1
  ),
  (
    'Open Source & Creative Tech',
    'Continuous ✦',
    'Voxel 3D World & Modern Web Engineering',
    'Ongoing',
    'Building performant 3D spatial web experiences with React, Three.js, procedural mesh generation, and responsive web design.',
    ARRAY['Three.js', 'React', 'TypeScript', 'WebGL'],
    true, 2
  )
ON CONFLICT DO NOTHING;

INSERT INTO public.skills (name, category, level, icon, is_published, sort_order)
VALUES
  ('TypeScript', 'Programming Languages', 'Core', '⚡', true, 0),
  ('JavaScript (ESNext)', 'Programming Languages', 'Core', '⚡', true, 1),
  ('Python', 'Programming Languages', 'Proficient', '⚡', true, 2),
  ('HTML5 & CSS3', 'Programming Languages', 'Core', '⚡', true, 3),
  ('SQL', 'Programming Languages', 'Proficient', '⚡', true, 4),

  ('React', 'Frontend & 3D Graphics', 'Core', '✦', true, 5),
  ('Three.js / WebGL', 'Frontend & 3D Graphics', 'Proficient', '✦', true, 6),
  ('React Three Fiber', 'Frontend & 3D Graphics', 'Proficient', '✦', true, 7),
  ('Vite', 'Frontend & 3D Graphics', 'Core', '✦', true, 8),
  ('Modern Responsive CSS', 'Frontend & 3D Graphics', 'Core', '✦', true, 9),

  ('Node.js', 'Backend & APIs', 'Core', '⚙', true, 10),
  ('Express', 'Backend & APIs', 'Proficient', '⚙', true, 11),
  ('RESTful Architecture', 'Backend & APIs', 'Core', '⚙', true, 12),
  ('FastAPI / Python Backends', 'Backend & APIs', 'Proficient', '⚙', true, 13),
  ('WebSockets', 'Backend & APIs', 'Familiar', '⚙', true, 14),

  ('PostgreSQL', 'Databases & Storage', 'Proficient', '🗄', true, 15),
  ('MongoDB', 'Databases & Storage', 'Proficient', '🗄', true, 16),
  ('Redis', 'Databases & Storage', 'Familiar', '🗄', true, 17),
  ('Vector Databases', 'Databases & Storage', 'Familiar', '🗄', true, 18),

  ('OpenAI API Integration', 'AI / Machine Learning', 'Proficient', '🤖', true, 19),
  ('LangChain & Agentic Workflows', 'AI / Machine Learning', 'Proficient', '🤖', true, 20),
  ('Prompt Engineering & RAG', 'AI / Machine Learning', 'Proficient', '🤖', true, 21),
  ('Vector Embeddings', 'AI / Machine Learning', 'Proficient', '🤖', true, 22),

  ('Git & GitHub', 'Developer Tools & Practices', 'Core', '🛠', true, 23),
  ('Docker / Containers', 'Developer Tools & Practices', 'Familiar', '🛠', true, 24),
  ('Performance Optimization', 'Developer Tools & Practices', 'Proficient', '🛠', true, 25),
  ('Responsive & Accessible UX', 'Developer Tools & Practices', 'Core', '🛠', true, 26)
ON CONFLICT DO NOTHING;

INSERT INTO public.social_links (label, url, icon, is_visible, sort_order)
VALUES
  ('GitHub Profile', 'https://github.com', '🐙', true, 0),
  ('LinkedIn Profile', 'https://linkedin.com', '💼', true, 1)
ON CONFLICT DO NOTHING;

INSERT INTO public.site_settings (key, value, description)
VALUES
  ('site_title', 'YOUR NAME.', 'Displayed in topbar brand header'),
  ('site_eyebrow', 'A WORLD BUILT BY', 'Small eyebrow text above main name'),
  ('brand_mark', 'V', 'Single letter or monogram in the top left brand badge'),
  ('world_label', 'THE FLOATING ISLAND', 'World status label at the top center'),
  ('contact_email', 'your.name@example.com', 'Primary contact email for communication')
ON CONFLICT (key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 11. Activate Your Admin Account
-- ----------------------------------------------------------------------------

INSERT INTO public.admin_users (user_id, email)
VALUES ('32d83365-a14a-4928-83b3-5d922d062ebb', 'tusharvaskarsharma@gmail.com')
ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email;
