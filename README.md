# EvidenceChain

## Requirements

- Node.js 20.19+ or 22.12+
- npm (included with Node.js)
- A Supabase project configured for this application

## Install

From the project directory, install all dependencies in one command:

```sh
npm ci
```

`package.json` lists the app's dependencies, and `package-lock.json` locks the
complete dependency tree for a reproducible install. See `requirements.txt`
for local developer prerequisites and setup steps.

## Configure Supabase

Create a `.env.local` file in the project root with the Supabase project URL
and its publishable (or legacy anon) key:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
```

Do not use or share a Supabase service-role key in the browser app. `.env.local`
is ignored by Git, so each developer should configure their own local values.

## Run

```sh
npm run dev
```

Other available commands:

```sh
npm run build
npm run lint
npm run preview
```

## Pre-push security checklist

- `.gitignore` excludes environment files, local npm configuration, private
  keys and certificates, service-account credentials, dependencies, build
  output, caches, coverage, and deployment metadata. Only commit example
  environment files with placeholder values.
- A local pattern scan found no common hard-coded credential/token patterns.
  The local `.env.local` contains the Supabase URL and publishable client key
  variables only; never put a service-role key in the browser app. This scan
  is heuristic and is not a guarantee that every sensitive value was found.
- `VITE_` values are included in browser code. Protect database access with
  correctly configured Supabase Row Level Security (RLS); RLS policies must
  be verified in the Supabase project.
- At the time of the local pre-push review, this workspace had no Git
  metadata, so staged/tracked files and the remote could not be verified.
  From the actual repository root, check before pushing:

  ```sh
  git status --short
  git check-ignore -v .env.local dist node_modules
  git diff --cached --name-only
  ```

- `.gitignore` does not remove a file that was committed previously. If a
  secret was ever committed, rotate it and remove it from repository history
  before pushing.
