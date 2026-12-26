import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { useUploadedVideos } from '@/context/UploadedVideosContext';
import { TrendingUp, RefreshCw, DollarSign, Sparkles, Users } from 'lucide-react';
import { Pagination, PageInfo } from '@/components/Pagination';
import { VideoGridSkeleton } from '@/components/skeletons';
import { Button } from '@/components/ui/button';
import { ShortVideosSection } from '@/components/video/ShortVideosSection';
import { AdSlot } from '@/components/ads/AdSlot';
import { BannerAdSlot } from '@/components/advertising/BannerAdSlot';
import { LatestArticlesSection } from '@/components/blog/LatestArticlesSection';
import { HomeHero } from '@/components/home/HomeHero';
import { CommunityStrip } from '@/components/home/CommunityStrip';
import { FeatureGateways } from '@/components/home/FeatureGateways';
import { CeoAnnouncement } from '@/components/home/CeoAnnouncement';
import { TheRoomSpotlight } from '@/components/home/TheRoomSpotlight';




import { OrganizationStructuredData } from '@/components/seo/OrganizationStructuredData';
import { usePageSEO } from '@/hooks/usePageSEO';
import { useSite } from '@/hooks/useSite';
import { useVideoViewCounts } from '@/hooks/useVideoViewCounts';
import { VideoViewCount } from '@/components/video/VideoViewCount';

const SimpleVideoCard = ({ id, title, thumbnail, channelName, views, timestamp, duration, category }: {
  id: string;
  title: string;
  thumbnail: string;
  channelName: string;
  views: string;
  timestamp: string;
  duration: string;
  category?: string;
}) => (
  <article className="w-full">
    <Link to={category?.toLowerCase() === 'shorts' ? `/shorts/feed?v=${id}` : `/watch?v=${id}`} className="block group">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
        <img src={thumbnail} alt={title} className="h-full w-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
        <span className="absolute bottom-2 right-2 rounded bg-foreground/80 px-1.5 py-0.5 text-xs text-background">{duration}</span>
      </div>
      <h3 className="mt-2 line-clamp-2 text-sm font-medium">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{channelName}</p>
      <p className="text-xs text-muted-foreground"><VideoViewCount id={id} /> • {timestamp}</p>
    </Link>
  </article>
);

