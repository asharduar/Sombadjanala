import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { GoogleGenAI } from '@google/genai';
import { XMLParser } from 'fast-xml-parser';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { z } from 'zod';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

interface FirebaseWebConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseConfig(): FirebaseWebConfig {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf-8');
      return JSON.parse(raw) as FirebaseWebConfig;
    }
  } catch {
    // Fallback to environment variables
  }
  return {};
}

const fbConfig = loadFirebaseConfig();
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || fbConfig.projectId || '';
const FIRESTORE_DATABASE_ID = fbConfig.firestoreDatabaseId || '(default)';

const OWNER_ADMIN_EMAIL = 'shesirmahmud@gmail.com';

const JWKS = FIREBASE_PROJECT_ID
  ? createRemoteJWKSet(
      new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
    )
  : null;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  processEntities: false,
  trimValues: true,
});

interface AuthenticatedRequest extends Request {
  adminUser?: {
    uid: string;
    email: string;
    name?: string;
  };
}

async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication token required.' });
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    if (!token || !JWKS || !FIREBASE_PROJECT_ID) {
      res.status(503).json({ error: 'Authentication verifier is not configured.' });
      return;
    }

    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });

    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    const emailVerified = payload.email_verified === true;
    const uid = typeof payload.sub === 'string' ? payload.sub : '';

    if (!uid || !email || !emailVerified) {
      res.status(403).json({ error: 'A verified Google account is required.' });
      return;
    }

    const authorized = email === OWNER_ADMIN_EMAIL;
    if (!authorized) {
      res.status(403).json({ error: 'Administrator access is strictly restricted to the site owner.' });
      return;
    }

    req.adminUser = {
      uid,
      email,
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

function isPrivateOrBlockedIp(ip: string): boolean {
  const clean = ip.toLowerCase();
  if (clean === '::1' || clean === '0:0:0:0:0:0:0:1' || clean.startsWith('fe80:') || clean.startsWith('fc') || clean.startsWith('fd')) {
    return true;
  }
  const v4 = clean.startsWith('::ffff:') ? clean.slice(7) : clean;
  if (net.isIPv4(v4)) {
    const parts = v4.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  }
  return false;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http and https URLs are permitted.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('Internal or local hostnames are blocked.');
  }
  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      throw new Error('Private or loopback IP addresses are blocked.');
    }
    return parsed;
  }
  const resolved = await dns.lookup(host, { all: true });
  if (!resolved.length) {
    throw new Error('Unable to resolve feed hostname.');
  }
  for (const entry of resolved) {
    if (isPrivateOrBlockedIp(entry.address)) {
      throw new Error('Feed hostname resolved to a blocked IP address.');
    }
  }
  return parsed;
}

