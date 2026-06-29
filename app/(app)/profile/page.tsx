'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import BottomNav from '@/components/bottom-nav';
import {
  User,
  Target,
  Clock,
  Flame,
  Zap,
  Award,
  Settings,
  LogOut,
  Edit,
  Trophy,
  Star,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';

type Badge = {
  id: string;
  badge_type: string;
  badge_name: string;
  earned_at: string;
};

const allBadges = [
  {
    id: 'first_session',
    badge_type: 'milestone',
    badge_name: 'First Step',
    icon: Star,
    description: 'Complete your first study session',
  },
  {
    id: '7_day_streak',
    badge_type: 'streak',
    badge_name: 'Week Warrior',
    icon: Flame,
    description: 'Maintain a 7-day streak',
  },
  {
    id: '30_day_streak',
    badge_type: 'streak',
    badge_name: 'Iron Will',
    icon: Trophy,
    description: 'Maintain a 30-day streak',
  },
  {
    id: '10_hours',
    badge_type: 'hours',
    badge_name: 'Dedicated Student',
    icon: Clock,
    description: 'Study for 10 hours total',
  },
  {
    id: '50_hours',
    badge_type: 'hours',
    badge_name: 'Study Master',
    icon: Award,
    description: 'Study for 50 hours total',
  },
  {
    id: 'level_5',
    badge_type: 'level',
    badge_name: 'Rising Star',
    icon: Zap,
    description: 'Reach level 5',
  },
  {
    id: 'level_10',
    badge_type: 'level',
    badge_name: 'Champion',
    icon: Trophy,
    description: 'Reach level 10',
  },
  {
    id: 'first_journal',
    badge_type: 'milestone',
    badge_name: 'Reflectionist',
    icon: Star,
    description: 'Write your first journal',
  },
];

const xpPerLevel = 100;

export default function ProfilePage() {
  const router = useRouter();
  const { profile, signOut, refreshProfile, user, loading: authLoading } = useAuth();
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);

  const fetchData = async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('badges')
        .select('*')
        .eq('user_id', user.id);

      if (data) setBadges(data);
    } catch (err) {
      console.error('Error fetching badges:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out successfully');
    router.push('/');
  };

  const getLevelFromXP = (xp: number) => {
    return Math.floor(xp / xpPerLevel) + 1;
  };

  const getXPForCurrentLevel = (xp: number) => {
    return xp % xpPerLevel;
  };

  const earnedBadgeIds = badges.map((b) => b.badge_type);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center pb-20">
        <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    router.push('/auth/login');
    return null;
  }

  const level = getLevelFromXP(profile?.xp || 0);
  const currentLevelXP = getXPForCurrentLevel(profile?.xp || 0);
  const xpProgress = (currentLevelXP / xpPerLevel) * 100;

  // Use profile data or user metadata as fallback
  const displayName = profile?.name || user.user_metadata?.name || user.email?.split('@')[0] || 'User';
  const displayEmail = profile?.email || user.email || '';

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/5 pointer-events-none" />

      <header className="relative px-4 pt-6 pb-4 safe-top">
        <div className="max-w-lg mx-auto flex justify-between items-start">
          <h1 className="text-2xl font-bold">Profile</h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => toast.info('Settings coming soon!')}
          >
            <Settings className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <main className="relative px-4 space-y-4 max-w-lg mx-auto">
        <div className="glass rounded-2xl p-6 soft-shadow animate-slide-up text-center">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center text-3xl font-bold text-white mb-4">
            {displayName?.charAt(0).toUpperCase()}
          </div>
          <h2 className="text-xl font-bold">{displayName}</h2>
          <p className="text-muted-foreground">{displayEmail}</p>

          <div className="flex justify-center gap-2 mt-3">
            <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
              <Target className="w-3 h-3 inline mr-1" />
              {profile?.goal || 'No goal set'}
            </span>
          </div>

          <div className="mt-6 p-4 rounded-xl bg-muted/50">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-chart-4" />
                <span className="font-semibold">Level {level}</span>
              </div>
              <span className="text-sm text-muted-foreground">
                {currentLevelXP} / {xpPerLevel} XP
              </span>
            </div>
            <Progress value={xpProgress} className="h-2" />
            <p className="text-xs text-center text-muted-foreground mt-2">
              {xpPerLevel - currentLevelXP} XP to next level
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 animate-slide-up animation-delay-100">
          <div className="glass rounded-xl p-4 text-center">
            <Clock className="w-5 h-5 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold">
              {(profile?.total_study_hours || 0).toFixed(1)}
            </p>
            <p className="text-xs text-muted-foreground">Hours</p>
          </div>

          <div className="glass rounded-xl p-4 text-center">
            <Flame className="w-5 h-5 text-chart-4 mx-auto mb-2" />
            <p className="text-2xl font-bold">{profile?.current_streak || 0}</p>
            <p className="text-xs text-muted-foreground">Day Streak</p>
          </div>

          <div className="glass rounded-xl p-4 text-center">
            <Zap className="w-5 h-5 text-chart-5 mx-auto mb-2" />
            <p className="text-2xl font-bold">{profile?.xp || 0}</p>
            <p className="text-xs text-muted-foreground">Total XP</p>
          </div>
        </div>

        <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up animation-delay-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Award className="w-5 h-5 text-chart-2" />
              Achievements
            </h2>
            <span className="text-sm text-muted-foreground">
              {badges.length} / {allBadges.length}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {allBadges.map((badge) => {
              const earned = earnedBadgeIds.includes(badge.id);
              const Icon = badge.icon;
              return (
                <div
                  key={badge.id}
                  className={`group relative flex flex-col items-center p-3 rounded-xl transition-all ${
                    earned
                      ? 'bg-gradient-to-br from-chart-2/20 to-primary/20'
                      : 'bg-muted/50 opacity-50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      earned
                        ? 'bg-gradient-to-br from-chart-2 to-primary text-white'
                        : 'bg-muted'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <p className="text-xs mt-2 text-center font-medium line-clamp-1">
                    {badge.badge_name}
                  </p>

                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-popover border shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 w-40">
                    <p className="text-xs font-medium text-center">{badge.badge_name}</p>
                    <p className="text-xs text-muted-foreground text-center mt-1">
                      {badge.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 animate-slide-up animation-delay-300">
          <button
            onClick={() => router.push('/onboarding')}
            className="w-full glass rounded-xl p-4 flex items-center justify-between card-hover"
          >
            <div className="flex items-center gap-3">
              <Edit className="w-5 h-5 text-primary" />
              <span className="font-medium">Edit Profile</span>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>

          <button
            onClick={() => toast.info('Subscription coming soon!')}
            className="w-full glass rounded-xl p-4 flex items-center justify-between card-hover"
          >
            <div className="flex items-center gap-3">
              <Star className="w-5 h-5 text-chart-4" />
              <div>
                <span className="font-medium">Upgrade to Pro</span>
                <p className="text-xs text-muted-foreground">Unlock premium features</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>

          <button
            onClick={handleSignOut}
            className="w-full glass rounded-xl p-4 flex items-center gap-3 text-destructive card-hover"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
