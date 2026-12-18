import React, { useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Layout } from '@/components/Layout';
import { VideoCard } from '@/components/VideoCard';
import { Search as SearchIcon, Upload, Filter, SortAsc, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AdSlot } from '@/components/ads/AdSlot';
import { supabase } from '@/integrations/supabase/client';
import { getCurrentSiteId } from '@/config/sites';
import { searchVideos, videoSearchPage, termFilter, type VideoSearchSort, type VideoSearchClient } from '../../supabase/functions/_shared/videoSearch';

// A pasted URL / path like "/blog/some-title-78392" should search its words.
const normalizeQuery = (raw: string) => {
  const q = raw.trim();
  if (!/[/]|^https?:/i.test(q)) return q;
  const last = q.split('?')[0].split('#')[0].split('/').filter(Boolean).pop() || q;
  return last.replace(/-\d{3,}$/, '').replace(/[-_]+/g, ' ').trim();
};
const Search = () => {
  const [params, setParams] = useSearchParams();
  const rawQuery = params.get('q') || '';
  const query = normalizeQuery(rawQuery);
  const sortBy: VideoSearchSort = params.get('sort') === 'newest' ? 'newest' : params.get('sort') === 'views' ? 'views' : 'relevance';
  const categoryFilter = params.get('category') || 'all';
  const requestedPage = Number(params.get('page') || 1);
  const site = getCurrentSiteId();
  const { data: found, isPending, isError, refetch } = useQuery({
    queryKey: ['video-search', site, query, categoryFilter, sortBy],
    queryFn: () => searchVideos(supabase as unknown as VideoSearchClient, site, query, categoryFilter !== 'all' ? categoryFilter : undefined, sortBy),
    enabled: !!query.trim(), staleTime: 30_000, retry: false,
  });
  const matches = found?.videos;
  const correctedQuery = found?.correctedQuery || null;
  const result = videoSearchPage(matches || [], requestedPage);
  const loading = !!query && isPending;
  const categories = new Set((matches || []).map(v => v.category).filter(Boolean));
  if (categoryFilter !== 'all') categories.add(categoryFilter);
  const update = (key: string, value: string) => {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (value === 'all' || value === 'relevance' || value === '1') next.delete(key);
      else next.set(key, value);
      if (key !== 'page') next.delete('page');
      return next;
    });
  };
  useEffect(() => {
    if (matches && result.page !== requestedPage) {
      setParams(previous => {
        const next = new URLSearchParams(previous);
        if (result.page === 1) next.delete('page'); else next.set('page', String(result.page));
        return next;
      }, { replace: true });
    }
  }, [matches, result.page, requestedPage, setParams]);

  // Preserve article discovery independently of video matching.
  const { data: blogHits = [] } = useQuery({
    queryKey: ['search-articles', site, query, rawQuery], enabled: !!query.trim(),
    queryFn: async () => {
      const tokens = query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(t => t.length >= 3).slice(0, 6);
      const slugGuess = rawQuery.trim().split('?')[0].split('#')[0].split('/').filter(Boolean).pop() || '';
      if (/\/blog\//i.test(rawQuery) && slugGuess) {
        const { data, error } = await supabase.from('blog_posts').select('id, title, slug, excerpt, cover_image_url, created_at, views')
          .eq('is_published', true).eq('site', site).eq('slug', slugGuess);
        if (error) throw error;
        if (data?.length) return data;
      }
      const literal = (value: string) => JSON.stringify(value);
      const filters = tokens.map(t => termFilter(t, ['title', 'excerpt', 'content', 'slug']));
      if (slugGuess) filters.push(`slug.eq.${literal(slugGuess)}`);
      if (!filters.length) return [];
      const { data, error } = await supabase.from('blog_posts').select('id, title, slug, excerpt, cover_image_url, created_at, views')
        .eq('is_published', true).eq('site', site).or(filters.join(',')).order('created_at', { ascending: false }).limit(20);
      if (error) throw error;
      return data || [];
    }, staleTime: 30_000,
  });
  return (
    <Layout>
      <div className="py-6 w-full max-w-[1400px] mx-auto px-4">
        <p className="text-sm text-muted-foreground mb-2"><span className="font-semibold text-primary">MiyTube</span> / Search</p>
        {query && <h1 className="text-xl font-medium mb-6">Search results for <span className="text-primary">"{query}"</span></h1>}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={categoryFilter} onValueChange={value => update('category', value)}>
              <SelectTrigger aria-label="Filter video category" className="w-[160px]"><SelectValue placeholder="All Categories" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All Categories</SelectItem>{Array.from(categories).sort().map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <SortAsc className="h-4 w-4 text-muted-foreground" />
            <Select value={sortBy} onValueChange={value => update('sort', value)}>
              <SelectTrigger aria-label="Sort video results" className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="relevance">Relevance</SelectItem><SelectItem value="newest">Newest</SelectItem><SelectItem value="views">Most Viewed</SelectItem></SelectContent>
            </Select>
          </div>
          {!loading && !isError && query && <span role="status" className="text-sm text-muted-foreground ml-auto">{result.total} videos found</span>}
        </div>
        <div className="my-6 max-w-sm mx-auto"><AdSlot slot="2074250134" format="auto" responsive label="Sponsored" /></div>
        {loading ? <div role="status" aria-label="Loading video results" className="flex items-center justify-center gap-2 py-12"><Loader2 className="h-5 w-5 animate-spin" />Searching videos...</div>
          : isError ? <div role="alert" className="text-center py-12 bg-card rounded-lg"><p className="mb-4">Videos could not be loaded. Please try again.</p><Button onClick={() => refetch()}>Try again</Button></div>
          : result.total > 0 ? <>
            {correctedQuery && <p data-testid="search-spelling-note" className="mb-4 rounded-lg bg-card px-4 py-3 text-sm">No exact match for <span className="font-medium">"{query}"</span>. Showing the closest matches for <span className="font-semibold text-primary">"{correctedQuery}"</span>.</p>}
            <h2 className="text-lg font-medium mb-3">Videos ({result.total})</h2>
            <div data-testid="video-search-results" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-fade-in">
              {result.videos.map(video => <VideoCard key={`${video.source}:${video.id}`} id={video.local_id || video.id} title={video.title}
                thumbnail={video.thumbnail_url || ''} channelName={video.category || 'MiyTube'} views={`${video.views || 0} views`}
                timestamp={new Date(video.created_at).toLocaleDateString()} duration={video.duration || '0:00'} description={video.description || ''}
                category={video.category || undefined} subcategory={video.subcategory || undefined} />)}
            </div>
            <nav aria-label="Video search pages" className="flex items-center justify-center flex-wrap gap-4 mt-8">
              <Button variant="outline" disabled={result.page === 1} onClick={() => update('page', String(result.page - 1))}>Previous</Button>
              <span>Page {result.page} of {result.totalPages}</span>
              <Button variant="outline" disabled={result.page === result.totalPages} onClick={() => update('page', String(result.page + 1))}>Next</Button>
            </nav>
          </> : <div className="text-center py-12 bg-card rounded-lg">
            <SearchIcon className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-medium mb-2">{query ? 'No results found' : 'Search MiyTube videos'}</h2>
            <p className="text-muted-foreground mb-4">{query ? 'Try different keywords or check your spelling' : 'Enter an artist, title, or topic in the search box.'}</p>
            <Link to="/upload" className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md"><Upload size={18} />Upload Content</Link>
          </div>}
        {blogHits.length > 0 && <div className="mt-8"><h2 className="text-lg font-medium mb-3">Articles ({blogHits.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{blogHits.map(post => <Link key={post.id} to={`/blog/${post.slug}`} className="block bg-card rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
            {post.cover_image_url && <img src={post.cover_image_url} alt={post.title} loading="lazy" className="w-full aspect-video object-cover" />}
            <div className="p-4"><h3 className="font-semibold line-clamp-2">{post.title}</h3>{post.excerpt && <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{post.excerpt}</p>}
              <p className="text-xs text-muted-foreground mt-2">{post.views} views • {new Date(post.created_at).toLocaleDateString()}</p></div>
          </Link>)}</div></div>}
      </div>
    </Layout>
  );
};
export default Search;
