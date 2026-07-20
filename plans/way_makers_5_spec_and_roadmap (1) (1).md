# Way Makers 1.0 — Master Platform Specification & Implementation Roadmap

## How This Document Is Organized

This file has four parts:

- **Part 1 — Platform Specification**: the full product spec, cleaned up and structured.
- **Part 2 — Free Tech Stack**: the recommended zero-cost infrastructure for a small team.
- **Part 3 — Implementation Roadmap**: a phased build plan that turns the spec into an actual sequence of work.
- **Part 4 — Cross-Cutting Workstreams & Notes**: things that run through every phase.

---

# Part 1 — Platform Specification

## Mission

Build Way Makers as a complete **Learning, Execution, Community, and Accountability Operating System**.

- The platform must not feel like a dashboard.
- The platform must feel like a collection of focused work environments.
- Every section must have its own identity, navigation, workflows, and purpose.
- The user must immediately understand where they are, what they can do, and what they should do next.

## 1. Multi-Page Architecture Only

The platform must use true page-based navigation.

- No giant dashboard.
- No simulated page switching (no fake tabs pretending to be pages).
- Every major area must have its own route, for example:

  `/dashboard`, `/learning`, `/english`, `/tasks`, `/community`, `/meetings`, `/profile`, `/notifications`, `/marketplace`, `/knowledge`, `/help`, `/admin`

- Each page must have its own layout and navigation.
- Users must feel they entered a different environment when they move between sections.

## 2. Accessibility First

Way Makers must be built with accessibility as a primary requirement, not an afterthought.

Requirements:

- Full NVDA compatibility
- Keyboard-only navigation
- Skip links
- Focus management
- Accessible forms
- Accessible modals
- Proper heading hierarchy
- Live region announcements
- High contrast support
- Responsive design
- Arabic and English support

Accessibility must be validated before every release, not just at the end of the project.

## 3. Bilingual Experience

Arabic and English must be first-class citizens — not a translated afterthought.

All of the following must support both languages:

- Menus
- Buttons
- Notifications
- Messages
- Forms

Language switching must be instant, with correct RTL/LTR layout handling.

## 4. Dashboard

**Purpose:** orientation only.

Dashboard contains:

- Welcome message
- Today's overview
- Team summary
- Season progress
- Quick actions

Dashboard must **not** contain: task details, the notifications feed, course lists, the community feed, goals, or achievements. The dashboard is a cockpit — nothing more.

## 5. Learning Hub

**Purpose:** learning.

Contains:

- Learning Paths
- Courses
- Lessons
- Progress Tracking
- Certificates
- Assessments
- Resources
- Continue Learning

Features: search, filters, categories, bookmarks, learning statistics.

## 6. English Mastery Academy

A dedicated English learning environment that must feel independent from the general Learning Hub.

Contains:

- Placement Test
- A0–C2 Learning Paths
- Vocabulary System
- Conversation Practice
- Grammar Lessons
- Listening Lessons
- Speaking Challenges
- Assignments
- Progress Tracking
- Certificates

## 7. Task Center

**Purpose:** execution.

Contains:

- My Tasks
- Team Tasks
- Workspaces
- Drafts
- Comments
- Attachments
- Submissions
- Completed Tasks
- Performance Analytics

Task details never appear anywhere else in the platform.

## 8. Community Hub

**Purpose:** belonging.

Contains:

- Community Feed
- Discussions
- Team Spaces
- Announcements
- Challenges
- Events
- Member Spotlights

Focus is on meaningful interaction, not noise.

## 9. Meetings Center

**Purpose:** real-time collaboration.

### General Hall
Used for community meetings, workshops, events, and announcements.

### Team Rooms
Each team gets a voice room, a team discussion space, and shared notes.

### Features
- Join meeting
- Raise hand
- Mute/unmute
- Attendance tracking

Video calls are **not** required — voice-only meetings are sufficient.

## 10. Notifications Center

A dedicated page containing:

- All notifications
- Categories
- Read status
- Notification settings

The dashboard only shows a notification count, never the feed itself.

## 11. Profile Center

The personal headquarters of each member. Contains:

