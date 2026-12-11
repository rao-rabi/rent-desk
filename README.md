# RentDesk: landlord demo

A clickable prototype of a property management app for landlords in Oman.

> **This is a demo with sample data only.** There is no backend and no real login. App data is stored in the browser (localStorage) and never sent anywhere. The only outside service is Vercel Web Analytics, which counts anonymous page views when the app is deployed on Vercel.

## Run locally

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The login page is pre-filled; click **Sign in to demo**.

## Deploy to Vercel

1. Push this folder to a Git repository (GitHub, GitLab or Bitbucket).
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the defaults (framework: Next.js, no environment variables) and click **Deploy**.

Or from the command line: `npx vercel` and accept the defaults.

## Using the demo

- **Reset demo**: the link in the yellow banner, or **Settings → Reset demo data**, restores the original sample data.
- **Sample data follows the calendar**: it is generated relative to today (this month plus the five months before), so the demo never looks out of date. Data saved in an earlier month is regenerated automatically.
- **Saved in the browser**: changes survive a page refresh, but each browser has its own copy.
- **AI assistant is an example**: it answers from the sample data with preset rules (`src/lib/assistant.ts`). No AI service is called.
- **Not real**: reminders, receipts and sign-in only show a confirmation. Uploads keep the file name and size, never the file itself.

## Tech

Next.js (App Router), TypeScript, Tailwind CSS, Zustand (persisted to localStorage). DM Sans is loaded through `next/font`.

| Path | What it holds |
| --- | --- |
| `src/lib/seed.ts` | Sample properties, units, tenants, payments and documents (`seed-ops.ts` adds expenses, maintenance and inventory) |
| `src/lib/store.ts` | Store and actions (add tenant, record payment, end or renew a contract, …) |
| `src/lib/selectors.ts` | Payment status rules and dashboard figures |
| `src/components/` | App shell, shared UI, sheets, dialogs and forms |
| `src/app/(app)/` | Dashboard, Properties, Units, Tenants, Contracts, Rents, Expenses, Maintenance, Inventory, Documents, AI assistant, Settings |

Payment status is calculated, never stored:

- **Paid**: the amount paid covers the amount due.
- **Overdue**: not fully paid, and the due date has passed.
- **Partial**: part paid, and the due date has not passed.
- **Upcoming**: nothing paid, and the due date is today or later.
