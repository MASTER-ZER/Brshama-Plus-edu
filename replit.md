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

### Student App (Mobile-First PWA)
- Auth: Register/Login with email+password or Google OAuth
- Onboarding: Collect fullName, age, grade (including "كلية/خريج"), phone — semester removed
- **Floating Liquid Glass Bottom Navigation** with 5 tabs:
  - الساحة (Feed) — social feed with posts, likes, comments, daily snaps
  - المتصدرين (Leaderboard) — ranked by XP from quizzes + competitions
  - بروفايلي (Profile — CENTER) — profile, courses, subscriptions
  - المجتمع (Community) — polls/surveys between students
  - مسابقات (Competitions) — competitive quizzes
- 3D Netflix-style course carousel
- Manual payment flow (Vodafone Cash, InstaPay)
- YouTube video player with focus mode
- Protected slides viewer with watermark
- MCQ quiz engine with timer and statistics
- **Social Feed**: Create posts, like/comment, view daily snaps (streak system)
- **Community Polls**: Create and vote on polls
- **Daily Snaps**: Snapchat-style daily study moments with fire streak counter
- **Chat System**: Student-to-student messaging with request/accept flow
- **Blocking**: Full block system
- PWA install modal + service worker
- Gemini AI integration (chat/exam/explain)

### Admin Dashboard (dark theme)
- Financial stats (revenue today/week/month)
- **Monthly Financial Reports**: `/financial-reports` — revenue per month with approved/pending/rejected counts
- User management with ban/unban + ban reason
- **Grade Promotion**: Button in Users page to auto-promote all students to next grade
- Pending payment approvals with screenshot viewer
- Content tree: Grade → Courses → Units → Lessons
- Lesson editor: YouTube URL, slides, quiz builder with image upload per question
- **Exam Image System**: Questions can have images (uploaded to GCS object storage); admin can set question image, description, and whether options are images (2×2 grid) or text
- Payment methods management
- **Social Moderation Panel**: View/hide/delete all posts and daily snaps
- **Suggestions & Complaints**: `/suggestions` — view, reply, and close student messages
- **Platform Messages**: `/messages` — manage configurable messages shown to students (login/subscribe prompts, vision)

## Database Schema

- `users` - Students and admins
- `courses` - Educational courses by grade
- `units` - Course sections/chapters
- `lessons` - Individual lessons with video/slides
- `slides` - Lesson slide images/PDFs
- `quizzes` - MCQ quizzes per lesson (multiple quizzes per lesson supported, no UNIQUE constraint on lesson_id)
- `questions` - Quiz questions with options + image fields (`has_image`, `image_url`, `image_description`, `options_type`)
- `quiz_attempts` - Student quiz results
- `payment_methods` - Vodafone Cash, InstaPay, etc.
- `payment_requests` - Student payment submissions
- `subscriptions` - Active course subscriptions

## Egyptian School Grades

- Primary: الصف الرابع through السادس الابتدائي
- Middle: الصف الأول through الثالث الإعدادي
- High: الصف الأول through الثالث الثانوي
- College/Graduate: كلية / خريج (added)

## API Routes

All routes under `/api`:
- `/auth/*` - Register, login, logout, me
- `/student/*` - Onboarding, profile, subscriptions, suggestions (POST/GET)
- `/platform-messages` - Public admin messages (no auth)
- `/courses/*` - Browse courses, course detail
- `/lessons/:id` - Lesson content (requires subscription)
- `/quizzes/:id` - Quiz data + submission
- `/payments/*` - Request payment, confirm with screenshot
- `/admin/*` - All admin operations
- `/youtube/info` - YouTube video metadata
- `/uploads/*` - Payment screenshot files
- `/storage/uploads/request-url` - Request presigned URL for file upload
- `/storage/objects/*` - Serve private object storage files
- `/storage/public-objects/*` - Serve public object storage files
- `/admin/quiz-images/upload` - Admin: upload question image to GCS (multipart)
- `/admin/questions/:id/image-url` - Admin: update question image URL

## Authentication

JWT tokens stored in localStorage. Custom hash-based auth (no external libs). Admin role protected by `requireAdmin` middleware.