- Personal information
- Goals
- Achievements
- Certificates
- Coin history
- Reliability score
- Performance analytics
- Activity history

## 12. Marketplace

Contains:

- Courses
- Learning paths
- Resources
- Premium unlockables

Uses Way Makers Coins as the only currency.

## 13. Knowledge Hub

Contains:

- Articles
- Guides
- Documentation
- Study resources

Categories: Politics, Economics, Leadership, Marketing, Self-development, English.

## 14. Help Center

Contains:

- FAQ
- Support requests
- Bug reports
- Feature suggestions

## 15. Gamification System

- Remove XP completely.
- Single currency: **Way Makers Coins**.
- Coins earned from: learning, tasks, attendance, community participation, achievements.

## 16. Season System

A community-wide season objective: **1,000,000 Coins**.

Displayed on: Dashboard, Community Hub, Team Spaces.

The goal is collective achievement, not individual competition.

## 17. Team Spaces

Each team gets:

- Team profile
- Team tasks
- Team goals
- Team meetings
- Team analytics
- Team announcements

## 18. Admin Center

A separate environment containing:

- User management
- Team management
- Course management
- Task management
- Coin management
- Season management
- Reports
- System settings

## 19. Design Requirements

- Modern UI
- Clean layouts
- Strong visual hierarchy
- Minimal clutter
- Fast navigation
- Mobile friendly
- Keyboard friendly

Each hub must feel visually distinct from the others.

## 20. Final Goal

Way Makers must become a unified platform for learning, execution, accountability, collaboration, team growth, English learning, and community development.

Users should no longer feel they are inside a dashboard. Users should feel they are inside a complete ecosystem designed for growth and achievement.

---

# Part 2 — Free Tech Stack

## Why Free Tiers, Not Self-Hosting

Self-hosting requires someone to maintain a server, manage updates, handle uptime, and debug infrastructure issues — overhead that takes a small team away from building the actual product. Free tiers from cloud providers give everything Way Makers needs in the early phases with zero infrastructure work. When the platform grows and the limits are hit, upgrading to a paid plan at that point is a straightforward decision based on real usage data, not a guess made upfront.

## Recommended Stack

| Layer | Tool | What the Free Tier Provides |
|---|---|---|
| **Frontend Hosting** | Vercel | Unlimited hobby projects, fast global CDN, automatic deploys from Git — free |
| **Backend + Database** | Supabase | PostgreSQL database + Auth + Realtime + Storage, all in one — free up to 500 MB data and 1 GB storage |
| **Authentication** | Supabase Auth (built in) | Email/password, magic links, roles and permissions — no separate service needed |
| **Realtime / Notifications** | Supabase Realtime (built in) | Live updates for notifications, task changes, community feed — included in Supabase free tier |
| **File Storage** | Supabase Storage (built in) | 1 GB for attachments, certificates, avatars — included in Supabase free tier |
| **Voice Rooms (Meetings)** | LiveKit Cloud free tier | Voice-only rooms for General Hall and Team Rooms, sufficient for beta and early usage |
| **Email** | Resend | 3,000 transactional emails per month free — enough for notifications, welcome emails, password resets |

## Important Limitations to Know Before Building

- **Supabase sleep mode**: on the free plan, a project goes into sleep mode after 7 days of inactivity. This will not be a problem once Way Makers has active users, but it matters during development — a simple daily ping job can prevent it.
- **LiveKit concurrent users**: the free tier has limits on how many people can be in a voice room simultaneously. Check the current LiveKit free tier limits before the first large community meeting.
- **Vercel bandwidth**: the free tier is very generous for typical web apps, but keep it in mind if large files (course videos, audio recordings) are served directly through Vercel rather than Supabase Storage.
- **When to upgrade**: when Way Makers reaches roughly 200–300 active monthly users with real course content and daily meetings, review which limits are being approached and upgrade the specific service that needs it — not everything at once.

## Stack Architecture Overview

```
User Browser
    │
    ▼
Vercel (Frontend — Next.js or similar)
    │
    ├── Supabase (Database + Auth + Realtime + Storage)
    │       ├── PostgreSQL — all platform data
    │       ├── Auth — login, roles, sessions
    │       ├── Realtime — live notifications, feed updates
    │       └── Storage — files, attachments, certificates
    │
    ├── LiveKit Cloud (Voice rooms for Meetings Center)
    │
    └── Resend (Transactional email)
```

