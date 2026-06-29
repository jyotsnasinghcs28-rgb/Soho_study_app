'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

export default function AuthCallbackPage() {
  const router = useRouter();
  const { refreshProfile } = useAuth();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (session?.user) {
          const { data: existingUser, error: queryError } = await supabase
            .from('users')
            .select('id, goal')
            .eq('id', session.user.id)
            .maybeSingle();

          if (!existingUser) {
            const { error: insertError } = await supabase.from('users').insert({
              id: session.user.id,
              email: session.user.email,
              name: session.user.user_metadata?.name || session.user.email?.split('@')[0],
              xp: 0,
              level: 1,
              current_streak: 0,
              longest_streak: 0,
              total_study_hours: 0,
              daily_study_target: 120,
              weekly_goal: 840,
            });

            // Ignore duplicate key errors
            if (insertError && !insertError.message?.includes('duplicate key')) {
              console.error('Error creating user profile:', insertError);
            }
          }

          await refreshProfile();

          if (existingUser?.goal) {
            router.push('/dashboard');
          } else {
            router.push('/onboarding');
          }
        } else {
          router.push('/auth/login');
        }
      } catch (err) {
        console.error('Auth callback error:', err);
        toast.error('Authentication failed');
        router.push('/auth/login');
      }
    };

    handleCallback();
  }, [router, refreshProfile]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto" />
        <p className="mt-4 text-muted-foreground">Completing sign in...</p>
      </div>
    </div>
  );
}
