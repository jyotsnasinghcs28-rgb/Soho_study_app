-- Companies table for placement intelligence
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  industry TEXT,
  focus_areas TEXT[] NOT NULL,
  difficulty TEXT DEFAULT 'medium',
  interview_stages TEXT[] DEFAULT ARRAY['Online Assessment', 'Technical Interview', 'HR Interview'],
  average_package TEXT,
  hiring_process TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Pre-populate common companies
INSERT INTO companies (name, focus_areas, difficulty, interview_stages, average_package, hiring_process) VALUES
('Google', ARRAY['DSA', 'System Design', 'Problem Solving'], 'hard', ARRAY['Online Assessment', 'Technical Phone Screen', 'Onsite Interviews', 'Team Match'], '40-80 LPA', 'LeetCode style DSA + System Design'),
('Microsoft', ARRAY['DSA', 'OOP', 'Communication'], 'hard', ARRAY['Online Assessment', 'Technical Interview', 'AA Interview', 'As Appropriate'], '35-70 LPA', 'DSA + Behavioral'),
('Amazon', ARRAY['DSA', 'Leadership Principles'], 'medium', ARRAY['Online Assessment', 'Technical Interview', 'Bar Raiser'], '30-60 LPA', 'Leadership Principles + DSA'),
('TCS', ARRAY['Aptitude', 'Fundamentals'], 'easy', ARRAY['Aptitude Test', 'Technical Interview', 'HR Interview'], '3.5-7 LPA', 'Basic programming + HR'),
('Infosys', ARRAY['Aptitude', 'Basics', 'Communication'], 'easy', ARRAY['Online Test', 'Technical Interview', 'HR Interview'], '3.5-6 LPA', 'Aptitude + Basic coding'),
('Barclays', ARRAY['DSA', 'OOP', 'Finance Basics'], 'medium', ARRAY['Online Assessment', 'Technical Interview', 'Super Day'], '15-30 LPA', 'DSA + Finance awareness'),
('Accenture', ARRAY['Aptitude', 'Communication', 'Case Study'], 'easy', ARRAY['Aptitude Test', 'Group Discussion', 'Technical Interview', 'HR Interview'], '4.5-10 LPA', 'Aptitude + Communication'),
('Wipro', ARRAY['Aptitude', 'Coding Basics', 'Communication'], 'easy', ARRAY['Online Test', 'Technical Interview', 'HR Interview'], '3.5-8 LPA', 'Aptitude + Basic programming');

-- User dream company selection
CREATE TABLE user_dream_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  priority INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, company_id)
);

-- Placement progress tracking
CREATE TABLE placement_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  skill TEXT NOT NULL,
  status TEXT DEFAULT 'not_started',
  completion_percentage INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, company_id, skill)
);

-- Placement applications tracking
CREATE TABLE placement_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  role TEXT,
  status TEXT DEFAULT 'applied',
  applied_date DATE,
  test_date DATE,
  interview_date DATE,
  result TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Balance schedule
CREATE TABLE balance_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  day_of_week INTEGER,
  time_block TEXT NOT NULL,
  activity_type TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  start_time TEXT,
  end_time TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, day_of_week, time_block)
);

-- Daily plans
CREATE TABLE daily_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  plan_date DATE NOT NULL,
  activities JSONB NOT NULL,
  priority_score DECIMAL(5,2) DEFAULT 0,
  balance_score DECIMAL(5,2) DEFAULT 50,
  burnout_risk TEXT DEFAULT 'low',
  completion_percentage INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, plan_date)
);

-- Balance preferences
CREATE TABLE balance_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  college_start_time TEXT DEFAULT '09:00',
  college_end_time TEXT DEFAULT '17:00',
  travel_time_minutes INTEGER DEFAULT 60,
  daily_study_goal_minutes INTEGER DEFAULT 120,
  placement_prep_minutes INTEGER DEFAULT 60,
  exam_prep_minutes INTEGER DEFAULT 60,
  sleep_target_hours DECIMAL(3,1) DEFAULT 7.5,
  wake_time TEXT DEFAULT '06:00',
  sleep_time TEXT DEFAULT '23:00',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Alarm sessions