---

# Part 3 — Implementation Roadmap

The spec above describes the finished ecosystem. Trying to build all of it at once is how these projects stall. The roadmap below sequences the work so that something real and usable exists at the end of every phase, and each phase builds on top of the previous one instead of creating rework.

**Guiding logic:** build the skeleton and the accessibility/bilingual foundation first, then the daily-use pages, then the feature that proves value fastest (tasks), then the content-heavy systems (learning + English), then the social layer, then the economy that ties everything together, then reference content, then admin tooling, then a hardening pass before full launch.

## Phase 0 — Foundation & Infrastructure Setup

**Goal:** a working multi-page skeleton that already respects accessibility and bilingual requirements, hosted on the free stack, so nothing built afterward needs to be retrofitted.

### Deliverables

**Infrastructure:**
- Supabase project created: database, auth, storage, and realtime configured
- Vercel project connected to Git repository with automatic deploys
- Resend account connected for transactional email
- LiveKit Cloud project registered (can be left idle until Phase 4)
- Environment variables and secrets management set up

**Frontend skeleton:**
- True routing structure for all top-level sections: `/dashboard`, `/learning`, `/english`, `/tasks`, `/community`, `/meetings`, `/profile`, `/notifications`, `/marketplace`, `/knowledge`, `/help`, `/admin`
- Shared layout shell with per-section sidebar/nav, skip links, focus management, live region announcements, and heading hierarchy convention enforced
- Bilingual i18n system (Arabic + English) with instant switching and automatic RTL/LTR layout direction
- Core design system: typography scale, color tokens, spacing, component library (buttons, forms, modals, alerts — all accessible by default, all bilingual)
- High contrast mode support wired into the design tokens

**Backend / database:**
- Core schema: `users`, `teams`, `team_members`, `roles`, `tasks`, `courses`, `lessons`, `progress`, `coins_ledger`, `notifications`, `seasons`
- Auth configured: email/password login, roles (member, team lead, admin)
- Row-level security (RLS) policies on Supabase: members can only see their own data, team leads can see their team, admins see everything

### Definition of Done

You can log in with a test account, land on an empty dashboard, navigate to every section via real routes, switch between Arabic and English instantly with correct layout direction, tab through the entire shell using keyboard only, and hear meaningful announcements in NVDA. All of this before any real features are built.

---

## Phase 1 — Core Daily Pages: Dashboard, Profile, Notifications

**Goal:** the three pages every member will open every day, even before there is much content underneath them. Building them now means every later feature has somewhere to send the user.

### Deliverables

**Dashboard (`/dashboard`):**
- Welcome message with member name
- Today's overview: tasks due, active courses, upcoming meetings
- Team summary card
- Season progress bar (placeholder — real data comes in Phase 5)
- Quick action buttons (go to tasks, go to learning, join meeting)
- Notification count badge linked to `/notifications`
- No task details, no feeds, no course lists — cockpit only

**Profile Center (`/profile`):**
- Personal information (name, bio, join date, team)
- Goals section (editable, simple to start)
- Achievements shelf (empty state ready for Phase 5 data)
- Certificates shelf (empty state ready for Phase 3 data)
- Coin history log (empty state ready for Phase 5 data)
- Reliability score display (formula defined now, calculated once Phase 2 has real task data)
- Performance analytics (placeholder charts — real data comes from Phases 2–3)
- Activity history feed

**Notifications Center (`/notifications`):**
- Full notifications list
- Categories (tasks, learning, community, system)
- Read / unread status with mark-all-read action
- Notification settings (which types to receive)
- Supabase Realtime wired in so new notifications appear live without page refresh

### Definition of Done

A member can log in, see their dashboard (even if most sections show empty states), visit their profile, and see new notifications appear in real time. Keyboard navigation and NVDA work fully on all three pages.

---

## Phase 2 — Task Center

**Goal:** prove that the platform can move real work. The Task Center is the fastest path to actual daily adoption — if teams use it to assign and submit real tasks, the platform becomes part of their workflow before the rest is built.

