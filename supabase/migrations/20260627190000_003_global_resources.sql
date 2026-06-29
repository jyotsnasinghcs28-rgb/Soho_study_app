-- Create global_youtube_videos table
CREATE TABLE IF NOT EXISTS public.global_youtube_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic TEXT NOT NULL,
  subject TEXT,
  video_id TEXT NOT NULL,
  title TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  duration TEXT,
  views INTEGER DEFAULT 0,
  relevance_score INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create global_study_resources table
CREATE TABLE IF NOT EXISTS public.global_study_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic TEXT NOT NULL,
  subject TEXT,
  title TEXT NOT NULL,
  type TEXT NOT NULL, -- e.g. 'PDF', 'Notes', 'Practice Set'
  pages_or_questions INTEGER, -- number of pages or questions
  difficulty TEXT DEFAULT 'Medium', -- 'Easy', 'Medium', 'Hard'
  category TEXT NOT NULL CHECK (category IN ('notes', 'practice')),
  url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.global_youtube_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_study_resources ENABLE ROW LEVEL SECURITY;

-- Read-only policies for authenticated users
CREATE POLICY "select_global_videos" ON public.global_youtube_videos FOR SELECT TO authenticated USING (true);
CREATE POLICY "select_global_resources" ON public.global_study_resources FOR SELECT TO authenticated USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_global_videos_topic ON public.global_youtube_videos(topic);
CREATE INDEX IF NOT EXISTS idx_global_resources_topic_cat ON public.global_study_resources(topic, category);

-- Pre-populate global_youtube_videos
INSERT INTO public.global_youtube_videos (topic, subject, video_id, title, channel_name, duration, views, relevance_score) VALUES
('Normalization', 'DBMS', 'xo7tSntQ1pQ', 'Database Normalization - 1NF, 2NF, 3NF, BCNF Explained', 'Gate Smashers', '25:30', 1500000, 95),
('Normalization', 'DBMS', 'GFQaXpQvLsE', 'Normalization in DBMS with Examples', 'Studytonight', '18:45', 890000, 90),
('Normalization', 'DBMS', 'NLoHGAjEJvU', 'DBMS Normalization Problems - Step by Step Solution', 'Knowledge Gate', '32:10', 650000, 88),
('Normalization', 'DBMS', 'wH2hr-IzAlY', 'BCNF vs 3NF - What is the Difference?', 'Education 4u', '12:20', 420000, 82),
('Arrays & Strings', 'DSA', 'BPTLITfSy0s', 'Best Practices for Arrays and Strings in DSA', 'Tech Dummies', '28:15', 720000, 92),
('Arrays & Strings', 'DSA', 'kgRy0rSRzKQ', 'Two Pointers Technique - Complete Guide', 'Pepcoding', '45:00', 1200000, 94),
('Arrays & Strings', 'DSA', '4WmUqZ9JyZo', 'Sliding Window Algorithm Explained', 'Striver', '38:20', 980000, 90),
('Linked Lists', 'DSA', 'dFpNvNHPzM0', 'Linked List Complete Tutorial for Placements', 'Love Babbar', '52:30', 2100000, 96),
('Linked Lists', 'DSA', 'rMvqyWvQFgs', 'Linked List Interview Questions - Must Know', 'Striver', '41:15', 1500000, 93),
('Calculus', 'Mathematics', 'H9kKA7dCwEI', 'Calculus 1 - Full Course for Beginners', 'Neso Academy', '2:45:00', 3500000, 95),
('Calculus', 'Mathematics', '1F3bLQofMwA', 'Limits and Continuity - JEE Complete', 'Vedantu JEE', '1:15:00', 2800000, 92),
('Mechanics', 'Physics', 'wBfyP5vN-Xs', 'Newton Laws of Motion - NEET Complete', 'Unacademy NEET', '1:30:00', 4200000, 98),
('Mechanics', 'Physics', 'PtkDW1MmH8g', 'Work Energy Power - JEE Advanced Level', 'Physics Galaxy', '58:30', 1900000, 91),
('General', 'General', 'kBszcseHc5g', 'How to Study Effectively for Exams', 'Thomas Frank', '18:32', 4200000, 85),
('General', 'General', 'zCdPcfwcyZ0', 'Pomodoro Technique - Study Smarter', 'Ali Abdaal', '12:45', 3800000, 80),
('General', 'General', 'Yt421u6v6gs', 'Active Recall and Spaced Repetition', 'James Scholz', '15:20', 2900000, 78)
ON CONFLICT DO NOTHING;

-- Pre-populate global_study_resources
INSERT INTO public.global_study_resources (topic, subject, title, type, pages_or_questions, difficulty, category) VALUES
('Normalization', 'DBMS', 'DBMS Normalization Cheatsheet', 'PDF', 5, 'Medium', 'notes'),
('Normalization', 'DBMS', '1NF to BCNF Examples', 'Notes', 8, 'Medium', 'notes'),
('Normalization', 'DBMS', 'Normalization Previous Year Questions', 'PDF', 12, 'Hard', 'notes'),
('Normalization', 'DBMS', 'BCNF Conversion Problems', 'Practice Set', 15, 'Hard', 'practice'),
('Normalization', 'DBMS', 'Find Highest Normal Form', 'Practice Set', 20, 'Medium', 'practice'),
('Normalization', 'DBMS', 'Functional Dependencies Quiz', 'Practice Set', 10, 'Easy', 'practice'),
-- General defaults
('General', 'General', 'Complete Study Notes', 'PDF', 15, 'Medium', 'notes'),
('General', 'General', 'Formula Sheet', 'PDF', 3, 'Medium', 'notes'),
('General', 'General', 'Quick Revision Notes', 'Notes', 6, 'Medium', 'notes'),
('General', 'General', 'Practice Set 1', 'Practice Set', 25, 'Medium', 'practice'),
('General', 'General', 'Previous Year Questions', 'Practice Set', 30, 'Hard', 'practice'),
('General', 'General', 'Concept Quiz', 'Practice Set', 15, 'Easy', 'practice')
ON CONFLICT DO NOTHING;
