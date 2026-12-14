export const dynamic = 'force-dynamic';
export const revalidate = 0;

import type { MetadataRoute } from 'next';
import { getBlogPosts } from '@/lib/notion';
import { fetchAppBlogPosts } from '@/lib/app-blog';
import {
  fetchAllSolutionSlugs,
  fetchPublishedBlogPosts,
  fetchPublishedCaseStudySlugs,
} from '@/payload/api';

const BASE_URL = 'https://www.sphereenglish.com';
const API_BASE = process.env.INTERNAL_API_BASE_URL ?? 'https://app.sphereenglish.com';

/** api-server'dan aktif e-kitap slug'larını çek — sitemap'e dinamik ekle */
async function fetchEbookSlugs(): Promise<{ slug: string; updated_at?: string }[]> {
  try {
    const r = await fetch(`${API_BASE.replace(/\/$/, '')}/api/ebooks`, {
      cache: 'no-store',
    });
    if (!r.ok) return [];
    const data = await r.json();
    const list = (data?.ebooks ?? []) as any[];
    return list.filter((e) => e?.slug).map((e) => ({ slug: e.slug, updated_at: e.updated_at }));
  } catch (err) {
    console.warn('[sitemap] e-kitap slug listesi alınamadı:', err);
    return [];
  }
}

