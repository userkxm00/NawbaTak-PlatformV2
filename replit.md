# NawbaTak — Workspace

## Overview

NawbaTak is a premium SaaS platform for smart barbershop queue & appointment management in Algeria. This is a pnpm workspace monorepo with TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Backend database**: Supabase (PostgreSQL + Auth + Realtime + Storage + Edge Functions)
- **API framework**: Express 5 (api-server artifact)
- **Validation**: Zod (`zod/v4`)

## Supabase Project

- **Project ref**: `plzmuhnadkzxbtvjwjbu`
- **URL**: `https://plzmuhnadkzxbtvjwjbu.supabase.co`
- **Tables**: profiles, salons, barbers, services, queue_entries, appointments, reviews, notifications, subscriptions, platform_settings
- **Realtime tables**: queue_entries, appointments, notifications
- **RLS**: Enabled on all tables
- **Edge Functions**: `admin-api` (deployed) — all admin data operations via service-role key
- **Platform settings key**: `pricing` (not `pricing_config`)

## Environment Variables Required

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL (browser-safe)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key (browser-safe)
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only admin key
- `SUPABASE_ACCESS_TOKEN` — CLI access token
- `SUPABASE_PROJECT_REF` — Project ID
- `SUPABASE_DB_PASSWORD` — Database password
- `CHARGILY_API_KEY` — Chargily Pay API key (Algerian payments)
- `CHARGILY_SECRET` — Chargily Pay secret

## nawbatak-web Routes

- `/` — Marketing landing page (AR/FR/EN, RTL support)
- `/login` — Customer OTP login
- `/app` — Customer home (salon list with map/list toggle)
- `/app/salon/:slug` — Salon detail + queue/appointment CTAs
- `/app/book/:salonId` — Multi-step booking flow
- `/app/queue/:entryId` — Live queue tracker (Realtime)
- `/app/bookings` — Customer booking history (Active/Completed/Cancelled tabs)
- `/app/notifications` — Notifications
- `/app/profile` — Profile + phone editing
- `/dashboard/onboarding` — New salon registration wizard (3 steps)
- `/dashboard/home` — Barber home: stat cards + live queue widget + upcoming appointments
- `/dashboard/queue` — Queue manager: call/complete/no-show actions, Realtime
- `/dashboard/appointments` — Week/day calendar with confirm/cancel actions
- `/dashboard/analytics` — 4 Recharts charts (customers/day, earnings/week, services pie, peak hours)
- `/dashboard/services` — Service CRUD with modal form
- `/dashboard/reviews` — Customer reviews with inline reply form
- `/dashboard/settings` — Salon settings: photo upload to Supabase Storage, working hours grid
- `/dashboard/subscription` — Subscription plan cards + payment history

## Contexts

- `AuthContext` — Supabase auth session, user, loading state
- `DashboardContext` — Salon, barber, profile data for barber dashboard pages

## nawbatak-mobile Routes (Expo)

- `/` → root redirect (auth check)
- `/(auth)` — Phone OTP login: Algerian phone (+213), 6-digit code
- `/(tabs)` — 5-tab navigator with gold/dark theme
  - `/index` — Home: salon list with gold badge, search bar
  - `/search` — Search with wilaya filter chips
  - `/bookings` — Active/Completed/Cancelled tabs (queue + appointments)
  - `/notifications` — Realtime notification inbox with read/unread
  - `/profile` — Avatar, name/phone edit, language switcher (AR/FR/EN)
- `/salon/[id]` — Salon detail: photo gallery, stats, services/barbers/reviews tabs, booking CTAs
- `/booking/queue` — Join queue: barber selection, guest name/phone, animated ticket
- `/booking/appointment` — 4-step wizard: service → barber → datetime → confirm
- `/queue-tracker` — Live Realtime queue tracker with position ring, estimated wait

## Mobile App Details

