import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const isMock = !supabaseUrl || supabaseUrl.includes('dummy-project');

class MockBuilder {
  tableName: string;
  operations: any[] = [];
  dataToInsertOrUpdate: any = null;
  action: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(fields = '*') {
    this.action = 'select';
    return this;
  }

  insert(data: any) {
    this.action = 'insert';
    this.dataToInsertOrUpdate = data;
    return this;
  }

  update(data: any) {
    this.action = 'update';
    this.dataToInsertOrUpdate = data;
    return this;
  }

  upsert(data: any, options?: any) {
    this.action = 'upsert';
    this.dataToInsertOrUpdate = data;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  eq(col: string, val: any) {
    this.operations.push({ type: 'eq', col, val });
    return this;
  }

  neq(col: string, val: any) {
    this.operations.push({ type: 'neq', col, val });
    return this;
  }

  gt(col: string, val: any) {
    this.operations.push({ type: 'gt', col, val });
    return this;
  }

  lt(col: string, val: any) {
    this.operations.push({ type: 'lt', col, val });
    return this;
  }

  gte(col: string, val: any) {
    this.operations.push({ type: 'gte', col, val });
    return this;
  }

  lte(col: string, val: any) {
    this.operations.push({ type: 'lte', col, val });
    return this;
  }

  order(col: string, options?: any) {
    this.operations.push({ type: 'order', col, options });
    return this;
  }

  limit(count: number) {
    this.operations.push({ type: 'limit', count });
    return this;
  }

  async then(onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) {
    try {
      const result = await this.execute();
      if (onfulfilled) return onfulfilled(result);
      return result;
    } catch (err) {
      if (onrejected) return onrejected(err);
      throw err;
    }
  }

  async execute() {
    if (typeof window === 'undefined') {
      return { data: this.action === 'select' ? [] : null, error: null };
    }

    const localKey = `mock_sb_${this.tableName}`;
    let items = JSON.parse(localStorage.getItem(localKey) || '[]');

    // Seed companies if empty
    if (this.tableName === 'companies' && items.length === 0) {
      items = [
        { id: '1', name: 'Google', focus_areas: ['DSA', 'System Design', 'Behavioral'] },
        { id: '2', name: 'Microsoft', focus_areas: ['DSA', 'OOP', 'System Design'] },
        { id: '3', name: 'Amazon', focus_areas: ['DSA', 'System Design', 'Leadership Principles'] },
        { id: '4', name: 'TCS', focus_areas: ['Aptitude', 'Coding Basics', 'Communication'] },
        { id: '5', name: 'Infosys', focus_areas: ['Aptitude', 'Basics', 'Communication'] },
        { id: '6', name: 'Barclays', focus_areas: ['DSA', 'OOP', 'Finance Basics'] },
        { id: '7', name: 'Accenture', focus_areas: ['Aptitude', 'Communication', 'Case Study'] },
        { id: '8', name: 'Wipro', focus_areas: ['Aptitude', 'Coding Basics', 'Communication'] }
      ];
      localStorage.setItem(localKey, JSON.stringify(items));
    }

    if (this.action === 'select') {
      let filtered = [...items];
      for (const op of this.operations) {
        if (op.type === 'eq') {
          filtered = filtered.filter(item => item[op.col] === op.val);
        } else if (op.type === 'neq') {
          filtered = filtered.filter(item => item[op.col] !== op.val);
        } else if (op.type === 'gt') {
          filtered = filtered.filter(item => item[op.col] > op.val);
        } else if (op.type === 'lt') {
          filtered = filtered.filter(item => item[op.col] < op.val);
        } else if (op.type === 'gte') {
          filtered = filtered.filter(item => item[op.col] >= op.val);
        } else if (op.type === 'lte') {
          filtered = filtered.filter(item => item[op.col] <= op.val);
        } else if (op.type === 'order') {
          const ascending = op.options?.ascending !== false;
          filtered.sort((a, b) => {
            if (a[op.col] < b[op.col]) return ascending ? -1 : 1;
            if (a[op.col] > b[op.col]) return ascending ? 1 : -1;
            return 0;
          });
        } else if (op.type === 'limit') {
          filtered = filtered.slice(0, op.count);
        }
      }
      return { data: filtered, error: null };
    }

    if (this.action === 'insert') {
      const newItems = Array.isArray(this.dataToInsertOrUpdate) 
        ? this.dataToInsertOrUpdate 
        : [this.dataToInsertOrUpdate];
      
      const processedItems = newItems.map(item => ({
        id: item.id || Math.random().toString(36).substring(2, 11),
        created_at: new Date().toISOString(),
        ...item
      }));

      items = [...items, ...processedItems];
      localStorage.setItem(localKey, JSON.stringify(items));
      return { data: Array.isArray(this.dataToInsertOrUpdate) ? processedItems : processedItems[0], error: null };
    }

    if (this.action === 'update') {
      items = items.map((item: any) => {
        let matches = true;
        for (const op of this.operations) {
          if (op.type === 'eq' && item[op.col] !== op.val) matches = false;
        }
        if (matches) {
          return { ...item, ...this.dataToInsertOrUpdate, updated_at: new Date().toISOString() };
        }
        return item;
      });

      localStorage.setItem(localKey, JSON.stringify(items));
      return { data: this.dataToInsertOrUpdate, error: null };
    }

    if (this.action === 'upsert') {
      const newItems = Array.isArray(this.dataToInsertOrUpdate) 
        ? this.dataToInsertOrUpdate 
        : [this.dataToInsertOrUpdate];

      for (const newItem of newItems) {
        const matchIndex = items.findIndex((item: any) => {
          if (newItem.id && item.id === newItem.id) return true;
          if (newItem.user_id && item.user_id === newItem.user_id) {
            if (newItem.company_id && item.company_id === newItem.company_id) return true;
            if (!newItem.company_id && !item.company_id) return true;
          }
          return false;
        });

        const processedItem = {
          id: newItem.id || Math.random().toString(36).substring(2, 11),
          created_at: newItem.created_at || new Date().toISOString(),
          ...newItem,
          updated_at: new Date().toISOString()
        };

        if (matchIndex !== -1) {
          items[matchIndex] = { ...items[matchIndex], ...processedItem };
        } else {
          items.push(processedItem);
        }
      }

      localStorage.setItem(localKey, JSON.stringify(items));
      return { data: Array.isArray(this.dataToInsertOrUpdate) ? newItems : newItems[0], error: null };
    }

    if (this.action === 'delete') {
      items = items.filter((item: any) => {
        let matches = true;
        for (const op of this.operations) {
          if (op.type === 'eq' && item[op.col] !== op.val) matches = false;
        }
        return !matches;
      });
      localStorage.setItem(localKey, JSON.stringify(items));
      return { data: null, error: null };
    }

    return { data: null, error: null };
  }

  single() {
    const originalThen = this.then.bind(this);
    this.then = async (onfulfilled, onrejected) => {
      const res = await originalThen();
      if (res.data && Array.isArray(res.data)) {
        res.data = res.data[0] || null;
      }
      if (onfulfilled) return onfulfilled(res);
      return res;
    };
    return this;
  }

  maybeSingle() {
    return this.single();
  }
}

const listeners: any[] = [];

const mockAuth = {
  signUp: async ({ email, password, options }: any) => {
    if (typeof window === 'undefined') return { data: { user: null }, error: null };
    const users = JSON.parse(localStorage.getItem('mock_auth_users') || '[]');
    if (users.some((u: any) => u.email === email)) {
      return { data: null, error: { message: 'User already exists' } };
    }
    const user = {
      id: Math.random().toString(36).substring(2, 15),
      email,
      user_metadata: options?.data || {},
      created_at: new Date().toISOString()
    };
    users.push({ ...user, password });
    localStorage.setItem('mock_auth_users', JSON.stringify(users));

    const session = {
      access_token: 'mock_token',
      token_type: 'bearer',
      expires_in: 3600,
      refresh_token: 'mock_refresh',
      user
    };
    localStorage.setItem('mock_session', JSON.stringify(session));

    // notify listeners
    listeners.forEach(cb => cb('SIGNED_IN', session));

    return { data: { user, session }, error: null };
  },

  signInWithPassword: async ({ email, password }: any) => {
    if (typeof window === 'undefined') return { data: { user: null }, error: null };
    const users = JSON.parse(localStorage.getItem('mock_auth_users') || '[]');
    const user = users.find((u: any) => u.email === email && u.password === password);
    if (!user) {
      return { data: null, error: { message: 'Invalid login credentials' } };
    }
    const cleanUser = { ...user };
    delete cleanUser.password;

    const session = {
      access_token: 'mock_token',
      token_type: 'bearer',
      expires_in: 3600,
      refresh_token: 'mock_refresh',
      user: cleanUser
    };
    localStorage.setItem('mock_session', JSON.stringify(session));

    // notify listeners
    listeners.forEach(cb => cb('SIGNED_IN', session));

    return { data: { user: cleanUser, session }, error: null };
  },

  signInWithOAuth: async ({ provider, options }: any) => {
    if (typeof window === 'undefined') return { data: null, error: null };
    const user = {
      id: 'mock_oauth_user',
      email: 'google_user@example.com',
      user_metadata: { name: 'Google User' },
      created_at: new Date().toISOString()
    };
    const session = {
      access_token: 'mock_token',
      token_type: 'bearer',
      expires_in: 3600,
      refresh_token: 'mock_refresh',
      user
    };
    localStorage.setItem('mock_session', JSON.stringify(session));
    listeners.forEach(cb => cb('SIGNED_IN', session));
    return { data: { user, session }, error: null };
  },

  signOut: async () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('mock_session');
    listeners.forEach(cb => cb('SIGNED_OUT', null));
  },

