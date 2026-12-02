# Hidden Label POS — Setup Guide

Next.js POS, billing, inventory and measurements app for **Hidden Label** (T-Shirts, Polo T-Shirts, Oversized T-Shirts, Shirts, Jeans, Trousers).

## 1. Environment variables

Create `.env.local` (never commit it) and set:

```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable / anon key>
ADMIN_PASSCODE=<admin passcode>
STAFF_PASSCODE=<staff passcode>
```

Only use the publishable/anon key in the app. Never put a service-role or secret key here.

## 2. Database

In the Supabase SQL Editor, run `supabase_NEW_PROJECT_SETUP.sql` once. It creates every table
(including birthdays, UPI and measurements), the access grants, the Hidden Label shop profile
and the six product categories. Optional follow-up scripts (all safe to re-run):
`supabase_product_details_migration.sql`, `supabase_coupon_sharing_migration.sql`,
`supabase_outstanding_credits_migration.sql`, `supabase_all_updates_migration.sql`.

## 3. Run

```
npm install
npm run dev
```

Open http://localhost:3000/pos and sign in with the admin or staff passcode.

## 4. First steps in the app

1. Store Settings: confirm shop name, phone numbers, address, Instagram, UPI ID and logo.
2. Inventory: add your products under the six categories.
3. Billing: use the ruler button on a bill line to record shirt / trouser measurements.
