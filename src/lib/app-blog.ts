/**
 * Uygulama panelinden (app.sphereenglish.com → Admin → Blog Yazıları) yönetilen blog yazıları.
 * Blog'un üçüncü ve öncelikli kaynağı: aynı adres (slug) Payload ya da Notion'da da varsa bu kazanır.
 * API erişilemezse boş döner; sayfa diğer kaynaklarla çalışmaya devam eder.
 */

const API_BASE = (process.env.INTERNAL_API_BASE_URL ?? 'http://sphere-english_sphere-english-app:3000').replace(/\/$/, '');

export interface AppBlogPost {
  id: number;
  slug: string;
  title: string;
  summary: string;
  category: string;
  author: string;
  coverUrl: string | null;
  publishedAt: string;
  updatedAt: string;
  content?: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export async function fetchAppBlogPosts(): Promise<AppBlogPost[]> {
  try {
    const r = await fetch(`${API_BASE}/api/blog-posts`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) });
    if (!r.ok) return [];
    const d = await r.json();
    return Array.isArray(d?.posts) ? d.posts : [];
  } catch (err) {
    console.warn('[blog] uygulama blog API erişilemedi:', err);
    return [];
  }
}

export async function fetchAppBlogPost(slug: string): Promise<AppBlogPost | null> {
  try {
    const r = await fetch(`${API_BASE}/api/blog-posts/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return null;
    const d = await r.json();
    return d?.post ?? null;
  } catch (err) {
    console.warn('[blog/slug] uygulama blog API erişilemedi:', err);
    return null;
  }
}
