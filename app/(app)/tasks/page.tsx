'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import BottomNav from '@/components/bottom-nav';
import {
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  Calendar,
  Flag,
  Target,
  ListTodo,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type Task = {
  id: string;
  title: string;
  description?: string;
  priority: 'high' | 'medium' | 'low';
  due_date?: string;
  subject?: string;
  completed: boolean;
  created_at: string;
};

const priorityColors = {
  high: 'bg-destructive/20 text-destructive',
  medium: 'bg-chart-4/20 text-chart-4',
  low: 'bg-muted text-muted-foreground',
};

export default function TasksPage() {
  const { profile } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [swipeState, setSwipeState] = useState<{ [key: string]: number }>({});
  const touchStartX = useRef<{ [key: string]: number }>({});
  const containerWidth = useRef(0);

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium' as 'high' | 'medium' | 'low',
    due_date: '',
    subject: '',
  });

  useEffect(() => {
    fetchTasks();
  }, [profile]);

  const fetchTasks = async () => {
    if (!profile) return;

    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', profile.id)
        .order('completed')
        .order('due_date')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTasks(data || []);
    } catch (err) {
      console.error('Error fetching tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTask = async () => {
    if (!profile || !newTask.title.trim()) {
      toast.error('Please enter a task title');
      return;
    }

    try {
      const { error } = await supabase.from('tasks').insert({
        user_id: profile.id,
        title: newTask.title,
        description: newTask.description || null,
        priority: newTask.priority,
        due_date: newTask.due_date || null,
        subject: newTask.subject || null,
        completed: false,
      });

      if (error) throw error;

      toast.success('Task added!');
      setNewTask({
        title: '',
        description: '',
        priority: 'medium',
        due_date: '',
        subject: '',
      });
      setDialogOpen(false);
      fetchTasks();
    } catch (err) {
      console.error('Error adding task:', err);
      toast.error('Failed to add task');
    }
  };

  const handleToggleComplete = async (task: Task) => {
    if (!profile) return;

    try {
      const today = new Date().toISOString().split('T')[0];

      if (!task.completed) {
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
              tasks_completed: existingProgress.tasks_completed + 1,
              xp_earned: existingProgress.xp_earned + 10,
            })
            .eq('id', existingProgress.id);
        } else {
          await supabase.from('progress').insert({
            user_id: profile.id,
            date: today,
            study_minutes: 0,
            tasks_completed: 1,
            xp_earned: 10,
            focus_score: 0,
          });
        }

        await supabase
          .from('users')
          .update({ xp: profile.xp + 10 })
          .eq('id', profile.id);
      }

      const { error } = await supabase
        .from('tasks')
        .update({
          completed: !task.completed,
          completed_at: !task.completed ? new Date().toISOString() : null,
        })
        .eq('id', task.id);

      if (error) throw error;

      toast.success(!task.completed ? 'Task completed! +10 XP' : 'Task reopened');
      fetchTasks();
    } catch (err) {
      console.error('Error updating task:', err);
      toast.error('Failed to update task');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', taskId);

      if (error) throw error;

      toast.success('Task deleted');
      fetchTasks();
    } catch (err) {
      console.error('Error deleting task:', err);
      toast.error('Failed to delete task');
    }
  };

  const handleTouchStart = (taskId: string, e: React.TouchEvent) => {
    touchStartX.current[taskId] = e.touches[0].clientX;
  };

  const handleTouchMove = (taskId: string, e: React.TouchEvent) => {
    const startX = touchStartX.current[taskId];
    if (startX === undefined) return;

    const currentX = e.touches[0].clientX;
    const diff = currentX - startX;

    const maxSwipe = 80;
    const clampedDiff = Math.max(-maxSwipe, Math.min(maxSwipe, diff));

    setSwipeState((prev) => ({
      ...prev,
      [taskId]: clampedDiff,
    }));
  };

  const handleTouchEnd = (taskId: string, task: Task) => {
    const swipeOffset = swipeState[taskId] || 0;

    if (Math.abs(swipeOffset) > 60) {
      if (swipeOffset > 0) {
        handleToggleComplete(task);
      } else {
        handleDeleteTask(taskId);
      }
    }

    setSwipeState((prev) => ({
      ...prev,
      [taskId]: 0,
    }));
    delete touchStartX.current[taskId];
  };

  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);
  const todayStr = new Date().toISOString().split('T')[0];
  const todaysTasks = pendingTasks.filter((t) => t.due_date === todayStr);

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

      <header className="relative px-4 pt-6 pb-4 safe-top flex justify-between items-start">
        <div className="max-w-lg mx-auto w-full">
          <h1 className="text-2xl font-bold">Tasks</h1>
          <p className="text-muted-foreground">
            {pendingTasks.length} pending, {completedTasks.length} completed
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              size="icon"
              className="w-10 h-10 rounded-full bg-gradient-to-r from-primary to-chart-2 hover:opacity-90"
            >
              <Plus className="w-5 h-5" />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Add New Task</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Task Title</Label>
                <Input
                  placeholder="e.g., Complete DBMS assignment"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="bg-background/50"
                />
              </div>

              <div className="space-y-2">
                <Label>Description (optional)</Label>
                <Input
                  placeholder="Additional notes..."
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="bg-background/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select
                    value={newTask.priority}
                    onValueChange={(v: 'high' | 'medium' | 'low') =>
                      setNewTask({ ...newTask, priority: v })
                    }
                  >
                    <SelectTrigger className="bg-background/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    value={newTask.due_date}
                    onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                    className="bg-background/50"
                    min={todayStr}
                  />
                </div>
              </div>

              <Button
                onClick={handleAddTask}
                className="w-full bg-gradient-to-r from-primary to-chart-2 hover:opacity-90"
              >
                Add Task
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      <main className="relative px-4 space-y-4 max-w-lg mx-auto">
        {todaysTasks.length > 0 && (
          <div className="animate-slide-up">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-primary" />
              <h2 className="font-semibold">Today's Tasks</h2>
              <span className="px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary">
                {todaysTasks.length}
              </span>
            </div>
            <div className="space-y-2">
              {todaysTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  swipeOffset={swipeState[task.id] || 0}
                  onTouchStart={(e) => handleTouchStart(task.id, e)}
                  onTouchMove={(e) => handleTouchMove(task.id, e)}
                  onTouchEnd={() => handleTouchEnd(task.id, task)}
                  onToggle={() => handleToggleComplete(task)}
                  onDelete={() => handleDeleteTask(task.id)}
                />
              ))}
            </div>
          </div>
        )}

        <div className="animate-slide-up animation-delay-200">
          <div className="flex items-center gap-2 mb-3">
            <ListTodo className="w-4 h-4 text-chart-2" />
            <h2 className="font-semibold">All Pending</h2>
          </div>
          {pendingTasks.length === 0 ? (
            <div className="glass rounded-xl p-6 text-center">
              <Circle className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
              <p className="text-muted-foreground">No pending tasks</p>
              <p className="text-sm text-muted-foreground/70">Add a task to get started</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pendingTasks
                .filter((t) => t.due_date !== todayStr)
                .map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    swipeOffset={swipeState[task.id] || 0}
                    onTouchStart={(e) => handleTouchStart(task.id, e)}
                    onTouchMove={(e) => handleTouchMove(task.id, e)}
                    onTouchEnd={() => handleTouchEnd(task.id, task)}
                    onToggle={() => handleToggleComplete(task)}
                    onDelete={() => handleDeleteTask(task.id)}
                  />
                ))}
            </div>
          )}
        </div>

        {completedTasks.length > 0 && (
          <div className="animate-slide-up animation-delay-400">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-chart-2" />
              <h2 className="font-semibold">Completed</h2>
            </div>
            <div className="space-y-2">
              {completedTasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="glass rounded-xl p-4 opacity-60 bg-muted/30"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-chart-2 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium line-through text-muted-foreground truncate">
                        {task.title}
                      </p>
                      {task.due_date && (
                        <p className="text-xs text-muted-foreground">
                          Completed
                        </p>
                      )}
                    </div>
                  </div>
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

function TaskItem({
  task,
  swipeOffset,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onToggle,
  onDelete,
}: {
  task: Task;
  swipeOffset: number;
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl">
      <div
        className="absolute inset-y-0 left-0 flex items-center justify-start pl-4 bg-gradient-to-r from-chart-2/30 to-chart-2/10"
        style={{ width: Math.max(0, swipeOffset) }}
      >
        <CheckCircle2 className="w-5 h-5 text-chart-2" />
      </div>
      <div
        className="absolute inset-y-0 right-0 flex items-center justify-end pr-4 bg-gradient-to-l from-destructive/30 to-destructive/10"
        style={{ width: Math.max(0, -swipeOffset) }}
      >
        <Trash2 className="w-5 h-5 text-destructive" />
      </div>

      <div
        className="glass p-4 transition-transform will-change-transform"
        style={{ transform: `translateX(${swipeOffset}px)` }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div className="flex items-center gap-3">
          <button onClick={onToggle} className="flex-shrink-0">
            <Circle className="w-5 h-5 text-muted-foreground hover:text-primary transition-colors" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{task.title}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className={`px-2 py-0.5 text-xs rounded-full ${priorityColors[task.priority]}`}>
                <Flag className="w-3 h-3 inline mr-0.5" />
                {task.priority}
              </span>
              {task.due_date && (
                <span className="text-xs text-muted-foreground flex items-center">
                  <Calendar className="w-3 h-3 mr-1" />
                  {new Date(task.due_date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              )}
              {task.subject && (
                <span className="text-xs text-muted-foreground">{task.subject}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
