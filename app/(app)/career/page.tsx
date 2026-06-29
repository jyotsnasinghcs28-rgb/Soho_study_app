'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import BottomNav from '@/components/bottom-nav';
import {
  Briefcase,
  Building2,
  Target,
  TrendingUp,
  Award,
  Calendar,
  CheckCircle,
  Clock,
  ChevronRight,
  Zap,
  FileText,
  Users,
  ExternalLink,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';

type Company = {
  id: string;
  name: string;
  focus_areas: string[];
  difficulty: string;
  interview_stages: string[];
  average_package: string;
  hiring_process: string;
};

type PlacementProgress = {
  id: string;
  skill: string;
  status: string;
  completion_percentage: number;
  company_id: string;
};

type Application = {
  id: string;
  company_id: string;
  role: string;
  status: string;
  applied_date: string;
  companies: { name: string };
};

export default function CareerPage() {
  const router = useRouter();
  const { profile, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dreamCompany, setDreamCompany] = useState<Company | null>(null);
  const [progress, setProgress] = useState<PlacementProgress[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [readinessScore, setReadinessScore] = useState(0);
  const [allCompanies, setAllCompanies] = useState<Company[]>([]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    try {
      // Get all companies
      const { data: companies } = await supabase
        .from('companies')
        .select('*')
        .order('name');

      if (companies) setAllCompanies(companies);

      // Get user's dream company
      const { data: dreamCompanyData } = await supabase
        .from('user_dream_companies')
        .select('company_id, companies(*)')
        .eq('user_id', user.id)
        .order('priority')
        .limit(1)
        .single();

      if (dreamCompanyData?.companies) {
        const company = dreamCompanyData.companies as unknown as Company;
        setDreamCompany(company);

        // Get placement progress for this company
        const { data: progressData } = await supabase
          .from('placement_progress')
          .select('*')
          .eq('user_id', user.id)
          .eq('company_id', company.id);

        if (progressData) {
          const progressList = progressData as PlacementProgress[];
          setProgress(progressList);
          const avgCompletion = progressList.length > 0
            ? progressList.reduce((sum, p) => sum + p.completion_percentage, 0) / progressList.length
            : 0;
          setReadinessScore(Math.round(avgCompletion));
        }
      }

      // Get applications
      const { data: applicationsData } = await supabase
        .from('placement_applications')
        .select('*, companies(name)')
        .eq('user_id', user.id)
        .order('applied_date', { ascending: false });

      if (applicationsData) setApplications(applicationsData);
    } catch (err) {
      console.error('Error fetching career data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProgress = async (progressId: string, newStatus: string) => {
    const statusValues: Record<string, number> = {
      not_started: 0,
      learning: 50,
      ready: 100,
    };

    const { error } = await supabase
      .from('placement_progress')
      .update({
        status: newStatus,
        completion_percentage: statusValues[newStatus] || 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', progressId);

    if (!error) {
      setProgress((prev) =>
        prev.map((p) =>
          p.id === progressId
            ? { ...p, status: newStatus, completion_percentage: statusValues[newStatus] || 0 }
            : p
        )
      );
      const avgCompletion = progress.reduce((sum, p) =>
        p.id === progressId ? sum + (statusValues[newStatus] || 0) : sum + p.completion_percentage, 0
      ) / progress.length;
      setReadinessScore(Math.round(avgCompletion));
      toast.success('Progress updated!');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ready':
        return 'text-chart-2 bg-chart-2/10';
      case 'learning':
        return 'text-amber-500 bg-amber-500/10';
      default:
        return 'text-muted-foreground bg-muted/50';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'ready':
        return 'Ready';
      case 'learning':
        return 'Learning';
      default:
        return 'Not Started';
    }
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
          <h1 className="text-2xl font-bold">Placement Hub</h1>
          <p className="text-muted-foreground">Your career preparation dashboard</p>
        </div>
      </header>

      <main className="relative px-4 space-y-4 max-w-lg mx-auto">
        {/* Readiness Score */}
        <div className="glass rounded-2xl p-6 soft-shadow animate-slide-up">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm mb-4">
              <Target className="w-4 h-4" />
              Placement Readiness
            </div>
            <div className="text-5xl font-bold gradient-text mb-2">{readinessScore}%</div>
            <Progress value={readinessScore} className="h-2 mb-2" />
            <p className="text-xs text-muted-foreground">
              {readinessScore < 30 ? 'Just getting started! Keep learning.' :
               readinessScore < 60 ? 'Making good progress! Stay consistent.' :
               readinessScore < 90 ? 'Almost there! You\'re doing great!' :
               'Excellent! You\'re placement ready!'}
            </p>
          </div>
        </div>

        {/* Dream Company Card */}
        {dreamCompany ? (
          <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up animation-delay-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="font-bold">{dreamCompany.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {dreamCompany.average_package} | {dreamCompany.difficulty}
                  </p>
                </div>
              </div>
              <div className="px-2 py-1 rounded-full bg-amber-500/10 text-amber-500 text-xs font-medium">
                Dream
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Zap className="w-4 h-4" />
                <span>Focus Areas:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {dreamCompany.focus_areas.map((area) => (
                  <span
                    key={area}
                    className="px-2 py-1 rounded-lg bg-primary/10 text-primary text-xs"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up animation-delay-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                <Building2 className="w-6 h-6 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium">No dream company set</p>
                <p className="text-xs text-muted-foreground">Select one to track progress</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/onboarding')}
            >
              Select
            </Button>
          </div>
        )}

        {/* Skills Progress */}
        {progress.length > 0 && (
          <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up animation-delay-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold flex items-center gap-2">
                <Award className="w-5 h-5 text-chart-2" />
                Skills Required
              </h2>
              <span className="text-sm text-muted-foreground">
                {progress.filter((p) => p.status === 'ready').length}/{progress.length} ready
              </span>
            </div>

            <div className="space-y-3">
              {progress.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${getStatusColor(p.status)}`}>
                      {p.status === 'ready' ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : p.status === 'learning' ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{p.skill}</p>
                      <p className="text-xs text-muted-foreground">{p.completion_percentage}% complete</p>
                    </div>
                  </div>
                  <select
                    value={p.status}
                    onChange={(e) => handleUpdateProgress(p.id, e.target.value)}
                    className={`px-2 py-1 rounded-lg text-xs font-medium border-0 ${getStatusColor(p.status)}`}
                  >
                    <option value="not_started">Not Started</option>
                    <option value="learning">Learning</option>
                    <option value="ready">Ready</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Interview Stages */}
        {dreamCompany && (
          <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up animation-delay-300">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                Interview Stages
              </h2>
            </div>

            <div className="relative">
              {dreamCompany.interview_stages.map((stage, index) => (
                <div key={index} className="flex items-start gap-3 mb-4 last:mb-0">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                      {index + 1}
                    </div>
                    {index < dreamCompany.interview_stages.length - 1 && (
                      <div className="w-0.5 h-8 bg-border" />
                    )}
                  </div>
                  <div className="flex-1 pt-0.5">
                    <p className="font-medium text-sm">{stage}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Applications Tracker */}
        <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up animation-delay-400">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Applications
            </h2>
            <Button variant="outline" size="sm" className="h-8">
              <Plus className="w-4 h-4 mr-1" />
              Add
            </Button>
          </div>

          {applications.length > 0 ? (
            <div className="space-y-2">
              {applications.slice(0, 3).map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Building2 className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{app.companies?.name || 'Company'}</p>
                      <p className="text-xs text-muted-foreground">{app.role || 'Role'}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    app.status === 'applied' ? 'bg-blue-500/10 text-blue-500' :
                    app.status === 'interview' ? 'bg-amber-500/10 text-amber-500' :
                    app.status === 'offered' ? 'bg-chart-2/10 text-chart-2' :
                    'bg-muted text-muted-foreground'
                  }`}>
                    {app.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No applications yet</p>
              <p className="text-xs">Track your job applications here</p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3 animate-slide-up animation-delay-500">
          <button
            onClick={() => router.push('/balance')}
            className="glass rounded-xl p-4 text-center card-hover"
          >
            <Calendar className="w-6 h-6 mx-auto mb-2 text-primary" />
            <p className="font-medium text-sm">Balance Planner</p>
            <p className="text-xs text-muted-foreground">Manage your time</p>
          </button>

          <button
            onClick={() => router.push('/alarm')}
            className="glass rounded-xl p-4 text-center card-hover"
          >
            <Clock className="w-6 h-6 mx-auto mb-2 text-chart-2" />
            <p className="font-medium text-sm">Study Alarm</p>
            <p className="text-xs text-muted-foreground">Wake & revise</p>
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
