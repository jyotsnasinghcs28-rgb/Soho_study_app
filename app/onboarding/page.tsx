'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import {
  Target,
  Calendar,
  Clock,
  Trophy,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  BookOpen,
  Brain,
  BarChart3,
  Code,
  Users,
  Rocket,
  Building2,
  Moon,
  Sun,
} from 'lucide-react';
import { toast } from 'sonner';

const goals = [
  { id: 'NEET', label: 'NEET', icon: Target, color: 'from-rose-500 to-orange-500', description: 'Medical Entrance' },
  { id: 'JEE', label: 'JEE', icon: Brain, color: 'from-primary to-chart-2', description: 'Engineering Entrance' },
  { id: 'UPSC', label: 'UPSC', icon: BookOpen, color: 'from-amber-500 to-yellow-500', description: 'Civil Services' },
  { id: 'GATE', label: 'GATE', icon: BarChart3, color: 'from-emerald-500 to-teal-500', description: 'M.Tech/PSU' },
  { id: 'CAT', label: 'CAT', icon: Users, color: 'from-violet-500 to-purple-500', description: 'MBA Entrance' },
  { id: 'Placements', label: 'Placements', icon: Code, color: 'from-cyan-500 to-blue-500', description: 'Job Preparation' },
  { id: 'Semester', label: 'Semester Exams', icon: BookOpen, color: 'from-pink-500 to-rose-500', description: 'College Exams' },
];

const dreamCompanies = [
  { id: 'Google', label: 'Google', color: 'from-blue-500 to-green-500' },
  { id: 'Microsoft', label: 'Microsoft', color: 'from-cyan-500 to-blue-500' },
  { id: 'Amazon', label: 'Amazon', color: 'from-orange-500 to-yellow-500' },
  { id: 'TCS', label: 'TCS', color: 'from-blue-600 to-indigo-500' },
  { id: 'Infosys', label: 'Infosys', color: 'from-sky-500 to-blue-500' },
  { id: 'Barclays', label: 'Barclays', color: 'from-teal-500 to-cyan-500' },
  { id: 'Accenture', label: 'Accenture', color: 'from-purple-500 to-pink-500' },
  { id: 'Wipro', label: 'Wipro', color: 'from-emerald-500 to-teal-500' },
];

const dailyTargets = [
  { hours: 1, label: '1 hour', recommended: false },
  { hours: 2, label: '2 hours', recommended: true },
  { hours: 3, label: '3 hours', recommended: false },
  { hours: 4, label: '4 hours', recommended: false },
  { hours: 5, label: '5+ hours', recommended: false },
];

