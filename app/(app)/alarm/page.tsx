'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import BottomNav from '@/components/bottom-nav';
import {
  AlarmClock,
  Plus,
  Trash2,
  Play,
  CheckCircle,
  X,
  Moon,
  Sun,
  Zap,
  Trophy,
  Brain,
  Target,
  Flame,
} from 'lucide-react';
import { toast } from 'sonner';

type AlarmSession = {
  id: string;
  alarm_time: string;
  revision_topic: string;
  question_count: number;
  difficulty: string;
  mode: string;
  is_active: boolean;
  rings_today: boolean;
};

type RevisionQuestion = {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  topic: string;
  difficulty: string;
};

type AlarmResult = {
  questions_total: number;
  questions_correct: number;
  revision_score: number;
  alarm_unlocked: boolean;
  scheduled_date?: string;
};

const difficultyColors: Record<string, string> = {
  easy: 'text-chart-2 bg-chart-2/10',
  medium: 'text-amber-500 bg-amber-500/10',
  hard: 'text-red-500 bg-red-500/10',
};

const mockQuestions: RevisionQuestion[] = [
  {
    id: '1',
    question: 'What is the time complexity of Binary Search?',
    options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
    correct_answer: 'O(log n)',
    topic: 'DSA',
    difficulty: 'easy',
  },
  {
    id: '2',
    question: 'Which SQL command is used to retrieve data?',
    options: ['INSERT', 'UPDATE', 'SELECT', 'DELETE'],
    correct_answer: 'SELECT',
    topic: 'DBMS',
    difficulty: 'easy',
  },
  {
    id: '3',
    question: 'What does ACID stand for in databases?',
    options: [
      'Atomic, Consistent, Isolated, Durable',
      'Atomic, Continuous, Independent, Durable',
      'Automatic, Consistent, Isolated, Dynamic',
      'Atomic, Cached, Isolated, Durable',
    ],
    correct_answer: 'Atomic, Consistent, Isolated, Durable',
    topic: 'DBMS',
    difficulty: 'medium',
  },
  {
    id: '4',
    question: 'What is the primary key in a database?',
    options: [
      'A key that can have null values',
      'A unique identifier for each row',
      'A foreign key reference',
      'An index on multiple columns',
    ],
    correct_answer: 'A unique identifier for each row',
    topic: 'DBMS',
    difficulty: 'easy',
  },
  {
    id: '5',
    question: 'What is the space complexity of Quick Sort in the worst case?',
    options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(n²)'],
    correct_answer: 'O(n)',
    topic: 'DSA',
    difficulty: 'hard',
  },
];

