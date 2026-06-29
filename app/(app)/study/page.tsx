'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import BottomNav from '@/components/bottom-nav';
import {
  Play,
  Pause,
  Square,
  Clock,
  BookOpen,
  TrendingUp,
  ChevronDown,
  Target,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type StudySession = {
  id: string;
  subject: string;
  topic: string;
  duration: number;
  started_at: string;
  ended_at: string;
  xp_earned: number;
};

const goals = ['NEET', 'JEE', 'UPSC', 'GATE', 'CAT', 'Placements', 'Semester'];

const subjectMap: Record<string, string[]> = {
  NEET: ['Physics', 'Chemistry', 'Biology', 'Botany', 'Zoology'],
  JEE: ['Physics', 'Chemistry', 'Mathematics', 'Aptitude'],
  UPSC: ['Current Affairs', 'History', 'Geography', 'Polity', 'Economy', 'Environment', 'Ethics'],
  GATE: ['Aptitude', 'Mathematics', 'Core Subject', 'General Knowledge'],
  CAT: ['Quantitative', 'Verbal', 'Logical Reasoning', 'Data Interpretation'],
  Placements: ['DSA', 'DBMS', 'Operating Systems', 'Computer Networks', 'OOP'],
  Semester: ['Course 1', 'Course 2', 'Course 3', 'Course 4'],
};

export default function StudyPage() {
  const { profile, refreshProfile } = useAuth();
  const [isStudying, setIsStudying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [showStartForm, setShowStartForm] = useState(true);

  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [weeklyData, setWeeklyData] = useState<{ day: string; minutes: number }[]>([]);
  const [totalXP, setTotalXP] = useState(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchData();
  }, [profile]);

  useEffect(() => {
    if (isStudying && !isPaused) {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isStudying, isPaused]);

  const fetchData = async () => {
    if (!profile) return;

    try {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      const [sessionsRes, progressRes] = await Promise.all([
        supabase
          .from('study_sessions')
          .select('*')
          .eq('user_id', profile.id)
          .gte('started_at', weekAgo.toISOString())
          .order('started_at', { ascending: false }),
        supabase
          .from('progress')
          .select('date, study_minutes, xp_earned')
          .eq('user_id', profile.id)
          .gte('date', weekAgo.toISOString().split('T')[0])
          .order('date'),
      ]);

      if (sessionsRes.data) {
        setSessions(sessionsRes.data);
      }

      if (progressRes.data) {
        const progressData = progressRes.data as { date: string; study_minutes: number; xp_earned: number }[];
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const last7Days = Array.from({ length: 7 }, (_, i) => {
          const date = new Date();
          date.setDate(date.getDate() - (6 - i));
          const dayName = days[date.getDay()];
          const dayData = progressData.find(
            (p) => p.date === date.toISOString().split('T')[0]
          );
          return {
            day: dayName,
            minutes: dayData?.study_minutes || 0,
          };
        });
        setWeeklyData(last7Days);
        setTotalXP(progressData.reduce((sum, p) => sum + (p.xp_earned || 0), 0));
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  const handleStartSession = async () => {
    if (!subject || !topic) {
      toast.error('Please select subject and topic');
      return;
    }
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('study_sessions')
        .insert({
          user_id: profile.id,
          subject,
          topic,
          duration: 0,
          started_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentSessionId(data.id);
      setIsStudying(true);
      setIsPaused(false);
      setElapsed(0);
      setShowStartForm(false);
      toast.success('Study session started!');
    } catch (err) {
      console.error('Error starting session:', err);
      toast.error('Failed to start session');
    }
  };

  const handlePause = () => {
    setIsPaused(true);
    toast.info('Session paused');
  };

  const handleResume = () => {
    setIsPaused(false);
  };

  const handleEndSession = async () => {
    if (!currentSessionId || !profile) return;

    try {
      const duration = Math.floor(elapsed / 60);
      if (duration === 0) {
        toast.info('Session too short');
        resetSession();
        return;
      }

      const xpEarned = Math.min(50, Math.floor(duration / 5) * 10);

      const { error } = await supabase
        .from('study_sessions')
        .update({
          duration,
          ended_at: new Date().toISOString(),
          xp_earned: xpEarned,
        })
        .eq('id', currentSessionId);

      if (error) throw error;

      const today = new Date().toISOString().split('T')[0];
      const { data: existingProgress } = await supabase
        .from('progress')
        .select('*')
        .eq('user_id', profile.id)
        .eq('date', today)
        .single();

      if (existingProgress) {
        await supabase
          .from('progress')
          .update({
            study_minutes: existingProgress.study_minutes + duration,
            xp_earned: existingProgress.xp_earned + xpEarned,
            focus_score: Math.min(100, existingProgress.focus_score + 5),
          })
          .eq('id', existingProgress.id);
      } else {
        await supabase.from('progress').insert({
          user_id: profile.id,
          date: today,
          study_minutes: duration,
          tasks_completed: 0,
          xp_earned: xpEarned,
          focus_score: 75,
        });
      }

      await supabase
        .from('users')
        .update({
          total_study_hours: profile.total_study_hours + duration / 60,
          xp: profile.xp + xpEarned,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);

      await refreshProfile();
      await fetchData();

      toast.success(`Session complete! +${xpEarned} XP`);
      resetSession();
    } catch (err) {
      console.error('Error ending session:', err);
      toast.error('Failed to save session');
    }
  };

  const resetSession = () => {
    setIsStudying(false);
    setIsPaused(false);
    setElapsed(0);
    setShowStartForm(true);
    setSubject('');
    setTopic('');
    setCurrentSessionId(null);
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const availableSubjects = profile?.goal ? subjectMap[profile.goal] || [] : [];
  const todaySessions = sessions.filter(
    (s) => new Date(s.started_at).toDateString() === new Date().toDateString()
  );
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.duration, 0);

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/5 pointer-events-none" />

      <header className="relative px-4 pt-6 pb-4 safe-top">
        <div className="max-w-lg mx-auto">
          <h1 className="text-2xl font-bold">Study Tracker</h1>
          <p className="text-muted-foreground">Focus and track your progress</p>
        </div>
      </header>

      <main className="relative px-4 space-y-4 max-w-lg mx-auto">
        {showStartForm ? (
          <div className="glass rounded-2xl p-6 soft-shadow animate-slide-up">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Subject</Label>
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger className="h-11 bg-background/50">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableSubjects.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Topic</Label>
                <Input
                  placeholder="e.g., Normalization, Organic Chemistry"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="h-11 bg-background/50"
                />
              </div>

              <Button
                onClick={handleStartSession}
                className="w-full h-11 bg-gradient-to-r from-primary to-chart-2 hover:opacity-90"
              >
                <Play className="w-4 h-4 mr-2" />
                Start Study Session
              </Button>
            </div>
          </div>
        ) : (
          <div className="glass rounded-2xl p-6 soft-shadow animate-scale-in">
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm mb-4">
                <BookOpen className="w-4 h-4" />
                {subject} - {topic}
              </div>

              <div className="text-6xl font-bold tracking-tight gradient-text">
                {formatTime(elapsed)}
              </div>

              <p className="text-sm text-muted-foreground mt-2">
                {isPaused ? 'Paused' : isStudying ? 'Studying...' : 'Ready'}
              </p>
            </div>

            <div className="flex gap-3 justify-center">
              {!isPaused ? (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handlePause}
                  className="w-20 h-20 rounded-full"
                >
                  <Pause className="w-6 h-6" />
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleResume}
                  className="w-20 h-20 rounded-full border-primary text-primary"
                >
                  <Play className="w-6 h-6" />
                </Button>
              )}

              <Button
                size="lg"
                onClick={handleEndSession}
                className="w-20 h-20 rounded-full bg-gradient-to-r from-destructive/80 to-destructive"
              >
                <Square className="w-6 h-6" />
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="glass rounded-xl p-4 animate-slide-up animation-delay-200">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Today</span>
            </div>
            <p className="text-2xl font-bold">
              {Math.floor(todayMinutes / 60)}h {todayMinutes % 60}m
            </p>
          </div>

          <div className="glass rounded-xl p-4 animate-slide-up animation-delay-300">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-chart-4" />
              <span className="text-xs text-muted-foreground">XP Today</span>
            </div>
            <p className="text-2xl font-bold">+{totalXP}</p>
          </div>
        </div>

        <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up animation-delay-400">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Weekly Overview
            </h2>
            <span className="text-sm text-muted-foreground">
              Total: {Math.round(weeklyData.reduce((sum, d) => sum + d.minutes, 0) / 60)}h
            </span>
          </div>

          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData}>
                <defs>
                  <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis hide />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                  formatter={(value: number) => [`${value} mins`, 'Study Time']}
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorMinutes)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {todaySessions.length > 0 && (
          <div className="glass rounded-2xl p-4 soft-shadow animate-slide-up animation-delay-500">
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <Target className="w-4 h-4 text-chart-2" />
              Today's Sessions
            </h2>
            <div className="space-y-2">
              {todaySessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                >
                  <div>
                    <p className="font-medium text-sm">{session.topic}</p>
                    <p className="text-xs text-muted-foreground">{session.subject}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{session.duration}m</p>
                    <p className="text-xs text-chart-2">+{session.xp_earned} XP</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