const steps = [
  { id: 1, title: 'Your Goal', icon: Target },
  { id: 2, title: 'Dream Target', icon: Trophy },
  { id: 3, title: 'Schedule', icon: Calendar },
  { id: 4, title: 'Study Target', icon: Clock },
  { id: 5, title: 'Dream Company', icon: Building2 },
  { id: 6, title: 'Daily Balance', icon: Sun },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, refreshProfile, user, loading: authLoading } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    goal: '',
    dream_goal: '',
    target_date: '',
    daily_target: 120,
    dream_company: '',
    college_start: '09:00',
    college_end: '17:00',
    travel_time: 60,
    placement_prep: 60,
    exam_prep: 60,
    sleep_hours: 7.5,
    wake_time: '06:00',
  });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    router.push('/auth/signup');
    return null;
  }

  const totalSteps = steps.length;
  const progress = (currentStep / totalSteps) * 100;

  const handleNext = async () => {
    if (currentStep === 1 && !formData.goal) {
      toast.error('Please select your goal');
      return;
    }
    if (currentStep === 2 && !formData.dream_goal) {
      toast.error('Please describe your dream goal');
      return;
    }
    if (currentStep === 3 && !formData.target_date) {
      toast.error('Please select a target exam date');
      return;
    }

    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      await handleComplete();
    }
  };

  const handleComplete = async () => {
    setLoading(true);

    try {
      const userId = user.id;

      // Check if user exists, create if not
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('id', userId)
        .maybeSingle();

      if (!existingUser) {
        // Create user profile first
        const { error: createError } = await supabase.from('users').insert({
          id: userId,
          email: user.email,
          name: user.user_metadata?.name || user.email?.split('@')[0] || 'User',
          goal: formData.goal,
          dream_goal: formData.dream_goal,
          target_exam_date: formData.target_date,
          daily_study_target: formData.daily_target,
          weekly_goal: formData.daily_target * 7,
          dream_company: formData.dream_company,
          xp: 0,
          level: 1,
          current_streak: 0,
          longest_streak: 0,
          total_study_hours: 0,
        });

        if (createError) throw createError;
      } else {
        // Update existing user
        const { error: updateError } = await supabase
          .from('users')
          .update({
            goal: formData.goal,
            dream_goal: formData.dream_goal,
            target_exam_date: formData.target_date,
            daily_study_target: formData.daily_target,
            weekly_goal: formData.daily_target * 7,
            dream_company: formData.dream_company,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId);

        if (updateError) throw updateError;
      }

      // Save balance preferences
      await supabase.from('balance_preferences').upsert({
        user_id: userId,
        college_start_time: formData.college_start,
        college_end_time: formData.college_end,
        travel_time_minutes: formData.travel_time,
        daily_study_goal_minutes: formData.daily_target,
        placement_prep_minutes: formData.placement_prep,
        exam_prep_minutes: formData.exam_prep,
        sleep_target_hours: formData.sleep_hours,
        wake_time: formData.wake_time,
      });

      // Save goal
      await supabase.from('goals').insert({
        user_id: userId,
        goal_type: formData.goal,
        target_date: formData.target_date,
        status: 'active',
      });

      // Save dream company selection
      if (formData.dream_company) {
        const { data: companyData } = await supabase
          .from('companies')
          .select('id')
          .eq('name', formData.dream_company)
          .single();

        if (companyData) {
          await supabase.from('user_dream_companies').insert({
            user_id: userId,
            company_id: companyData.id,
            priority: 1,
          });

          // Create initial placement progress for company focus areas
          const { data: company } = await supabase
            .from('companies')
            .select('focus_areas')
            .eq('id', companyData.id)
            .single();

          if (company?.focus_areas) {
            for (const skill of company.focus_areas) {
              await supabase.from('placement_progress').insert({
                user_id: userId,
                company_id: companyData.id,
                skill,
                status: 'not_started',
                completion_percentage: 0,
              });
            }
          }
        }
      }

      toast.success('Profile setup complete!', { description: 'Let\'s start your journey!' });
      await refreshProfile();
      router.push('/dashboard');
    } catch (err) {
      toast.error('Error saving profile');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <Target className="w-12 h-12 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">What are you preparing for?</h2>
              <p className="text-muted-foreground">Select your primary goal to get personalized recommendations</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {goals.map((goal) => (
                <button
                  key={goal.id}
                  onClick={() => setFormData({ ...formData, goal: goal.id })}
                  className={`glass rounded-xl p-4 text-left card-hover transition-all ${
                    formData.goal === goal.id ? 'ring-2 ring-primary bg-primary/5' : ''
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${goal.color} flex items-center justify-center mb-3`}>
                    <goal.icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="font-semibold text-sm">{goal.label}</div>
                  <div className="text-xs text-muted-foreground">{goal.description}</div>
                </button>
              ))}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <Trophy className="w-12 h-12 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">What's your dream?</h2>
              <p className="text-muted-foreground">Describe what achieving this goal means to you</p>
            </div>

            <div className="space-y-4">
              <div className="glass rounded-xl p-4 space-y-4">
                <Label htmlFor="dream_goal">Your Dream Goal</Label>
                <Textarea
                  id="dream_goal"
                  placeholder="e.g., 'I want to become a doctor and serve in rural areas' or 'I want to get into IIT Delhi for Computer Science'"
                  value={formData.dream_goal}
                  onChange={(e) => setFormData({ ...formData, dream_goal: e.target.value })}
                  className="min-h-[100px] resize-none bg-background/50"
                />
              </div>

              <div className="text-center text-muted-foreground text-sm">
                <Sparkles className="w-4 h-4 inline-block mr-1" />
                This will help us motivate you throughout your journey
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <Calendar className="w-12 h-12 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">When is your exam?</h2>
              <p className="text-muted-foreground">Set your target date to create a personalized timeline</p>
            </div>

            <div className="space-y-4">
              <div className="glass rounded-xl p-4 space-y-4">
                <Label htmlFor="target_date">Target Exam Date</Label>
                <Input
                  id="target_date"
                  type="date"
                  value={formData.target_date}
                  onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                  className="h-11 bg-background/50"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              {formData.target_date && (
                <div className="glass rounded-xl p-4 text-center">
                  <Rocket className="w-8 h-8 text-chart-2 mx-auto mb-2" />
                  <div className="text-2xl font-bold gradient-text">
                    {Math.ceil(
                      (new Date(formData.target_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                    )} days
                  </div>
                  <div className="text-sm text-muted-foreground">until your goal</div>
                </div>
              )}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <Clock className="w-12 h-12 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Daily study target</h2>
              <p className="text-muted-foreground">How many hours can you dedicate each day?</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {dailyTargets.map((target) => (
                <button
                  key={target.hours}
                  onClick={() => setFormData({ ...formData, daily_target: target.hours * 60 })}
                  className={`glass rounded-xl p-4 text-center card-hover transition-all relative ${
                    formData.daily_target === target.hours * 60 ? 'ring-2 ring-primary bg-primary/5' : ''
                  }`}
                >
                  {target.recommended && (
                    <div className="absolute -top-2 right-2 px-2 py-0.5 bg-chart-2 text-white text-xs rounded-full">
                      Recommended
                    </div>
                  )}
                  <div className="text-xl font-bold">{target.label}</div>
                  <div className="text-xs text-muted-foreground">per day</div>
                </button>
              ))}
            </div>

            <div className="glass rounded-xl p-4 text-center">
              <div className="text-lg font-medium mb-1">Weekly goal</div>
              <div className="text-3xl font-bold gradient-text">
                {Math.floor(formData.daily_target * 7 / 60)} hours
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <Building2 className="w-12 h-12 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Dream Company</h2>
              <p className="text-muted-foreground">Which company do you aspire to join?</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {dreamCompanies.map((company) => (
                <button
                  key={company.id}
                  onClick={() => setFormData({ ...formData, dream_company: company.id })}
                  className={`glass rounded-xl p-4 text-center card-hover transition-all ${
                    formData.dream_company === company.id ? 'ring-2 ring-primary bg-primary/5' : ''
                  }`}
                >
                  <div className={`w-10 h-10 mx-auto rounded-lg bg-gradient-to-br ${company.color} flex items-center justify-center mb-2`}>
                    <Building2 className="w-5 h-5 text-white" />
                  </div>
                  <div className="font-semibold text-sm">{company.label}</div>
                </button>
              ))}
            </div>

            <div className="text-center text-muted-foreground text-sm">
              <Sparkles className="w-4 h-4 inline-block mr-1" />
              We&apos;ll create a personalized preparation roadmap for your dream company
            </div>
          </div>
        );

      case 6:
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center mb-8">
              <Sun className="w-12 h-12 text-primary mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Daily Balance</h2>
              <p className="text-muted-foreground">Help us create your ideal daily schedule</p>
            </div>

            <div className="space-y-4">
              <div className="glass rounded-xl p-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>College Start</Label>
                    <Input
                      type="time"
                      value={formData.college_start}
                      onChange={(e) => setFormData({ ...formData, college_start: e.target.value })}
                      className="h-11 bg-background/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>College End</Label>
                    <Input
                      type="time"
                      value={formData.college_end}
                      onChange={(e) => setFormData({ ...formData, college_end: e.target.value })}
                      className="h-11 bg-background/50"
                    />
                  </div>
                </div>
              </div>

              <div className="glass rounded-xl p-4 space-y-4">
                <div className="space-y-2">
                  <Label>Travel Time (minutes)</Label>
                  <Input
                    type="number"
                    value={formData.travel_time}
                    onChange={(e) => setFormData({ ...formData, travel_time: parseInt(e.target.value) || 0 })}
                    className="h-11 bg-background/50"
                    min={0}
                    max={180}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="glass rounded-xl p-4 space-y-2">
                  <Label className="text-xs">Placement Prep</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={formData.placement_prep}
                      onChange={(e) => setFormData({ ...formData, placement_prep: parseInt(e.target.value) || 0 })}
                      className="h-10 bg-background/50"
                      min={0}
                      max={180}
                    />
                    <span className="text-xs text-muted-foreground">min</span>
                  </div>
                </div>
                <div className="glass rounded-xl p-4 space-y-2">
                  <Label className="text-xs">Exam Prep</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={formData.exam_prep}
                      onChange={(e) => setFormData({ ...formData, exam_prep: parseInt(e.target.value) || 0 })}
                      className="h-10 bg-background/50"
                      min={0}
                      max={180}
                    />
                    <span className="text-xs text-muted-foreground">min</span>
                  </div>
                </div>
              </div>

              <div className="glass rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Moon className="w-4 h-4 text-muted-foreground" />
                    <Label>Sleep Target</Label>
                  </div>
                  <span className="font-bold">{formData.sleep_hours}h</span>
                </div>
                <Input
                  type="range"
                  min={5}
                  max={10}
                  step={0.5}
                  value={formData.sleep_hours}
                  onChange={(e) => setFormData({ ...formData, sleep_hours: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-chart-2/5 dark:from-primary/10 dark:via-background dark:to-chart-2/10 flex flex-col pb-20">
      <div className="px-4 pt-4 safe-top">
        <div className="max-w-md mx-auto">
          <div className="flex justify-between items-center mb-2">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`flex items-center ${
                  index + 1 <= currentStep ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    index + 1 <= currentStep
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}
                >
                  <step.icon className="w-4 h-4" />
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`h-0.5 w-12 sm:w-16 ${
                      index + 1 < currentStep ? 'bg-primary' : 'bg-muted'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>
      </div>

      <div className="flex-1 px-4 py-8">
        <div className="max-w-md mx-auto">
          {renderStep()}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent safe-bottom">
        <div className="max-w-md mx-auto flex gap-3">
          {currentStep > 1 && (
            <Button
              variant="outline"
              onClick={handleBack}
              className="flex-1"
              disabled={loading}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          )}
          <Button
            onClick={handleNext}
            className="flex-1 bg-gradient-to-r from-primary to-chart-2 hover:opacity-90"
            disabled={loading}
          >
            {loading ? 'Saving...' : currentStep === totalSteps ? 'Start Journey' : 'Continue'}
            {!loading && <ChevronRight className="w-4 h-4 ml-1" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
