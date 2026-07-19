# 🔍 NawbaTak Platform — فحص شامل واستكشاف كامل

---

## 📋 نبذة عامة

**NawbaTak** (نوبتك) هي منصة SaaS متميزة لإدارة الطابور والمواعيد الذكية لصالونات الحلاقة في الجزائر.

| الخاصية | التفاصيل |
|---|---|
| **نوع المشروع** | SaaS Platform — Monorepo |
| **السوق المستهدف** | الجزائر 🇩🇿 (صالونات الحلاقة) |
| **اللغات** | عربية (RTL) + فرنسية + إنجليزية |
| **العملة** | الدينار الجزائري (DZD) |
| **بوابة الدفع** | Chargily Pay (جزائرية) |

---

## 🏗️ البنية المعمارية (Architecture)

```mermaid
graph TB
    subgraph "📱 Clients"
        WEB["nawbatak-web<br/>Vite + React 19"]
        MOB["nawbatak-mobile<br/>Expo 54 + React Native"]
    end

    subgraph "🔧 Backend"
        API["api-server<br/>Express 5"]
        EDGE["Edge Functions<br/>admin-api (Deno)"]
    end

    subgraph "☁️ Supabase"
        AUTH["Auth (Phone OTP)"]
        DB["PostgreSQL<br/>10 tables + RLS"]
        RT["Realtime<br/>queue_entries, appointments, notifications"]
        STOR["Storage<br/>salon photos"]
    end

    subgraph "📦 Shared Libraries"
        LIB_SUP["@workspace/supabase"]
        LIB_TYPES["@workspace/types"]
    end

    WEB --> LIB_SUP --> AUTH & DB & RT
    MOB --> AUTH & DB & RT
    WEB --> EDGE
    API --> DB
    EDGE --> DB
    API --> CHARGILY["Chargily Pay 💳"]
```

### نمط Monorepo
- **أداة الإدارة**: pnpm workspaces
- **TypeScript**: v5.9 — composite projects مع `tsc --build`
- **Config مشترك**: `tsconfig.base.json` مع strict mode

---

## 📦 الأجزاء الأربعة (Artifacts)

### 1. 🌐 nawbatak-web — تطبيق الويب الرئيسي

| الخاصية | التفاصيل |
|---|---|
| **Framework** | Vite 7.3 + React 19.1 |
| **Routing** | Wouter (client-side SPA) |
| **Styling** | Tailwind CSS v4 + custom CSS variables |
| **Animations** | Framer Motion + GSAP |
| **UI Components** | Radix UI (full suite) + shadcn pattern |
| **Charts** | Recharts |
| **i18n** | i18next (AR/FR/EN) |
| **State** | React Context (AuthContext + DashboardContext) |

#### صفحات الويب (25+ صفحة):

**Landing Page (صفحة الهبوط):**
- `Navbar` — شريط التنقل مع تبديل اللغة
- `Hero` — قسم البطل مع CTAs
- `HowItWorks` — 3 خطوات
- `Features` — 6 مميزات
- `Stats` — إحصائيات
- `Pricing` — 4 خطط أسعار
- `Testimonials` — شهادات العملاء
- `CTA` — دعوة للعمل
- `Footer` — التذييل
- `BottomNav` — تنقل سفلي للموبايل
- `MobileLangSwitcher` — مبدل اللغة للموبايل

**Customer Pages (صفحات الزبون):**
- `/login` — تسجيل دخول OTP بالهاتف
- `/app` — الصفحة الرئيسية (قائمة الصالونات + فلترة بالولاية)
- `/app/salon/:slug` — تفاصيل الصالون (خدمات، حلاقين، تقييمات)
- `/app/book/:salonId` — حجز متعدد الخطوات (طابور أو موعد)
- `/app/queue/:entryId` — تتبع الطابور بالوقت الحقيقي (Realtime)
- `/app/bookings` — تاريخ الحجوزات (نشطة/مكتملة/ملغاة)
- `/app/notifications` — الإشعارات
- `/app/profile` — الملف الشخصي
- `/buy-license` — شراء ترخيص عبر Chargily

**Dashboard Pages (لوحة التحكم — للحلاق/صاحب الصالون):**
- `/dashboard/onboarding` — معالج تسجيل صالون جديد (3 خطوات)
- `/dashboard/home` — الرئيسية (بطاقات KPI + ويدجت الطابور الحي)
- `/dashboard/queue` — إدارة الطابور (نادي/أكمل/لم يحضر)
- `/dashboard/appointments` — تقويم المواعيد
- `/dashboard/analytics` — 4 رسوم بيانية (Recharts)
- `/dashboard/services` — CRUD للخدمات
- `/dashboard/reviews` — التقييمات مع الرد المباشر
- `/dashboard/settings` — إعدادات الصالون (رفع صور + ساعات العمل)
- `/dashboard/subscription` — بطاقات الاشتراك + تاريخ الدفع

