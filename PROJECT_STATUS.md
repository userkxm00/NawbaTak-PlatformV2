# NawbaTak Platform (نوبة تك) - Project Status & Handover Documentation

This document contains the complete state of the NawbaTak platform, detailing the features built, codebase structure, database changes, and instructions for future AI coding assistants (like Antigravity) to pick up where we left off.

---

## 🎯 Project Overview
NawbaTak is a comprehensive, production-ready SaaS platform built for the Algerian market. It manages barbershop and salon booking queues, appointments, services, products, and employee commissions/rent models.

### Key Technology Stack:
1. **Frontend Web** (`artifacts/nawbatak-web`): React 19, Vite, TypeScript, TailwindCSS.
2. **Mobile App** (`artifacts/nawbatak-mobile`): React Native (Expo 54), Expo Router, TailwindCSS.
3. **Backend & Database**: Supabase (Postgres, Row-Level Security, Database Triggers, Edge Functions).
4. **Payment Gateway**: Chargily Pay integration for local currency processing (DZD).

---

## 🏗️ Folder Structure
- `/artifacts/nawbatak-web`: Web app dashboard, onboarding flows, admin panel.
- `/artifacts/nawbatak-mobile`: Native customer and barber applications.
- `/artifacts/api-server`: Express integration server for payment webhooks.
- `/supabase/migrations`: SQL migration scripts containing the full database schema.
- `/scripts`: Administrative scripts for database maintenance, schema modifications, and security patches.
- `/.agents/AGENTS.md`: Custom instructions file loading this project context.

---

## 🚀 Implemented Features & Core Functionality

### 1. Advanced Queue and Appointment Management
- **Live Queue Manager**: Real-time waiting list tracking with status changes (waiting, being served, completed).
- **Appointment Scheduler**: Custom appointment slots and calendar view.
- **Manual Open/Closed Status Toggle**: Located in the web dashboard header (`DashboardHomePage.tsx`), letting owners open or close the salon manually. If forgotten, it turns off automatically at the end of working hours.

### 2. Location Tracking and Algeria Localization
- **Leaflet Interactive Map**: Web homepage displays active salons with custom styling.
- **Wilayas & Municipalities**: Multi-lingual dropdown selection (Arabic/French) mapping all 69 Wilayas and 1541 Municipalities of Algeria.
- **GPS Capture**: A "📍 Get GPS / موقعي" button in the onboarding page and salon settings automatically retrieves and validates latitude/longitude coordinates via the browser's Geolocation API.

### 3. Service and Product Management (with Images)
- **Service Photos**: Added `image_url` to the services table, displaying services with professional graphics.
- **Product Inventory**: Full CRUD for salon products in the `InventoryPage.tsx` with support for `photo_url`/`image_url` fields and stock depletion/sale triggers.

### 4. Barber Payment & Settlement Options
- **Commission Model**: Set a custom commission rate (%) per barber.
- **Monthly Fee/Rent Model**: Set a flat monthly rent fee for barbers renting chairs.
- **Settlement Table**: Dashboard tracks and calculates earnings/debts depending on the active model.

### 5. Expo Push Notifications
- Custom `push_tokens` schema stores Expo Push Tokens securely.
- `send-push` Supabase Edge Function handles batch alerts for queue updates and broadcasts.
- Automatic registration and de-registration hook integrated with Auth state.

### 6. Admin Panel Hardening
- View user emails, registration date, last login, and account verification status.
- Synced metadata (`email_confirmed_at`, `last_sign_in_at`) from auth schema to public profiles to fix verification discrepancy.
- Comprehensive security script (`apply_security_fixes.mjs` and `grant_admin_access.mjs`) ensuring RLS compliance for all data tables.

---

## 💡 Instructions for Resuming Work (For Antigravity / AI Assistant)
1. **Database Schema**: Make sure database changes are up to date by running SQL scripts inside `/scripts` if they are not already applied on your local Supabase database.
2. **Environment Variables**: Recreate `.env.local` inside the workspace root and the specific `.env` files in `artifacts/api-server` and `artifacts/nawbatak-web` with appropriate keys.
3. **Local Run Command**: Run `pnpm dev` in the root workspace to boot up the monorepo parallel dev servers.
