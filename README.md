# STYLING.HELP

STYLING.HELP is a full-stack TypeScript application that turns an imprecise occasion-based styling request into practical directions, optional apparel visualizations, iterative look refinements, and a professional stylist handoff brief.

## What it does

1. Start with a sample model or upload a portrait.
2. Describe an occasion and a goal in everyday language.
3. Use Gemini to identify missing context such as season, dress code, and budget.
4. Research styling directions and products with Google Search grounding.
5. Optionally send the selected garment and portrait to Perfect Corp YouCam for apparel virtual try-on.
6. Refine the resulting **Living Look** with natural-language instructions and retained constraints.
7. Generate a professional style brief and submit it to the in-app stylist review queue.

Hair requests are retained for the professional brief, but the current virtual try-on integration renders apparel only and does not change hair.

## Technology

- **Client:** React 19, Vite 6, TypeScript
- **Server:** Express 4, TypeScript, `tsx`
- **AI:** Gemini Generative Language REST API with Google Search grounding
- **Visualization:** Perfect Corp YouCam S2S Apparel Virtual Try-On
- **Deployment:** Docker/Cloud Run-compatible Node 22 container

In development, Express hosts Vite in middleware mode. In production, Express serves the built client and REST API from the same process.

## Quick start

### Prerequisites

- Node.js 22 or later
- npm
- A Gemini API key for live consultation, research, and natural-language refinement
- A YouCam key for live apparel virtual try-on (optional; the UI reports a labeled local-preview fallback when unavailable)

### Install and run

```bash
npm ci
cp .env.example .env
# Add your local credentials to .env; never commit this file.
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configuration

Create `.env` from `.env.example`. Environment variables already present in the shell can take precedence over values in the file.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | For live Gemini features | Preferred Gemini credential. `GOOGLE_API_KEY` and `GOOGLE_GENAI_API_KEY` are accepted alternatives. |
| `GEMINI_MODEL` | No | Gemini model name; the current code defaults to `gemini-3.6-flash`. |
| `YOUCAM_KEY` | For live try-on | Enables YouCam apparel virtual try-on. |
| `PORT` | No | HTTP port; defaults to `3000` locally. |
| `NODE_ENV` | No | Set to `production` when using `npm run start`. |

The current deployment command injects `YOUCAM_SECRET`, but the application source does not consume it. `GOOGLE_CLOUD_PROJECT` is likewise not read by the application source.

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express server and Vite development middleware. |
| `npm run typecheck` | Type-check without emitting files. |
| `npm run build` | Build the Vite client and TypeScript server. |
| `npm run start` | Start the built production server. |
| `npm run deploy` | Run the repository's Cloud Run deployment script; review its configured target and required credentials before use. |

For a production smoke test:

```bash
npm run build
npm run start
```

The production container listens on port `8080`; the local production command defaults to port `3000` unless `PORT` is set.

## API workflow

The primary client workflow uses these REST endpoints:

- `POST /api/styling/clarify` — turn raw intent into a consultation state.
- `POST /api/styling/research-and-compose` — create grounded candidate directions and a Living Look.
- `POST /api/styling/realize` — request apparel virtual try-on for a selected garment.
- `POST /api/styling/refine` — apply a natural-language or explicit state mutation.
- `POST /api/styling/brief` — generate a professional handoff brief.
- `POST /api/pro/checkout` — create an in-app professional-review request.
- `GET /api/pro/reviews` and `POST /api/pro/review/:id/submit` — support the stylist review workflow.

## Current boundaries

- Uploads are limited to 10 MB and stored in the local `uploads/` directory.
- Operation traces, briefs, orders, and stylist feedback are held in process memory; they are lost on restart and are not durable in a deployed container.
- The professional-review checkout records a request in memory. It is **not** a live Stripe payment integration.
- YouCam failure or absence returns an explicitly labeled preview fallback using the original portrait, not a successful apparel-rendering result.
- The repository includes `server/test_styling_help.ts`, but it is not an npm test script and can call live YouCam (and, when configured, Gemini). Run it only with intentional credentials and awareness of external API usage.

## Validation

Run the static and build checks before shipping changes:

```bash
npm run typecheck
npm run build
```

## Security

Never commit credentials, uploaded portraits, generated files, or deployment tokens. `.env`, `.env.*`, `uploads/`, and build artifacts are excluded by `.gitignore`; only `.env.example` contains safe placeholder values.