**Admin Pages (لوحة الأدمن):**
- `/admin/overview` — نظرة عامة (إحصائيات)
- `/admin/salons` — إدارة الصالونات
- `/admin/users` — إدارة المستخدمين
- `/admin/subscriptions` — إدارة الاشتراكات
- `/admin/notifications` — إرسال إشعارات جماعية
- `/admin/license-keys` — إدارة مفاتيح التراخيص
- `/admin/settings` — إعدادات المنصة (أسعار + جهات اتصال)

#### نظام الحماية (Route Guards):
- `ProtectedRoute` — يتطلب تسجيل الدخول
- `DashboardRoute` — يتطلب دور `barber` أو `admin`
- `AdminRoute` — يتطلب دور `admin` فقط

---

### 2. 📱 nawbatak-mobile — تطبيق الموبايل

| الخاصية | التفاصيل |
|---|---|
| **Framework** | Expo 54 + React Native 0.81 |
| **Routing** | Expo Router (file-based) |
| **Styling** | NativeWind (Tailwind for RN) v4 |
| **Fonts** | Tajawal (عربي) + Inter (لاتيني) |
| **Theme** | Dark mode — `#0F0F14` bg + `#C9982A` gold |
| **State** | React Context (Auth + Language) + React Query |

#### شاشات الموبايل:

- `/(auth)/index` — تسجيل الدخول OTP بالهاتف (+213)
- `/(setup)/salon-setup` — إعداد صالون جديد
- `/(tabs)/index` — الصفحة الرئيسية (قائمة الصالونات)
- `/(tabs)/search` — بحث مع فلترة بالولاية
- `/(tabs)/bookings` — الحجوزات (نشطة/مكتملة/ملغاة)
- `/(tabs)/notifications` — الإشعارات (Realtime)
- `/(tabs)/profile` — الملف الشخصي + مبدل اللغة
- `/salon/[id]` — تفاصيل الصالون
- `/booking/queue` — الانضمام للطابور
- `/booking/appointment` — حجز موعد (4 خطوات)
- `/queue-tracker` — تتبع الطابور بالوقت الحقيقي
- `/salon-settings` — إعدادات الصالون

---

### 3. 🖥️ api-server — خادم API

| الخاصية | التفاصيل |
|---|---|
| **Framework** | Express 5 |
| **Logging** | Pino + pino-http |
| **Build** | esbuild (custom build.mjs) |
| **Database** | Supabase via service role key |

#### الروابط (Routes):
- `GET /api/health` — فحص صحة الخادم
- `POST /api/chargily/checkout` — إنشاء جلسة دفع Chargily
- `POST /api/chargily/webhook` — استقبال webhook من Chargily (إنشاء مفتاح ترخيص تلقائي)
- `GET /api/chargily/license` — استرجاع مفتاح الترخيص بعد الدفع

---

### 4. 🎨 mockup-sandbox — بيئة تصميم

- بيئة Vite مخصصة لتصميم mockups والنماذج الأولية
- يحتوي على plugin خاص `mockupPreviewPlugin.ts`

---

## 📚 المكتبات المشتركة (Shared Libraries)

| المكتبة | الوظيفة |
|---|---|
| `@workspace/supabase` | عميل Supabase المشترك (browser + server) مع TypeScript types |
| `@workspace/types` | أنواع TypeScript المولدة تلقائياً من Supabase (733 سطر) |
| `@workspace/db` | Drizzle ORM (مرجع فقط، غير مستخدم بشكل أساسي) |
| `@workspace/api-spec` | OpenAPI spec |
| `@workspace/api-client-react` | React Query hooks مولدة |
| `@workspace/api-zod` | Zod schemas مولدة من OpenAPI |

---

## 🗄️ قاعدة البيانات (Database Schema)

### 10 جداول + RLS على الكل:

```mermaid
erDiagram
    profiles ||--o{ salons : "owns"
    profiles ||--o{ barbers : "linked_to"
    profiles ||--o{ queue_entries : "joins"
    profiles ||--o{ appointments : "books"
    profiles ||--o{ reviews : "writes"
    profiles ||--o{ notifications : "receives"
    
    salons ||--o{ barbers : "has"
    salons ||--o{ services : "offers"
    salons ||--o{ queue_entries : "manages"
    salons ||--o{ appointments : "schedules"
    salons ||--o{ reviews : "receives"
    salons ||--o{ subscriptions : "subscribes"
    
    barbers ||--o{ queue_entries : "serves"
    barbers ||--o{ appointments : "assigned"
    services ||--o{ appointments : "for"
```

