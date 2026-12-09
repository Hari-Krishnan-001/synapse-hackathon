# SYNAPSE Hackathon 2027

A React-based event website and coordinator dashboard for **SYNAPSE Hackathon 2027**. The project brings event information, registration, announcements, schedule, tracks, prizes, mentors, and partner content into one web experience.

## Features

### Public Website
- Event landing page and registration calls to action
- Event overview, highlights, statistics, and partners
- Schedule and timeline sections
- Tracks and prize information
- Mentors and FAQ sections
- Announcements modal
- Team registration modal

### Team Registration
The registration interface requires 4 or 5 participants in total, including the team leader (one leader plus three required members, with one optional fifth participant). The fee is ₹400 per participant: ₹1,600 for a 4-person team or ₹2,000 for a 5-person team. The displayed and submitted amount is calculated as `₹400 × actual participant count`. The fifth participant is stored in the `fifth_member` JSONB column; the full participant list remains in `members` for dashboard compatibility. Participant email addresses are normalized to lowercase before validation and storage, must be validly formatted and unique within the team, and must be globally unique across pending and approved registrations. The database uses transaction-scoped advisory locks while checking all existing leader/member email fields to prevent concurrent duplicate submissions. ID proofs and payment screenshot are uploaded to the private registration-documents bucket.

Shared frontend constants and the `registrationFee(participantCount)` helper are in `src/lib/registrationConfig.js`. Keep them synchronized with supabase/functions/submit-registration/index.ts and supabase/manual/01-role-and-registration.sql.

### Staff Portal and Roles
- **Admin:** Overview, Registrations, Team Verification, Announcements, Sponsors, and Mentors.
- **Coordinator:** Team Verification only. Coordinators look up one team by exact team code and can approve or reject pending teams.
- Roles are loaded from `get_my_staff_role()` and enforced by database policies/RPCs.
- Team lookup uses `get_team_for_verification(p_team_code)`; decisions use `approve_synapse_team(p_team_code)` and `reject_synapse_team(p_team_code, p_reason)`.

## Tech Stack
- React 18
- JavaScript (ES modules)
- Vite 6
- Supabase JavaScript client
- Lucide React

## Project Structure
~~~text
src/
├── components/       # Public website sections and modals
├── data/             # Event data module
├── lib/              # Supabase client
├── pages/admin/      # Coordinator login and management
├── styles/           # Application and component styles
├── App.jsx
└── main.jsx
public/
├── images/
├── favicon.png
└── payment-qr.png
~~~

## Prerequisites
- Node.js
- npm
- A Supabase project configured for this application

## Environment Configuration
Create a .env file in the project root:

~~~env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
~~~

These variable names are provided in .env.example.

The publishable key is intended for browser use when the Supabase project has appropriate Row Level Security (RLS) policies. **Never place a Supabase service-role key or other privileged secret in a VITE_ variable or frontend source code.**

## Supabase Setup
The source code expects:
- Supabase Authentication for coordinator sign-in
- `get_my_staff_role()` for database-backed role authorization
- `get_team_for_verification(p_team_code)`, `approve_synapse_team(p_team_code)`, and `reject_synapse_team(p_team_code, p_reason)`
- The registration-documents Storage bucket for uploaded registration files
- Database tables and access policies used by registration, announcements, and coordinator features

The complete database schema and RLS policies are not documented in this repository. Configure and verify them in your own Supabase project; the frontend does not create the entire schema automatically.

## Email uniqueness rollout note\n\nBefore applying the updated registration function, inspect existing registrations for duplicate normalized email addresses. Resolve any legacy duplicates manually before rollout; the function blocks new registrations using emails from pending and approved teams, while rejected teams do not block re-registration. No existing registration is automatically modified.\n\n## Manual Supabase rollout

Run `supabase/manual/00-inspect-status.sql` first. Then apply `01-role-and-registration.sql`, `02-storage-admin-only.sql`, and `03-least-privilege-grants.sql`. Deploy the frontend and Edge Function and verify coordinator team lookup before applying `04-lock-team-read-to-admin.sql`. **That fourth SQL file must be run last** because it removes coordinator SELECT access to the registrations and approved_teams tables. Each SQL file includes a rollback section.

Deploy the Edge Function from the repository root with `supabase functions deploy submit-registration --project-ref ffpizoxuccpexeinkgjr --no-verify-jwt`. This endpoint is public by design (the site uses a publishable key, not a user JWT), so JWT verification must stay OFF; after deploying, confirm in the Supabase dashboard (Edge Functions > submit-registration) that JWT verification is disabled. Keep the service-role secret configured only in Supabase function secrets, never in VITE_ variables.

## Getting Started
~~~bash
git clone https://github.com/Hari-Krishnan-001/synapse-hackathon.git
cd synapse-hackathon
npm install
~~~

Add the Supabase environment variables, configure the required Supabase resources and policies, then run:

~~~bash
npm run dev
~~~

Open the local URL printed by Vite.

## Available Scripts
| Command | Description |
|---|---|
| npm run dev | Start the Vite development server |
| npm run build | Build the production frontend |
| npm run preview | Preview the production build |

## Security and Privacy
Registration handles personal information and uploaded identity/payment documents. Review Storage access rules, database RLS policies, file retention, and access permissions before deployment. Keep privileged Supabase credentials out of the client.

## Notes
- The public website and coordinator UI are implemented in the frontend; coordinator authorization is delegated to Supabase.
- Event fee, UPI/payment details, and event content are source-configured. Confirm them before using this code for a live event.
- This README documents current code and expected configuration; it does not claim that a production Supabase project is provisioned or that all workflows have been tested.

## License
No license file is included. **Owner confirmation required:** consider MIT for broad reuse with attribution, or a more restrictive license if you want tighter control. Do not add a license until the repository owner approves.


## Optimized asset guidance

Before the next release, replace these oversized tracked assets with compressed equivalents while preserving their existing public paths: `public/images/hero-bg.png` (use the existing `hero-bg.webp` as the current compressed candidate), `public/images/logo.png` (create a correctly sized transparent logo WebP/PNG), and `public/favicon.png` (create a dedicated 32×32 or 48×48 favicon). The current hero WebP is about 140 KB; the PNG hero/logo/favicon assets were previously measured at roughly 2 MB each. Do not overwrite the UPI/payment QR image with a lossy format.
