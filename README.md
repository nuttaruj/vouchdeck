# VouchDeck

**Instant Quote, Thai Tax Invoice (VAT 7% & WHT 3%) & 3D Client Portal**

VouchDeck is an open-source, zero-login quotation and Thai tax invoice platform built with **Next.js (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Three.js**. Designed around the **Obsidian Ledger** dual-surface aesthetic, it pairs an interactive 3D dark workspace with a crisp, A4-printable white document artifact.

## Key Features

- **1-Click Presets & Instant Builder (`/`):** Start immediately with zero login (`Web Dev · ฿45,000`, `WordPress · ฿25,000`, `Full-Stack MVP · ฿120,000`), switch between `Quotation` and `Tax Invoice`, and edit dynamic line items.
- **Accurate Thai Tax Engine (`src/lib/tax.ts`):** Calculates `Subtotal`, `Discount (฿)`, **VAT 7%**, and **Withholding Tax 3% (หัก ณ ที่จ่าย 3%)** on the pre-VAT taxable amount to compute `Net Payable (ยอดสุทธิ)`.
- **Real Thai QR PromptPay (`src/lib/promptpay.ts`):** Generates standard EMVCo Thai QR payloads and QR images from your PromptPay Mobile/Tax ID and exact `Net Payable`.
- **3D Interactive Document Card & Client Portal (`/portal/[id]`):** Pointer-reactive 3D tilt, 3D Flip between invoice and PromptPay QR, **3D Approval Stamp Slam**, revision requests, stateless shareable URLs, and A4 `@media print` PDF export.
- **Dual-Mode Persistence ($0/mo Vercel Hobby Ready):**
  - **Zero-Config Demo Mode (default when `DATABASE_URL` is unset):** Uses `localStorage` + URL-encoded share links (`?d=...`) with a `Reset Sample Data` control.
  - **Optional PostgreSQL / Neon Free Tier:** Set `DATABASE_URL` to persist documents and portal statuses in PostgreSQL (`vouchdeck_documents` table auto-created on first query).

## Getting Started

```bash
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000`. No database is required for Demo Mode.

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

## Deploy on Vercel ($0/mo Hobby)

1. Import the repository into Vercel.
2. Deploy directly with no environment variables for Zero-Config Demo Mode, or add `DATABASE_URL` (e.g., Neon Free Tier PostgreSQL) for persistent storage.
