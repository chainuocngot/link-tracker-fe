# Sticker Track Frontend

ReactJS + Vite dashboard using shadcn-style UI components and TailwindCSS.

## 1) Environment

Copy `.env.example` to `.env`:

- `VITE_API_BASE_URL`: API base URL, for local use `http://localhost:4000`

## 2) Run locally

```bash
npm install
npm run dev
```

## 3) Features

- Create wrapped links
- View link stats (click count + last clicked time)
- Inspect recent click events
- Copy/open wrapped URL quickly

## 4) Deploy on Vercel

1. Import this folder as a separate Vercel project.
2. Add env var `VITE_API_BASE_URL` pointing to deployed API domain.
3. Deploy.
