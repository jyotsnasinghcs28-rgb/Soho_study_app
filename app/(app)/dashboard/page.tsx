'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import BottomNav from '@/components/bottom-nav';
import {
  Clock,
  TrendingUp,
  Flame,
  Target,
  ChevronRight,
  Play,
  BookOpen,
  Calendar,
  Sparkles,
  Zap,
} from 'lucide-react';

type DashboardStats = {
  todayMinutes: number;
  tasksCompleted: number;
  currentStreak: number;
  focusScore: number;
  upcomingTasks: { id: string; title: string; due_date: string }[];
};

const quotes = [
  { text: 'Small steps every day lead to big results.', author: 'Unknown' },
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'Success is the sum of small efforts, repeated.', author: 'Robert Collier' },
  { text: 'Focus on progress, not perfection.', author: 'Unknown' },
  { text: 'Your study journey matters. Keep going.', author: 'Unknown' },
];

export default function DashboardPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    todayMinutes: 0,
    tasksCompleted: 0,
    currentStreak: 0,
    focusScore: 0,
    upcomingTasks: [],
  });
  const [loading, setLoading] = useState(true);
  const [quote] = useState(() => quotes[Math.floor(Math.random() * quotes.length)]);

  useEffect(() => {
    if (!profile?.goal) {
      router.push('/onboarding');
      return;
    }

    fetchDashboardData();
  }, [profile, router]);

  const fetchDashboardData = async () => {
    if (!profile) return;

    try {
      const today = new Date().toISOString().split('T')[0];

      const [progressRes, tasksRes, streakRes] = await Promise.all([
        supabase
          .from('progress')
          .select('*')
          .eq('user_id', profile.id)
          .eq('date', today)
          .single(),
        supabase
          .from('tasks')
          .select('id, title, due_date')
          .eq('user_id', profile.id)
          .eq('completed', false)
          .gte('due_date', today)
          .order('due_date')
          .limit(3),
        supabase
          .from('users')
          .select('current_streak')
          .eq('id', profile.id)
          .single(),
      ]);

      setStats({
        todayMinutes: progressRes.data?.study_minutes || 0,
        tasksCompleted: progressRes.data?.tasks_completed || 0,
        currentStreak: streakRes.data?.current_streak || 0,
        focusScore: progressRes.data?.focus_score || 0,
        upcomingTasks: tasksRes.data || [],
      });
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const getGoalProgress = () => {
    if (!profile?.daily_study_target) return 0;
    return Math.min(100, Math.round((stats.todayMinutes / profile.daily_study_target) * 100));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pb-20">
        <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/5 pointer-events-none" />

      <header className="relative px-4 pt-6 pb-4 safe-top">
        <div className="max-w-lg mx-auto">
          <p className="text-muted-foreground text-sm">
            {getGreeting()}, <span className="text-foreground font-medium">{profile?.name?.split(' ')[0]}</span>
          </p>
          <h1 className="text-2xl font-bold mt-1 bg-gradient-to-r from-primary to-chart-2 bg-clip-text text-transparent">
            Let's make today count
          </h1>
        </div>
      </header>

      <main className="relative px-4 space-y-4 max-w-lg mx-auto">
        <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium italic text-foreground/80">"{quote.text}"</p>
              {quote.author !== 'Unknown' && (
                <p className="text-xs text-muted-foreground mt-1">— {quote.author}</p>
              )}
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up animation-delay-100">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Today's Goal</p>
              <p className="text-2xl font-bold mt-1">
                {Math.round(stats.todayMinutes / 60)}h {stats.todayMinutes % 60}m
                <span className="text-sm font-normal text-muted-foreground"> / {Math.round((profile?.daily_study_target || 120) / 60)}h</span>
              </p>
            </div>
            <Link href="/study">
              <Button size="sm" className="bg-gradient-to-r from-primary to-chart-2 hover:opacity-90">
                <Play className="w-4 h-4 mr-1" />
                Start
              </Button>
            </Link>
          </div>
          <Progress value={getGoalProgress()} className="h-2" />
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{getGoalProgress()}% complete</span>
            <span>{Math.max(0, (profile?.daily_study_target || 120) - stats.todayMinutes)}m left</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="glass rounded-xl p-4 card-hover animate-slide-up animation-delay-200">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Study Hours</span>
            </div>
            <p className="text-2xl font-bold">
              {(profile?.total_study_hours || 0).toFixed(1)}
              <span className="text-sm font-normal text-muted-foreground">h</span>
            </p>
          </div>

          <div className="glass rounded-xl p-4 card-hover animate-slide-up animation-delay-300">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="w-4 h-4 text-chart-4" />
              <span className="text-xs text-muted-foreground">Streak</span>
            </div>
            <p className="text-2xl font-bold">
              {stats.currentStreak}
              <span className="text-sm font-normal text-muted-foreground"> days</span>
            </p>
          </div>

          <div className="glass rounded-xl p-4 card-hover animate-slide-up animation-delay-400">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-chart-2" />
              <span className="text-xs text-muted-foreground">Tasks Done</span>
            </div>
            <p className="text-2xl font-bold">{stats.tasksCompleted}</p>
          </div>

          <div className="glass rounded-xl p-4 card-hover animate-slide-up animation-delay-500">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-chart-5" />
              <span className="text-xs text-muted-foreground">Focus Score</span>
            </div>
            <p className="text-2xl font-bold">
              {stats.focusScore.toFixed(0)}
              <span className="text-sm font-normal text-muted-foreground">%</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/roadmap"
            className="glass rounded-xl p-4 card-hover animate-slide-up animation-delay-400"
          >
            <BookOpen className="w-5 h-5 text-primary mb-3" />
            <p className="font-semibold">View Roadmap</p>
            <p className="text-xs text-muted-foreground mt-1">Track your progress</p>
          </Link>

          <Link
            href="/resources"
            className="glass rounded-xl p-4 card-hover animate-slide-up animation-delay-500"
          >
            <TrendingUp className="w-5 h-5 text-chart-2 mb-3" />
            <p className="font-semibold">Resources</p>
            <p className="text-xs text-muted-foreground mt-1">Videos & notes</p>
          </Link>
        </div>

        {stats.upcomingTasks.length > 0 && (
          <div className="glass rounded-2xl p-4 soft-shadow animate-slide-up animation-delay-500">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold">Upcoming Tasks</h2>
              <Link href="/tasks" className="text-sm text-primary flex items-center">
                View all
                <ChevronRight className="w-4 h-4 ml-0.5" />
              </Link>
            </div>
            <div className="space-y-2">
              {stats.upcomingTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                >
                  <span className="text-sm">{task.title}</span>
                  <span className="text-xs text-muted-foreground flex items-center">
                    <Calendar className="w-3 h-3 mr-1" />
                    {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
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