  resetPasswordForEmail: async (email: string, options?: any) => {
    return { data: {}, error: null };
  },

  onAuthStateChange: (callback: any) => {
    listeners.push(callback);
    if (typeof window !== 'undefined') {
      const sessionStr = localStorage.getItem('mock_session');
      const session = sessionStr ? JSON.parse(sessionStr) : null;
      const event = session ? 'SIGNED_IN' : 'SIGNED_OUT';
      setTimeout(() => callback(event, session), 0);
    }
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            const index = listeners.indexOf(callback);
            if (index !== -1) listeners.splice(index, 1);
          }
        }
      }
    };
  },

  getSession: async () => {
    if (typeof window === 'undefined') return { data: { session: null }, error: null };
    const sessionStr = localStorage.getItem('mock_session');
    const session = sessionStr ? JSON.parse(sessionStr) : null;
    return { data: { session }, error: null };
  }
};

const mockSupabase = {
  from: (tableName: string) => new MockBuilder(tableName),
  auth: mockAuth
};

export const supabase = isMock ? (mockSupabase as any) : createClient(supabaseUrl, supabaseAnonKey);

export type User = {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
  goal?: string;
  dream_goal?: string;
  target_exam_date?: string;
  daily_study_target: number;
  weekly_goal: number;
  xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  total_study_hours: number;
  created_at: string;
  updated_at: string;
};