function stripHtml(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeDate(value: string | undefined): Date {
  if (!value) return new Date();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

const DEFAULT_OG_IMAGE_PATH = '/src/assets/images/newsroom_editorial_dhaka_1798283478151.jpg';

const CATEGORY_SEO_META: Record<string, { nameBn: string; imagePath: string }> = {
  bangladesh: { nameBn: 'বাংলাদেশ', imagePath: '/src/assets/images/newsroom_editorial_dhaka_1798283478151.jpg' },
  international: { nameBn: 'আন্তর্জাতিক', imagePath: '/src/assets/images/global_diplomacy_editorial_1798283479819.jpg' },
  politics: { nameBn: 'রাজনীতি', imagePath: '/src/assets/images/newsroom_editorial_dhaka_1798283478151.jpg' },
  economy: { nameBn: 'অর্থনীতি', imagePath: '/src/assets/images/economy_finance_editorial_1798283479805.jpg' },
  business: { nameBn: 'ব্যবসা', imagePath: '/src/assets/images/economy_finance_editorial_1798283479805.jpg' },
  sports: { nameBn: 'খেলাধুলা', imagePath: '/src/assets/images/sports_cricket_editorial_1798283479831.jpg' },
  technology: { nameBn: 'প্রযুক্তি', imagePath: '/src/assets/images/tech_innovation_editorial_1798283479816.jpg' },
  education: { nameBn: 'শিক্ষা', imagePath: '/src/assets/images/newsroom_editorial_dhaka_1798283478151.jpg' },
  entertainment: { nameBn: 'বিনোদন', imagePath: '/src/assets/images/global_diplomacy_editorial_1798283479819.jpg' },
  health: { nameBn: 'স্বাস্থ্য', imagePath: '/src/assets/images/global_diplomacy_editorial_1798283479819.jpg' },
  weather: { nameBn: 'আবহাওয়া', imagePath: '/src/assets/images/newsroom_editorial_dhaka_1798283478151.jpg' },
  'special-reports': { nameBn: 'বিশেষ প্রতিবেদন', imagePath: '/src/assets/images/global_diplomacy_editorial_1798283479819.jpg' },
};

function resolveAbsoluteImageUrl(rawImage: string | undefined, category: string | undefined, baseUrl: string): string {
  const candidate = (rawImage || '').trim();
  if (candidate.startsWith('https://') || candidate.startsWith('http://')) {
    return candidate;
  }
  if (candidate.startsWith('/src/assets/')) {
    return `${baseUrl}${candidate}`;
  }
  const fallbackPath = (category && CATEGORY_SEO_META[category]?.imagePath) || DEFAULT_OG_IMAGE_PATH;
  return `${baseUrl}${fallbackPath}`;
}

function suggestCategory(title: string, snippet: string, fallback: string): string {
  const text = `${title} ${snippet}`.toLowerCase();
  const rules: Array<[string, string[]]> = [
    ['sports', ['cricket', 'football', 'fifa', 'icc', 'match', 'goal', 'wicket', 'sport', 'ক্রিকেট', 'ফুটবল', 'খেলা', 'ম্যাচ', 'টুর্নামেন্ট']],
    ['technology', ['tech', 'ai', 'software', 'app', 'cyber', 'satellite', 'internet', 'chip', 'google', 'apple', 'প্রযুক্তি', 'ইন্টারনেট', 'সাইবার', 'মোবাইল', 'সফটওয়্যার']],
    ['economy', ['economy', 'inflation', 'gdp', 'bank', 'tax', 'budget', 'remittance', 'imf', 'currency', 'অর্থনীতি', 'বাজেট', 'ব্যাংক', 'মুদ্রাস্ফীতি', 'রেমিট্যান্স', 'রিজার্ভ']],
    ['business', ['market', 'trade', 'export', 'import', 'stock', 'company', 'startup', 'business', 'ব্যবসা', 'বাণিজ্য', 'রপ্তানি', 'শেয়ারবাজার', 'বাজার']],
    ['politics', ['election', 'parliament', 'minister', 'party', 'policy', 'government', 'vote', 'রাজনীতি', 'নির্বাচন', 'সংসদ', 'মন্ত্রী', 'দল', 'সরকার']],
    ['weather', ['weather', 'rain', 'cyclone', 'flood', 'storm', 'heatwave', 'climate', 'আবহাওয়া', 'বৃষ্টি', 'ঘূর্ণিঝড়', 'বন্যা', 'তাপপ্রবাহ', 'জলবায়ু']],
    ['health', ['health', 'hospital', 'vaccine', 'doctor', 'medical', 'disease', 'dengue', 'স্বাস্থ্য', 'হাসপাতাল', 'চিকিৎসা', 'ডেঙ্গু', 'টিকা', 'রোগ']],
    ['education', ['education', 'university', 'school', 'exam', 'student', 'teacher', 'শিক্ষা', 'বিশ্ববিদ্যালয়', 'স্কুল', 'পরীক্ষা', 'শিক্ষার্থী']],
    ['entertainment', ['film', 'movie', 'music', 'cinema', 'actor', 'festival', 'বিনোদন', 'সিনেমা', 'চলচ্চিত্র', 'গান', 'নাটক']],
    ['bangladesh', ['bangladesh', 'dhaka', 'chattogram', 'sylhet', 'khulna', 'rajshahi', 'বাংলাদেশ', 'ঢাকা', 'চট্টগ্রাম', 'সিলেট', 'পদ্মা']],
  ];
  for (const [cat, words] of rules) {
    if (words.some((w) => text.includes(w))) return cat;
  }
  return fallback || 'international';
}

function getBaseUrl(req: Request): string {
  const configured = process.env.APP_URL;
  if (configured && configured.startsWith('http') && !configured.includes('MY_APP_URL')) {
    return configured.replace(/\/$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol;
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${Array.isArray(host) ? host[0] : host}`.replace(/\/$/, '');
}

async function fetchPublishedArticlesForSeo(): Promise<
  Array<{ slug: string; title: string; summary: string; publishedAt: string; updatedAt: string; category: string }>
> {
  if (!FIREBASE_PROJECT_ID) return [];
  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents:runQuery`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'articles' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
          limit: 50,
        },
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return [];
    const rows = (await response.json()) as Array<{ document?: { fields?: Record<string, { stringValue?: string; timestampValue?: string }> } }>;
    return rows
      .map((row) => row.document?.fields)
      .filter((f): f is Record<string, { stringValue?: string; timestampValue?: string }> => Boolean(f?.slug?.stringValue))
      .map((f) => ({
        slug: f.slug.stringValue || '',
        title: f.title?.stringValue || '',
        summary: f.summary?.stringValue || '',
        category: f.category?.stringValue || 'bangladesh',
        publishedAt: f.publishedAt?.stringValue || f.createdAt?.timestampValue || new Date().toISOString(),
        updatedAt: f.updatedAt?.timestampValue || f.publishedAt?.stringValue || new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

async function fetchArticleBySlugForSeo(slug: string): Promise<{
  slug: string;
  title: string;
  summary: string;
  category: string;
  authorName: string;
  imageUrl: string;
  publishedAt: string;
  updatedAt: string;
} | null> {
  if (!FIREBASE_PROJECT_ID || !/^[a-z0-9-]+$/.test(slug)) return null;
  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents:runQuery`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'articles' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'status' },
                    op: 'EQUAL',
                    value: { stringValue: 'published' },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'slug' },
                    op: 'EQUAL',
                    value: { stringValue: slug },
                  },
                },
              ],
            },
          },
          limit: 1,
        },
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as Array<{
      document?: { fields?: Record<string, { stringValue?: string; timestampValue?: string }> };
    }>;
    const f = rows[0]?.document?.fields;
    if (!f?.slug?.stringValue) return null;
    return {
      slug: f.slug.stringValue,
      title: f.title?.stringValue || 'সংবাদ জানালা',
      summary: f.summary?.stringValue || 'দেশ ও বিশ্বের খবর, সহজ ভাষায়।',
      category: f.category?.stringValue || 'bangladesh',
      authorName: f.authorName?.stringValue || 'সংবাদ জানালা ডেস্ক',
      imageUrl: f.imageUrl?.stringValue || '',
      publishedAt: f.publishedAt?.stringValue || f.createdAt?.timestampValue || new Date().toISOString(),
      updatedAt: f.updatedAt?.timestampValue || f.publishedAt?.stringValue || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function buildSeoMetaBlock(req: Request, reqPath: string): Promise<string> {
  const base = getBaseUrl(req);
  let title = 'সংবাদ জানালা — দেশ ও বিশ্বের খবর, সহজ ভাষায়';
  let description =
    'সংবাদ জানালা — বাংলাদেশ ও বিশ্বের সর্বশেষ নির্ভরযোগ্য খবর, রাজনীতি, অর্থনীতি, খেলাধুলা, প্রযুক্তি ও বিশেষ প্রতিবেদন সহজ বাংলায়।';
  let ogType = 'website';
  let canonicalUrl = `${base}${reqPath === '/' ? '' : reqPath}`;
  let imageUrl = resolveAbsoluteImageUrl('', undefined, base);
  let articleMetaTags = '';
  let jsonLdBlock = '';

  const articleMatch = reqPath.match(/^\/article\/([a-z0-9-]+)\/?$/);
  const categoryMatch = reqPath.match(/^\/category\/([a-z0-9-]+)\/?$/);

  if (articleMatch) {
    const slug = articleMatch[1];
    canonicalUrl = `${base}/article/${slug}`;
    const article = await fetchArticleBySlugForSeo(slug);
    if (article) {
      title = `${article.title} — সংবাদ জানালা`;
      description = article.summary.slice(0, 260);
      ogType = 'article';
      imageUrl = resolveAbsoluteImageUrl(article.imageUrl, article.category, base);
      const publishedIso = safeDate(article.publishedAt).toISOString();
      const updatedIso = safeDate(article.updatedAt).toISOString();
      const sectionName = CATEGORY_SEO_META[article.category]?.nameBn || article.category;
      articleMetaTags = [
        `<meta property="article:published_time" content="${escapeHtml(publishedIso)}" />`,
        `<meta property="article:modified_time" content="${escapeHtml(updatedIso)}" />`,
        `<meta property="article:section" content="${escapeHtml(sectionName)}" />`,
      ].join('\n    ');
      const jsonLd = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: article.title,
        description: article.summary,
        image: [imageUrl],
        datePublished: publishedIso,
        dateModified: updatedIso,
        author: { '@type': 'Person', name: article.authorName },
        publisher: { '@type': 'Organization', name: 'সংবাদ জানালা' },
        mainEntityOfPage: canonicalUrl,
        inLanguage: 'bn',
      }).replace(/</g, '\\u003c');
      jsonLdBlock = `<script type="application/ld+json">${jsonLd}</script>`;
    }
  } else if (categoryMatch) {
    const slug = categoryMatch[1];
    const meta = CATEGORY_SEO_META[slug];
    if (meta) {
      title = `${meta.nameBn} — সংবাদ জানালা`;
      description = `${meta.nameBn} বিভাগের সর্বশেষ নির্ভরযোগ্য সংবাদ পড়ুন সংবাদ জানালায়।`;
      imageUrl = `${base}${meta.imagePath}`;
      canonicalUrl = `${base}/category/${slug}`;
    }
  } else if (reqPath === '/latest') {
    title = 'সর্বশেষ সংবাদ — সংবাদ জানালা';
    description = 'বাংলাদেশ ও বিশ্বের সর্বশেষ প্রকাশিত সংবাদ একসাথে পড়ুন সংবাদ জানালায়।';
    canonicalUrl = `${base}/latest`;
  } else if (reqPath === '/about') {
    title = 'আমাদের সম্পর্কে — সংবাদ জানালা';
    description = 'সংবাদ জানালার সম্পাদকীয় নীতিমালা, লক্ষ্য এবং নির্ভরযোগ্য সাংবাদিকতার মানদণ্ড।';
    canonicalUrl = `${base}/about`;
  } else if (reqPath === '/contact') {
    title = 'যোগাযোগ — সংবাদ জানালা';
    description = 'সংবাদ সংশোধনী, পরামর্শ বা সাধারণ যেকোনো বিষয়ে সংবাদ জানালার সম্পাদকীয় ডেস্কের সাথে যোগাযোগ করুন।';
    canonicalUrl = `${base}/contact`;
  } else if (reqPath === '/privacy') {
    title = 'গোপনীয়তা নীতি — সংবাদ জানালা';
    description = 'সংবাদ জানালার পাঠক গোপনীয়তা নীতি ও তথ্য সুরক্ষা বিবরণী।';
    canonicalUrl = `${base}/privacy`;
  } else if (reqPath === '/terms') {
    title = 'ব্যবহারের শর্তাবলি — সংবাদ জানালা';
    description = 'সংবাদ জানালা ওয়েবসাইট ব্যবহারের শর্তাবলি এবং কপিরাইট নীতিমালা।';
    canonicalUrl = `${base}/terms`;
  }

  return [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:site_name" content="সংবাদ জানালা" />`,
    `<meta property="og:locale" content="bn_BD" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(title)}" />`,
    articleMetaTags,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
    jsonLdBlock,
  ]
    .filter(Boolean)
    .join('\n    ');
}

function injectSeoMeta(templateHtml: string, seoBlock: string): string {
  const markerRegex = /<!--\s*SEO_META_START\s*-->[\s\S]*?<!--\s*SEO_META_END\s*-->/;
  if (markerRegex.test(templateHtml)) {
    return templateHtml.replace(markerRegex, seoBlock);
  }
  return templateHtml.replace('</head>', `    ${seoBlock}\n  </head>`);
}

const rssFetchSchema = z.object({
  feedUrl: z.string().url().max(1000),
  sourceName: z.string().min(1).max(140),
  sourceId: z.string().max(128).optional(),
  region: z.enum(['bangladesh', 'international']),
  defaultCategory: z.string().max(64).default('international'),
  maxItems: z.number().int().min(1).max(25).default(10),
});

const aiGenerateSchema = z.object({
  sourceTitle: z.string().min(3).max(400),
  sourceSnippet: z.string().min(10).max(5000),
  sourceName: z.string().min(1).max(160),
  sourceUrl: z.string().url().max(1000).optional().or(z.literal('')),
  region: z.enum(['bangladesh', 'international']).default('bangladesh'),
  writingLanguage: z.enum(['bn', 'bn_en']).default('bn'),
  articleLength: z.enum(['short', 'standard', 'detailed']).default('standard'),
  additionalFacts: z.string().max(4000).optional().default(''),
});

const aiCaptionSchema = z.object({
  title: z.string().min(2).max(240),
  summary: z.string().min(5).max(800),
  sourceName: z.string().max(160).optional().default('সংবাদ জানালা'),
});

const facebookPublishSchema = z.object({
  caption: z.string().min(5).max(2000),
  linkUrl: z.string().url().max(1000),
  imageUrl: z.string().max(1000).optional().or(z.literal('')),
  scheduledPublishTime: z.number().int().optional(),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '512kb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait a moment and try again.' },
  });
  app.use('/api', apiLimiter);

  // SEO endpoints
  app.get('/robots.txt', (req, res) => {
    const base = getBaseUrl(req);
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${base}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (req, res) => {
    const base = getBaseUrl(req);
    const staticPaths = [
      '',
      '/latest',
      '/category/bangladesh',
      '/category/international',
      '/category/politics',
      '/category/economy',
      '/category/business',
      '/category/sports',
      '/category/technology',
      '/category/education',
      '/category/entertainment',
      '/category/health',
      '/category/weather',
      '/category/special-reports',
      '/about',
      '/contact',
      '/privacy',
      '/terms',
    ];
    const articles = await fetchPublishedArticlesForSeo();
    const urls = [
      ...staticPaths.map(
        (p) =>
          `  <url><loc>${escapeXml(base + p)}</loc><changefreq>${p === '' || p === '/latest' ? 'hourly' : 'daily'}</changefreq></url>`
      ),
      ...articles.map(
        (a) =>
          `  <url><loc>${escapeXml(`${base}/article/${a.slug}`)}</loc><lastmod>${escapeXml(
            safeDate(a.updatedAt).toISOString()
          )}</lastmod><changefreq>weekly</changefreq></url>`
      ),
    ];
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
        '\n'
      )}\n</urlset>`
    );
  });

  app.get('/rss.xml', async (req, res) => {
    const base = getBaseUrl(req);
    const articles = await fetchPublishedArticlesForSeo();
    const items = articles
      .map(
        (a) =>
          `    <item>\n      <title>${escapeXml(a.title)}</title>\n      <link>${escapeXml(
            `${base}/article/${a.slug}`
          )}</link>\n      <guid>${escapeXml(`${base}/article/${a.slug}`)}</guid>\n      <category>${escapeXml(
            a.category
          )}</category>\n      <pubDate>${escapeXml(safeDate(a.publishedAt).toUTCString())}</pubDate>\n      <description>${escapeXml(
            a.summary
          )}</description>\n    </item>`
      )
      .join('\n');
    res.type('application/rss+xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>সংবাদ জানালা — Sangbad Janala</title>\n    <link>${escapeXml(
        base
      )}</link>\n    <description>দেশ ও বিশ্বের খবর, সহজ ভাষায়।</description>\n    <language>bn</language>\n${items}\n  </channel>\n</rss>`
    );
  });

  // Protected system status
  app.get('/api/system/status', requireAdmin, (_req, res) => {
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      facebookConfigured: Boolean(process.env.FACEBOOK_PAGE_ID && process.env.FACEBOOK_PAGE_ACCESS_TOKEN),
      facebookApiVersion: process.env.META_GRAPH_API_VERSION || 'v21.0',
      youtubeEnabled: false,
      firebaseProjectConfigured: Boolean(FIREBASE_PROJECT_ID),
      serverTime: new Date().toISOString(),
    });
  });

  // Protected RSS discovery endpoint
  app.post('/api/rss/fetch', requireAdmin, async (req, res) => {
    const parsed = rssFetchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid RSS request parameters.', details: parsed.error.flatten() });
      return;
    }

    const { feedUrl, sourceName, sourceId, region, defaultCategory, maxItems } = parsed.data;
    try {
      const safeUrl = await assertSafePublicUrl(feedUrl);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      let response: globalThis.Response;
      try {
        response = await fetch(safeUrl.toString(), {
          signal: controller.signal,
          redirect: 'error',
          headers: {
            'User-Agent': 'SangbadJanalaRSSBot/1.0 (+editorial-aggregator)',
            Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
          },
        });
      } finally {
        clearTimeout(timeout);
      }

      if (!response.ok) {
        res.status(502).json({
          error: `Source "${sourceName}" returned HTTP ${response.status}. No content was fabricated.`,
          status: response.status,
        });
        return;
      }

      const xmlText = await response.text();
      if (xmlText.length > 2_500_000) {
        res.status(502).json({ error: 'RSS feed exceeded the maximum allowed size (2.5 MB).' });
        return;
      }

      const doc = xmlParser.parse(xmlText) as Record<string, any>;
      const rssItems = doc?.rss?.channel?.item;
      const atomEntries = doc?.feed?.entry;
      const rawEntries = rssItems
        ? Array.isArray(rssItems)
          ? rssItems
          : [rssItems]
        : atomEntries
        ? Array.isArray(atomEntries)
          ? atomEntries
          : [atomEntries]
        : [];

      const items = rawEntries
        .slice(0, maxItems)
        .map((entry: Record<string, any>) => {
          const title = stripHtml(
            typeof entry.title === 'object' ? entry.title?.['#text'] || '' : entry.title || ''
          ).slice(0, 290);
          let link = '';
          if (typeof entry.link === 'string') {
            link = entry.link.trim();
          } else if (Array.isArray(entry.link)) {
            const alt = entry.link.find((l) => l?.['@_rel'] === 'alternate') || entry.link[0];
            link = alt?.['@_href'] || '';
          } else if (entry.link && typeof entry.link === 'object') {
            link = entry.link['@_href'] || entry.link['#text'] || '';
          }
          if (!link || (!link.startsWith('http://') && !link.startsWith('https://'))) {
            return null;
          }
          const snippet = stripHtml(
            entry.description ||
              (typeof entry.summary === 'object' ? entry.summary?.['#text'] : entry.summary) ||
              (typeof entry.content === 'object' ? entry.content?.['#text'] : entry.content) ||
              ''
          ).slice(0, 1200);
          const pubRaw = entry.pubDate || entry.published || entry.updated || '';
          const pubDate = pubRaw ? new Date(String(pubRaw)) : null;
          const publishedAt =
            pubDate && !Number.isNaN(pubDate.getTime()) ? pubDate.toISOString() : '';

          const dedupeKey = crypto
            .createHash('sha256')
            .update(`${title.toLowerCase().trim()}|${link.split('?')[0].toLowerCase().trim()}`)
            .digest('hex')
            .slice(0, 32);

          return {
            title,
            link: link.slice(0, 990),
            dedupeKey,
            sourceId: sourceId || '',
            sourceName,
            publishedAt,
            snippet,
            region,
            suggestedCategory: suggestCategory(title, snippet, defaultCategory),
          };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item && item.title));

      res.json({
        sourceName,
        fetchedAt: new Date().toISOString(),
        count: items.length,
        items,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.name === 'AbortError'
            ? 'Source request timed out after 10 seconds.'
            : err.message
          : 'Failed to reach RSS source.';
      res.status(502).json({
        error: `Could not fetch RSS feed from "${sourceName}": ${message}`,
      });
    }
  });

  // Protected Gemini AI News Writing Engine
  app.post('/api/ai/generate-article', requireAdmin, async (req, res) => {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const parsed = aiGenerateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid input for AI news writer.', details: parsed.error.flatten() });
      return;
    }

    const {
      sourceTitle,
      sourceSnippet,
      sourceName,
      sourceUrl,
      region,
      writingLanguage,
      articleLength,
      additionalFacts,
    } = parsed.data;

    const lengthGuide =
      articleLength === 'short'
        ? '2 concise paragraphs (150-220 words)'
        : articleLength === 'detailed'
        ? '5 to 6 structured paragraphs (450-650 words)'
        : '3 to 4 balanced paragraphs (250-400 words)';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: `You are the senior Bengali newsroom editor for সংবাদ জানালা (Sangbad Janala).
STRICT EDITORIAL RULES:
1. Write ONLY from the factual information provided in the input. NEVER invent quotes, dates, numbers, names, statistics, or eyewitness details.
2. Write in natural, neutral, easy-to-read Bangladeshi Bengali journalism (প্রমিত বাংলা). Avoid clickbait or exaggerated headlines.
3. Clearly distinguish confirmed facts from reported claims. If details are incomplete, explicitly mention that in both the report and verificationNote.
4. Never claim a story is independently verified unless multiple independent sources are explicitly provided in the input.
5. Target report length: ${lengthGuide}.
6. Always output a clean lowercase ASCII hyphenated SEO slug (only a-z, 0-9, and hyphens).
7. Generate ${writingLanguage === 'bn_en' ? 'both Bengali and concise English headline/summary' : 'Bengali fields (English headline optional)'}.
8. Include original attribution to the source name inside verificationNote.`,
        input: JSON.stringify({
          region,
          sourceName,
          sourceUrl: sourceUrl || '',
          sourceTitle,
          sourceSnippet,
          additionalVerifiedNotes: additionalFacts || '',
        }),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Original Bengali headline, neutral and accurate' },
              titleEn: { type: 'string', description: 'Concise English headline' },
              slug: { type: 'string', description: 'SEO-friendly ASCII slug: lowercase letters, digits, hyphens only' },
              summary: { type: 'string', description: '2-sentence Bengali summary' },
              summaryEn: { type: 'string', description: 'Optional 1-2 sentence English summary' },
              content: { type: 'string', description: 'Original Bengali report separated by blank lines between paragraphs' },
              contentEn: { type: 'string', description: 'Optional concise English version if requested, else empty string' },
              category: {
                type: 'string',
                enum: [
                  'bangladesh',
                  'international',
                  'politics',
                  'economy',
                  'business',
                  'sports',
                  'technology',
                  'education',
                  'entertainment',
                  'health',
                  'weather',
                  'special-reports',
                ],
              },
              tags: { type: 'array', items: { type: 'string' }, description: '3 to 6 relevant Bengali or English topic tags' },
              socialCaption: { type: 'string', description: 'Natural Bengali Facebook post caption without clickbait' },
              verificationNote: { type: 'string', description: 'Editorial note stating source attribution and any incomplete/unverified facts' },
              readTimeMinutes: { type: 'integer', description: 'Estimated reading time in minutes (1-10)' },
            },
            required: [
              'title',
              'slug',
              'summary',
              'content',
              'category',
              'tags',
              'socialCaption',
              'verificationNote',
              'readTimeMinutes',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }

      const generated = JSON.parse(raw) as Record<string, any>;
      const safeSlug = String(generated.slug || '')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 120);

      res.json({
        ...generated,
        slug: safeSlug.length >= 3 ? safeSlug : `report-${Date.now().toString(36)}`,
        tags: Array.isArray(generated.tags) ? generated.tags.slice(0, 10).map((t) => String(t).slice(0, 40)) : [],
        readTimeMinutes: Math.min(15, Math.max(1, Number(generated.readTimeMinutes) || 2)),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI generation failed.';
      res.status(502).json({ error: `AI news writing error: ${msg}` });
    }
  });

  // Protected AI Facebook caption generator
  app.post('/api/ai/generate-caption', requireAdmin, async (req, res) => {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }
    const parsed = aiCaptionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid caption request.' });
      return;
    }
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Write one concise, neutral, journalistic Bengali Facebook post caption (2-4 lines) summarizing only the provided headline and summary. Avoid clickbait, fake urgency, or fabricated details. Add 2-3 relevant Bengali hashtags at the end.',
        input: JSON.stringify(parsed.data),
      });
      res.json({ caption: interaction.output_text?.trim() || '' });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Caption generation failed.' });
    }
  });

  // Protected Facebook Page status
  app.get('/api/facebook/status', requireAdmin, (_req, res) => {
    const pageId = process.env.FACEBOOK_PAGE_ID || '';
    const token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '';
    res.json({
      configured: Boolean(pageId && token),
      hasPageId: Boolean(pageId),
      hasAccessToken: Boolean(token),
      apiVersion: process.env.META_GRAPH_API_VERSION || 'v21.0',
      youtubeEnabled: false,
    });
  });

  // Protected Facebook Page publish via official Meta Graph API
  app.post('/api/facebook/publish', requireAdmin, async (req, res) => {
    const pageId = process.env.FACEBOOK_PAGE_ID || '';
    const accessToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '';
    const version = process.env.META_GRAPH_API_VERSION || 'v21.0';

    if (!pageId || !accessToken) {
      res.status(503).json({
        error:
          'Facebook Page API credentials (FACEBOOK_PAGE_ID and FACEBOOK_PAGE_ACCESS_TOKEN) are not configured on the server. Use the manual copy/share workflow until connected.',
      });
      return;
    }

    const parsed = facebookPublishSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid Facebook post payload.', details: parsed.error.flatten() });
      return;
    }

    const { caption, linkUrl, imageUrl, scheduledPublishTime } = parsed.data;
    try {
      const form = new URLSearchParams();
      form.set('access_token', accessToken);

      const resolvedImage =
        imageUrl && imageUrl.startsWith('/src/assets/')
          ? `${getBaseUrl(req)}${imageUrl}`
          : imageUrl || '';
      const usePhoto = Boolean(resolvedImage && resolvedImage.startsWith('https://'));
      let endpoint = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}/feed`;

      if (usePhoto && resolvedImage) {
        endpoint = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}/photos`;
        form.set('url', resolvedImage);
        form.set('caption', `${caption}\n\nবিস্তারিত পড়ুন: ${linkUrl}`);
      } else {
        form.set('message', caption);
        form.set('link', linkUrl);
      }

      if (scheduledPublishTime && scheduledPublishTime > Math.floor(Date.now() / 1000) + 600) {
        form.set('published', 'false');
        form.set('scheduled_publish_time', String(scheduledPublishTime));
      }

      const graphRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        signal: AbortSignal.timeout(15000),
      });

      const body = (await graphRes.json()) as { id?: string; post_id?: string; error?: { message?: string } };
      if (!graphRes.ok || (!body.id && !body.post_id)) {
        res.status(502).json({
          error: body.error?.message || `Meta Graph API returned HTTP ${graphRes.status}.`,
        });
        return;
      }

      res.json({
        success: true,
        externalPostId: body.post_id || body.id,
        scheduled: Boolean(scheduledPublishTime),
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Meta Graph API request failed.' });
    }
  });

  // Protected copyright-free photo search via Wikimedia Commons (CC / Public Domain)
  app.post('/api/media/search-free', requireAdmin, async (req, res) => {
    const schema = z.object({ query: z.string().trim().min(2).max(160) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'ছবি খোঁজার জন্য কমপক্ষে ২ অক্ষরের বিষয় লিখুন।' });
      return;
    }

    try {
      const apiUrl = new URL('https://commons.wikimedia.org/w/api.php');
      apiUrl.searchParams.set('action', 'query');
      apiUrl.searchParams.set('format', 'json');
      apiUrl.searchParams.set('generator', 'search');
      apiUrl.searchParams.set('gsrnamespace', '6');
      apiUrl.searchParams.set('gsrlimit', '15');
      apiUrl.searchParams.set('gsrsearch', `${parsed.data.query} filetype:bitmap`);
      apiUrl.searchParams.set('prop', 'imageinfo');
      apiUrl.searchParams.set('iiprop', 'url|size|mime|extmetadata');
      apiUrl.searchParams.set('iiurlwidth', '1200');

      const wmRes = await fetch(apiUrl.toString(), {
        headers: {
          'User-Agent': 'SangbadJanalaEditorial/1.0 (https://commons.wikimedia.org; educational news portal)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!wmRes.ok) {
        res.status(502).json({ error: `Wikimedia Commons returned HTTP ${wmRes.status}.` });
        return;
      }

      const data = (await wmRes.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              pageid?: number;
              title?: string;
              imageinfo?: Array<{
                url?: string;
                thumburl?: string;
                descriptionurl?: string;
                width?: number;
                height?: number;
                mime?: string;
                extmetadata?: {
                  Artist?: { value?: string };
                  LicenseShortName?: { value?: string };
                  UsageTerms?: { value?: string };
                  ImageDescription?: { value?: string };
                };
              }>;
            }
          >;
        };
      };

      const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp']);
      const safeLicenseRe = /^(cc|public domain|pd-|cc0|gfdl|fal|attribution|mit|bsd)/i;
      const pages = Object.values(data.query?.pages || {});

      const items = pages
        .map((page) => {
          const info = page.imageinfo?.[0];
          if (!info || !info.mime || !allowedMime.has(info.mime)) return null;
          const imgUrl = info.thumburl || info.url || '';
          if (!imgUrl.startsWith('https://')) return null;
          if ((info.width || 0) < 400) return null;

          const license = stripHtml(
            info.extmetadata?.LicenseShortName?.value || info.extmetadata?.UsageTerms?.value || ''
          ).slice(0, 120);
          if (!license || !safeLicenseRe.test(license)) return null;

          const artist = stripHtml(info.extmetadata?.Artist?.value || 'Wikimedia Commons Contributor').slice(0, 120);
          const cleanTitle = (page.title || 'Editorial Photo')
            .replace(/^File:/i, '')
            .replace(/\.[a-z0-9]+$/i, '')
            .replace(/_/g, ' ')
            .slice(0, 160);
          const description = stripHtml(info.extmetadata?.ImageDescription?.value || '').slice(0, 220);

          return {
            id: String(page.pageid || cleanTitle),
            title: cleanTitle,
            url: imgUrl,
            source: artist || 'Wikimedia Commons',
            license,
            caption: description || `${cleanTitle} (সূত্র: Wikimedia Commons, লাইসেন্স: ${license})`,
            attributionUrl: info.descriptionurl || '',
            width: info.width || 0,
            height: info.height || 0,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
        .slice(0, 10);

      res.json({ count: items.length, items });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'কপিরাইট-মুক্ত ছবি খোঁজা যায়নি।',
      });
    }
  });

  // Frontend Vite integration / production static serving with server-side OpenGraph injection
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      try {
        if (req.method !== 'GET' || req.originalUrl.startsWith('/api/')) {
          next();
          return;
        }
        const cleanPath = req.originalUrl.split('?')[0] || '/';
        const indexPath = path.resolve(__dirname, 'index.html');
        const rawTemplate = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const seoBlock = await buildSeoMetaBlock(req, cleanPath);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(injectSeoMeta(transformed, seoBlock));
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const prodIndexPath = path.join(distDir, 'index.html');
    const prodTemplate = fs.existsSync(prodIndexPath) ? fs.readFileSync(prodIndexPath, 'utf-8') : '';
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req, res) => {
      const cleanPath = (req.originalUrl || req.path || '/').split('?')[0] || '/';
      const baseHtml = prodTemplate || fs.readFileSync(prodIndexPath, 'utf-8');
      const seoBlock = await buildSeoMetaBlock(req, cleanPath);
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(injectSeoMeta(baseHtml, seoBlock));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sangbad Janala server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
