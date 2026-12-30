# Motion Drive

Motion Drive is a rental-management application for a vehicle rental business. It provides a dashboard and management screens for vehicles, drivers, contracts, vehicle swaps, documents, administration, and JSON backup and restore.

## Features

- Admin login with a hashed password and HTTP-only session cookie
- Dashboard summaries and licence-expiry warnings
- Vehicle register and vehicle profiles
- Driver register and driver profiles
- Rental contracts with lifecycle actions
- Vehicle swaps and printed swap agreements
- Document uploads and PDF viewing
- JSON backup export and validated backup restore
- Responsive layouts and print-friendly agreements

## Technology

- Next.js 16 App Router
- React 19
- TypeScript
- PostgreSQL
- Prisma 6
- Zod
- PDF.js
- Playwright and Vitest

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create the local environment file:

   ```bash
   cp .env.example .env
   ```

3. Update `.env` with a PostgreSQL connection string and admin credentials:

   ```dotenv
   DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/motion_drive?schema=public"
   ADMIN_USERNAME="your-admin-username"
   ADMIN_PASSWORD="a-strong-password-at-least-12-characters"
   ```

4. Apply the Prisma schema:

   ```bash
   npx prisma db push
   npx prisma generate
   ```

5. Seed the database and create the initial admin account:

   ```bash
   npm run admin:replace
   npx prisma db seed
   ```

6. Start the development server:

   ```bash
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000) and sign in with the credentials in `.env`.

The application stores uploaded documents in `storage/uploads/`. That directory is created automatically and is ignored by Git.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production build |
| `npm run lint` | Run ESLint on the project |
| `npx prisma db push` | Synchronize the Prisma schema with PostgreSQL |
| `npx prisma db seed` | Seed application data |
| `npm run admin:replace` | Replace the admin account with `.env` credentials |
| `npm run db:migrate:deploy` | Apply Prisma migrations |
| `npx vitest run` | Run unit and integration tests |
| `npm run test:e2e` | Run Playwright tests |

## Database administration

To replace the existing admin account with the credentials in `.env`:

```bash
npm run admin:replace
```

This command applies deployed Prisma migrations, removes existing admin rows, and creates the replacement account. It does not modify vehicles, drivers, contracts, swaps, or documents.

To reset and reseed seed application data:

```bash
npx prisma db seed
```

## Backup and restore

The application provides JSON backup export and restore through the dashboard.

- Export downloads all database records and supported stored files.
- Import validates the complete backup before changing data.
- A valid import replaces the current database records and uploaded files.
- Invalid imports do not change existing data.

API details are documented in [`api_contract.md`](./api_contract.md).

## Testing

Run all unit and integration tests:

```bash
npx vitest run
```

Run browser tests:

```bash
npm run test:e2e
```

For the full build and test pass:

```bash
npm run build
npx vitest run
npm run test:e2e
```

## Production notes

- Use HTTPS and a strong, unique admin password.
- Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` as deployment environment secrets.
- Point `DATABASE_URL` to a persistent PostgreSQL database.
- Persist `storage/uploads/` on a durable volume or object-storage-backed filesystem.
- Back up both PostgreSQL and `storage/uploads/`; the application backup contains both.
- Restrict access to the application and never expose backup endpoints publicly.
- The backup restore route replaces existing data and requires explicit operator confirmation in the UI.

## Project structure

```text
src/app/          Pages and API routes
src/components/   Shared React components
src/lib/          Database, authentication, validation, storage, and domain helpers
prisma/schema.prisma
                  Prisma models and data source
prisma/seed.ts    Seed data and seed synchronization
tests/unit/       Unit tests
tests/integration/
                  Integration tests
tests/e2e/        End-to-end tests
storage/uploads/  Runtime uploaded documents
```
