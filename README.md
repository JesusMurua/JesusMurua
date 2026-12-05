<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="assets/brand/jm-on-dark-still.svg">
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/jm-on-dark.svg">
    <source media="(prefers-reduced-motion: reduce)" srcset="assets/brand/jm-on-light-still.svg">
    <img src="assets/brand/jm-on-light.svg" width="200" alt="JM_">
  </picture>
</p>

<h1 align="center">Jesús Murúa</h1>

<p align="center">
  <b>Senior Full-Stack Developer & Tech Lead</b> · Angular + .NET · Hermosillo, Mexico<br>
  🟢 Open to remote senior roles
</p>

<p align="center">
  <a href="https://jesusmurua.github.io">jesusmurua.github.io</a> ·
  <a href="https://www.linkedin.com/in/jesus-murua">LinkedIn</a> ·
  <a href="mailto:jesusmuruar@gmail.com">Email</a> ·
  <a href="https://finomx.app">Fino (finomx.app)</a>
</p>

<p align="center">
  10 years building enterprise systems and SaaS products with Angular and .NET — backend, frontend and design, end
  to end.
</p>

---

## What I'm building right now

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/fino-logo-blanco.png">
    <img src="assets/fino-logo.png" width="180" alt="Fino">
  </picture>
</p>

**Fino** is a multi-tenant SaaS platform that runs the daily operation of small businesses across 120+ business types
in four families: food & beverage, quick service, retail and services. I designed and built it from scratch as its
sole developer.

**[finomx.app](https://finomx.app)**

<p align="center">
  <img src="assets/fino-restaurant.webp" width="72%" alt="Fino's restaurant hub: the floor map with every table state, reception with today's reservations and waitlist, a delivery order accepted, and a table paying a split bill in cash and card with tip">
  <img src="assets/fino-pos.webp" width="21%" alt="Fino point of sale on a phone: pick two products, choose a size, charge, change due">
  <br><sub>The restaurant hub: floor, reception, delivery, and a table paying a split bill (cash + card, with tip) · The counter on a phone: two products, a size, charge, change due</sub>
</p>

**What it does**

- **One configurable core** that every business type shares — point of sale, cash register shifts, inventory,
  purchasing, customers and credit, multiple branches and reports — adapted to each business type and plan,
  resolved server-side per tenant
- **In-depth modules** for the industries that need them: restaurants (table service, waiters, a real-time kitchen
  display, reservations), made-to-order businesses such as bakeries (orders with deposits, production capacity,
  recipe costing), workshops and service businesses (work orders, appointments, memberships, access control), and
  tire shops (fleet tire tracking, roadside service with an offline app for technicians)
- **Offline-first PWA**: sales keep working without internet and sync without duplicates when the connection returns
- **Integrations**: Stripe subscriptions, MercadoPago and Clip card terminals, Uber Eats · Rappi · DiDi Food orders,
  and thermal printing over Web Bluetooth or a Windows bridge service

**How it fits together**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/fino-architecture-dark.png">
    <img src="assets/fino-architecture.png" width="100%" alt="How Fino fits together: the business app, the admin console and the marketing site on Vercel, and a Windows print bridge, talk to the Fino API (.NET 10 on Render with Docker), which uses PostgreSQL on Supabase, Stripe, Mercado Pago and Clip for payments, receives Uber Eats, Rappi and DiDi Food orders by webhook, and sends email through Resend; CI/CD runs on GitHub Actions with shared contract tests, and Cloudflare serves DNS and email routing">
  </picture>
</p>

**How it's engineered**

- Six repositories — API, business app, admin console, marketing site, Windows bridge and a shared repo whose
  **contract tests both client and server run**, so a rule that lives on both sides cannot drift apart
- Integration tests against a real PostgreSQL, Angular unit tests, Playwright end-to-end flows and mutation testing
- Custom CI gates that block regressions before merge, including query-count limits that catch N+1 queries
- Protected `main`: every change reaches production through a pull request, and each deploy is verified by commit
- Developed with AI coding agents (Claude Code), backed by those tests and gates

**Tech stack**

| Area | Stack |
| --- | --- |
| **Backend** | .NET 10 · ASP.NET Core · EF Core · PostgreSQL (Supabase) · SignalR · Clean Architecture |
| **Frontend** | Angular 22 · PrimeNG 22 · TypeScript · Signals · RxJS · Dexie.js (offline-first PWA) |
| **Landing** | Next.js |
| **Hardware** | Web Bluetooth · ESC/POS · .NET Windows bridge · Web Push |
| **Infra** | Vercel · Render (Docker) · Supabase · Cloudflare · GitHub Actions (GitHub-hosted, Blacksmith and self-hosted runners) |
| **Payments** | Stripe · MercadoPago · Clip |
| **Delivery** | Uber Eats · Rappi · DiDi Food |
| **Testing** | xUnit + real PostgreSQL · Karma · Playwright · Vitest · contract tests · mutation testing |
| **AI** | Claude Code (AI coding agents) |

---

## Previous work — Xemble Technologies (2021–2026)

**CleanPRO**, an enterprise facility management system for CBRE government and commercial clients (hospitals,
military bases, schools). Stack: .NET 9 · Angular 18 · SQL Server · Azure.

- **97% faster plan generation** — from ~1 hour to ~2 minutes for 3,500+ rooms; the root cause was .NET Gen2 garbage
  collection pressure, not I/O
- **40% smaller production payloads** — replaced full entity eager-loading with targeted projections
- **Legacy migration** to .NET 9 + Angular 18, with the coding standards and CI/CD pipeline the team adopted

[More on my site →](https://jesusmurua.github.io/#work-title)

---

## Certifications

[Angular (Intermediate)](https://www.hackerrank.com/certificates/31d945f49f37) — HackerRank, 2026 ·
[C#](https://talently.tech/certification/3898f522-ae3d-4548-a47e-e8515d086c82),
[ASP.NET](https://talently.tech/certification/8df627e5-0ef4-49ed-b742-e464271c7d81),
[.NET Framework](https://talently.tech/certification/d38bb4a6-2def-4a8e-902c-6a7bd4379186),
[MSSQL](https://talently.tech/certification/f2552f54-2db9-49de-af93-03f6a62d1b14),
[Angular](https://talently.tech/certification/cc9f074f-e5f0-48a5-b529-77bf83a9470d),
[JavaScript](https://talently.tech/certification/03702df7-bea5-4875-b74c-e3a634aad978) — Verified by Talently, 2024