CREATE TABLE alarm_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  alarm_time TEXT NOT NULL,
  revision_topic TEXT NOT NULL,
  question_count INTEGER DEFAULT 5,
  difficulty TEXT DEFAULT 'medium',
  mode TEXT DEFAULT 'mcq',
  is_active BOOLEAN DEFAULT true,
  rings_today BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Revision questions (generated from past study)
CREATE TABLE revision_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  alarm_session_id UUID REFERENCES alarm_sessions(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB,
  correct_answer TEXT NOT NULL,
  question_type TEXT DEFAULT 'mcq',
  topic TEXT,
  difficulty TEXT DEFAULT 'medium',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Alarm results
CREATE TABLE alarm_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  alarm_session_id UUID REFERENCES alarm_sessions(id) ON DELETE CASCADE,
  scheduled_date DATE NOT NULL,
  rang_at TIMESTAMP WITH TIME ZONE,
  attempted_at TIMESTAMP WITH TIME ZONE,
  questions_total INTEGER DEFAULT 0,
  questions_correct INTEGER DEFAULT 0,
  revision_score DECIMAL(5,2) DEFAULT 0,
  alarm_unlocked BOOLEAN DEFAULT false,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, alarm_session_id, scheduled_date)
);

-- Enable RLS
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_dream_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE placement_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE balance_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE balance_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE alarm_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE revision_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE alarm_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies for companies (read-only for authenticated users)
CREATE POLICY "select_companies" ON companies FOR SELECT TO authenticated USING (true);

-- RLS Policies for user_dream_companies
CREATE POLICY "select_own_dream_companies" ON user_dream_companies FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_dream_companies" ON user_dream_companies FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_dream_companies" ON user_dream_companies FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for placement_progress
CREATE POLICY "select_own_placement_progress" ON placement_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_placement_progress" ON placement_progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_placement_progress" ON placement_progress FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_placement_progress" ON placement_progress FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for placement_applications
CREATE POLICY "select_own_applications" ON placement_applications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_applications" ON placement_applications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_applications" ON placement_applications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_applications" ON placement_applications FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for balance_schedule
CREATE POLICY "select_own_balance_schedule" ON balance_schedule FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_balance_schedule" ON balance_schedule FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_balance_schedule" ON balance_schedule FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_balance_schedule" ON balance_schedule FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for daily_plans
CREATE POLICY "select_own_daily_plans" ON daily_plans FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_daily_plans" ON daily_plans FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_daily_plans" ON daily_plans FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- RLS Policies for balance_preferences
CREATE POLICY "select_own_balance_prefs" ON balance_preferences FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_balance_prefs" ON balance_preferences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_balance_prefs" ON balance_preferences FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- RLS Policies for alarm_sessions
CREATE POLICY "select_own_alarms" ON alarm_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_alarms" ON alarm_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_alarms" ON alarm_sessions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_alarms" ON alarm_sessions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for revision_questions
CREATE POLICY "select_own_questions" ON revision_questions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_questions" ON revision_questions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_questions" ON revision_questions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for alarm_results
CREATE POLICY "select_own_alarm_results" ON alarm_results FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_alarm_results" ON alarm_results FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_alarm_results" ON alarm_results FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Add missing column to users table if not exists
ALTER TABLE users ADD COLUMN IF NOT EXISTS dream_company TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS placement_readiness_score INTEGER DEFAULT 0;

-- Indexes for performance
CREATE INDEX idx_placement_progress_user_company ON placement_progress(user_id, company_id);
CREATE INDEX idx_daily_plans_user_date ON daily_plans(user_id, plan_date DESC);
CREATE INDEX idx_alarm_results_user_date ON alarm_results(user_id, scheduled_date DESC);