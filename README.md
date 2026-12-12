# NILAYA — Smart Hostel & PG Management System

**Tagline:** *A Place to Belong* | *NILAYA – One Platform. Smarter Hostel Living.*

NILAYA is a multi-tenant, role-isolated SaaS platform built for private hostels, PG accommodations, wardens, and students. It connects wardens and residents in real time across student records, room & bed allocation, smart monthly fee automation, receipt verification, omnichannel complaints (Student Portal, WhatsApp, Phone Call, Direct Visit), announcements, notifications, and CSV reporting.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Lucide React, Recharts, React Hook Form + Zod, Sonner, date-fns
- **Backend:** Firebase Authentication, Cloud Firestore, Firebase Storage, Firebase Cloud Functions (Node 20, v2 scheduler & triggers), Firebase Cloud Messaging (FCM)
- **Demo Mode:** Isolated local sandbox mode when Firebase environment variables are not set, featuring sample hostel records, 12 students, 9 rooms, multi-month fee histories, complaints, and announcements with a 1-click **Reset Demo Data** control.

---

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run development server (launches with Demo Mode ready):**
   ```bash
   npm run dev
   ```
   - Click **Continue as Demo Warden** or **Continue as Demo Student** on `/` or `/login`.
   - Demo Invite Code for registering new demo students: `NILAYA-2026`.

3. **Run automated tests & production build:**
   ```bash
   npm test
   npm run build
   ```

---

## Firebase Backend Setup & Deployment

1. **Create a Firebase Project** in the [Firebase Console](https://console.firebase.google.com/) and enable:
   - **Authentication** (Email/Password provider)
   - **Cloud Firestore**
   - **Firebase Storage**
   - **Cloud Functions** (Blaze plan required for scheduled functions)
   - **Cloud Messaging** (optional Web Push VAPID key)

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your Firebase Web SDK keys:
   ```bash
   cp .env.example .env
   ```

3. **Deploy Firestore rules, indexes, Storage rules, and Cloud Functions:**
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use <your-project-id>

   # Install Cloud Functions dependencies
   cd functions && npm install && cd ..

   # Deploy rules, indexes, functions, and hosting
   npm run build
   firebase deploy
   ```

---

## Multi-Hostel Security Architecture

- Every hostel organization has a unique `hostelId` and invitation code stored in `hostels` and `invitations`.
- `firestore.rules` enforces strict tenant isolation:
  - Wardens can read/write only documents matching their `hostelId`.
  - Students can read/update only their own permitted profile fields, upload pending payment receipts, and submit/reopen their own complaints.
  - Students **cannot** assign themselves the `warden` role, modify `feeRecords`, or view other students' private records.
- Scheduled Cloud Function `scheduledFeeDeadlineCheck` runs daily at 09:00 AM `Asia/Kolkata` (configurable per hostel) and uses `reminderLogs` to prevent duplicate reminders while automatically marking unpaid past-due balances as `Overdue`.