const Index = () => {
  const { uploadedVideos, isLoading, refreshVideos } = useUploadedVideos();
  const [currentPage, setCurrentPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const prevVideoCountRef = useRef(uploadedVideos.length);
  const videosPerPage = 20;

  const { site } = useSite();

  usePageSEO({
    title: site.metaTitle,
    description: site.metaDescription,
    path: '/',
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshVideos();
    setCurrentPage(1);
    setIsRefreshing(false);
  };

  // Reset to page 1 when new videos are added
  useEffect(() => {
    if (uploadedVideos.length > prevVideoCountRef.current) {
      setCurrentPage(1);
    }
    prevVideoCountRef.current = uploadedVideos.length;
  }, [uploadedVideos.length]);

  // Stable order — newest first, no shuffling on refresh
  const allVideos = useMemo(() => {
    return uploadedVideos.map(video => ({
      id: video.id,
      title: video.title,
      thumbnail: video.thumbnail,
      channelName: 'Your Channel',
      views: video.views,
      timestamp: video.timestamp,
      duration: video.duration,
      description: video.description,
      category: video.category,
      subcategory: video.subcategory,
      tags: video.tags,
    }));
  }, [uploadedVideos]);

  const totalPages = Math.ceil(allVideos.length / videosPerPage);
  const startIndex = (currentPage - 1) * videosPerPage;
  const endIndex = startIndex + videosPerPage;
  const displayVideos = allVideos.slice(startIndex, endIndex);

  const { viewsFor } = useVideoViewCounts(displayVideos.map(v => v.id));
  const realViews = (video: { id: string; views: string }) =>
    viewsFor(video.id);

  // Trending section - first 8 videos, stable order
  const trendingVideos = useMemo(() => {
    return uploadedVideos
      .slice(0, 8)
      .map(video => ({
        id: video.id,
        title: video.title,
        thumbnail: video.thumbnail,
        channelName: 'Your Channel',
        views: video.views,
        timestamp: video.timestamp,
        duration: video.duration,
        description: video.description,
        category: video.category,
        subcategory: video.subcategory,
        tags: video.tags,
      }));
  }, [uploadedVideos]);

  return (
    <Layout>
      <OrganizationStructuredData />
      <div className="py-4 w-full flex gap-6">
        <div className="flex-1 min-w-0">
        {/* Breadcrumb */}
        <p className="text-sm text-muted-foreground mb-3">
          <span className="font-semibold text-primary">{site.name}</span> / Home
        </p>

        <section aria-labelledby="holiday-message-title" className="mb-8 rounded-xl border border-primary/20 bg-card p-5 md:p-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">A holiday note · 2026</p>
          <h2 id="holiday-message-title" className="text-xl font-semibold leading-tight text-foreground md:text-2xl">
            Happy Holidays from the Hayes Family &amp; MiyTube
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground md:text-base">
            As we close out a year of building, creating, and testing, my family and I want to thank you for making MiyTube part of your day.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
            This year’s highlights include Sports Begins End and Music Legends, the Gaming Room, The Room, Avatar Studio, and MiyTube Mall — alongside connected services like Booksem and CarVehicleInfo.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
            Whether you came to watch, play, explore, or become a subscriber, your support means the world to us. Wishing you and yours a joyful holiday season and a wonderful New Year.
          </p>
          <p className="mt-4 text-sm text-foreground md:text-base">
            With appreciation,<br /><span className="font-semibold">Mark Hayes &amp; Family</span><br />MiyTube
          </p>
        </section>

        <CeoAnnouncement />

        {/* 3-pillar gateway — monetization, The Room, Booksem */}
        <FeatureGateways />

        {/* Positioning hero — creator payouts first, feed second */}
        <HomeHero siteName={site.name} />

        <TheRoomSpotlight />

        {/* Focused communities */}
        <CommunityStrip />

        {/* Homepage banner from MiyTube advertisers */}
        <div className="mb-6">
          <BannerAdSlot placement="homepage" />
        </div>


        {/* Loading State */}
        {isLoading && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-medium">Recommended</h2>
            </div>
            <VideoGridSkeleton count={8} />
          </div>
        )}

        {!isLoading && displayVideos.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-medium">Recommended</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {displayVideos.map((video, index) => (
                <React.Fragment key={video.id}>
                  <SimpleVideoCard {...video} views={realViews(video)} />
                  {index === 3 && (
                    <AdSlot
                      key={`in-feed-${currentPage}`}
                      slot="9537257784"
                      format="fluid"
                      layoutKey="-7t+dy+2w-18-3z"
                      responsive={false}
                      label="Advertisement"
                      className="min-w-0 self-start"
                    />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* Latest Articles — new uploads appear on the first page like videos */}
        {!isLoading && <LatestArticlesSection limit={8} />}

        {/* Ad slot removed — relying on AdSense Auto Ads */}



        {/* Trending Videos Section - Regular videos only */}
        {!isLoading && trendingVideos.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-medium">Trending Videos</h2>
              <Link to="/trending" className="ml-auto text-primary text-sm hover:underline">
                View all
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {trendingVideos.map((video) => (
                <SimpleVideoCard key={video.id} {...video} views={realViews(video)} />
              ))}
            </div>
          </div>
        )}

        {/* Shorts Section - below Trending */}
        {!isLoading && <ShortVideosSection />}


        {/* Page counter below trending section */}
        {!isLoading && displayVideos.length > 0 && (
          <div className="flex items-center justify-between mb-6">
            <PageInfo 
              currentPage={currentPage} 
              totalPages={totalPages} 
              totalItems={allVideos.length} 
              itemLabel="videos" 
            />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        )}




        {!isLoading && allVideos.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>No videos uploaded yet. Upload videos to see them here!</p>
            <Link to="/upload" className="text-primary hover:underline mt-2 inline-block">
              Upload your first video
            </Link>
          </div>
        )}
        </div>

        {/* Right rail Skyscraper — sticky, vertical, stays visible while scrolling.
            Shown from lg up so more visitors see it; responsive on tablet, 300x600 on desktop. */}
        <aside className="hidden lg:block w-[300px] flex-shrink-0">
          <div className="sticky top-20 space-y-4">
            <AdSlot
              slot="8953833343"
              format="vertical"
              responsive
              label="Sponsored"
              className="!rounded-none"
              style={{ minHeight: 600 }}
              insStyle={{ display: 'block', width: '100%', minHeight: 600 }}
            />
          </div>
        </aside>
      </div>
    </Layout>
  );
};

export default Index;