### Deliverables

**Task Center (`/tasks`):**
- My Tasks view: all tasks assigned to the logged-in member
- Team Tasks view: all tasks in the member's team (visibility depends on role)
- Create task: title, description, assignee, due date, attachments, workspace
- Task detail page: full task view with comments thread, attachment upload/download, draft saving
- Submission flow: member marks task as submitted, team lead can accept or request revision
- Completed Tasks archive
- Performance analytics: tasks completed on time, overdue rate, submission quality over time

**Coin hook (first real coin earn):**
- Completing a task on time awards a defined number of Way Makers Coins to the submitter
- The coin event is written to `coins_ledger` — this is the foundation the Phase 5 economy will read from
- The coin amount appears immediately in the member's profile coin history

### Definition of Done

A team lead can create and assign a task. A member can open it, write a draft, add an attachment, and submit it. The team lead can accept the submission. Both see the task in completed tasks. The member sees coins credited in their profile. All flows are keyboard accessible and work in NVDA.

---

## Phase 3 — Learning Systems

**Goal:** members can learn structured content inside the platform and earn certificates.

### 3A. Learning Hub (`/learning`)

- Learning paths: curated sequences of courses with a defined order
- Course page: course overview, lessons list, progress indicator
- Lesson page: content (text, embedded audio, embedded video), mark as complete
- Assessments: quiz at the end of a course or module
- Certificates: auto-generated on course completion, appear in the member's profile
- Continue Learning widget: picks up exactly where the member left off
- Search by course title or topic
- Filters by category, difficulty, duration
- Bookmarks: save a course to return to later
- Learning statistics: total hours, courses completed, streak

**Coin hook:**
- Completing a lesson, passing an assessment, and earning a certificate each trigger coin events written to `coins_ledger`

### 3B. English Mastery Academy (`/english`)

Built as a visually independent environment with its own navigation and identity — not just a category inside the Learning Hub — even though it shares the same backend course infrastructure.

- Placement test: assigns the member to the correct level (A0–C2)
- Level-based learning paths: a defined sequence per level
- Vocabulary system: word lists, spaced repetition exercises
- Grammar lessons
- Listening lessons (embedded audio)
- Conversation practice (written prompts with submission for review)
- Speaking challenges (recorded or written response, submitted for feedback)
- Assignments: structured tasks set by an admin or team lead
- Progress tracking: level advancement, vocabulary mastered, lessons completed
- Certificates: per level, per module

### Definition of Done

A member can open a course, complete all its lessons, pass its assessment, receive a certificate that appears in their profile, and see coins credited. A member can also take the English placement test and be placed into a learning path. All flows work in NVDA and keyboard-only.

---

## Phase 4 — Community, Team Spaces & Meetings

**Goal:** members feel belonging, teams have their own space, and real-time collaboration happens inside the platform.

### 4A. Community Hub (`/community`)

- Community feed: posts from members and admins, sorted by recency
- Discussions: threaded conversations on specific topics
- Announcements: pinned posts from admins, always visible at the top
- Challenges: community-wide or team-specific tasks or competitions
- Events: upcoming community events with date, description, and RSVP
- Member spotlights: highlighted members, rotating or admin-selected

### 4B. Team Spaces (within `/community` or `/teams/:id`)

Each team gets its own space containing:

- Team profile: name, description, members list, team lead
- Team tasks: a filtered view of Task Center data for the team
- Team goals: defined by the team lead, tracked collectively
- Team meetings: upcoming and past meetings for this team
- Team analytics: task completion rate, learning hours, coin earnings
- Team announcements: posts visible only to team members

### 4C. Meetings Center (`/meetings`)

**General Hall:**
- A single community-wide voice room powered by LiveKit
- Used for workshops, events, announcements, large group meetings
- Join button, mute/unmute, raise hand, participant list
- Attendance tracking: joining a meeting writes an attendance record to the database

**Team Rooms:**
- One persistent voice room per team, also powered by LiveKit
- Team discussion space: text chat that persists after the meeting ends
- Shared notes: a collaborative text area tied to the team, editable during and after the meeting