export type StudySession = {
  id: string;
  user_id: string;
  subject: string;
  topic: string;
  duration: number;
  started_at: string;
  ended_at?: string;
  xp_earned: number;
  notes?: string;
  created_at: string;
};

export type Task = {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  priority: 'high' | 'medium' | 'low';
  due_date?: string;
  goal_type?: string;
  subject?: string;
  completed: boolean;
  completed_at?: string;
  created_at: string;
};

export type Roadmap = {
  id: string;
  user_id: string;
  goal_type: string;
  subject: string;
  topic: string;
  subtopics?: string[];
  progress: number;
  is_completed: boolean;
  order_index: number;
  created_at: string;
};

export type YouTubeRecommendation = {
  id: string;
  video_id: string;
  title: string;
  channel_name: string;
  thumbnail_url?: string;
  duration?: string;
  views: number;
  relevance_score: number;
  watch_status: 'not_watched' | 'watch_later' | 'watching' | 'completed';
};

export type JournalEntry = {
  id: string;
  user_id: string;
  date: string;
  what_completed?: string;
  what_distracted?: string;
  tomorrow_target?: string;
  mood?: string;
  xp_earned: number;
  created_at: string;
};

export type Progress = {
  id: string;
  user_id: string;
  date: string;
  study_minutes: number;
  tasks_completed: number;
  xp_earned: number;
  focus_score: number;
  created_at: string;
};

export type Badge = {
  id: string;
  badge_type: string;
  badge_name: string;
  earned_at: string;
};
