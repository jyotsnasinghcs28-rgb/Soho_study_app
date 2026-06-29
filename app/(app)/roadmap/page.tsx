'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import BottomNav from '@/components/bottom-nav';
import {
  Map,
  BookOpen,
  CheckCircle,
  Circle,
  ChevronDown,
  Play,
} from 'lucide-react';
import { toast } from 'sonner';

type RoadmapItem = {
  id: string;
  goal_type: string;
  subject: string;
  topic: string;
  subtopics?: string[];
  progress: number;
  is_completed: boolean;
  order_index: number;
};

const roadmapTemplates: Record<string, { subject: string; topic: string; subtopics: string[] }[]> = {
  Placements: [
    { subject: 'Data Structures & Algorithms', topic: 'Arrays & Strings', subtopics: ['Two Pointers', 'Sliding Window', 'Prefix Sum', 'Array Manipulation'] },
    { subject: 'Data Structures & Algorithms', topic: 'Linked Lists', subtopics: ['Singly Linked List', 'Doubly Linked List', 'Circular List', 'Problems'] },
    { subject: 'Data Structures & Algorithms', topic: 'Stacks & Queues', subtopics: ['Stack Implementation', 'Queue Implementation', 'Monotonic Stack', 'Deque'] },
    { subject: 'Data Structures & Algorithms', topic: 'Trees & Graphs', subtopics: ['Binary Trees', 'BST', 'Tree Traversals', 'Graph Representations', 'BFS/DFS'] },
    { subject: 'DBMS', topic: 'SQL Basics', subtopics: ['DDL/DML/DCL', 'Joins', 'Subqueries', 'Functions'] },
    { subject: 'DBMS', topic: 'Normalization', subtopics: ['1NF', '2NF', '3NF', 'BCNF', 'Functional Dependencies'] },
    { subject: 'DBMS', topic: 'Transactions & Concurrency', subtopics: ['ACID Properties', 'Serializability', 'Locking', 'Deadlock'] },
    { subject: 'Operating Systems', topic: 'Process Management', subtopics: ['Process States', 'Scheduling Algorithms', 'Context Switching', 'Threads'] },
    { subject: 'Operating Systems', topic: 'Memory Management', subtopics: ['Paging', 'Segmentation', 'Virtual Memory', 'Page Replacement'] },
    { subject: 'Computer Networks', topic: 'OSI Model', subtopics: ['Physical Layer', 'Data Link', 'Network', 'Transport', 'Application'] },
    { subject: 'OOP', topic: 'Object-Oriented Concepts', subtopics: ['Encapsulation', 'Inheritance', 'Polymorphism', 'Abstraction'] },
  ],
  NEET: [
    { subject: 'Physics', topic: 'Mechanics', subtopics: ['Laws of Motion', 'Work Energy Power', 'Rotational Motion', 'Gravitation'] },
    { subject: 'Physics', topic: 'Thermodynamics', subtopics: ['Heat Transfer', 'Thermodynamic Laws', 'Kinetic Theory'] },
    { subject: 'Physics', topic: 'Electromagnetism', subtopics: ['Electrostatics', 'Current Electricity', 'Magnetic Effects', 'EMI'] },
    { subject: 'Physics', topic: 'Optics & Modern Physics', subtopics: ['Ray Optics', 'Wave Optics', 'Dual Nature', 'Atoms & Nuclei'] },
    { subject: 'Chemistry', topic: 'Physical Chemistry', subtopics: ['Mole Concept', 'Atomic Structure', 'States of Matter', 'Thermodynamics'] },
    { subject: 'Chemistry', topic: 'Organic Chemistry', subtopics: ['Hydrocarbons', 'Halides', 'Alcohols', 'Aldehydes & Ketones'] },
    { subject: 'Chemistry', topic: 'Inorganic Chemistry', subtopics: ['Periodic Table', 's-Block', 'p-Block', 'd-Block', 'Coordination'] },
    { subject: 'Biology', topic: 'Diversity in Living World', subtopics: ['Classification', 'Plant Kingdom', 'Animal Kingdom'] },
    { subject: 'Biology', topic: 'Cell Biology', subtopics: ['Cell Structure', 'Cell Cycle', 'Biomolecules', 'Cell Division'] },
    { subject: 'Biology', topic: 'Human Physiology', subtopics: ['Digestion', 'Respiration', 'Circulation', 'Excretion', 'Nervous'] },
    { subject: 'Biology', topic: 'Genetics & Evolution', subtopics: ['Heredity', 'Molecular Basis', 'Evolution', 'Biotechnology'] },
  ],
  JEE: [
    { subject: 'Mathematics', topic: 'Calculus', subtopics: ['Limits', 'Continuity', 'Differentiability', 'Integration', 'Differential Equations'] },
    { subject: 'Mathematics', topic: 'Algebra', subtopics: ['Complex Numbers', 'Quadratic', 'Sequences', 'Binomial', 'Matrices'] },
    { subject: 'Mathematics', topic: 'Coordinate Geometry', subtopics: ['Straight Lines', 'Circles', 'Parabola', 'Ellipse', 'Hyperbola'] },
    { subject: 'Mathematics', topic: 'Trigonometry & Vectors', subtopics: ['Trig Functions', 'Trig Equations', 'Vector Algebra', '3D Geometry'] },
    { subject: 'Physics', topic: 'Mechanics', subtopics: ['Kinematics', 'Laws of Motion', 'Work Energy', 'Rotation', 'Gravitation'] },
    { subject: 'Physics', topic: 'Electromagnetism', subtopics: ['Electrostatics', 'Capacitors', 'Current', 'Magnetism', 'EMI'] },
    { subject: 'Physics', topic: 'Optics & Waves', subtopics: ['Wave Motion', 'Sound', 'Ray Optics', 'Wave Optics', 'Modern Physics'] },
    { subject: 'Chemistry', topic: 'Physical Chemistry', subtopics: ['Mole Concept', 'Atomic Structure', 'Chemical Bonding', 'Thermodynamics', 'Equilibrium'] },
    { subject: 'Chemistry', topic: 'Organic Chemistry', subtopics: ['GOC', 'Hydrocarbons', 'Halides', 'Oxygen Compounds', 'Nitrogen'] },
    { subject: 'Chemistry', topic: 'Inorganic Chemistry', subtopics: ['Periodic Table', 's-Block', 'p-Block', 'd-Block', 'Metallurgy'] },
  ],
  UPSC: [
    { subject: 'History', topic: 'Ancient India', subtopics: ['Pre-History', 'Indus Valley', 'Vedic Period', 'Mauryas', 'Guptas'] },
    { subject: 'History', topic: 'Medieval India', subtopics: ['Delhi Sultanate', 'Mughals', 'Bhakti Movement', 'Regional Kingdoms'] },
    { subject: 'History', topic: 'Modern India', subtopics: ['British Expansion', '1857 Revolt', 'National Movement', 'Independence'] },
    { subject: 'Geography', topic: 'Physical Geography', subtopics: ['Geomorphology', 'Climatology', 'Oceanography', 'Biogeography'] },
    { subject: 'Geography', topic: 'Indian Geography', subtopics: ['Physiography', 'Drainage', 'Climate', 'Agriculture', 'Industries'] },
    { subject: 'Polity', topic: 'Constitution', subtopics: ['Preamble', 'Fundamental Rights', 'DPSP', 'Fundamental Duties'] },
    { subject: 'Polity', topic: 'Governance', subtopics: ['Executive', 'Legislature', 'Judiciary', 'Local Government'] },
    { subject: 'Economy', topic: 'Indian Economy', subtopics: ['Planning', 'Agriculture', 'Industry', 'Services', 'Banking'] },
    { subject: 'Current Affairs', topic: 'National Issues', subtopics: ['Government Schemes', 'Policies', 'International Relations', 'Awards'] },
  ],
  GATE: [
    { subject: 'Engineering Mathematics', topic: 'Linear Algebra', subtopics: ['Matrix Algebra', 'Eigenvalues', 'Systems of Equations'] },
    { subject: 'Engineering Mathematics', topic: 'Calculus', subtopics: ['Limits', 'Partial Derivatives', 'Integrals', 'Vector Calculus'] },
    { subject: 'Engineering Mathematics', topic: 'Probability & Statistics', subtopics: ['Mean/Median/Mode', 'Distributions', 'Correlation'] },
    { subject: 'General Aptitude', topic: 'Numerical Ability', subtopics: ['Arithmetic', 'Percentages', 'Ratios', 'Time & Work'] },
    { subject: 'General Aptitude', topic: 'Verbal Ability', subtopics: ['Grammar', 'Vocabulary', 'Reading Comprehension', 'Logic'] },
    { subject: 'Digital Logic', topic: 'Number Systems & Logic Gates', subtopics: ['Binary/Hex/Decimal', 'Boolean Algebra', 'Combinational Circuits'] },
    { subject: 'Computer Organization', topic: 'Architecture', subtopics: ['ALU Design', 'Pipelining', 'Cache Memory', 'Addressing Modes'] },
    { subject: 'Data Structures', topic: 'Advanced Structures', subtopics: ['Trees', 'Graphs', 'Hashing', 'Heaps'] },
    { subject: 'Algorithms', topic: 'Design Techniques', subtopics: ['Divide & Conquer', 'Greedy', 'Dynamic Programming', 'Graph Algos'] },
  ],
  CAT: [
    { subject: 'Quantitative Aptitude', topic: 'Arithmetic', subtopics: ['Percentages', 'Profit Loss', 'Interest', 'Ratios', 'Time Speed Distance'] },
    { subject: 'Quantitative Aptitude', topic: 'Algebra', subtopics: ['Equations', 'Inequalities', 'Functions', 'Sequences'] },
    { subject: 'Quantitative Aptitude', topic: 'Geometry', subtopics: ['Lines Angles', 'Triangles', 'Circles', 'Coordinate', 'Mensuration'] },
    { subject: 'Quantitative Aptitude', topic: 'Numbers', subtopics: ['Divisibility', 'HCF LCM', 'Remainders', 'Prime Factorization'] },
    { subject: 'Verbal Ability', topic: 'Reading Comprehension', subtopics: ['Science Passages', 'Social Issues', 'Economics', 'Abstract Topics'] },
    { subject: 'Verbal Ability', topic: 'Grammar & Vocabulary', subtopics: ['Sentence Correction', 'Para Jumbles', 'Word Usage', 'Idioms'] },
    { subject: 'Logical Reasoning', topic: 'Analytical Reasoning', subtopics: ['Arrangements', 'Grouping', 'Comparisons', 'Blood Relations'] },
    { subject: 'Data Interpretation', topic: 'Data Handling', subtopics: ['Tables', 'Graphs', 'Caselets', 'Venn Diagrams'] },
  ],
};