**Coin hook:**
- Attending a meeting (joining a voice room and staying for a minimum time threshold) triggers a coin event written to `coins_ledger`

### Definition of Done

A member can join the General Hall voice room, raise their hand, and be marked as attended. A team can have its own room with shared notes. All community feed interactions work keyboard-accessible and in NVDA.

---

## Phase 5 — Engagement Economy: Gamification, Season & Marketplace

**Goal:** unify everything built so far under one coherent incentive system. This phase is mostly wiring — connecting the coin events already being written to `coins_ledger` in Phases 2–4 into a visible, meaningful economy.

### Deliverables

**Way Makers Coins (full activation):**
- Coin balance displayed prominently on the dashboard and profile
- Full coin history in the profile: source, amount, date for every transaction
- Defined earning rates for every action: task completion, lesson completion, course certificate, assessment pass, meeting attendance, community post, challenge completion, achievement unlock
- All earning sources normalized through the `coins_ledger` event system — no one-off logic per feature

**Season System:**
- Community-wide season: a defined period with a shared goal of 1,000,000 coins earned collectively
- Season progress bar on: Dashboard, Community Hub, Team Spaces
- Season leaderboard (optional for v1): top contributing members and teams
- Season end: summary of what the community achieved, new season begins

**Achievements:**
- Defined achievement set: first task completed, first course finished, first meeting attended, 7-day streak, 30-day streak, 1,000 coins earned, and others
- Achievements appear in the member's profile when unlocked
- Some achievements trigger bonus coin rewards

**Marketplace (`/marketplace`):**
- Browse items: premium courses, learning path unlocks, bonus resources, cosmetic unlockables (profile badge, team badge)
- Purchase with Way Makers Coins — no real money involved
- Purchase history in the member's profile

### Definition of Done

A member can see their coin balance update in real time after completing a task or lesson. The season progress bar reflects collective community earnings. A member can spend coins in the marketplace and see the purchased item appear in their profile.

---

## Phase 6 — Knowledge Hub & Help Center

**Goal:** members have a reference library and a way to report issues or suggest improvements.

### Knowledge Hub (`/knowledge`)

- Articles: long-form written content on platform-relevant topics
- Guides: step-by-step how-to documents
- Documentation: platform usage guides (how to use the Task Center, how to join a meeting, etc.)
- Study resources: curated external links and materials

**Categories:** Politics, Economics, Leadership, Marketing, Self-development, English

**Features:**
- Search across all content
- Filter by category
- Bookmark articles
- Admin can publish, edit, and unpublish content

### Help Center (`/help`)

- FAQ: common questions with written answers, organized by topic
- Support request form: member submits a request, admin receives a notification
- Bug report form: member describes a bug, categorized and logged in the database
- Feature suggestion form: member suggests an improvement, visible to admins in the Admin Center

### Definition of Done

A member can search the Knowledge Hub and find an article. A member can submit a support request and receive a confirmation notification. All pages work in NVDA and keyboard-only.

---

## Phase 7 — Admin Center

**Goal:** admins and team leads can manage the live platform without touching the database directly.

**Why last among feature work:** building admin tools before there is real data means designing them based on guesses. Building them now means every form and report reflects how the platform is actually being used.

### Deliverables (`/admin`)

The Admin Center is a separate visual environment — not accessible to regular members.

**User management:**
- View all members, search, filter by team or role
- Edit member profile (name, role, team assignment)
- Deactivate or reactivate accounts
- Reset passwords

**Team management:**
- Create, edit, delete teams
- Assign team leads
- View team analytics

**Course management:**
- Create and publish courses and learning paths
- Add, edit, and reorder lessons
- Manage assessments and certificates
- Archive courses

**Task management:**
- View all tasks across all teams
- Override task status
- View task submission history

**Coin management:**
- View full platform coin ledger
- Manually award or deduct coins from a member (with a required reason note)
- Set and update coin earning rates for each action

**Season management:**
- Start a new season, set the goal, set the end date
- End a season and view final summary
- View season history

**Reports:**
- Platform-wide: total active users, tasks completed, courses finished, coins circulating
- Per team: task completion rate, learning hours, meeting attendance
- Export reports as CSV

