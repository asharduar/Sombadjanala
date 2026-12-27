# সংবাদ জানালা (Sangbad Janala) — Architecture & Setup Guide

## 1. System Architecture
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 (mobile-first Bengali broadsheet UI with optional English interface).
- **Backend**: Node.js + Express (`server.ts`) hosting protected `/api/*` routes, rate limiting, RSS/Atom feed parsing, Gemini AI news drafting (`gemini-helium` via `@google/genai` Interactions API), Meta Graph API Facebook Page publishing, and dynamic SEO endpoints (`/sitemap.xml`, `/rss.xml`, `/robots.txt`).
- **Database & Auth**: Firebase Firestore (Enterprise database `ai-studio-remixsangbadjana-4bb0690e-477c-4ab1-acee-6fa658c2e110`) + Firebase Google Authentication with verified email checks and hardened `firestore.rules`.

## 2. Firestore Collections (`firebase-blueprint.json`)
- `/articles/{articleId}` — News reports (public read strictly when `status == 'published'`).
- `/categories/{categoryId}` — All 12 news sections (public read, admin write).
- `/sources/{sourceId}` — Configured RSS news sources (admin only).
- `/inboxItems/{itemId}` — Deduplicated RSS news items awaiting AI drafting (admin only).
- `/mediaLibrary/{mediaId}` — Authorized images & editorial illustrations with source/license metadata (admin only).
- `/settings/site` — Public website branding, SEO, and contact configuration.
- `/automationSettings/config` — Admin-only automation rules (default publishing mode: `approval`).
- `/socialPosts/{postId}` — Facebook Page queue and publishing status logs (YouTube remains disabled in Phase 1).
- `/activityLogs/{logId}` — Immutable audit trail of admin and automation actions.
- `/admins/{adminId}` — Authorized editor registry.
- `/users/{userId}` — Private user profiles (owner/admin only).
- `/contactMessages/{msgId}` — Reader contact inquiries (public submit, admin manage).

## 3. Admin Login Setup
1. Navigate to `/admin`.
2. Sign in with the authorized verified Google account (`shesirmahmud@gmail.com`, configured in both `firestore.rules` and `ADMIN_EMAILS`).
3. Click **ডিফল্ট সেটআপ করুন** (Initialize Defaults) on the Overview tab to create the 12 categories, site settings, automation defaults, and register the 5 original editorial illustrations in the media library.
4. To authorize additional editors, enter their Firebase UID and email in **ব্যবহারকারী ও বার্তা**.

## 4. Connecting RSS & AI Writing
1. Open **সংবাদ উৎস (RSS)** in `/admin`.
2. Add any trusted public RSS/Atom feed (or click a suggested feed such as BBC News Bangla, BBC News World, DW Bengali, BBC Technology, or BBC Sport).
3. Click **এখনই সংগ্রহ চালান** (Run Now). Failed feeds show exact HTTP/network errors without fabricating content.
4. Open **নিউজ ইনবক্স** and tap **এআই বাংলা খসড়া তৈরি করুন**. Drafts are routed to **অনুমোদনের অপেক্ষায়** (Pending Approval) by default for human editorial review.

## 5. Connecting Facebook Page (Meta Graph API)
Keep secrets strictly in server-side environment variables (never in frontend code):
- `FACEBOOK_PAGE_ID`
- `FACEBOOK_PAGE_ACCESS_TOKEN` (long-lived token with `pages_manage_posts` and `pages_read_engagement`)
- `META_GRAPH_API_VERSION` (optional, defaults to `v21.0`)

Until these are set, `/admin` → **ফেসবুক পেজ** provides a full preview and one-tap **ক্যাপশন ও লিংক কপি** workflow without falsely marking posts as published.

## 6. GitHub Upload & Deployment
1. Never commit `.env` or private tokens (`.env.example` contains placeholders only).
2. Run `npm run build` and verify `npm run lint` passes.
3. Deploy using a Node.js host (setting `PORT`, `APP_URL`, `GEMINI_API_KEY`, `ADMIN_EMAILS`, and optional Facebook secrets). Start command: `npm run start`.

## 7. Android Phone Daily Workflow
1. Open the portal URL in Chrome on Android and tap **Add to Home screen**.
2. Open `/admin` using the header button and sign in with Google.
3. Use the mobile menu drawer to review **নিউজ ইনবক্স**, **অনুমোদনের অপেক্ষায়**, and publish or schedule stories directly with touch-friendly buttons.

## 8. Testing Checklist
- Public routes load cleanly on mobile and desktop (`/`, `/latest`, `/category/:slug`, `/article/:slug`, `/search`, `/about`, `/contact`, `/privacy`, `/terms`).
- Language toggle switches UI cleanly between Bengali (primary) and English.
- Unauthenticated requests to `/api/system/status`, `/api/rss/fetch`, `/api/ai/generate-article`, and `/api/facebook/publish` return HTTP `401`.
- `/robots.txt`, `/sitemap.xml`, and `/rss.xml` return HTTP `200`.
- Contact form persists messages into Firestore `/contactMessages`.
- No AI-generated editorial illustration is presented without an explicit disclosure label.