export default function RoadmapPage() {
  const router = useRouter();
  const { profile } = useAuth();
  const [roadmap, setRoadmap] = useState<RoadmapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  useEffect(() => {
    if (!profile?.goal) {
      router.push('/onboarding');
      return;
    }
    fetchRoadmap();
  }, [profile, router]);

  const fetchRoadmap = async () => {
    if (!profile) return;

    try {
      const { data } = await supabase
        .from('roadmaps')
        .select('*')
        .eq('user_id', profile.id)
        .order('order_index');

      if (data && data.length > 0) {
        setRoadmap(data);
      } else {
        await generateRoadmap();
      }
    } catch (err) {
      console.error('Error fetching roadmap:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateRoadmap = async () => {
    if (!profile || !profile.goal) return;

    const template = roadmapTemplates[profile.goal] || roadmapTemplates.Placements;

    try {
      const roadmapItems = template.map((item, index) => ({
        user_id: profile.id,
        goal_type: profile.goal,
        subject: item.subject,
        topic: item.topic,
        subtopics: item.subtopics,
        progress: 0,
        is_completed: false,
        order_index: index,
      }));

      const { data, error } = await supabase
        .from('roadmaps')
        .insert(roadmapItems)
        .select();

      if (error) throw error;
      if (data) setRoadmap(data);
      toast.success('Roadmap generated!');
    } catch (err) {
      console.error('Error generating roadmap:', err);
      toast.error('Failed to generate roadmap');
    }
  };

  const handleToggleComplete = async (item: RoadmapItem) => {
    if (!profile) return;

    const newCompleted = !item.is_completed;
    const newProgress = newCompleted ? 100 : 0;

    try {
      const { error } = await supabase
        .from('roadmaps')
        .update({
          is_completed: newCompleted,
          progress: newProgress,
        })
        .eq('id', item.id);

      if (error) throw error;

      if (newCompleted) {
        const today = new Date().toISOString().split('T')[0];
        const { data: progress } = await supabase
          .from('progress')
          .select('*')
          .eq('user_id', profile.id)
          .eq('date', today)
          .single();

        if (progress) {
          await supabase
            .from('progress')
            .update({
              xp_earned: progress.xp_earned + 25,
            })
            .eq('id', progress.id);
        }

        await supabase
          .from('users')
          .update({ xp: profile.xp + 25 })
          .eq('id', profile.id);
      }

      setRoadmap((prev) =>
        prev.map((r) =>
          r.id === item.id
            ? { ...r, is_completed: newCompleted, progress: newProgress }
            : r
        )
      );

      toast.success(newCompleted ? 'Topic completed! +25 XP' : 'Topic marked incomplete');
    } catch (err) {
      console.error('Error updating roadmap:', err);
      toast.error('Failed to update');
    }
  };

  const subjects = Array.from(new Set(roadmap.map((r) => r.subject)));
  const totalTopics = roadmap.length;
  const completedTopics = roadmap.filter((r) => r.is_completed).length;
  const overallProgress = totalTopics > 0 ? (completedTopics / totalTopics) * 100 : 0;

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
            <Map className="w-6 h-6 text-primary" />
            Your Roadmap
          </h1>
          <p className="text-muted-foreground">{profile?.goal} preparation</p>
        </div>
      </header>

      <main className="relative px-4 space-y-4 max-w-lg mx-auto">
        <div className="glass rounded-2xl p-5 soft-shadow animate-slide-up">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm text-muted-foreground">Overall Progress</p>
              <p className="text-2xl font-bold">
                {completedTopics} / {totalTopics}
                <span className="text-sm font-normal text-muted-foreground ml-1">topics</span>
              </p>
            </div>
            <div className="w-16 h-16 rounded-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-chart-2/20">
              <span className="text-xl font-bold gradient-text">
                {Math.round(overallProgress)}%
              </span>
            </div>
          </div>
          <Progress value={overallProgress} className="h-2" />
        </div>

        <div className="space-y-3">
          {subjects.map((subject, index) => {
            const subjectItems = roadmap.filter((r) => r.subject === subject);
            const subjectCompleted = subjectItems.filter((r) => r.is_completed).length;
            const subjectProgress = (subjectCompleted / subjectItems.length) * 100;
            const isExpanded = expandedSubject === subject;

            return (
              <div
                key={subject}
                className={`glass rounded-xl overflow-hidden animate-slide-up`}
                style={{ animationDelay: `${(index + 1) * 100}ms` }}
              >
                <button
                  onClick={() => setExpandedSubject(isExpanded ? null : subject)}
                  className="w-full p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/20 to-chart-2/20 flex items-center justify-center">
                      <BookOpen className="w-5 h-5 text-primary" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold">{subject}</p>
                      <p className="text-xs text-muted-foreground">
                        {subjectCompleted} / {subjectItems.length} completed
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-muted-foreground transition-transform ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 space-y-2 animate-fade-in">
                    <Progress value={subjectProgress} className="h-1 mb-3" />
                    {subjectItems.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between p-3 rounded-lg transition-all ${
                          item.is_completed
                            ? 'bg-chart-2/10 border border-chart-2/20'
                            : 'bg-muted/50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleToggleComplete(item)}
                            className="flex-shrink-0"
                          >
                            {item.is_completed ? (
                              <CheckCircle className="w-5 h-5 text-chart-2" />
                            ) : (
                              <Circle className="w-5 h-5 text-muted-foreground" />
                            )}
                          </button>
                          <div>
                            <p
                              className={`text-sm font-medium ${
                                item.is_completed ? 'text-muted-foreground line-through' : ''
                              }`}
                            >
                              {item.topic}
                            </p>
                            {item.subtopics && item.subtopics.length > 0 && (
                              <p className="text-xs text-muted-foreground">
                                {item.subtopics.length} subtopics
                              </p>
                            )}
                          </div>
                        </div>
                        <Link href={`/resources?topic=${encodeURIComponent(item.topic)}&subject=${encodeURIComponent(item.subject)}`}>
                          <Button variant="ghost" size="sm" className="h-8 px-2">
                            <Play className="w-4 h-4" />
                          </Button>
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