**System settings:**
- Platform name, language defaults
- Notification templates (email content)
- Feature flags: enable or disable specific sections without redeploying

### Definition of Done

An admin can create a new team, assign a team lead, publish a course, and check how many coins are circulating — all without touching the database. Reports load with real data.

---

## Phase 8 — Accessibility Hardening, QA & Launch

**Goal:** the platform works correctly for every user, in both languages, on any device, before it opens to the full Way Makers membership.

### Deliverables

**Accessibility audit (full platform):**
- NVDA pass on every page and every modal — not just the shell
- Keyboard-only navigation test for every user flow: sign up, complete a task, finish a course, join a meeting, spend coins in the marketplace
- Focus trap audit on all modals and drawers
- Live region announcement review: does NVDA announce the right things at the right time?
- Heading hierarchy check on every page
- High contrast mode visual test

**Bilingual QA:**
- Full Arabic/English parity check: every string translated, no English text leaking into Arabic mode or vice versa
- RTL layout check on every page: does the Arabic version mirror correctly, do icons flip where needed, does the text align right?
- Language switching tested in every section

**Performance:**
- Page load time audit — no page should feel slow on a mid-range device on a standard connection
- Supabase query optimization: identify any slow queries and add indexes where needed
- Image and file optimization

**Soft launch:**
- Invite a small group (10–20) of Way Makers members as beta testers
- Collect feedback through the Help Center's bug report and feature suggestion forms
- Fix critical bugs before full launch
- Document known issues and planned improvements

**Full launch:**
- Open platform to all Way Makers members
- Monitor Supabase usage vs. free tier limits
- Set a reminder to review limits at 30 days and 90 days post-launch

---

# Part 4 — Cross-Cutting Workstreams & Notes

These apply to every phase from Phase 0 onward, not just a single stage.

## Accessibility — Ongoing Rule

Run an NVDA and keyboard check at the end of every phase, not just Phase 8. It costs far less time to fix a focus-trap bug the week a modal is built than to fix it six months later during a full audit. A simple rule: nothing ships to the next phase unless the current phase's pages pass a basic NVDA pass.

## Bilingual QA — Ongoing Rule

Every new page, form, or string added in any phase needs both Arabic and English reviewed before it ships. This includes testing the RTL layout change — not just that Arabic text appears, but that the layout direction actually flips correctly.

## Design System Discipline

Each hub must feel visually distinct (as required in the spec), but they must all share the same underlying component library built in Phase 0. Distinct identity comes from layout, color accents, and iconography — not from rebuilding buttons and modals from scratch for each section. Rebuilding components per section creates accessibility debt that compounds across phases.

## Coin Event Architecture

From Phase 2 onward, every action that should award coins must write a standard event to `coins_ledger` immediately — even before Phase 5 displays those coins to the user. This means Phase 5 is just adding the display and economy layer on top of events that are already being recorded, rather than going back and retrofitting Phases 2–4.

The standard event format should be defined in Phase 0 as part of the database schema:

```
coins_ledger:
  id
  user_id
  amount
  source_type  (task_completed / lesson_completed / certificate_earned / meeting_attended / achievement_unlocked / manual_admin / etc.)
  source_id    (the id of the task, lesson, meeting, etc. that triggered it)
  created_at
  note         (optional — used for manual admin adjustments)
```

## Phase Summary Table

| Phase | Focus | Core Outcome |
|---|---|---|
| 0 | Foundation & Infrastructure | Free stack live, accessible bilingual skeleton, database schema done |
| 1 | Dashboard, Profile, Notifications | The daily home-base pages with real-time notifications |
| 2 | Task Center | Real work moves through the platform; first coin earnings |
| 3 | Learning Hub + English Academy | Members learn, progress, earn certificates |
| 4 | Community + Team Spaces + Meetings | Live voice, belonging, team identity |
| 5 | Gamification + Season + Marketplace | One economy tying everything together |
| 6 | Knowledge Hub + Help Center | Reference content and member support |
| 7 | Admin Center | Operators manage the live platform |
| 8 | Hardening + QA + Launch | Accessible, bilingual, stable — ready for all members |
