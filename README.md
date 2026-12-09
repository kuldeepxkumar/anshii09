# Our Little Universe ♡

Four Doors. Four Worlds. Countless Memories. One Little Universe of Us.

## Project Structure

```
├── index.html                  # Outer React host entry (Our Story + Universe iframe)
├── universe.html               # Inner "Our Little Universe" Vite entry
├── package.json                # Dependencies and scripts
├── vite.config.ts              # Multi-page Vite configuration
├── vercel.json                 # Vercel deployment configuration
├── .env.example                # Environment variables template
├── src/
│   ├── css/
│   │   ├── story.css           # Our Story library & host styles
│   │   ├── style.css           # Universe layout, doors, moments & library styles
│   │   └── animations.css      # Keyframes & motion rules
│   └── js/
│       ├── main.tsx            # React host entry (TanStack Router + QueryClient)
│       ├── modules/            # Story RPC client, modal, pagination & rich text
│       └── universe/           # Modular universe features (intro, hero, timer, doors, game, library)
└── public/
    └── assets/
        ├── images/             # Extracted background, door, envelope & room images
        ├── audio/              # Extracted background audio tracks (MP3)
        └── photos/             # Extracted Moments & Little Library photo collections
```

## Local Development

```bash
npm install
npm run dev
```

The app runs on `http://localhost:3000`.

## Production Build

```bash
npm run build
npm run preview
```

Output is generated in `dist/` with relative asset paths compatible with Vercel, Netlify, and GitHub Pages.

## Environment Variables

Copy `.env.example` to `.env` if overriding the default Story RPC endpoint:

- `VITE_STORY_RPC_URL` — Supabase RPC base URL for `story_library`
- `VITE_STORY_API_KEY` — Public publishable API key