/** Herhangi bir tarih metnini ISO 8601'e çevirir; çevrilemiyorsa null. */
function isoDate(v: unknown): string | null {
  if (!v) return null;
  const d = new Date(String(v).replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const FALLBACK_SOLUTION_SLUGS = [
  'toplanti-ingilizcesi',
  'sunum-teknikleri',
  'eposta-yazimi',
  'muzakere-ve-ikna',
  'telaffuz-ve-akicilik',
  'yoneticiler-icin',
  'ik-profesyonelleri',
  'satis-ekipleri',
  'teknik-ekipler',
  'finans-ingilizcesi',
  'teknoloji-ingilizcesi',
  'saglik-ingilizcesi',
  'hukuk-ingilizcesi',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const today = new Date().toISOString();

  const staticUrls: MetadataRoute.Sitemap = [
    // / — YENİ canonical anasayfa (eski /home 301 → /)
    {
      url: BASE_URL,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    // NOT: /home ve /kurslar sitemap'ten çıkarıldı — ikisi de 301 redirect
    { url: `${BASE_URL}/is-ingilizcesi-kursu`, lastModified: today, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${BASE_URL}/is-ingilizcesi-kursu/a1-a2`, lastModified: today, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/is-ingilizcesi-kursu/b1-b2`, lastModified: today, changeFrequency: 'weekly', priority: 0.9 },
    {
      url: `${BASE_URL}/hakkimizda`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/nasil-calisir`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/cozumler`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/referanslar`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    { url: `${BASE_URL}/yardim`, lastModified: today, changeFrequency: 'weekly', priority: 0.6 },
    {
      url: `${BASE_URL}/blog`,
      lastModified: today,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/iletisim`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/ai-studio`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    // Fiyatlandırma + abonelik: satış açılınca sitemap'e eklenecek
    ...(process.env.NEXT_PUBLIC_SHOW_PRICING === 'true'
      ? [
          {
            url: `${BASE_URL}/fiyatlandirma`,
            lastModified: today,
            changeFrequency: 'weekly' as const,
            priority: 0.9,
          },
          {
            url: `${BASE_URL}/abonelik`,
            lastModified: today,
            changeFrequency: 'weekly' as const,
            priority: 0.7,
          },
        ]
      : []),
    {
      url: `${BASE_URL}/egitmen-ol`,
      lastModified: today,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/e-kitaplar`,
      lastModified: today,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    // Hukuki / Iyzico onay sayfaları
    {
      url: `${BASE_URL}/kvkk`,
      lastModified: today,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/gizlilik-politikasi`,
      lastModified: today,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/kullanim-kosullari`,
      lastModified: today,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/mesafeli-satis-sozlesmesi`,
      lastModified: today,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/teslimat-iade`,
      lastModified: today,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
  ];

  // E-kitap detay sayfaları (dinamik — api-server'dan slug listesi)
  const ebookSlugs = await fetchEbookSlugs();
  const ebookDetailUrls: MetadataRoute.Sitemap = ebookSlugs.map(({ slug, updated_at }) => ({
    url: `${BASE_URL}/e-kitaplar/${slug}`,
    // Veritabanı tarihi "2026-11-15 15:52:01.525086+00" biçiminde gelir; site haritası ISO biçimi ister
    // (Search Console bu 12 satırı "geçersiz tarih" hatası olarak işaretliyordu).
    lastModified: isoDate(updated_at) ?? today,
    changeFrequency: 'monthly' as const,
    priority: 0.75,
  }));

  // E-kitap paketleri (setler) — /e-kitaplar/paketler/:slug
  let bundleUrls: MetadataRoute.Sitemap = [];
  try {
    const r = await fetch(`${API_BASE.replace(/\/$/, '')}/api/bundles`, { cache: 'no-store' });
    if (r.ok) {
      const list = ((await r.json())?.bundles ?? []) as any[];
      bundleUrls = list.filter((b) => b?.slug).map((b) => ({
        url: `${BASE_URL}/e-kitaplar/paketler/${b.slug}`,
        lastModified: today,
        changeFrequency: 'weekly' as const,
        priority: 0.85,
      }));
    }
  } catch (err) {
    console.warn('[sitemap] paket listesi alınamadı:', err);
  }

  // Solutions: prefer Payload, fall back to hardcoded list
  let solutionSlugs: string[] = [];
  try {
    solutionSlugs = await fetchAllSolutionSlugs();
  } catch (err) {
    console.warn('[sitemap] Payload solutions unavailable, using fallback list:', err);
  }
  if (solutionSlugs.length === 0) {
    solutionSlugs = FALLBACK_SOLUTION_SLUGS;
  }

  const cozumlerUrls: MetadataRoute.Sitemap = solutionSlugs.map((slug) => ({
    url: `${BASE_URL}/cozumler/${slug}`,
    lastModified: today,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  // Vaka çalışmaları (Payload)
  let caseUrls: MetadataRoute.Sitemap = [];
  try {
    const cases = await fetchPublishedCaseStudySlugs();
    caseUrls = cases.map(({ slug, updatedAt }) => ({
      url: `${BASE_URL}/referanslar/${slug}`,
      lastModified: updatedAt || today,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }));
  } catch (err) {
    console.warn('[sitemap] case studies unavailable:', err);
  }

  // Yardım makaleleri (api-server)
  let helpUrls: MetadataRoute.Sitemap = [];
  try {
    const r = await fetch(`${API_BASE.replace(/\/$/, '')}/api/help/articles?limit=200`, {
      cache: 'no-store',
    });
    if (r.ok) {
      const data = await r.json();
      helpUrls = ((data?.articles ?? []) as { slug: string; updatedAt?: string }[]).map((a) => ({
        url: `${BASE_URL}/yardim/${a.slug}`,
        lastModified: a.updatedAt || today,
        changeFrequency: 'monthly' as const,
        priority: 0.5,
      }));
    }
  } catch (err) {
    console.warn('[sitemap] help articles unavailable:', err);
  }

  // Blog posts: merge Payload (CMS) + Notion (legacy), Payload wins on slug
  const [cmsResult, notionResult] = await Promise.allSettled([
    fetchPublishedBlogPosts(),
    getBlogPosts(),
  ]);

  const blogEntries: { slug: string; date: string }[] = [];
  const blogSlugSeen = new Set<string>();

  // Uygulama panelinden yazılan yazılar (öncelikli)
  for (const p of await fetchAppBlogPosts()) {
    if (p.slug && !blogSlugSeen.has(p.slug)) {
      blogSlugSeen.add(p.slug);
      blogEntries.push({ slug: p.slug, date: p.updatedAt || p.publishedAt || today });
    }
  }

  if (cmsResult.status === 'fulfilled' && cmsResult.value) {
    for (const p of cmsResult.value as any[]) {
      if (p.slug && !blogSlugSeen.has(p.slug)) {
        blogSlugSeen.add(p.slug);
        blogEntries.push({ slug: p.slug, date: p.date || today });
      }
    }
  } else if (cmsResult.status === 'rejected') {
    console.warn('[sitemap] Payload blog posts unavailable:', cmsResult.reason);
  }

  if (notionResult.status === 'fulfilled' && notionResult.value) {
    for (const p of notionResult.value) {
      if (p.slug && !blogSlugSeen.has(p.slug)) {
        blogSlugSeen.add(p.slug);
        blogEntries.push({ slug: p.slug, date: p.date || today });
      }
    }
  } else if (notionResult.status === 'rejected') {
    console.warn('[sitemap] Notion blog posts unavailable:', notionResult.reason);
  }

  const blogUrls: MetadataRoute.Sitemap = blogEntries.map(({ slug, date }) => ({
    url: `${BASE_URL}/blog/${slug}`,
    lastModified: date,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [
    ...staticUrls,
    ...ebookDetailUrls,
    ...bundleUrls,
    ...cozumlerUrls,
    ...caseUrls,
    ...helpUrls,
    ...blogUrls,
  ];
}