- **Expo artifact**: slug `nawbatak-mobile`, port 20328, previewPath `/nawbatak-mobile/`
- **Fonts**: Tajawal (Arabic headings), Inter (numbers/Latin)
- **Colors**: bg `#0F0F14`, gold `#C9982A`, surface `#1A1A24`
- **Supabase**: Direct client (not Express API), env vars `EXPO_PUBLIC_SUPABASE_*` in `.env`
- **Realtime**: Notifications + queue tracker use `supabase.channel().on('postgres_changes', ...)`
- **Auth**: Phone OTP → `supabase.auth.signInWithOtp` → `supabase.auth.verifyOtp`
- **i18n**: Custom translations object (AR/FR/EN), stored in AsyncStorage as `nawbatak_lang`
- **Tab navigator**: Expo Tabs + BlurView (iOS) / solid bg (web/Android)

## Structure

```text
nawbatak/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server (health check, admin-only routes)
│   ├── nawbatak-mobile/    # Expo customer mobile app (iOS/Android/Web)
│   └── mockup-sandbox/     # Design mockup sandbox
├── lib/                    # Shared libraries
│   ├── supabase/           # Supabase browser + admin clients (@workspace/supabase)
│   ├── types/              # Generated Supabase TypeScript types (@workspace/types)
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM (kept for reference, not primary)
├── supabase/               # Supabase project config
│   ├── config.toml         # Supabase CLI config
│   ├── migrations/         # SQL migrations (pushed via supabase db push)
│   └── functions/          # Edge Functions (Deno)
│       ├── send-whatsapp/  # WhatsApp notification sender
│       └── send-appointment-reminder/  # Appointment reminder cron
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml     # Workspace config + catalog
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root scripts
```

## Key Library: @workspace/supabase

```typescript
import { createBrowserClient } from "@workspace/supabase";

// In Vite/React artifacts:
const supabase = createBrowserClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// Auth
const { data, error } = await supabase.auth.signInWithOtp({ phone: '+213...' });

// Data
const { data: salons } = await supabase.from('salons').select('*').eq('is_active', true);

// Realtime
supabase.channel('queue:salonId')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_entries', filter: 'salon_id=eq.salonId' }, handler)
  .subscribe();
```

## Supabase CLI Commands

```bash
export PATH="$HOME/.local/bin:$PATH"       # CLI installed at ~/.local/bin/supabase
supabase login --token $SUPABASE_ACCESS_TOKEN
supabase link --project-ref $SUPABASE_PROJECT_REF
supabase db push                            # Apply new migrations
supabase gen types typescript --project-id $SUPABASE_PROJECT_REF > lib/types/supabase.ts
```

## TypeScript & Composite Projects

- `lib/*` packages are composite and emit declarations via `tsc --build`
- `artifacts/*` are leaf packages checked with `tsc --noEmit`
- Root `tsconfig.json` references: lib/db, lib/api-client-react, lib/api-zod, lib/types, lib/supabase

## Vite Environment Variables

Web artifacts should use `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Vite only exposes `VITE_*` prefixed vars to the browser). Add these as secrets (same values as `NEXT_PUBLIC_*`).

## Database Schema (all in Supabase public schema)

| Table | Key columns |
|---|---|
| profiles | id (auth.users FK), full_name, phone, role (customer/barber/admin), language |
| salons | id, owner_id, name/name_ar/name_fr, slug, city, wilaya, subscription_plan, is_active |
| barbers | id, salon_id, name/name_ar, is_active |
| services | id, salon_id, name_ar/name_fr/name_en, price, duration_minutes |
| queue_entries | id, salon_id, customer_id, position, status, queue_date |
| appointments | id, salon_id, barber_id, customer_id, service_id, appointment_datetime, status |
| reviews | id, salon_id, customer_id, rating (1-5), comment, barber_reply |
| notifications | id, user_id, type, title, message, channel, is_read |
| subscriptions | id, salon_id, plan, price_dzd, billing_cycle, status |
| platform_settings | key (PK), value (jsonb) — includes pricing config |
