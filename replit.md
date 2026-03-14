# برشامة بلس (Brshama Plus) - LMS Platform

## Overview

Egyptian educational LMS platform for students from grade 4 primary to grade 3 high school.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Frontend**: React + Vite (glassmorphism, RTL Arabic UI)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **UI**: shadcn/ui + Tailwind + Framer Motion

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (all backend routes)
│   └── brshama-plus/       # React + Vite frontend (served at /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Admin Credentials

- **Email**: admin@brshama.com
- **Password**: admin123
- **Route**: /admin

## Features

### Student App
- Auth: Register/Login with email+password (no verification required)
- Onboarding: Collect fullName, age, grade, semester, phone
- 3D Netflix-style course carousel
- Manual payment flow (Vodafone Cash, InstaPay)
- YouTube video player with focus mode (dark overlay)
- Protected slides viewer with watermark (name + phone)
- MCQ quiz engine with timer and statistics

### Admin Dashboard (dark theme)
- Financial stats (revenue today/week/month)
- User management with ban/unban
- Pending payment approvals with screenshot viewer
- Content tree: Grade → Courses → Units → Lessons
- Lesson editor: YouTube URL, slides, quiz builder
- Payment methods management

## Database Schema

- `users` - Students and admins
- `courses` - Educational courses by grade
- `units` - Course sections/chapters
- `lessons` - Individual lessons with video/slides
- `slides` - Lesson slide images/PDFs
- `quizzes` - MCQ quizzes per lesson
- `questions` - Quiz questions with options
- `quiz_attempts` - Student quiz results
- `payment_methods` - Vodafone Cash, InstaPay, etc.
- `payment_requests` - Student payment submissions
- `subscriptions` - Active course subscriptions

## Egyptian School Grades

- Primary: الصف الرابع through السادس الابتدائي
- Middle: الصف الأول through الثالث الإعدادي
- High: الصف الأول through الثالث الثانوي

## API Routes

All routes under `/api`:
- `/auth/*` - Register, login, logout, me
- `/student/onboarding` - Profile setup
- `/student/subscriptions` - Active student subscriptions
- `/student/progress` - Quiz history, stats, enrolled courses
- `/courses/*` - Browse courses, course detail
- `/lessons/:id` - Lesson content (requires subscription)
- `/quizzes/:id` - Quiz data + submission
- `/payments/*` - Request payment, confirm with screenshot
- `/admin/*` - All admin operations (incl. move routes)
- `/telegram/webhook` - Telegram inline keyboard callbacks
- `/telegram/send-stats` - Broadcast stats to group
- `/youtube/info` - YouTube video metadata
- `/uploads/*` - Payment screenshot files

## Authentication

JWT tokens stored in localStorage. Custom hash-based auth (no external libs). Admin role protected by `requireAdmin` middleware.
