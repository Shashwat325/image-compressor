# Squish — Free Image Compressor

A fast, browser-based image compressor built with React + Vite. Compresses JPG, PNG, and WebP images entirely in your browser — no uploads, no server, no limits.

## Features

- Drag & drop or click to upload
- Real-time quality slider (10–100%)
- Side-by-side before/after preview
- Shows original size, compressed size, and % saved
- One-click download
- Fully private — images never leave your device

## Tech Stack

- React 18
- Vite 5
- Canvas API for compression
- Zero dependencies beyond React

## Local Development

```bash
npm install
npm run dev
```

## Deploy to Vercel

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project
3. Import your GitHub repo
4. Vercel auto-detects Vite — just click **Deploy**
5. Done! Your live URL is ready.

## Build for Production

```bash
npm run build
```

Output goes to `/dist` — ready to deploy anywhere.
