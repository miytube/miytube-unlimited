import { useState } from "react";
import { Layout } from "@/components/Layout";
import { Flower2, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useUploadedVideos } from "@/context/UploadedVideosContext";
import { VideoCard } from "@/components/VideoCard";
import { VideoGridSkeleton } from "@/components/skeletons";
import { Pagination, PageInfo } from "@/components/Pagination";
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { usePageSEO } from '@/hooks/usePageSEO';
import { attachSavedPages } from '@/lib/sidebarAttachment';
import {
  BEAUTY_BASE_PATH,
  BEAUTY_CATEGORY_NAME,
  BEAUTY_DESCRIPTION,
  BEAUTY_GROUP,
  beautyLinkDescription,
  filterBeautyVideos,
} from '@/data/beautyPersonalCare';

const VIDEOS_PER_PAGE = 20;

const BeautyPersonalCare = () => {
  const { uploadedVideos, isLoading } = useUploadedVideos();
  const [currentPage, setCurrentPage] = useState(1);
  const { tree } = useCustomCategories();
  usePageSEO({
    title: `${BEAUTY_CATEGORY_NAME} videos on MiyTube`,
    description: BEAUTY_DESCRIPTION,
    path: BEAUTY_BASE_PATH,
  });

  // Same pages as the sidebar group, including any saved pages filed here.
  const pages = [...(attachSavedPages(BEAUTY_GROUP, tree).subItems || [])].sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
  );

  const videos = filterBeautyVideos(uploadedVideos);
  const totalPages = Math.ceil(videos.length / VIDEOS_PER_PAGE);
  const startIndex = (currentPage - 1) * VIDEOS_PER_PAGE;
  const displayVideos = videos.slice(startIndex, startIndex + VIDEOS_PER_PAGE);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Flower2 className="h-8 w-8 text-primary shrink-0" />
            <div>
              <h1 className="text-3xl font-bold">{BEAUTY_CATEGORY_NAME}</h1>
              <p className="text-muted-foreground">{BEAUTY_DESCRIPTION}</p>
            </div>
          </div>
          <Link to="/upload" className="shrink-0">
            <Button>
              <Upload className="h-4 w-4 mr-2" />
              Upload
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {pages.map((page) => (
            <Link key={page.id} to={page.path}>
              <Card className="hover:bg-accent transition-colors cursor-pointer h-full">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Flower2 className="h-5 w-5 text-primary shrink-0" />
                    <h2 className="font-semibold">{page.label}</h2>
                  </div>
                  <p className="text-sm text-muted-foreground">{beautyLinkDescription(page)}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">{BEAUTY_CATEGORY_NAME} Videos</h2>
            {videos.length > VIDEOS_PER_PAGE && (
              <PageInfo currentPage={currentPage} totalPages={totalPages} totalItems={videos.length} itemLabel="videos" />
            )}
          </div>
          {isLoading ? (
            <VideoGridSkeleton count={8} />
          ) : displayVideos.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {displayVideos.map((video) => (
                  <VideoCard
                    key={video.id}
                    id={video.id}
                    title={video.title}
                    thumbnail={video.thumbnail || '/placeholder.svg'}
                    channelName="MiyTube"
                    views={`${video.views || 0} views`}
                    timestamp={video.timestamp || ''}
                    duration={video.duration || '0:00'}
                  />
                ))}
              </div>
              <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
            </>
          ) : (
            <div className="text-center py-12 bg-muted/30 rounded-lg">
              <Flower2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No {BEAUTY_CATEGORY_NAME} videos yet</p>
              <Link to="/upload">
                <Button variant="outline">Upload a video</Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default BeautyPersonalCare;
