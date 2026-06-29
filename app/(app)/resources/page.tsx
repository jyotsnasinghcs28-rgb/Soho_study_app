'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import BottomNav from '@/components/bottom-nav';
import {
  Video,
  FileText,
  Dumbbell,
  Bookmark,
  Play,
  Clock,
  Eye,
  ExternalLink,
  CheckCircle,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';

type VideoRecommendation = {
  id: string;
  video_id: string;
  title: string;
  channel_name: string;
  thumbnail_url?: string;
  duration?: string;
  views: number;
  relevance_score: number;
  watch_status: 'not_watched' | 'watch_later' | 'watching' | 'completed';
  topic: string;
  subject?: string;
};

function VideoThumbnail({ video }: { video: VideoRecommendation }) {
  const [thumbnailUrl, setThumbnailUrl] = useState(`https://img.youtube.com/vi/${video.video_id}/maxresdefault.jpg`);
  const [hasFailedOnce, setHasFailedOnce] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Update URL if video ID changes
  useEffect(() => {
    setThumbnailUrl(`https://img.youtube.com/vi/${video.video_id}/maxresdefault.jpg`);
    setHasFailedOnce(false);
    setIsError(false);
    setIsLoading(true);
  }, [video.video_id]);

  const handleThumbnailError = useCallback(() => {
    if (!hasFailedOnce) {
      // Fallback to high quality default (hqdefault is guaranteed to exist for all YouTube videos)
      setThumbnailUrl(`https://img.youtube.com/vi/${video.video_id}/hqdefault.jpg`);
      setHasFailedOnce(true);
    } else {
      // Both attempts failed
      setIsError(true);
      setIsLoading(false);
    }
  }, [hasFailedOnce, video.video_id]);

  const handleThumbnailLoad = useCallback(() => {
    setIsLoading(false);
  }, []);

  return (
    <div className="relative aspect-video bg-gradient-to-br from-muted to-muted/50">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      )}
      {!isError ? (
        <img
          src={thumbnailUrl}
          alt={video.title}
          className={`w-full h-full object-cover transition-opacity ${isLoading ? 'opacity-0' : 'opacity-100'}`}
          onError={handleThumbnailError}
          onLoad={handleThumbnailLoad}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-primary/10 to-chart-2/10">
          <Video className="w-12 h-12 text-primary/50 mb-2" />
          <span className="text-xs text-muted-foreground">Video unavailable</span>
        </div>
      )}
      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 hover:opacity-100 transition-opacity">
        <a
          href={`https://www.youtube.com/watch?v=${video.video_id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center hover:scale-110 transition-transform"
        >
          <Play className="w-6 h-6 text-primary ml-1" />
        </a>
      </div>
      {video.duration && (
        <span className="absolute bottom-2 right-2 px-2 py-1 text-xs rounded bg-black/80 text-white">
          {video.duration}
        </span>
      )}
      {video.watch_status === 'completed' && (
        <div className="absolute top-2 right-2">
          <CheckCircle className="w-5 h-5 text-chart-2 bg-white rounded-full" />
        </div>
      )}
    </div>
  );
}

const mockVideos: Record<string, VideoRecommendation[]> = {
  Normalization: [
    { id: '1', video_id: 'xo7tSntQ1pQ', title: 'Database Normalization - 1NF, 2NF, 3NF, BCNF Explained', channel_name: 'Gate Smashers', duration: '25:30', views: 1500000, relevance_score: 95, watch_status: 'not_watched', topic: 'Normalization', subject: 'DBMS' },
    { id: '2', video_id: 'GFQaXpQvLsE', title: 'Normalization in DBMS with Examples', channel_name: 'Studytonight', duration: '18:45', views: 890000, relevance_score: 90, watch_status: 'not_watched', topic: 'Normalization', subject: 'DBMS' },
    { id: '3', video_id: 'NLoHGAjEJvU', title: 'DBMS Normalization Problems - Step by Step Solution', channel_name: 'Knowledge Gate', duration: '32:10', views: 650000, relevance_score: 88, watch_status: 'not_watched', topic: 'Normalization', subject: 'DBMS' },
    { id: '4', video_id: 'wH2hr-IzAlY', title: 'BCNF vs 3NF - What is the Difference?', channel_name: 'Education 4u', duration: '12:20', views: 420000, relevance_score: 82, watch_status: 'not_watched', topic: 'Normalization', subject: 'DBMS' },
  ],
  'Arrays & Strings': [
    { id: '5', video_id: 'BPTLITfSy0s', title: 'Best Practices for Arrays and Strings in DSA', channel_name: 'Tech Dummies', duration: '28:15', views: 720000, relevance_score: 92, watch_status: 'not_watched', topic: 'Arrays & Strings', subject: 'DSA' },
    { id: '6', video_id: 'kgRy0rSRzKQ', title: 'Two Pointers Technique - Complete Guide', channel_name: 'Pepcoding', duration: '45:00', views: 1200000, relevance_score: 94, watch_status: 'not_watched', topic: 'Arrays & Strings', subject: 'DSA' },
    { id: '7', video_id: '4WmUqZ9JyZo', title: 'Sliding Window Algorithm Explained', channel_name: 'Striver', duration: '38:20', views: 980000, relevance_score: 90, watch_status: 'not_watched', topic: 'Arrays & Strings', subject: 'DSA' },
  ],
  'Linked Lists': [
    { id: '8', video_id: 'dFpNvNHPzM0', title: 'Linked List Complete Tutorial for Placements', channel_name: 'Love Babbar', duration: '52:30', views: 2100000, relevance_score: 96, watch_status: 'not_watched', topic: 'Linked Lists', subject: 'DSA' },
    { id: '9', video_id: 'rMvqyWvQFgs', title: 'Linked List Interview Questions - Must Know', channel_name: 'Striver', duration: '41:15', views: 1500000, relevance_score: 93, watch_status: 'not_watched', topic: 'Linked Lists', subject: 'DSA' },
  ],
  'Calculus': [
    { id: '10', video_id: 'H9kKA7dCwEI', title: 'Calculus 1 - Full Course for Beginners', channel_name: 'Neso Academy', duration: '2:45:00', views: 3500000, relevance_score: 95, watch_status: 'not_watched', topic: 'Calculus', subject: 'Mathematics' },
    { id: '11', video_id: '1F3bLQofMwA', title: 'Limits and Continuity - JEE Complete', channel_name: 'Vedantu JEE', duration: '1:15:00', views: 2800000, relevance_score: 92, watch_status: 'not_watched', topic: 'Calculus', subject: 'Mathematics' },
  ],
  'Mechanics': [
    { id: '12', video_id: 'wBfyP5vN-Xs', title: 'Newton Laws of Motion - NEET Complete', channel_name: 'Unacademy NEET', duration: '1:30:00', views: 4200000, relevance_score: 98, watch_status: 'not_watched', topic: 'Mechanics', subject: 'Physics' },
    { id: '13', video_id: 'PtkDW1MmH8g', title: 'Work Energy Power - JEE Advanced Level', channel_name: 'Physics Galaxy', duration: '58:30', views: 1900000, relevance_score: 91, watch_status: 'not_watched', topic: 'Mechanics', subject: 'Physics' },
  ],
};

const defaultVideos: VideoRecommendation[] = [
  { id: '100', video_id: 'kBszcseHc5g', title: 'How to Study Effectively for Exams', channel_name: 'Thomas Frank', duration: '18:32', views: 4200000, relevance_score: 85, watch_status: 'not_watched', topic: 'General' },
  { id: '101', video_id: 'zCdPcfwcyZ0', title: 'Pomodoro Technique - Study Smarter', channel_name: 'Ali Abdaal', duration: '12:45', views: 3800000, relevance_score: 80, watch_status: 'not_watched', topic: 'General' },
  { id: '102', video_id: 'Yt421u6v6gs', title: 'Active Recall and Spaced Repetition', channel_name: 'James Scholz', duration: '15:20', views: 2900000, relevance_score: 78, watch_status: 'not_watched', topic: 'General' },
];

const getMockVideosForTopic = (topic: string): VideoRecommendation[] => {
  if (mockVideos[topic]) {
    return mockVideos[topic];
  }
  return defaultVideos.map((v) => ({ ...v, topic }));
};

const mockNotes: Record<string, { title: string; type: string; pages: number }[]> = {
  Normalization: [
    { title: 'DBMS Normalization Cheatsheet', type: 'PDF', pages: 5 },
    { title: '1NF to BCNF Examples', type: 'Notes', pages: 8 },
    { title: 'Normalization Previous Year Questions', type: 'PDF', pages: 12 },
  ],
  default: [
    { title: 'Complete Study Notes', type: 'PDF', pages: 15 },
    { title: 'Formula Sheet', type: 'PDF', pages: 3 },
    { title: 'Quick Revision Notes', type: 'Notes', pages: 6 },
  ],
};

const mockPractice: Record<string, { title: string; questions: number; difficulty: string }[]> = {
  Normalization: [
    { title: 'BCNF Conversion Problems', questions: 15, difficulty: 'Hard' },
    { title: 'Find Highest Normal Form', questions: 20, difficulty: 'Medium' },
    { title: 'Functional Dependencies Quiz', questions: 10, difficulty: 'Easy' },
  ],
  default: [
    { title: 'Practice Set 1', questions: 25, difficulty: 'Medium' },
    { title: 'Previous Year Questions', questions: 30, difficulty: 'Hard' },
    { title: 'Concept Quiz', questions: 15, difficulty: 'Easy' },
  ],
};

export default function ResourcesPage() {
  const searchParams = useSearchParams();
  const { profile } = useAuth();
  const topic = searchParams.get('topic') || '';
  const subject = searchParams.get('subject') || '';

  const [videos, setVideos] = useState<VideoRecommendation[]>([]);
  const [savedVideos, setSavedVideos] = useState<string[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [practice, setPractice] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadResources();
  }, [topic, profile]);

  const loadResources = async () => {
    setLoading(true);

    let fetchedVideos: VideoRecommendation[] = [];
    let fetchedNotes: any[] = [];
    let fetchedPractice: any[] = [];

    // 1. Fetch Videos from DB
    try {
      const { data: dbVideos, error: dbError } = await supabase
        .from('global_youtube_videos')
        .select('*')
        .eq('topic', topic);

      if (!dbError && dbVideos && dbVideos.length > 0) {
        fetchedVideos = dbVideos.map((v: any) => ({
          id: v.id,
          video_id: v.video_id,
          title: v.title,
          channel_name: v.channel_name,
          duration: v.duration,
          views: v.views || 0,
          relevance_score: v.relevance_score || 0,
          watch_status: 'not_watched',
          topic: v.topic,
          subject: v.subject
        }));
      } else {
        // Fallback to General topic in DB
        const { data: generalVideos, error: genError } = await supabase
          .from('global_youtube_videos')
          .select('*')
          .eq('topic', 'General');
        
        if (!genError && generalVideos && generalVideos.length > 0) {
          fetchedVideos = generalVideos.map((v: any) => ({
            id: v.id,
            video_id: v.video_id,
            title: v.title,
            channel_name: v.channel_name,
            duration: v.duration,
            views: v.views || 0,
            relevance_score: v.relevance_score || 0,
            watch_status: 'not_watched',
            topic: v.topic,
            subject: v.subject
          }));
        } else {
          // Fallback to local hardcoded mock data
          fetchedVideos = getMockVideosForTopic(topic);
        }
      }
    } catch (err) {
      console.error('Error loading global videos from DB, using mock:', err);
      fetchedVideos = getMockVideosForTopic(topic);
    }

    // 2. Fetch Notes and Practice Sets from DB
    try {
      const { data: dbResources, error: dbResError } = await supabase
        .from('global_study_resources')
        .select('*')
        .eq('topic', topic);

      const hasResources = !dbResError && dbResources && dbResources.length > 0;
      let resourceList = hasResources ? dbResources : [];

      if (!hasResources) {
        // Fallback to General topic in DB
        const { data: genResources, error: genResError } = await supabase
          .from('global_study_resources')
          .select('*')
          .eq('topic', 'General');
        if (!genResError && genResources) {
          resourceList = genResources;
        }
      }

      if (resourceList.length > 0) {
        const notesList = resourceList.filter((r: any) => r.category === 'notes');
        const practiceList = resourceList.filter((r: any) => r.category === 'practice');

        fetchedNotes = notesList.map((r: any) => ({
          title: r.title,
          type: r.type,
          pages: r.pages_or_questions || 5
        }));

        fetchedPractice = practiceList.map((r: any) => ({
          title: r.title,
          questions: r.pages_or_questions || 10,
          difficulty: r.difficulty || 'Medium'
        }));
      } else {
        // Fallback to local mock data
        fetchedNotes = mockNotes[topic] || mockNotes.default;
        fetchedPractice = mockPractice[topic] || mockPractice.default;
      }
    } catch (err) {
      console.error('Error loading global resources from DB, using mock:', err);
      fetchedNotes = mockNotes[topic] || mockNotes.default;
      fetchedPractice = mockPractice[topic] || mockPractice.default;
    }

    setVideos(fetchedVideos);
    setNotes(fetchedNotes);
    setPractice(fetchedPractice);

    // 3. Fetch User-specific Save Status
    if (profile) {
      const { data } = await supabase
        .from('youtube_recommendations')
        .select('video_id, watch_status')
        .eq('user_id', profile.id)
        .eq('topic', topic);

      if (data) {
        const savedIds = data
          .filter((v: any) => v.watch_status === 'watch_later')
          .map((v: any) => v.video_id);
        setSavedVideos(savedIds);

        setVideos((prev) =>
          prev.map((v) => {
            const savedData = data.find((d: any) => d.video_id === v.video_id);
            return savedData ? { ...v, watch_status: savedData.watch_status as any } : v;
          })
        );
      }
    }

    setLoading(false);
  };

  const handleWatchLater = async (video: VideoRecommendation) => {
    if (!profile) return;

    const isSaved = savedVideos.includes(video.video_id);
    const newStatus = isSaved ? 'not_watched' : 'watch_later';

    try {
      if (isSaved) {
        await supabase
          .from('youtube_recommendations')
          .delete()
          .eq('user_id', profile.id)
          .eq('video_id', video.video_id);
      } else {
        await supabase.from('youtube_recommendations').upsert({
          user_id: profile.id,
          video_id: video.video_id,
          title: video.title,
          channel_name: video.channel_name,
          duration: video.duration,
          views: video.views,
          relevance_score: video.relevance_score,
          watch_status: newStatus,
          topic,
          subject,
        });
      }

      setSavedVideos((prev) =>
        isSaved ? prev.filter((id) => id !== video.video_id) : [...prev, video.video_id]
      );
      setVideos((prev) =>
        prev.map((v) =>
          v.video_id === video.video_id ? { ...v, watch_status: newStatus } : v
        )
      );

      toast.success(isSaved ? 'Removed from watch later' : 'Added to watch later');
    } catch (err) {
      console.error('Error updating video status:', err);
    }
  };

  const handleMarkCompleted = async (video: VideoRecommendation) => {
    if (!profile) return;

    try {
      await supabase.from('youtube_recommendations').upsert({
        user_id: profile.id,
        video_id: video.video_id,
        title: video.title,
        channel_name: video.channel_name,
        duration: video.duration,
        views: video.views,
        relevance_score: video.relevance_score,
        watch_status: 'completed',
        topic,
        subject,
      });

      setVideos((prev) =>
        prev.map((v) =>
          v.video_id === video.video_id ? { ...v, watch_status: 'completed' } : v
        )
      );

      toast.success('Marked as completed!');
    } catch (err) {
      console.error('Error marking completed:', err);
    }
  };

  const formatViews = (views: number) => {
    if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
    if (views >= 1000) return `${(views / 1000).toFixed(0)}K`;
    return views.toString();
  };


  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/5 pointer-events-none" />

      <header className="relative px-4 pt-6 pb-4 safe-top">
        <div className="max-w-lg mx-auto">
          <h1 className="text-2xl font-bold">Resources</h1>
          <p className="text-muted-foreground">
            {topic ? `${topic}${subject ? ` - ${subject}` : ''}` : 'Learning materials'}
          </p>
        </div>
      </header>

      <main className="relative px-4 max-w-lg mx-auto">
        <Tabs defaultValue="videos" className="w-full">
          <TabsList className="grid w-full grid-cols-3 glass rounded-xl p-1">
            <TabsTrigger value="videos" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Video className="w-4 h-4 mr-1" />
              Videos
            </TabsTrigger>
            <TabsTrigger value="notes" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <FileText className="w-4 h-4 mr-1" />
              Notes
            </TabsTrigger>
            <TabsTrigger value="practice" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Dumbbell className="w-4 h-4 mr-1" />
              Practice
            </TabsTrigger>
          </TabsList>

          <TabsContent value="videos" className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {videos.length} recommended videos
              </p>
              <Button variant="ghost" size="sm" className="h-8">
                <Filter className="w-4 h-4 mr-1" />
                Sort
              </Button>
            </div>

            {videos.map((video, index) => (
              <div
                key={video.id}
                className={`glass rounded-xl overflow-hidden animate-slide-up`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <VideoThumbnail video={video} />

                <div className="p-3">
                  <a
                    href={`https://www.youtube.com/watch?v=${video.video_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    <h3 className={`font-medium text-sm line-clamp-2 ${video.watch_status === 'completed' ? 'text-muted-foreground' : ''}`}>
                      {video.title}
                    </h3>
                  </a>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                    {video.channel_name}
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {formatViews(video.views)} views
                    </span>
                  </p>

                  <div className="flex items-center justify-between mt-3">
                    <span className="text-xs text-muted-foreground flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      Recommended for {topic}
                    </span>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className={`h-7 px-2 ${savedVideos.includes(video.video_id) ? 'text-primary' : ''}`}
                        onClick={() => handleWatchLater(video)}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${savedVideos.includes(video.video_id) ? 'fill-current' : ''}`}
                        />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2"
                        onClick={() => handleMarkCompleted(video)}
                      >
                        <CheckCircle className="w-4 h-4" />
                      </Button>
                      <a
                        href={`https://www.youtube.com/watch?v=${video.video_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="ghost" size="sm" className="h-7 px-2">
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="notes" className="mt-4 space-y-3">
            {notes.map((note, index) => (
              <div
                key={index}
                className={`glass rounded-xl p-4 card-hover animate-slide-up`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{note.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {note.type} | {note.pages} pages
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" className="h-8">
                    <Bookmark className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="practice" className="mt-4 space-y-3">
            {practice.map((set, index) => (
              <div
                key={index}
                className={`glass rounded-xl p-4 card-hover animate-slide-up`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-chart-2/10 flex items-center justify-center">
                    <Dumbbell className="w-5 h-5 text-chart-2" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{set.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {set.questions} questions | {set.difficulty}
                    </p>
                  </div>
                  <Button size="sm" className="h-8 bg-gradient-to-r from-primary to-chart-2">
                    Start
                  </Button>
                </div>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </main>

      <BottomNav />
    </div>
  );
}