export default function AlarmPage() {
  const router = useRouter();
  const { user, profile, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [alarms, setAlarms] = useState<AlarmSession[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeAlarm, setActiveAlarm] = useState<AlarmSession | null>(null);
  const [isRevisionMode, setIsRevisionMode] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState<RevisionQuestion[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [revisionComplete, setRevisionComplete] = useState(false);
  const [wakeStreak, setWakeStreak] = useState(0);

  const [newAlarm, setNewAlarm] = useState({
    alarm_time: '06:00',
    revision_topic: '',
    question_count: 5,
    difficulty: 'medium',
    mode: 'mcq',
  });

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    try {
      const { data: alarmsData } = await supabase
        .from('alarm_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('alarm_time');

      if (alarmsData) setAlarms(alarmsData);

      // Get wake streak from alarm results
      const { data: results } = await supabase
        .from('alarm_results')
        .select('*')
        .eq('user_id', user.id)
        .eq('alarm_unlocked', true)
        .order('scheduled_date', { ascending: false })
        .limit(30);

      if (results && results.length > 0) {
        // Calculate consecutive days
        let streak = 0;
        const today = new Date();
        const alarmResults = results as AlarmResult[];
        for (let i = 0; i < alarmResults.length; i++) {
          const expectedDate = new Date(today);
          expectedDate.setDate(today.getDate() - i);
          const expectedStr = expectedDate.toISOString().split('T')[0];

          if (alarmResults.find((r) => r.scheduled_date === expectedStr && r.alarm_unlocked)) {
            streak++;
          } else {
            break;
          }
        }
        setWakeStreak(streak);
      }
    } catch (err) {
      console.error('Error fetching alarm data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAlarm = async () => {
    if (!user || !newAlarm.revision_topic) {
      toast.error('Please fill all fields');
      return;
    }

    try {
      const { error } = await supabase.from('alarm_sessions').insert({
        user_id: user.id,
        alarm_time: newAlarm.alarm_time,
        revision_topic: newAlarm.revision_topic,
        question_count: newAlarm.question_count,
        difficulty: newAlarm.difficulty,
        mode: newAlarm.mode,
        is_active: true,
      });

      if (!error) {
        toast.success('Alarm created!');
        setShowCreateModal(false);
        setNewAlarm({
          alarm_time: '06:00',
          revision_topic: '',
          question_count: 5,
          difficulty: 'medium',
          mode: 'mcq',
        });
        fetchData();
      }
    } catch (err) {
      toast.error('Error creating alarm');
    }
  };

  const handleDeleteAlarm = async (alarmId: string) => {
    await supabase.from('alarm_sessions').delete().eq('id', alarmId);
    setAlarms((prev) => prev.filter((a) => a.id !== alarmId));
    toast.success('Alarm deleted');
  };

  const handleToggleAlarm = async (alarm: AlarmSession) => {
    await supabase
      .from('alarm_sessions')
      .update({ is_active: !alarm.is_active })
      .eq('id', alarm.id);
    setAlarms((prev) =>
      prev.map((a) => (a.id === alarm.id ? { ...a, is_active: !a.is_active } : a))
    );
  };

  const startAlarmRevision = (alarm: AlarmSession) => {
    setActiveAlarm(alarm);
    // Generate questions for revision
    const revisionQuestions = generateQuestions(alarm);
    setQuestions(revisionQuestions);
    setIsRevisionMode(true);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setSelectedAnswer(null);
    setRevisionComplete(false);
  };

  const generateQuestions = (alarm: AlarmSession): RevisionQuestion[] => {
    // In a real app, this would fetch from study sessions/tasks
    // For demo, we use mock questions filtered by topic
    const filtered = mockQuestions.filter(
      (q) =>
        q.difficulty === alarm.difficulty ||
        q.topic.toLowerCase().includes(alarm.revision_topic.toLowerCase())
    );

    return filtered.length >= alarm.question_count
      ? filtered.slice(0, alarm.question_count)
      : [...filtered, ...mockQuestions.slice(0, alarm.question_count - filtered.length)];
  };

  const handleAnswerSubmit = () => {
    if (!selectedAnswer) return;

    setAnswers((prev) => ({
      ...prev,
      [questions[currentQuestionIndex].id]: selectedAnswer,
    }));

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswer(null);
    } else {
      // Revision complete
      finishRevision();
    }
  };

  const finishRevision = async () => {
    if (!user || !activeAlarm) return;

    const allAnswers = {
      ...answers,
      [questions[currentQuestionIndex].id]: selectedAnswer!,
    };

    const correctCount = questions.filter(
      (q) => allAnswers[q.id] === q.correct_answer
    ).length;
    const score = Math.round((correctCount / questions.length) * 100);
    const unlocked = correctCount >= Math.ceil(questions.length * 0.6);

    // Save result
    await supabase.from('alarm_results').insert({
      user_id: user.id,
      alarm_session_id: activeAlarm.id,
      scheduled_date: new Date().toISOString().split('T')[0],
      questions_total: questions.length,
      questions_correct: correctCount,
      revision_score: score,
      alarm_unlocked: unlocked,
    });

    // Award XP if unlocked
    if (unlocked && profile) {
      await supabase
        .from('users')
        .update({
          xp: profile.xp + 15,
          current_streak: profile.current_streak + 1,
          longest_streak: Math.max(profile.longest_streak, profile.current_streak + 1),
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);
      await refreshProfile();
    }

    setRevisionComplete(true);
  };

  const closeRevisionModal = () => {
    setIsRevisionMode(false);
    setActiveAlarm(null);
    setQuestions([]);
    fetchData();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pb-20">
        <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  // Revision Mode - Full Screen
  if (isRevisionMode && questions.length > 0) {
    if (revisionComplete) {
      const correctCount = questions.filter(
        (q) => (answers[q.id] || (currentQuestionIndex === questions.length - 1 ? selectedAnswer : '')) === q.correct_answer
      ).length;
      const score = Math.round((correctCount / questions.length) * 100);
      const unlocked = correctCount >= Math.ceil(questions.length * 0.6);

      return (
        <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-chart-2/10 flex items-center justify-center p-4">
          <div className="glass rounded-3xl p-8 max-w-sm w-full text-center animate-scale-in">
            {unlocked ? (
              <>
                <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-chart-2 to-primary flex items-center justify-center mb-4">
                  <Trophy className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Alarm Unlocked!</h2>
                <p className="text-muted-foreground mb-4">Day started successfully!</p>
                <div className="flex justify-center gap-4 mb-6">
                  <div className="text-center">
                    <p className="text-3xl font-bold gradient-text">{correctCount}/{questions.length}</p>
                    <p className="text-xs text-muted-foreground">Correct</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-chart-2">+15 XP</p>
                    <p className="text-xs text-muted-foreground">Earned</p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-amber-500 to-red-500 flex items-center justify-center mb-4">
                  <Target className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Try Again!</h2>
                <p className="text-muted-foreground mb-4">
                  Score {correctCount}/{questions.length} - You need 60% to unlock
                </p>
                <Button
                  onClick={() => startAlarmRevision(activeAlarm!)}
                  className="w-full bg-gradient-to-r from-primary to-chart-2"
                >
                  Retry Revision
                </Button>
              </>
            )}
            {unlocked && (
              <Button onClick={closeRevisionModal} className="w-full bg-gradient-to-r from-primary to-chart-2">
                Start Your Day
              </Button>
            )}
          </div>
        </div>
      );
    }

    const currentQuestion = questions[currentQuestionIndex];

    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-chart-2/10 flex flex-col">
        <div className="flex-1 flex flex-col justify-center p-4">
          <div className="max-w-sm w-full mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">
                  Question {currentQuestionIndex + 1}/{questions.length}
                </span>
              </div>
              <div className={`px-2 py-1 rounded-full text-xs ${difficultyColors[currentQuestion.difficulty]}`}>
                {currentQuestion.difficulty}
              </div>
            </div>

            <Progress
              value={((currentQuestionIndex + 1) / questions.length) * 100}
              className="h-2 mb-6"
            />

            <div className="glass rounded-2xl p-6 mb-6">
              <p className="text-lg font-medium mb-4">{currentQuestion.question}</p>

              <div className="space-y-3">
                {currentQuestion.options.map((option, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedAnswer(option)}
                    className={`w-full p-4 rounded-xl text-left transition-all ${
                      selectedAnswer === option
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/50 hover:bg-muted'
                    }`}
                  >
                    <span className="font-medium">{String.fromCharCode(65 + index)}.</span> {option}
                  </button>
                ))}
              </div>
            </div>

            <Button
              onClick={handleAnswerSubmit}
              disabled={!selectedAnswer}
              className="w-full bg-gradient-to-r from-primary to-chart-2"
            >
              {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Finish Revision'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/5 pointer-events-none" />

      <header className="relative px-4 pt-6 pb-4 safe-top">
        <div className="max-w-lg mx-auto">
          <h1 className="text-2xl font-bold">Study Alarm</h1>
          <p className="text-muted-foreground">Wake up and revise to unlock</p>
        </div>
      </header>

      <main className="relative px-4 space-y-4 max-w-lg mx-auto">
        {/* Wake Streak */}
        <div className="glass rounded-2xl p-6 soft-shadow animate-slide-up text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-chart-4/10 text-chart-4 text-sm mb-4">
            <Flame className="w-4 h-4" />
            Wake Streak
          </div>
          <div className="text-5xl font-bold gradient-text mb-2">{wakeStreak} days</div>
          <p className="text-xs text-muted-foreground">
            Answer revision questions to unlock your alarm and maintain your streak!
          </p>
        </div>

        {/* Create Alarm Button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="w-full glass rounded-xl p-4 flex items-center justify-between card-hover animate-slide-up animation-delay-100"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center">
              <Plus className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-medium">Create New Alarm</p>
              <p className="text-xs text-muted-foreground">Set up revision wake-up</p>
            </div>
          </div>
          <AlarmClock className="w-5 h-5 text-muted-foreground" />
        </button>

        {/* Active Alarms */}
        {alarms.length > 0 ? (
          <div className="space-y-3">
            <h2 className="font-semibold text-sm text-muted-foreground px-1">Your Alarms</h2>
            {alarms.map((alarm, index) => (
              <div
                key={alarm.id}
                className={`glass rounded-xl p-4 card-hover animate-slide-up ${
                  alarm.is_active ? 'ring-2 ring-primary' : ''
                }`}
                style={{ animationDelay: `${(index + 2) * 100}ms` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleToggleAlarm(alarm)}
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
                        alarm.is_active
                          ? 'bg-gradient-to-br from-primary to-chart-2'
                          : 'bg-muted'
                      }`}
                    >
                      <AlarmClock
                        className={`w-6 h-6 ${alarm.is_active ? 'text-white' : 'text-muted-foreground'}`}
                      />
                    </button>
                    <div>
                      <p className="text-2xl font-bold">{alarm.alarm_time}</p>
                      <p className="text-xs text-muted-foreground">{alarm.revision_topic}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-full text-xs ${difficultyColors[alarm.difficulty]}`}>
                      {alarm.difficulty}
                    </span>
                    <button
                      onClick={() => startAlarmRevision(alarm)}
                      className="p-2 rounded-lg hover:bg-muted transition-colors"
                    >
                      <Play className="w-4 h-4 text-primary" />
                    </button>
                    <button
                      onClick={() => handleDeleteAlarm(alarm.id)}
                      className="p-2 rounded-lg hover:bg-destructive/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Brain className="w-3 h-3" />
                    {alarm.question_count} questions
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Sun className="w-3 h-3" />
                    {alarm.mode}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 animate-slide-up animation-delay-200">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted/50 flex items-center justify-center mb-4">
              <AlarmClock className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="font-medium">No alarms set</p>
            <p className="text-sm text-muted-foreground">
              Create a study alarm to start your day with revision
            </p>
          </div>
        )}

        {/* How It Works */}
        <div className="glass rounded-xl p-4 animate-slide-up animation-delay-300">
          <h3 className="font-semibold mb-3">How It Works</h3>
          <ol className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">1</span>
              <span>Set your alarm time and revision topic</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">2</span>
              <span>When alarm rings, answer revision questions</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">3</span>
              <span>Score 60%+ to unlock and start your day!</span>
            </li>
          </ol>
        </div>
      </main>

      {/* Create Alarm Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50">
          <div className="glass rounded-2xl p-6 max-w-sm w-full animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Create Alarm</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-lg hover:bg-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Wake Time</label>
                <input
                  type="time"
                  value={newAlarm.alarm_time}
                  onChange={(e) => setNewAlarm({ ...newAlarm, alarm_time: e.target.value })}
                  className="w-full h-11 px-4 rounded-xl bg-background/50 border border-border"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Revision Topic</label>
                <input
                  type="text"
                  placeholder="e.g., DBMS, DSA, OOP"
                  value={newAlarm.revision_topic}
                  onChange={(e) => setNewAlarm({ ...newAlarm, revision_topic: e.target.value })}
                  className="w-full h-11 px-4 rounded-xl bg-background/50 border border-border"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Questions</label>
                  <select
                    value={newAlarm.question_count}
                    onChange={(e) => setNewAlarm({ ...newAlarm, question_count: parseInt(e.target.value) })}
                    className="w-full h-11 px-4 rounded-xl bg-background/50 border border-border"
                  >
                    <option value={3}>3 questions</option>
                    <option value={5}>5 questions</option>
                    <option value={7}>7 questions</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Difficulty</label>
                  <select
                    value={newAlarm.difficulty}
                    onChange={(e) => setNewAlarm({ ...newAlarm, difficulty: e.target.value })}
                    className="w-full h-11 px-4 rounded-xl bg-background/50 border border-border"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <Button
                onClick={handleCreateAlarm}
                className="w-full bg-gradient-to-r from-primary to-chart-2"
              >
                <AlarmClock className="w-4 h-4 mr-2" />
                Create Alarm
              </Button>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
