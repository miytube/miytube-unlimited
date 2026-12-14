import type { supabase } from '@/integrations/supabase/client';

export const BLOG_PAGE_SIZE = 12;

export function parseBlogPage(value: string | null) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

// Quote PostgREST values and escape LIKE wildcards so search text stays literal.
export function blogSearchFilter(search: string) {
  const literal = search.trim().replace(/[\\%_]/g, '\\$&').replace(/"/g, '\\"');
  const pattern = `"%${literal}%"`;
  return ['title', 'excerpt', 'content'].map(field => `${field}.ilike.${pattern}`).join(',');
}

export async function fetchBlogPage(client: Pick<typeof supabase, 'from'>, site: string, search: string, page: number) {
  let query = client.from('blog_posts')
    .select('id, title, slug, excerpt, cover_image_url, views, created_at, user_id', { count: 'exact' })
    .eq('is_published', true)
    .eq('site', site);
  if (search.trim()) query = query.or(blogSearchFilter(search));
  const start = (page - 1) * BLOG_PAGE_SIZE;
  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(start, start + BLOG_PAGE_SIZE - 1);
  // PostgREST rejects ranges beyond the last row; recover the total so the URL can be clamped.
  if (error?.code === 'PGRST103' && page > 1) {
    const firstPage = await fetchBlogPage(client, site, search, 1);
    return { posts: [], total: firstPage.total };
  }
  if (error) throw error;
  return { posts: data || [], total: count || 0 };
}