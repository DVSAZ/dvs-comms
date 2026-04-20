# DVS Communications Dashboard

Internal dashboard for Dryer Vent Squad West Valley to browse, personalize, refine, and manage SMS and email templates.

## Setup

1. Copy `.env.example` to `.env` if needed.
2. Set `GEMINI_API_KEY` in `.env`.
3. Run `npm install`.
4. Run `npm run dev`.

## Vercel Deployment

1. Add `GEMINI_API_KEY` as a Vercel environment variable.
2. Deploy with Vercel from the project root.
3. Vercel builds the Vite frontend from `dist` and serves the Gemini endpoints from `api/`.

## Scripts

- `npm run dev` starts both the Vite client and the local Express API.
- `npm run dev:client` starts only the Vite client.
- `npm run dev:server` starts only the local API server.
- `npm run build` builds the frontend bundle.
- `npm run start` runs the Express server, which can also serve the built `dist` output.

## Gemini Security

Gemini requests are handled by `server.mjs`, so the browser no longer needs direct access to the API key. The frontend calls `/api/gemini/refine`, and the server reads `GEMINI_API_KEY` from `.env`.
