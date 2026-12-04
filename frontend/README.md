# EVE Helper Frontend

The [eve-helper.com](https://eve-helper.com) website: a [Next.js](https://nextjs.org) app (App Router,
React 19, React Bootstrap) that talks to the [backend](../backend/) API.

## Pages

| Route | What |
|---|---|
| `/calculator` | Manufacturing and reaction calculator: materials, job costs, profit |
| `/picalculator` | Planetary interaction calculator |
| `/market`, `/market/[typeId]` | Market browser, orders and price history per item |
| `/appraisal`, `/appraisal/[uuid]` | Paste items to price them; saved appraisals get a shareable link |
| `/about`, `/cookie-policy` | Info pages |

## Development

Needs Node 22 and the backend running on `http://localhost:8080`.

```bash
npm ci
npm run dev        # http://localhost:3000
npm run lint       # ESLint
npm test           # unit tests (node --test)
```

## Configuration

| Variable | What |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base URL, ending in `/api/v1/` |
| `NEXT_PUBLIC_BASE_URL` | The site's own URL, used for canonical links and SEO metadata |

`.env` (committed) has local development values; put personal overrides in `.env.local` (ignored).

`NEXT_PUBLIC_*` values are inlined into the browser bundle at build time, so the Docker image bakes
in the production values. Build with `--build-arg` to target another host.

## Docker

```bash
docker build -t eve-helper-frontend .
docker run -p 3000:3000 eve-helper-frontend
```
