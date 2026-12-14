import React, { useEffect, useState } from 'react';
import { Layout } from '@/components/Layout';
import { PenTool, Plus, Loader2, Calendar, Eye } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getCurrentSiteId } from '@/config/sites';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePageSEO } from '@/hooks/usePageSEO';
import { BLOG_PAGE_SIZE, fetchBlogPage, parseBlogPage } from '@/lib/blogListing';

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
  views: number;
  created_at: string;
  user_id: string;
}

const Blog = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('q') || '';
  const page = parseBlogPage(searchParams.get('page'));
  const [searchTerm, setSearchTerm] = useState(search);
  const site = getCurrentSiteId();
  const { data, isPending: loading, isError, refetch } = useQuery({
    queryKey: ['blog-list', site, search.trim(), page],
    queryFn: () => fetchBlogPage(supabase, site, search, page),
    staleTime: 30_000,
  });
  const posts: BlogPost[] = data?.posts || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / BLOG_PAGE_SIZE));

  useEffect(() => { setSearchTerm(search); }, [search]);

  useEffect(() => {
    if (searchTerm === search) return;
    const timer = window.setTimeout(() => {
      setSearchParams(previous => {
        const next = new URLSearchParams(previous);
        if (searchTerm.trim()) next.set('q', searchTerm);
        else next.delete('q');
        next.delete('page');
        return next;
      }, { replace: true });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchTerm, search, setSearchParams]);

  const changePage = (nextPage: number) => {
    setSearchParams(previous => {
      const next = new URLSearchParams(previous);
      if (nextPage === 1) next.delete('page');
      else next.set('page', String(nextPage));
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (data && page > totalPages) {
      setSearchParams(previous => {
        const next = new URLSearchParams(previous);
        if (totalPages === 1) next.delete('page');
        else next.set('page', String(totalPages));
        return next;
      }, { replace: true });
    }
  }, [data, page, totalPages, setSearchParams]);

  usePageSEO({
    title: 'MiyTube Blog — Creator stories, guides, and updates',
    description: 'Read the latest MiyTube blog posts: creator stories, platform updates, video tips, and guides for growing your audience.',
    path: '/blog',
  });

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'MiyTube Blog',
    url: 'https://www.miytube.com/blog',
  };

  return (
    <Layout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }} />
      <div className="py-6 animate-fade-in w-full max-w-[1200px] mx-auto px-4">
        <p className="text-sm text-muted-foreground mb-2">
          <Link to="/" className="font-semibold text-primary">MiyTube</Link> / Blog
        </p>

        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <PenTool className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold">MiyTube Blog</h1>
              <p className="text-sm text-muted-foreground">Read articles & write your own</p>
            </div>
          </div>
          <Button onClick={() => navigate(user ? '/blog/create' : '/auth')} className="rounded-full">
            <Plus className="mr-2 h-4 w-4" /> Write Article
          </Button>
        </div>

        <Input
          aria-label="Search articles"
          placeholder="Search articles…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md mb-6"
        />

        {!loading && !isError && total > 0 && (
          <p role="status" className="text-sm text-muted-foreground mb-4">
            Showing {(page - 1) * BLOG_PAGE_SIZE + 1}–{Math.min(page * BLOG_PAGE_SIZE, total)} of {total} articles{search.trim() ? ` matching “${search.trim()}”` : ''}
          </p>
        )}
        {loading ? (
          <div role="status" aria-label="Loading articles" className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : isError ? (
          <div role="alert" className="text-center py-16 bg-card rounded-lg">
            <p className="mb-4">Articles could not be loaded. Please try again.</p>
            <Button onClick={() => refetch()}>Try again</Button>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-lg">
            <PenTool className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">{search.trim() ? 'No matching articles' : 'No articles yet'}</h3>
            <p className="text-muted-foreground mb-4">{search.trim() ? 'Try a different title or topic.' : 'Be the first to publish!'}</p>
            {search.trim() ? <Button onClick={() => setSearchTerm('')}>Clear search</Button> : <Button onClick={() => navigate(user ? '/blog/create' : '/auth')}>Write Article</Button>}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Link key={post.id} to={`/blog/${post.slug}`} className="group block bg-card rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                {post.cover_image_url ? (
                  <div className="aspect-video overflow-hidden bg-muted">
                    <img src={post.cover_image_url} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                  </div>
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-primary/20 to-secondary flex items-center justify-center">
                    <PenTool className="h-12 w-12 text-primary/40" />
                  </div>
                )}
                <div className="p-4">
                  <h2 className="font-semibold text-lg line-clamp-2 group-hover:text-primary transition-colors">{post.title}</h2>
                  {post.excerpt && <p className="text-sm text-muted-foreground line-clamp-2 mt-2">{post.excerpt}</p>}
                  <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(post.created_at).toLocaleDateString()}</span>
                    <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{post.views}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
        {!loading && !isError && totalPages > 1 && (
          <nav aria-label="Blog pagination" className="flex items-center justify-center gap-3 mt-8 flex-wrap">
            <Button variant="outline" disabled={page <= 1} onClick={() => changePage(page - 1)}>Previous</Button>
            <span className="text-sm" aria-live="polite">Page {page} of {totalPages}</span>
            <Button variant="outline" disabled={page >= totalPages} onClick={() => changePage(page + 1)}>Next</Button>
          </nav>
        )}
      </div>
    </Layout>
  );
};

export default Blog;
