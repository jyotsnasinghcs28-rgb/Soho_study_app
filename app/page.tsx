'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BookOpen, GraduationCap, Target, TrendingUp, Sparkles, Clock, Award, ChevronRight } from 'lucide-react';

const features = [
  {
    icon: Target,
    title: 'Personalized Roadmaps',
    description: 'AI-powered study plans tailored to your exam goals',
  },
  {
    icon: Clock,
    title: 'Smart Study Tracker',
    description: 'Track your sessions with focus scores and analytics',
  },
  {
    icon: Award,
    title: 'Gamified Progress',
    description: 'Earn XP, level up, and maintain streaks',
  },
  {
    icon: Sparkles,
    title: 'Video Recommendations',
    description: 'Curated YouTube resources for every topic',
  },
];

const goals = [
  'NEET',
  'JEE',
  'UPSC',
  'GATE',
  'CAT',
  'Placements',
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/5 pointer-events-none" />

      <header className="relative px-4 py-4 sm:px-6 lg:px-8 safe-top">
        <nav className="flex justify-between items-center max-w-5xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-primary to-chart-2 bg-clip-text text-transparent">SoRa</span>
          </div>
          <div className="flex gap-2">
            <Link href="/auth/login">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link href="/auth/signup">
              <Button size="sm" className="bg-gradient-to-r from-primary to-chart-2 hover:opacity-90">
                Get started
              </Button>
            </Link>
          </div>
        </nav>
      </header>

      <main className="relative px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <GraduationCap className="w-4 h-4" />
              Premium Study Productivity
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              Make studying feel{' '}
              <span className="bg-gradient-to-r from-primary via-chart-2 to-chart-4 bg-clip-text text-transparent">
                premium
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Peaceful, motivating, and addictive. The study companion designed for serious aspirants.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/signup">
                <Button size="lg" className="h-12 px-8 bg-gradient-to-r from-primary to-chart-2 hover:opacity-90 text-base">
                  Start your journey
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
              <Link href="/auth/login">
                <Button size="lg" variant="outline" className="h-12 px-8 text-base">
                  I already have an account
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-16 animate-slide-up animation-delay-200">
            {goals.map((goal) => (
              <div
                key={goal}
                className="glass rounded-xl p-4 text-center card-hover"
              >
                <span className="text-sm font-medium text-foreground">{goal}</span>
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className={`glass rounded-2xl p-6 card-hover animate-slide-up animation-delay-${(index + 2) * 100}`}
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-chart-2/20 flex items-center justify-center mb-4">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>

          <div className="glass rounded-2xl p-8 sm:p-12 text-center animate-slide-up animation-delay-500">
            <TrendingUp className="w-12 h-12 text-primary mx-auto mb-4" />
            <h2 className="text-2xl sm:text-3xl font-bold mb-4">
              Track your progress beautifully
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto mb-6">
              Visualize your study patterns, identify weak areas, and stay consistent with smart analytics.
            </p>
            <Link href="/auth/signup">
              <Button className="bg-gradient-to-r from-primary to-chart-2 hover:opacity-90">
                Get started for free
              </Button>
            </Link>
          </div>
        </div>
      </main>

      <footer className="relative px-4 sm:px-6 lg:px-8 py-8 border-t border-border/50">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            <span className="text-sm text-muted-foreground">SoRa - Study Productivity</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Made with dedication for serious students
          </p>
        </div>
      </footer>
    </div>
  );
}
