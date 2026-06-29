'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import BottomNav from '@/components/bottom-nav';
import {
  PenLine,
  Calendar,
  Moon,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
} from 'lucide-react';
import { toast } from 'sonner';

type JournalEntry = {
  id: string;
  date: string;
  what_completed: string;
  what_distracted: string;
  tomorrow_target: string;
  mood?: string;
  xp_earned: number;
  created_at: string;
};

const moods = [
  { id: 'great', label: 'Great', emoji: '😊' },
  { id: 'good', label: 'Good', emoji: '🙂' },
  { id: 'okay', label: 'Okay', emoji: '😐' },
  { id: 'tired', label: 'Tired', emoji: '😴' },
  { id: 'stressed', label: 'Stressed', emoji: '😰' },
];

export default function JournalPage() {
  const { profile, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasEntry, setHasEntry] = useState(false);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [viewingEntry, setViewingEntry] = useState<JournalEntry | null>(null);

  const [formData, setFormData] = useState({
    what_completed: '',
    what_distracted: '',
    tomorrow_target: '',
    mood: '',
  });

  const today = new Date().toISOString().split('T')[0];
  const isNight = new Date().getHours() >= 19;

  useEffect(() => {
    fetchData();
  }, [profile]);

  const fetchData = async () => {
    if (!profile) return;

    try {
      const { data: entriesData } = await supabase
        .from('journal_entries')
        .select('*')
        .eq('user_id', profile.id)
        .order('date', { ascending: false })
        .limit(30);

      if (entriesData) {
        const journalEntries = entriesData as JournalEntry[];
        setEntries(journalEntries);
        const todayEntry = journalEntries.find((e) => e.date === today);
        if (todayEntry) {
          setHasEntry(true);
          setFormData({
            what_completed: todayEntry.what_completed || '',
            what_distracted: todayEntry.what_distracted || '',
            tomorrow_target: todayEntry.tomorrow_target || '',
            mood: todayEntry.mood || '',
          });
        }
      }
    } catch (err) {
      console.error('Error fetching journal entries:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profile) return;

    if (!formData.what_completed.trim() && !hasEntry) {
      toast.error('Please reflect on what you completed today');
      return;
    }

    setSaving(true);

    try {
      if (hasEntry) {
        const { error } = await supabase
          .from('journal_entries')
          .update({
            what_completed: formData.what_completed,
            what_distracted: formData.what_distracted,
            tomorrow_target: formData.tomorrow_target,
            mood: formData.mood || null,
          })
          .eq('user_id', profile.id)
          .eq('date', today);

        if (error) throw error;
        toast.success('Journal updated!');
      } else {
        const { error } = await supabase.from('journal_entries').insert({
          user_id: profile.id,
          date: today,
          what_completed: formData.what_completed,
          what_distracted: formData.what_distracted,
          tomorrow_target: formData.tomorrow_target,
          mood: formData.mood || null,
          xp_earned: 15,
        });

        if (error) throw error;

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
              xp_earned: existingProgress.xp_earned + 15,
            })
            .eq('id', existingProgress.id);
        } else {
          await supabase.from('progress').insert({
            user_id: profile.id,
            date: today,
            study_minutes: 0,
            tasks_completed: 0,
            xp_earned: 15,
            focus_score: 0,
          });
        }

        await supabase
          .from('users')
          .update({ xp: profile.xp + 15 })
          .eq('id', profile.id);

        await refreshProfile();
        toast.success('Journal saved! +15 XP');
      }

      fetchData();
    } catch (err) {
      console.error('Error saving journal:', err);
      toast.error('Failed to save journal');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (dateStr === today.toISOString().split('T')[0]) return 'Today';
    if (dateStr === yesterday.toISOString().split('T')[0]) return 'Yesterday';

    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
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
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <PenLine className="w-6 h-6 text-primary" />
            Daily Journal
          </h1>
          <p className="text-muted-foreground">
            {isNight ? 'Reflect on your day' : 'Track your thoughts and progress'}
          </p>
        </div>
      </header>

      <main className="relative px-4 space-y-4 max-w-lg mx-auto">
        <div className="glass rounded-2xl p-6 soft-shadow animate-slide-up">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">{formatDate(today)}</span>
            {hasEntry && (
              <span className="px-2 py-0.5 text-xs rounded-full bg-chart-2/20 text-chart-2">
                <CheckCircle className="w-3 h-3 inline mr-0.5" />
                Completed
              </span>
            )}
          </div>

          {isNight && !hasEntry && (
            <div className="flex items-start gap-3 mb-5 p-4 rounded-xl bg-chart-5/10 border border-chart-5/20">
              <Moon className="w-5 h-5 text-chart-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-chart-5">Evening Reflection</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Take a few minutes to reflect on your day. Earn 15 XP!
                </p>
              </div>
            </div>
          )}

          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-chart-4" />
                What did you complete today?
              </label>
              <Textarea
                placeholder="I finished studying DBMS normalization, completed 3 practice problems..."
                value={formData.what_completed}
                onChange={(e) =>
                  setFormData({ ...formData, what_completed: e.target.value })
                }
                className="min-h-[80px] resize-none bg-background/50"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">What distracted you?</label>
              <Textarea
                placeholder="Social media, phone notifications, lack of focus..."
                value={formData.what_distracted}
                onChange={(e) =>
                  setFormData({ ...formData, what_distracted: e.target.value })
                }
                className="min-h-[60px] resize-none bg-background/50"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Tomorrow's target?</label>
              <Textarea
                placeholder="Wake up at 6, study 2 hours in the morning, practice 5 problems..."
                value={formData.tomorrow_target}
                onChange={(e) =>
                  setFormData({ ...formData, tomorrow_target: e.target.value })
                }
                className="min-h-[60px] resize-none bg-background/50"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">How are you feeling?</label>
              <div className="flex gap-2">
                {moods.map((mood) => (
                  <button
                    key={mood.id}
                    onClick={() => setFormData({ ...formData, mood: mood.id })}
                    className={`px-3 py-2 rounded-lg text-sm transition-all ${
                      formData.mood === mood.id
                        ? 'bg-primary/20 ring-2 ring-primary'
                        : 'bg-muted hover:bg-muted/80'
                    }`}
                  >
                    <span className="mr-1">{mood.emoji}</span>
                    {mood.label}
                  </button>
                ))}
              </div>
            </div>

            <Button
              onClick={handleSave}
              className="w-full bg-gradient-to-r from-primary to-chart-2 hover:opacity-90"
              disabled={saving}
            >
              {saving ? 'Saving...' : hasEntry ? 'Update Journal' : 'Save Journal'}
            </Button>
          </div>
        </div>

        {entries.length > 0 && (
          <div className="animate-slide-up animation-delay-200">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-chart-2" />
              <h2 className="font-semibold">Past Reflections</h2>
            </div>
            <div className="space-y-2">
              {entries.slice(0, 7).map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => setViewingEntry(entry)}
                  className="w-full glass rounded-xl p-4 text-left card-hover"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{formatDate(entry.date)}</p>
                      {entry.mood && (
                        <span className="text-lg">
                          {moods.find((m) => m.id === entry.mood)?.emoji}
                        </span>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                  {entry.what_completed && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                      {entry.what_completed}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {viewingEntry && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm animate-fade-in">
          <div className="max-w-lg mx-auto px-4 py-6 safe-top safe-bottom">
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => setViewingEntry(null)}
                className="flex items-center text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Back
              </button>
              <span className="font-medium">{formatDate(viewingEntry.date)}</span>
              <div className="w-16" />
            </div>

            <div className="space-y-6">
              {viewingEntry.mood && (
                <div className="text-center py-4">
                  <span className="text-4xl">
                    {moods.find((m) => m.id === viewingEntry.mood)?.emoji}
                  </span>
                </div>
              )}

              <div className="glass rounded-xl p-4">
                <h3 className="font-medium text-sm text-chart-4 mb-2 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Completed
                </h3>
                <p className="text-sm">
                  {viewingEntry.what_completed || 'No entry'}
                </p>
              </div>

              <div className="glass rounded-xl p-4">
                <h3 className="font-medium text-sm mb-2">Distractions</h3>
                <p className="text-sm text-muted-foreground">
                  {viewingEntry.what_distracted || 'No entry'}
                </p>
              </div>

              <div className="glass rounded-xl p-4">
                <h3 className="font-medium text-sm text-primary mb-2">
                  Target
                </h3>
                <p className="text-sm">
                  {viewingEntry.tomorrow_target || 'No entry'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