### Enums (10 أنواع):
`user_role` • `language_code` • `subscription_plan` • `queue_status` • `appointment_status` • `booking_type` • `notification_type` • `notification_channel` • `subscription_status` • `billing_cycle`

### Migrations (12 ملف):
1. `initial_schema` — المخطط الأولي (502 سطر)
2. `fix_rls_and_realtime` — إصلاح RLS + Realtime
3. `security_hardening` — تعزيز الأمان
4. `harden_customer_update_policies` — سياسات تحديث العملاء
5. `fix_services_public_read` — إصلاح قراءة الخدمات
6. `promote_to_barber_rpc` — RPC ترقية لحلاق
7. `advance_queue_rpc` — RPC تقدم الطابور
8. `admin_rls_policies` — سياسات الأدمن
9. `license_keys` — جدول مفاتيح التراخيص
10. `salons_license_key_link` — ربط الصالون بالترخيص
11. `apply_license_rpc` — RPC تطبيق الترخيص
12. `salon_creation_errors` — إدارة أخطاء إنشاء الصالون

---

## ☁️ Supabase Edge Functions

### `admin-api` (Deno) — 289 سطر

**عمليات عامة (بدون مصادقة admin):**
- `license-keys/validate` — التحقق من صلاحية مفتاح الترخيص
- `license-keys/activate` — تفعيل مفتاح وترقية المستخدم لحلاق
- `settings/get-contacts` — جلب بيانات التواصل

**عمليات الأدمن (تتطلب دور admin):**
- `stats` — إحصائيات المنصة الكاملة
- `salons/list` + `salons/update` — إدارة الصالونات
- `users/list` — قائمة المستخدمين
- `subscriptions/list` + `subscriptions/update` — إدارة الاشتراكات
- `notifications/send` + `notifications/get-users` — إرسال إشعارات جماعية
- `settings/get` + `settings/update` + `settings/update-contacts` — إعدادات المنصة
- `license-keys/list` + `create` + `revoke` + `restore` + `delete` — إدارة التراخيص

---

## 🔐 نظام المصادقة (Authentication)

| الجانب | التفاصيل |
|---|---|
| **الطريقة** | Phone OTP عبر Supabase Auth |
| **الدول** | الجزائر (+213) |
| **Auto Profile** | Trigger `on_auth_user_created` ينشئ profile تلقائياً |
| **الأدوار** | `customer` → `barber` → `admin` |
| **Session** | JWT مع auto-refresh |

---

## 🎨 نظام التصميم (Design System)

| Token | القيمة |
|---|---|
| **الخلفية** | `#0F0F14` (bg-dark) |
| **السطح** | `#1A1A24` (surface) |
| **الذهبي** | `#C9982A` (العلامة التجارية الرئيسية) |
| **النص** | `#EAEAEA` (primary) / `#9A9AAA` (secondary) |
| **الخط العربي** | Tajawal |
| **الخط اللاتيني** | Inter |
| **Border Radius** | 16px (default) / 8px (sm) / 24px (lg) |
| **Glass Effect** | blur(20px) + rgba border |

### أنماط CSS مخصصة:
- `.glass-card` — بطاقة زجاجية
- `.gold-gradient` — تدرج ذهبي
- `.gold-text` — نص ذهبي متدرج
- `.gold-btn` — زر ذهبي مع hover effect
- `.outline-btn` — زر بحدود
- `.grain-overlay` — تراكب نقطي خفيف
- Animations: `float`, `shimmer`, `pulse-gold`, `spin-slow`

---

## 💳 نظام الدفع (Payment System)

```mermaid
sequenceDiagram
    participant C as العميل
    participant W as nawbatak-web
    participant A as api-server
    participant CH as Chargily Pay
    participant DB as Supabase

    C->>W: يختار خطة ويدفع
    W->>A: POST /api/chargily/checkout
    A->>CH: إنشاء checkout session
    CH-->>A: checkout_url
    A-->>W: redirect URL
    W->>C: يُحول لصفحة الدفع
    C->>CH: يدفع
    CH->>A: POST /api/chargily/webhook
    A->>DB: إنشاء license_key تلقائي
    C->>W: يعود لصفحة النجاح
    W->>A: GET /api/chargily/license
    A-->>W: مفتاح الترخيص
```

### خطط الأسعار:
| الخطة | الشهري |
|---|---|
| Basic | 2,900 DZD |
| Pro | 5,900 DZD |
| Premium | 9,900 DZD |

---

## 🌍 نظام الترجمة (i18n)

