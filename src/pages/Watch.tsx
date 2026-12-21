import { GOOGLE_VIDEO_ADS, isGooglePrerollApproved, validGoogleVideoTag } from '@/lib/googlePreroll';
import React, { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { VideoPlayer } from '@/components/video/VideoPlayer';
import { YouTubeEmbed } from '@/components/video/YouTubeEmbed';
import { VideoInfo } from '@/components/watch/VideoInfo';
import { VideoViewCount } from '@/components/video/VideoViewCount';
import { VideoDescription } from '@/components/watch/VideoDescription';
import { VideoComments } from '@/components/watch/VideoComments';
import { VideoEditDialog } from '@/components/watch/VideoEditDialog';
import { GenerateArticleButton } from '@/components/blog/GenerateArticleButton';
import { useVideos } from '@/hooks/useVideos';
import { useUploadedVideos } from '@/context/UploadedVideosContext';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Film, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { usePageSEO } from '@/hooks/usePageSEO';
import { videoWatchPath } from '@/lib/seo';

import { trackEngagement } from '@/hooks/useTrackEngagement';
import { VideoStructuredData } from '@/components/seo/VideoStructuredData';
import { BreadcrumbStructuredData } from '@/components/seo/BreadcrumbStructuredData';
import { getUploadDestinationRoute } from '@/utils/categoryRoute';
import { getLegendBySlug } from '@/data/sportsBeginEndLegends';
import { canonicalizeCategoryAssignment } from '@/utils/categoryAssignment';
import { subcategoryMappings } from '@/data/subcategoryMappings';
import { sidebarMainCategoryOptions } from '@/data/sidebarMainCategories';
import { AdSlot } from '@/components/ads/AdSlot';
import { BannerAdSlot as WatchBannerAd } from '@/components/advertising/BannerAdSlot';
import { PrerollAd } from '@/components/advertising/PrerollAd';
import { RoomActivityCard } from '@/components/the-room/RoomActivityCard';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const Watch = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const searchParams = new URLSearchParams(location.search);
  const videoId = searchParams.get('v');
  const musicVideoId = searchParams.get('id');
  const videoType = searchParams.get('type');
  
  const { getVideoById } = useVideos();
  const { uploadedVideos, isUploadedVideo, updateUploadedVideo, deleteUploadedVideo } = useUploadedVideos();
  const { user, isAdmin } = useAuth();
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isMusicVideo, setIsMusicVideo] = useState(false);
  const [isYouTubeVideo, setIsYouTubeVideo] = useState(false);
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null);
  const [creatorProfile, setCreatorProfile] = useState<{ channel_name?: string; display_name?: string; avatar_url?: string } | null>(null);

  const actualVideoIdForSEO = video?.id || videoId || musicVideoId;
  const canonicalWatchPath = actualVideoIdForSEO ? videoWatchPath(actualVideoIdForSEO, isMusicVideo) : '/watch';
  usePageSEO({
    title: video?.title ? `${video.title} — MiyTube` : 'Watch on MiyTube',
    description: (video?.description || (video?.title ? `Watch ${video.title} on MiyTube.` : 'Watch videos on MiyTube.')).slice(0, 155),
    path: canonicalWatchPath,
    ogImage: (video as any)?.thumbnail,
    ogType: 'video.other',
  });

  // Get regular videos and shorts for sidebar
  const actualVideoId = videoId || musicVideoId;
  const regularVideos = uploadedVideos.filter(v => v.category !== 'shorts' && v.id !== actualVideoId);
  const shortVideos = uploadedVideos.filter(v => v.category === 'shorts');

  // AI Recommendations disabled: no SEO value and it spent AI credits on every signed-in watch.
  const aiRecommendations: any[] = [];
  
  useEffect(() => {
    const fetchVideo = async () => {
      // Handle music video from Supabase
      if (musicVideoId && videoType === 'music') {
        setIsMusicVideo(true);
        try {
          const { data, error } = await supabase
            .from('music_videos')
            .select('*')
            .eq('id', musicVideoId)
            .single();
          
          if (error) {
            console.error('Error fetching music video:', error);
            setLoading(false);
            return;
          }
          
          if (data) {
            setVideo({
              id: data.id,
              title: data.title,
              description: data.description,
              channelName: 'Music Channel',
              channelAvatar: 'https://ui-avatars.com/api/?name=Music&background=random',
              views: `${data.views} views`,
              timestamp: new Date(data.created_at).toLocaleDateString(),
              createdAt: data.created_at,
              thumbnail: data.thumbnail_url,
              duration: data.duration,
              likes: data.likes.toString(),
              subscribers: '0',
              file: data.video_url, // This is the video data URL
              tags: data.tags || [],
              category: data.category,
              subcategory: data.subcategory
            });
          }
          setLoading(false);
        } catch (err) {
          console.error('Error:', err);
          setLoading(false);
        }
        return;
      }

      // Handle regular video from IndexedDB or mock data
      if (videoId) {
        console.log("Looking for video with ID:", videoId);
        
        const uploadedVideo = uploadedVideos.find(v => v.id === videoId);
        console.log("Found uploaded video:", uploadedVideo);
        
        if (uploadedVideo) {
          // Check if it's a YouTube embed
          if (uploadedVideo.isYouTubeEmbed && uploadedVideo.youtubeId) {
            setIsYouTubeVideo(true);
            setYoutubeVideoId(uploadedVideo.youtubeId);
          } else {
            setIsYouTubeVideo(false);
            setYoutubeVideoId(null);
          }
          
          // Prefer cloud URL if available; otherwise fall back to local file/data URL
          const videoSource = uploadedVideo.cloudUrl || uploadedVideo.file || uploadedVideo.fileDataUrl;
          
          const normalizedAssignment = canonicalizeCategoryAssignment(uploadedVideo.category, uploadedVideo.subcategory);
          setVideo({
            id: uploadedVideo.id,
            title: uploadedVideo.title,
            description: uploadedVideo.description,
            channelName: 'Your Channel',
            channelAvatar: 'https://ui-avatars.com/api/?name=Your+Channel&background=random',
            views: '0 views',
            timestamp: 'Just now',
            createdAt: uploadedVideo.createdAt,
            thumbnail: uploadedVideo.thumbnail,
            duration: uploadedVideo.duration,
            likes: '0',
            subscribers: '0',
            file: videoSource,
            tags: uploadedVideo.tags || [],
            category: normalizedAssignment.category || uploadedVideo.category,
            subcategory: normalizedAssignment.subcategory || uploadedVideo.subcategory,
            isYouTubeEmbed: uploadedVideo.isYouTubeEmbed,
            youtubeId: uploadedVideo.youtubeId,
            dbId: uploadedVideo.id,
            dbUserId: uploadedVideo.user_id,
          });
          setLoading(false);
        } else {
          // Try to find video directly in Supabase by local_id or UUID
          try {
            // Check if videoId looks like a UUID (for direct UUID lookups)
            const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(videoId);
            
            let cloudVideo = null;
            
            // First try to find by local_id
            const { data: byLocalId } = await supabase
              .from('uploaded_videos_public')
              .select('*')
              .eq('local_id', videoId)
              .maybeSingle();
            
            if (byLocalId) {
              cloudVideo = byLocalId;
            } else if (isUUID) {
              // Only try UUID lookup if videoId is a valid UUID format
              const { data: byUUID } = await supabase
                .from('uploaded_videos_public')
                .select('*')
                .eq('id', videoId)
                .maybeSingle();
              cloudVideo = byUUID;


              // Fallback: try music_videos table for UUIDs that come from search
              if (!cloudVideo) {
                const { data: musicByUUID } = await supabase
                  .from('music_videos')
                  .select('*')
                  .eq('id', videoId)
                  .maybeSingle();
                if (musicByUUID) {
                  setIsMusicVideo(true);
                  setVideo({
                    id: musicByUUID.id,
                    title: musicByUUID.title,
                    description: musicByUUID.description || '',
                    channelName: 'Music Channel',
                    channelAvatar: 'https://ui-avatars.com/api/?name=Music&background=random',
                    views: `${musicByUUID.views || 0} views`,
                    timestamp: new Date(musicByUUID.created_at).toLocaleDateString(),
                    createdAt: musicByUUID.created_at,
                    thumbnail: musicByUUID.thumbnail_url,
                    duration: musicByUUID.duration,
                    likes: (musicByUUID.likes || 0).toString(),
                    subscribers: '0',
                    file: musicByUUID.video_url,
                    tags: musicByUUID.tags || [],
                    category: musicByUUID.category,
                    subcategory: musicByUUID.subcategory,
                    dbId: musicByUUID.id,
                    dbUserId: musicByUUID.user_id,
                    dbTable: 'music_videos',
                  });
                  setLoading(false);
                  return;
                }
              }
            }
            
            if (cloudVideo) {
              // Flip the YouTube-embed state so the player renders an iframe
              // instead of trying to load a youtube.com/watch URL as <video src>.
              if (cloudVideo.is_youtube_embed && cloudVideo.youtube_video_id) {
                setIsYouTubeVideo(true);
                setYoutubeVideoId(cloudVideo.youtube_video_id);
              } else {
                setIsYouTubeVideo(false);
                setYoutubeVideoId(null);
              }
              const videoSource = cloudVideo.cloud_url || cloudVideo.video_url;
              const normalizedAssignment = canonicalizeCategoryAssignment(cloudVideo.category, cloudVideo.subcategory);
              setVideo({
                id: cloudVideo.local_id || cloudVideo.id,
                title: cloudVideo.title,
                description: cloudVideo.description || '',
                channelName: 'Your Channel',
                channelAvatar: 'https://ui-avatars.com/api/?name=Your+Channel&background=random',
                views: `${cloudVideo.views || 0} views`,
                timestamp: new Date(cloudVideo.created_at).toLocaleDateString(),
                createdAt: cloudVideo.created_at,
                thumbnail: cloudVideo.thumbnail_url,
                duration: cloudVideo.duration,
                likes: '0',
                subscribers: '0',
                file: videoSource,
                tags: cloudVideo.tags || [],
                category: normalizedAssignment.category || cloudVideo.category,
                subcategory: normalizedAssignment.subcategory || cloudVideo.subcategory,
                isYouTubeEmbed: cloudVideo.is_youtube_embed,
                youtubeId: cloudVideo.youtube_video_id,
                dbId: cloudVideo.id,
                dbUserId: cloudVideo.user_id,
                dbTable: 'uploaded_videos',
              });
              setLoading(false);
              return;
            }
          } catch (err) {
            console.log('Video not found in Supabase:', err);
          }
          
          const fetchedVideo = getVideoById(videoId);
          console.log("Found mock video:", fetchedVideo);
          if (fetchedVideo) {
            setVideo(fetchedVideo);
          }
          setLoading(false);
        }
      }
    };

    fetchVideo();
  }, [videoId, musicVideoId, videoType, getVideoById, uploadedVideos]);

  // Record a view event once per page load
  useEffect(() => {
    const id = videoId || musicVideoId;
    if (!id || !video) return;
    trackEngagement(
      video.id || id,
      'view',
      isMusicVideo ? 'music_videos' : 'uploaded_videos'
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?.id]);

  const handleEditSave = async (updates: {
    title: string;
    description: string;
    category?: string;
    subcategory?: string;
    tags: string[];
  }) => {
    if (!videoId) return;
    try {
      await updateUploadedVideo(videoId, updates);
      setVideo((prev: any) => ({ ...prev, ...updates }));
      toast({
        title: "Video updated",
        description: "Your video has been updated successfully.",
      });
    } catch (err) {
      toast({
        title: "Couldn't save changes",
        description: err instanceof Error ? err.message : "Update failed.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    try {
      // Local upload? Use context (also clears DB if cloud-synced).
      if (videoId && isUploadedVideo(videoId)) {
        await deleteUploadedVideo(videoId);
      } else if (video?.dbId && video?.dbTable) {
        const { error } = await supabase
          .from(video.dbTable as 'uploaded_videos' | 'music_videos')
          .delete()
          .eq('id', video.dbId);
        if (error) throw error;
      } else {
        throw new Error('No deletable record found for this video');
      }
      toast({ title: 'Video deleted', description: 'The video has been deleted.' });
      navigate('/');
    } catch (err: any) {
      console.error('Delete failed:', err);
      toast({
        title: 'Delete failed',
        description: err?.message || 'You may not have permission to delete this video.',
        variant: 'destructive',
      });
    }
  };

  // Redirect to /shorts/:id if the loaded video is a short (handles legacy/shared /watch?v= links)
  useEffect(() => {
    if (video && !isMusicVideo && video.category?.toLowerCase() === 'shorts') {
      navigate(`/shorts/${video.id}`, { replace: true });
    }
  }, [video, isMusicVideo, navigate]);

  // Fetch creator profile so the watch page shows the real channel name/avatar
  useEffect(() => {
    const creatorId = video?.dbUserId;
    if (!creatorId) {
      setCreatorProfile(null);
      return;
    }
    let cancelled = false;
    supabase
      .from('profiles')
      .select('channel_name, display_name, avatar_url')
      .eq('user_id', creatorId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) console.error('Error fetching creator profile:', error);
        setCreatorProfile(data || null);
      });
    return () => { cancelled = true; };
  }, [video?.dbUserId]);

  const isLocalUpload = videoId ? isUploadedVideo(videoId) : isMusicVideo;
  const isOwner = !!(video?.dbUserId && user?.id && video.dbUserId === user.id);
  // Edits/deletes hit Supabase, so only the owner or an admin can use them.
  const isUserUpload = !!user && (isOwner || isAdmin);
  
  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-[calc(100vh-80px)]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      </Layout>
    );
  }
  
  if (!video) {
    return (
      <Layout>
        <div className="flex justify-center items-center h-[calc(100vh-80px)]">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2">Video not found</h2>
            <p className="text-muted-foreground">The video you're looking for doesn't exist or has been removed.</p>
          </div>
        </div>
      </Layout>
    );
  }

  // Check if video source is missing
  const hasVideoSource = video.file || (isYouTubeVideo && youtubeVideoId);
  const categoryRoute = getUploadDestinationRoute(video.category);
  const subcategoryRoute = getUploadDestinationRoute(video.category, video.subcategory);

  // Friendly display labels for known slug-style category/subcategory values
  const CATEGORY_DISPLAY_LABELS: Record<string, string> = {
    'travel-events': 'Travel & Events',
    'travel-and-events': 'Travel & Events',
    'cities': 'Cities & Towns',
    'towns': 'Cities & Towns',
    'cities-towns': 'Cities & Towns',
    'travel-cities': 'Cities & Towns',
    'travel-events-cities-towns': 'Cities & Towns',
    'travel-cities-towns': 'Cities & Towns',
    'cities-and-towns': 'Cities & Towns',
    'autos-vehicles': 'Cars & Vehicles',
    'autos-and-vehicles': 'Cars & Vehicles',
    'cars-and-vehicles': 'Cars & Vehicles',
    'cars': 'Cars & Vehicles',
    'autos & vehicles': 'Cars & Vehicles',
    'repo': 'Car Repo & Repossession',
    'cars-repo': 'Car Repo & Repossession',
    'car-repo': 'Car Repo & Repossession',
    'car-repo-and-repossession': 'Car Repo & Repossession',
    'car-repo-and-repossessions': 'Car Repo & Repossession',
    'cars-repo-and-repossession': 'Car Repo & Repossession',
    'cars-repo-and-repossessions': 'Car Repo & Repossession',
  };
  const labelKey = (raw?: string) => raw?.toString().trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  const formatSlugLabel = (raw?: string) =>
    raw?.toString().replace(/^\/+|\/+$/g, '').split('-').filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  const prettyCategoryLabel = (raw?: string) => {
    if (!raw) return raw;
    const key = labelKey(raw)!;
    return CATEGORY_DISPLAY_LABELS[key] || sidebarMainCategoryOptions.find((item) => item.slug === key)?.name || formatSlugLabel(raw) || raw;
  };
  const prettySubcategoryLabel = (category?: string, subcategory?: string) => {
    if (!subcategory) return subcategory;
    const legendItem = getLegendBySlug(subcategory);
    if (legendItem) return legendItem.name;
    const route = getUploadDestinationRoute(category, subcategory);
    const mapping = subcategoryMappings[route] || subcategoryMappings[route.replace(/^\//, '')];
    return mapping?.title || CATEGORY_DISPLAY_LABELS[labelKey(subcategory)!] || formatSlugLabel(subcategory) || subcategory;
  };
  const categoryLabel = prettyCategoryLabel(video.category);
  const subcategoryLabel = prettySubcategoryLabel(video.category, video.subcategory);
  
  return (
    <Layout>
      
      <VideoStructuredData
        videoId={video.id}
        title={video.title}
        description={video.description}
        thumbnailUrl={(video as any).thumbnail}
        uploadDate={video.createdAt}
        youtubeId={isYouTubeVideo ? youtubeVideoId || undefined : undefined}
        watchPath={canonicalWatchPath}
        contentUrl={typeof video.file === 'string' ? video.file : undefined}
        duration={(video as any).duration}
        tags={video.tags}
      />
      <BreadcrumbStructuredData
        items={[
          { name: 'Home', path: '/' },
          ...(video.category && categoryLabel
            ? [{ name: categoryLabel, path: categoryRoute }]
            : []),
          ...(video.subcategory && subcategoryLabel ? [{ name: subcategoryLabel, path: subcategoryRoute }] : []),
          { name: video.title, path: canonicalWatchPath },
        ]}
      />
      <div className="py-6 animate-fade-in">
        <div className="flex gap-6 max-w-[1400px] mx-auto px-2 sm:px-4">
          {/* Main Video Section */}
          <div className="flex-1 max-w-4xl space-y-6">
            {/* Subcategory breadcrumb above video */}
            {(video.subcategory || video.category) && (
              <div className="text-sm text-muted-foreground">
                {video.category && (
                  <Link 
                    to={categoryRoute} 
                    className="hover:text-primary transition-colors"
                  >
                    {categoryLabel}
                  </Link>
                )}
                {video.category && video.subcategory && <span className="mx-1">/</span>}
                {video.subcategory && (
                  <Link 
                    to={subcategoryRoute} 
                    className="font-medium text-foreground hover:text-primary transition-colors"
                  >
                    {subcategoryLabel}
                  </Link>
                )}
              </div>
            )}
            <div className="bg-card rounded-lg overflow-hidden shadow-md">
              {!hasVideoSource ? (
                <div className="aspect-video bg-muted flex flex-col items-center justify-center text-center p-8">
                  <Film className="h-16 w-16 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Video file unavailable</h3>
                  <p className="text-sm text-muted-foreground max-w-md">
                    The video file for "{video.title}" was not saved properly. Please re-upload the video to watch it.
                  </p>
                </div>
              ) : isYouTubeVideo && youtubeVideoId ? (
                <PrerollAd>
                  <YouTubeEmbed videoId={youtubeVideoId} title={video.title} />
                </PrerollAd>
              ) : validGoogleVideoTag(GOOGLE_VIDEO_ADS.tagUrl) && isGooglePrerollApproved(video.id) ? (
                <VideoPlayer key={video.id} adVideoId={video.id} videoFile={video.file} title={video.title} />
              ) : (
                <PrerollAd>
                  <VideoPlayer videoFile={video.file} title={video.title} />
                </PrerollAd>
              )}
            </div>

            {/* Banner ad from MiyTube advertisers, directly below the player */}
            <div className="mt-3">
              {/* Lazy import to avoid Watch.tsx top-of-file churn */}
              <WatchBannerAd />
            </div>

            <VideoInfo 
              title={video.title}
              channelName={creatorProfile?.channel_name || creatorProfile?.display_name || video.channelName}
              channelAvatar={creatorProfile?.avatar_url || video.channelAvatar}
              subscribers={video.subscribers}
              views={video.views}
              timestamp={video.timestamp}
              likes={video.likes}
              tags={video.tags}
              isUploadedVideo={isUserUpload}
              onEdit={() => setEditDialogOpen(true)}
              onDelete={() => setDeleteDialogOpen(true)}
              videoId={actualVideoId || undefined}
              creatorId={video?.dbUserId || undefined}
            />

            {isOwner && video?.dbId && (
              <div className="mt-2">
                <GenerateArticleButton
                  videoId={video.dbId}
                  ownerId={video.dbUserId}
                  video={{
                    title: video.title,
                    description: video.description,
                    category: video.category,
                    subcategory: video.subcategory,
                    tags: video.tags,
                  }}
                />
              </div>
            )}

            <VideoDescription description={video.description} />

            {actualVideoId && <VideoComments videoId={actualVideoId} />}

          </div>

          {/* Right Sidebar */}
          <div className="w-80 hidden lg:block space-y-4">
            {/* Skyscraper (300x600) AdSense unit — sticky so it stays on-screen
                while the user watches the video (AdSense viewability recommendation).
                z-10 + bg-background keep it above any scrolling thumbnails. */}
            <div className="sticky top-20 z-10 bg-background flex justify-center rounded-md">
              <AdSlot
                slot="8953833343"
                format="vertical"
                responsive={false}
                label="Sponsored"
                className="!rounded-none"
                style={{ width: 300, height: 600 }}
                insStyle={{ display: 'inline-block', width: 300, height: 600 }}
              />
            </div>

            <RoomActivityCard />

            <h3 className="text-sm font-semibold">Up Next</h3>
            
            {/* First Video */}
            {regularVideos.length > 0 && (
              <Link 
                key={regularVideos[0].id} 
                to={`/watch?v=${regularVideos[0].id}`}
                className="flex gap-2 group hover:bg-muted/50 rounded-lg p-1 transition-colors"
              >
                <div className="relative w-40 h-24 flex-shrink-0 rounded overflow-hidden bg-muted">
                  <img 
                    src={regularVideos[0].thumbnail} 
                    alt={regularVideos[0].title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
                    {regularVideos[0].duration}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium line-clamp-2 group-hover:text-primary">
                    {regularVideos[0].title}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1">Your Channel</p>
                  <p className="text-xs text-muted-foreground"><VideoViewCount id={regularVideos[0].id} /></p>
                </div>
              </Link>
            )}

            {/* Shorts Section - Right after first video */}
            {shortVideos.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Film className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">Shorts</h3>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {shortVideos.slice(0, 4).map((short) => (
                    <Link 
                      key={short.id} 
                      to={`/shorts/${short.id}`}
                      className="relative aspect-[9/16] rounded overflow-hidden bg-muted group"
                    >
                      <img 
                        src={short.thumbnail} 
                        alt={short.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Remaining Videos */}
            {regularVideos.length > 1 && (
              <div className="space-y-2">
                {regularVideos.slice(1, 12).map((vid) => (
                  <Link 
                    key={vid.id} 
                    to={`/watch?v=${vid.id}`}
                    className="flex gap-2 group hover:bg-muted/50 rounded-lg p-1 transition-colors"
                  >
                    <div className="relative w-40 h-24 flex-shrink-0 rounded overflow-hidden bg-muted">
                      <img 
                        src={vid.thumbnail} 
                        alt={vid.title}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
                        {vid.duration}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium line-clamp-2 group-hover:text-primary">
                        {vid.title}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1">Your Channel</p>
                      <p className="text-xs text-muted-foreground"><VideoViewCount id={vid.id} /></p>
                    </div>
                  </Link>
                ))}
              </div>
            )}




            {/* AI Recommendations */}
            {aiRecommendations.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">AI Recommended</h3>
                </div>
                {aiRecommendations.slice(0, 5).map((rec) => (
                  <Link
                    key={rec.id}
                    to={`/watch?v=${rec.id}`}
                    className="flex gap-2 group hover:bg-muted/50 rounded-lg p-1 transition-colors"
                  >
                    <div className="relative w-40 h-24 flex-shrink-0 rounded overflow-hidden bg-muted">
                      <img
                        src={rec.thumbnail_url || rec.cloud_url || 'https://images.unsplash.com/photo-1611162616475-46b635cb6868?auto=format&fit=crop&w=800&q=80'}
                        alt={rec.title}
                        className="w-full h-full object-cover"
                      />
                      {rec.duration && (
                        <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 rounded">
                          {rec.duration}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium line-clamp-2 group-hover:text-primary">
                        {rec.title}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1">{rec.category || 'MiyTube'}</p>
                      <p className="text-xs text-muted-foreground"><VideoViewCount id={rec.id} /></p>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Empty State */}
            {regularVideos.length === 0 && shortVideos.length === 0 && aiRecommendations.length === 0 && (
              <div className="text-center p-4 bg-muted/20 rounded-lg">
                <p className="text-sm text-muted-foreground">No other videos uploaded yet</p>
              </div>
            )}
          </div>
        </div>
      </div>




      {isUserUpload && video && (
        <>
          <VideoEditDialog
            open={editDialogOpen}
            onOpenChange={setEditDialogOpen}
            video={{
              id: video.id,
              title: video.title,
              description: video.description,
              category: video.category,
              subcategory: video.subcategory,
              tags: video.tags,
            }}
            onSave={handleEditSave}
          />

          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Video</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this video? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </Layout>
  );
};

export default Watch;
