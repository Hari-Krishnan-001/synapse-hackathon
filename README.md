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
The registration interface collects team details for 4–5 participants including the team leader, contact information, and ID proofs. It also includes payment instructions, transaction ID entry, and payment screenshot upload.

The current code integrates with Supabase and expects a Storage bucket named registration-documents. Registration fee and payment details are configured in source code; verify them before reusing this project for another event.

### Coordinator Area
- Admin and coordinator sign-in through Supabase Auth
- Server-verified staff roles through the get_my_staff_role RPC
- Admin: full dashboard, registration access, approval/rejection, exports, and content management
- Coordinator: exact team-code lookup and read-only review of participant details, ID proofs, and payment evidence
- Coordinators cannot list registrations, download data, manage content, approve, or reject teams
- Public registration is handled by the submit-registration Edge Function; database writes are not granted directly to anon
- Team email uniqueness is enforced across all registrations, and submission retries use an idempotency key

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
- The is_authorized_coordinator RPC function for coordinator authorization
- The registration-documents Storage bucket for uploaded registration files
- Database tables and access policies used by registration, announcements, and coordinator features

The complete database schema and RLS policies are not documented in this repository. Configure and verify them in your own Supabase project; the frontend does not create the entire schema automatically.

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
No license file is currently included. All rights remain with the repository owner unless a license is added.