- **الويب**: i18next مع 766 سطر من الترجمات (AR/FR/EN)
- **الموبايل**: نظام ترجمة مخصص عبر `LanguageContext` (21,370 bytes)
- **التخزين**: `localStorage` (ويب) / `AsyncStorage` (موبايل) — key: `nawbatak_lang`
- **RTL**: دعم كامل مع `document.dir = "rtl"` للعربية

---

## 📊 الملفات المرفقة (Attached Assets)

11 ملف في `attached_assets/`:
- صور mockup وتصميمات UI
- ملفات نصية مع prompts التطوير الأصلية

---

## ✅ ملخص حالة الميزات

| الميزة | الويب | الموبايل | Backend |
|---|---|---|---|
| Landing Page | ✅ مكتملة | — | — |
| Phone OTP Login | ✅ | ✅ | ✅ Supabase Auth |
| Salon Listing + Search | ✅ | ✅ | ✅ RLS |
| Salon Details | ✅ | ✅ | ✅ |
| Join Queue | ✅ | ✅ | ✅ + Realtime |
| Queue Tracker (Live) | ✅ | ✅ | ✅ Realtime |
| Book Appointment | ✅ | ✅ | ✅ |
| Booking History | ✅ | ✅ | ✅ |
| Notifications | ✅ | ✅ | ✅ Realtime |
| Profile Edit | ✅ | ✅ | ✅ |
| Dashboard Home (KPI) | ✅ | — | ✅ |
| Queue Manager | ✅ | — | ✅ |
| Appointment Calendar | ✅ | — | ✅ |
| Analytics Charts | ✅ | — | ✅ |
| Services CRUD | ✅ | — | ✅ |
| Reviews + Reply | ✅ | — | ✅ |
| Salon Settings | ✅ | ✅ (salon-settings) | ✅ |
| Subscription Plans | ✅ | — | ✅ |
| Onboarding Wizard | ✅ | ✅ (salon-setup) | ✅ |
| Admin Dashboard | ✅ (7 صفحات) | — | ✅ Edge Function |
| License Keys System | ✅ | — | ✅ |
| Chargily Payment | ✅ | — | ✅ API Server |
| WhatsApp Notifications | — | — | ⚠️ Edge Function placeholder |
| Map View | ⚠️ Placeholder | ⚠️ Placeholder | — |
| i18n (AR/FR/EN) | ✅ | ✅ | — |

---

## ⚠️ النقاط التي تحتاج اهتمام / فجوات

### 🔴 مشاكل محتملة:
1. **Vite Config يتطلب `PORT` و `BASE_PATH`** — لن يعمل محلياً بدون تعيينهم
2. **Mobile env vars** تستخدم `EXPO_PUBLIC_*` لكن الملف يستخدم pattern مختلف
3. **عدم وجود tests** — لا unit tests ولا integration tests
4. **Edge Function واحدة فقط** (`admin-api`) تحمل كل المنطق — قد تحتاج تقسيم

### 🟡 ميزات ناقصة:
1. **WhatsApp Notifications** — يوجد Edge Function placeholder (`send-whatsapp`) لكن فارغ
2. **Appointment Reminders** — يوجد placeholder (`send-appointment-reminder`) لكن فارغ
3. **Map View** — مذكور كـ "قيد التطوير" في الويب والموبايل
4. **Push Notifications** — لا يوجد تكامل مع FCM/APNs
5. **Offline Support** — لا يوجد في الموبايل
6. **Barber Dashboard في الموبايل** — غير موجود (فقط إعدادات الصالون)

### 🟢 نقاط قوة:
1. **بنية monorepo احترافية** مع workspace shared types
2. **RLS شامل** على كل الجداول مع helper functions
3. **نظام تراخيص كامل** مع دفع Chargily
4. **i18n شامل** بـ 3 لغات
5. **تصميم premium** مع dark theme + gold accents
6. **Realtime** على الطابور والمواعيد والإشعارات
7. **12 migration SQL** منظمة ومتدرجة

---

## 📁 عدد الملفات والأحجام

| المجلد | الملفات | الحجم التقريبي |
|---|---|---|
| nawbatak-web/src | ~35+ ملف | ~250 KB |
| nawbatak-mobile/app | ~15+ ملف | ~200 KB |
| api-server/src | ~6 ملفات | ~15 KB |
| supabase/migrations | 12 ملف | ~50 KB |
| supabase/functions | 1 ملف | ~12 KB |
| lib/ (shared) | ~10 ملفات | ~25 KB |
| i18n translations | 766 سطر | ~30 KB |
| TypeScript types | 733 سطر | ~23 KB |

---

> **المشروع متقدم جداً ومبني بشكل احترافي.** أخبرني بالتحديد وش تبي تكمل أو تضيف وأساعدك! 🚀
