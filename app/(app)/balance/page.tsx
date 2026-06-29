'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import BottomNav from '@/components/bottom-nav';
import {
  Calendar,
  Clock,
  Sun,
  Moon,
  Coffee,
  BookOpen,
  Briefcase,
  PenLine,
  ChevronRight,
  AlertTriangle,
  CheckCircle,
  Zap,
  Target,
  TrendingUp,
  Edit2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

type BalancePreferences = {
  college_start_time: string;
  college_end_time: string;
  travel_time_minutes: number;
  daily_study_goal_minutes: number;
  placement_prep_minutes: number;
  exam_prep_minutes: number;
  sleep_target_hours: number;
  wake_time: string;
};

type TimeBlock = {
  id: string;
  startTime: string;
  endTime: string;
  activity: string;
  duration: number;
  type: 'college' | 'study' | 'placement' | 'exam' | 'break' | 'sleep' | 'travel';
  color: string;
};

type DailyPlan = {
  id: string;
  plan_date: string;
  activities: TimeBlock[];
  priority_score: number;
  balance_score: number;
  burnout_risk: string;
  completion_percentage: number;
};

const activityIcons: Record<string, React.ReactNode> = {
  college: <Briefcase className="w-4 h-4" />,
  study: <BookOpen className="w-4 h-4" />,
  placement: <Target className="w-4 h-4" />,
  exam: <PenLine className="w-4 h-4" />,
  break: <Coffee className="w-4 h-4" />,
  sleep: <Moon className="w-4 h-4" />,
  travel: <Clock className="w-4 h-4" />,
};

const activityColors: Record<string, string> = {
  college: 'from-blue-500 to-indigo-500',
  study: 'from-primary to-chart-2',
  placement: 'from-amber-500 to-orange-500',
  exam: 'from-chart-4 to-rose-500',
  break: 'from-emerald-500 to-teal-500',
  sleep: 'from-violet-500 to-purple-500',
  travel: 'from-gray-500 to-slate-500',
};

const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function BalancePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [preferences, setPreferences] = useState<BalancePreferences | null>(null);
  const [todayPlan, setTodayPlan] = useState<DailyPlan | null>(null);
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([]);
  const [selectedDay, setSelectedDay] = useState(new Date().getDay());
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, selectedDay]);

  const fetchData = async () => {
    if (!user) return;

    try {
      // Get balance preferences
      const { data: prefs } = await supabase
        .from('balance_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (prefs) {
        setPreferences(prefs);
        generateDailyPlan(prefs);
      }

      // Check if today's plan exists
      const today = new Date().toISOString().split('T')[0];
      const { data: existingPlan } = await supabase
        .from('daily_plans')
        .select('*')
        .eq('user_id', user.id)
        .eq('plan_date', today)
        .single();

      if (existingPlan) {
        setTodayPlan(existingPlan as DailyPlan);
      }
    } catch (err) {
      console.error('Error fetching balance data:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateDailyPlan = (prefs: BalancePreferences) => {
    const blocks: TimeBlock[] = [];
    let currentTime = prefs.wake_time;
    let idCounter = 1;

    const addBlock = (
      activity: string,
      type: TimeBlock['type'],
      duration: number,
      color: string
    ) => {
      const startTime = currentTime;
      const endMinutes = parseInt(currentTime.split(':')[0]) * 60 + parseInt(currentTime.split(':')[1]) + duration;
      const endTime = `${Math.floor(endMinutes / 60) % 24}:${(endMinutes % 60).toString().padStart(2, '0')}`;

      blocks.push({
        id: `block-${idCounter++}`,
        startTime,
        endTime: endTime,
        activity,
        duration,
        type,
        color,
      });

      currentTime = endTime;
    };

    // Morning routine
    addBlock('Morning Routine', 'break', 30, activityColors.break);

    // Check if college is today
    const isWeekday = selectedDay >= 1 && selectedDay <= 5;

    if (isWeekday) {
      addBlock('Travel to College', 'travel', prefs.travel_time_minutes, activityColors.travel);
      addBlock('College', 'college', calculateDuration(prefs.college_start_time, prefs.college_end_time), activityColors.college);
      addBlock('Travel Home', 'travel', prefs.travel_time_minutes, activityColors.travel);
    }

    // Study sessions
    addBlock('Placement Prep', 'placement', prefs.placement_prep_minutes, activityColors.placement);
    addBlock('Study Session', 'study', prefs.daily_study_goal_minutes / 2, activityColors.study);
    addBlock('Break', 'break', 30, activityColors.break);
    addBlock('Exam Prep', 'exam', prefs.exam_prep_minutes, activityColors.exam);
    addBlock('Study Session', 'study', prefs.daily_study_goal_minutes / 2, activityColors.study);

    // Evening
    addBlock('Journal & Wind Down', 'break', 30, activityColors.break);

    // Calculate sleep
    const sleepMinutes = prefs.sleep_target_hours * 60;
    const lastBlock = blocks[blocks.length - 1];
    const lastEndMinutes = parseInt(lastBlock.endTime.split(':')[0]) * 60 + parseInt(lastBlock.endTime.split(':')[1]);
    const sleepStartMinutes = Math.max(lastEndMinutes, 22 * 60); // 10 PM minimum
    const wakeMinutes = parseInt(prefs.wake_time.split(':')[0]) * 60 + parseInt(prefs.wake_time.split(':')[1]);
    const sleepDuration = (24 * 60 - sleepStartMinutes) + wakeMinutes;

    blocks.push({
      id: `block-${idCounter}`,
      startTime: `${Math.floor(sleepStartMinutes / 60) % 24}:${(sleepStartMinutes % 60).toString().padStart(2, '0')}`,
      endTime: prefs.wake_time,
      activity: 'Sleep',
      duration: sleepDuration,
      type: 'sleep',
      color: activityColors.sleep,
    });

    setTimeBlocks(blocks);
    calculateScores(blocks);
  };

  const calculateDuration = (start: string, end: string) => {
    const startMinutes = parseInt(start.split(':')[0]) * 60 + parseInt(start.split(':')[1]);
    const endMinutes = parseInt(end.split(':')[0]) * 60 + parseInt(end.split(':')[1]);
    return endMinutes - startMinutes;
  };

  const calculateScores = (blocks: TimeBlock[]) => {
    const totalStudy = blocks
      .filter((b) => b.type === 'study' || b.type === 'placement' || b.type === 'exam')
      .reduce((sum, b) => sum + b.duration, 0);

    const totalBreak = blocks
      .filter((b) => b.type === 'break' || b.type === 'sleep')
      .reduce((sum, b) => sum + b.duration, 0);

    const balanceScore = Math.min(100, Math.round((totalBreak / totalStudy) * 30));
    const burnoutRisk = totalStudy > 480 ? 'high' : totalStudy > 360 ? 'medium' : 'low';

    return { balanceScore, burnoutRisk };
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
    if (hours > 0) return `${hours}h`;
    return `${mins}m`;
  };

  const handleUpdateCompletion = async (blockId: string) => {
    const today = new Date().toISOString().split('T')[0];

    const updatedBlocks = timeBlocks.map((b) =>
      b.id === blockId ? { ...b, completed: true } : b
    );

    setTimeBlocks(updatedBlocks);

    const completedCount = updatedBlocks.filter((b) => (b as any).completed).length;
    const completionPercentage = Math.round((completedCount / updatedBlocks.length) * 100);

    // Save to database
    await supabase.from('daily_plans').upsert({
      user_id: user!.id,
      plan_date: today,
      activities: updatedBlocks,
      completion_percentage: completionPercentage,
      priority_score: 0,
      balance_score: calculateScores(updatedBlocks).balanceScore,
      burnout_risk: calculateScores(updatedBlocks).burnoutRisk,
    }, { onConflict: 'user_id,plan_date' });

    toast.success('Block completed!');
  };

  const getBurnoutColor = (risk: string) => {
    switch (risk) {
      case 'high':
        return 'text-red-500 bg-red-500/10';
      case 'medium':
        return 'text-amber-500 bg-amber-500/10';
      default:
        return 'text-chart-2 bg-chart-2/10';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pb-20">
        <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  const { balanceScore, burnoutRisk } = calculateScores(timeBlocks);

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/5 pointer-events-none" />

      <header className="relative px-4 pt-6 pb-4 safe-top">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Balance Planner</h1>
            <p className="text-muted-foreground">Manage your daily schedule</p>
          </div>
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${getBurnoutColor(burnoutRisk)}`}>
            {burnoutRisk === 'high' ? '⚠️ ' : ''} {burnoutRisk.toUpperCase()} burnout risk
          </div>
        </div>
      </header>

      <main className="relative px-4 space-y-4 max-w-lg mx-auto">
        {/* Day Selector */}
        <div className="glass rounded-xl p-3 animate-slide-up">
          <div className="flex justify-between">
            {daysOfWeek.map((day, index) => (
              <button
                key={day}
                onClick={() => setSelectedDay(index)}
                className={`flex flex-col items-center px-3 py-2 rounded-lg transition-all ${
                  selectedDay === index
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted/50'
                }`}
              >
                <span className="text-xs font-medium">{day}</span>
                <span className="text-lg font-bold">{new Date(Date.now() + (index - new Date().getDay()) * 24 * 60 * 60 * 1000).getDate()}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Balance Score */}
        <div className="grid grid-cols-2 gap-3 animate-slide-up animation-delay-100">
          <div className="glass rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground">Balance Score</span>
            </div>
            <div className="text-2xl font-bold">{balanceScore}%</div>
            <Progress value={balanceScore} className="h-1.5 mt-2" />
          </div>

          <div className="glass rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-4 h-4 text-chart-2" />
              <span className="text-xs text-muted-foreground">Focus Time</span>
            </div>
            <div className="text-2xl font-bold">
              {formatDuration(timeBlocks.filter((b) => b.type === 'study' || b.type === 'placement' || b.type === 'exam').reduce((sum, b) => sum + b.duration, 0))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">today</p>
          </div>
        </div>

        {/* Suggestions */}
        {burnoutRisk !== 'low' && (
          <div className="glass rounded-xl p-4 border-l-4 border-amber-500 animate-slide-up animation-delay-200">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5" />
              <div>
                <p className="font-medium text-sm">Burnout Warning</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Consider reducing study time by {burnoutRisk === 'high' ? '1-2 hours' : '30 minutes'}
                  or add more breaks to maintain balance.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Timeline */}
        <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up animation-delay-300">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Daily Schedule
            </h2>
            <Button variant="ghost" size="sm" className="h-8 text-xs">
              <Edit2 className="w-3 h-3 mr-1" />
              Edit
            </Button>
          </div>

          <div className="relative">
            {timeBlocks.map((block, index) => (
              <div
                key={block.id}
                className="flex items-start gap-3 mb-4 last:mb-0 group"
              >
                <div className="flex flex-col items-center">
                  <div className={`w-5 h-5 rounded-full bg-gradient-to-br ${block.color} flex items-center justify-center text-white text-xs`}>
                    {activityIcons[block.type]}
                  </div>
                  {index < timeBlocks.length - 1 && (
                    <div className="w-0.5 h-12 bg-border" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{block.activity}</p>
                      {(block as any).completed && (
                        <CheckCircle className="w-4 h-4 text-chart-2" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {block.startTime} - {block.endTime}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {formatDuration(block.duration)}
                    </p>
                    {selectedDay === new Date().getDay() && !(block as any).completed && block.type !== 'sleep' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => handleUpdateCompletion(block.id)}
                      >
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Done
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Completion Summary */}
        <div className="glass rounded-xl p-4 text-center animate-slide-up animation-delay-400">
          <Zap className="w-6 h-6 mx-auto mb-2 text-chart-4" />
          <p className="text-sm font-medium">Day Progress</p>
          <p className="text-2xl font-bold gradient-text">
            {timeBlocks.filter((b) => (b as any).completed).length}/{timeBlocks.length}
          </p>
          <p className="text-xs text-muted-foreground">blocks completed</p>
        </div>

        {/* Quick Adjustments */}
        <div className="space-y-2 animate-slide-up animation-delay-500">
          <button
            onClick={() => router.push('/onboarding')}
            className="w-full glass rounded-xl p-4 flex items-center justify-between card-hover"
          >
            <div className="flex items-center gap-3">
              <Edit2 className="w-5 h-5 text-primary" />
              <span className="font-medium">Adjust Preferences</span>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
