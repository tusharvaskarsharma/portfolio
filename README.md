# Minecraft-Inspired 3D Voxel Portfolio

A high-performance, Minecraft-inspired 3D portfolio world built with React, TypeScript, Three.js, and React Three Fiber. Visitors can either follow an interactive guided tour or explore freely across an floating island with custom voxel lighting, interactive beacons, modal showcases, synthesized audio, and touch controls.

## Features
- **Cinematic Floating Island**: Custom voxel terrain with cliff overhangs, waterfall with splash particles, foliage, flowers, and cobblestone pathways.
- **Voxel Character & Personalization**: Fully customizable voxel avatar with walking limb swing, idle breathing, and greeting wave animations. Centralized in `src/data/character.ts`.
- **5 Interactive Portfolio Zones**: About Me, Projects Lab, Achievement Hall, Skills Tower, and Contact Portal with distinct floating beacons and proximity detection.
- **Audio Synthesizer (Zero Copyright Assets)**: Lightweight Web Audio API sound generator for footstep rustles, UI clicks, beacon harmonic chimes, tour arpeggios, and ambient pentatonic background music with persistent mute toggle.
- **Guided Tour & Free Exploration**: Data-driven tour sequence with camera framing, auto-navigation, skip/pause/resume controls, and a welcome onboarding overlay.
- **Performance Optimized**: Chunk splitting (`three-vendor`, `r3f-vendor`, lazy `PortfolioModal`), merged terrain geometry, and instanced vegetation.
- **Accessibility & Fallbacks**: Visible focus rings (`:focus-visible`), `prefers-reduced-motion` compliance, ARIA attributes, and WebGL-unavailable fallback view.
- **Mobile & Touch Friendly**: Virtual directional joystick, responsive HUD layouts, touch camera rotation, and viewport adaptation.

## Requirements
- Node.js 20.19+ or 22.12+
- npm

## Run Locally
```bash
npm install
npm run dev
```

## Production Build & Preview
```bash
npm run build
npm run preview
```

## Customizing Your Character Avatar
Appearance colors and hex codes are centralized in `src/data/character.ts`:
```typescript
export const CHARACTER_APPEARANCE = {
  skin: '#e0b088',      // Face, neck, hands
  hair: '#3d2314',      // Hair top, sides, back
  shirt: '#2563eb',     // Torso, upper arms
  pants: '#1e293b',     // Legs
  shoes: '#475569',     // Boots / shoe base
  eyes: '#1e3a8a',      // Eye pixel color
  collar: '#1d4ed8',    // Collar accent
};
```
Modify these hex values to customize your avatar's outfit, hair color, or skin tone.

## Auditing and Customizing Portfolio Content
Portfolio background, projects, achievements, skills, and contact information are defined in:
- `src/data/portfolio.ts` — Contains `ABOUT_DATA`, `PROJECTS_DATA`, `ACHIEVEMENTS_DATA`, `SKILLS_DATA`, and `CONTACT_DATA`.
- `src/data/tour.ts` — Defines the 5 data-driven tour stops, camera coordinates, and narration text.

Items needing verification are flagged with `[VERIFY / EDIT: ...]`. Replace placeholders with your own links and credentials.

## Deploying to Vercel

### Option 1: Vercel CLI
```bash
npm install -g vercel
vercel
```

### Option 2: Git Integration via Vercel Dashboard
1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In the [Vercel Dashboard](https://vercel.com/new), select "Add New Project" and import your repository.
3. Configure settings:
   - **Framework Preset**: Vite
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
4. Click **Deploy**.

`vercel.json` is already configured for single-page routing rewrites, asset caching headers, and security HTTP headers.

---

## 🔒 Portfolio Admin CMS (`/iamadmin`) & Supabase Setup

The portfolio includes a private Content Management System (CMS) at `/iamadmin` backed by Supabase. Public visitors can only view published records, while authenticated administrators in the `admin_users` allowlist have full CRUD access, reordering, draft/publish control, and image asset uploads.

### 1. Database Setup & Migrations

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard) and open your project.
2. Open the **SQL Editor** from the left navigation.
3. Open the migration file:
   [`supabase/migrations/20261026_init_portfolio_cms.sql`](file:///d:/PORTFOLIO/supabase/migrations/20261026_init_portfolio_cms.sql)
4. Paste and execute the SQL migration. It automatically:
   - Creates the `admin_users`, `portfolio_profile`, `projects`, `achievements`, `skills`, `social_links`, and `site_settings` tables.
   - Enables Row Level Security (RLS) on all exposed tables.
   - Defines the `public.is_admin()` security definer function.
   - Configures public read policies for published content and admin-only write policies.
   - Sets up the `portfolio-media` storage bucket and access policies.
   - Seeds the tables with the existing verified portfolio content.

### 2. Designating Your Admin Account

To maintain strict security, admin privileges are granted exclusively through the database-level allowlist table (`public.admin_users`), not through editable client metadata or email assertions:

1. In Supabase Dashboard, navigate to **Authentication → Users**.
2. If you don't have an account yet, click **Add User → Create User** (or use "Send magic link" / sign up).
3. Copy your user's **User UID** (a UUID like `e7b8c12a-3456-4789-abcd-ef0123456789`).
4. In the **SQL Editor**, run the SQL query from [`supabase/set_admin_user.sql`](file:///d:/PORTFOLIO/supabase/set_admin_user.sql):
   ```sql
   INSERT INTO public.admin_users (user_id, email)
   VALUES ('YOUR_USER_UUID_HERE', 'your.email@example.com')
   ON CONFLICT (user_id) DO NOTHING;
   ```
5. You can now log in at `/iamadmin` with your email and password.

> **Note:** If an authenticated non-admin user signs in at `/iamadmin`, the CMS displays an **Access Denied** screen showing their User UUID, the exact SQL command to allowlist them, and a sign out button.

### 3. Supabase Storage (`portfolio-media`)

The migration creates a storage bucket named `portfolio-media`:
- **Public Read Access**: Visitors can load project thumbnails and achievement screenshots.
- **Admin Write/Delete Access**: Only users verified by `public.is_admin()` can upload or delete assets.
- **Max File Size**: 5 MB.
- **Allowed MIME Types**: PNG, JPEG, WebP, GIF, SVG.

### 4. Local Environment Configuration

Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Fill in your Supabase project credentials (found in **Project Settings → API**):
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-or-anon-key
```

> **Security Rule:** Never include your `service_role` secret key in any client-side file, `VITE_` environment variable, or committed file. Only public/anon keys should be used in frontend applications.

### 5. Vercel Production Environment Variables

1. Go to your project settings in the [Vercel Dashboard](https://vercel.com).
2. Navigate to **Settings → Environment Variables**.
3. Add the following variables for **Production** and **Preview**:
   - `VITE_SUPABASE_URL`: `https://your-project-id.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: `your-supabase-publishable-or-anon-key`
4. In Supabase Dashboard, navigate to **Authentication → URL Configuration**:
   - **Site URL**: `https://your-vercel-domain.vercel.app`
   - **Redirect URLs**: Add `https://your-vercel-domain.vercel.app/iamadmin` and `http://localhost:5173/iamadmin`
5. Trigger a deployment in Vercel to apply the variables.


