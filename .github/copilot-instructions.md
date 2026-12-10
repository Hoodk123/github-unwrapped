# GitHub Unwrapped — Copilot Instructions

## Product
Turn a GitHub user's activity into a personal visual story. This is a story-led experience, not a conventional analytics dashboard.

## Stack
- React + TypeScript + Vite.
- Framer Motion for purposeful transitions and motion.
- Lucide React for interface icons.
- Plain CSS with reusable design tokens. Do not add a UI framework without a clear need.

## Visual direction
- Desktop-first, full-screen storytelling canvas; mobile must remain art-directed.
- Near-black base, tactile grain, layered aurora waves, blurred violet/indigo light, restrained cyan and acid-lime accents.
- Strong editorial typography, oversized numbers, asymmetric composition, depth, floating cards and collectible trading-card surfaces.
- Use texture and gradients as atmosphere, not decoration everywhere. Keep contrast high. Avoid excessive glassmorphism.
- Never replace this direction with a stock dashboard template.

## Writing and content
- No generic filler copy, fake testimonials, vague labels or placeholder marketing paragraphs.
- Use short, specific language with personality. Every line must earn its place.
- Never present invented sample metrics as real user data. Label fixtures and demo content clearly.
- Do not infer behaviour, personality, ranking or achievements unless the data supports it.

## Interaction and motion
- Motion should clarify hierarchy and create delight: fluid story transitions, gentle floating elements and animated counters when real data arrives.
- Respect prefers-reduced-motion.
- Keep controls keyboard accessible, focus-visible and labelled for assistive technology.
- Avoid motion that makes reading or navigation difficult.

## GitHub data integrity
- GitHub API responses are the source of truth.
- Distinguish zero from unavailable or private data.
- Public profile data does not expose every private contribution or repository.
- Separate API fetching, data transformation and presentation.
- Never put a personal access token in client-side code. Authenticated data must use a secure server-side boundary.

## Engineering conventions
- TypeScript strict mode; avoid any.
- Prefer small components with clear responsibilities and typed data models.
- Reuse CSS variables; avoid one-off values when a token exists.
- Run typecheck and production build before considering a change complete.