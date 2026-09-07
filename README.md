# almanack

A social logging app for everything you watch, read and play. Film, television,
anime, manga and books live in one catalogue, and each entry can be logged,
rated, reviewed, collected into lists, and followed by other people.

Landing page: <https://bananatruck.github.io/almanack/>

> **Status:** in development. The landing page is deployed; the application
> itself is not hosted anywhere yet, so running it means running it locally
> against your own Postgres database.

## One search, three catalogues

Media metadata comes from three upstream sources that sit behind a single
interface, so the rest of the app never talks to a specific API:

| Provider | Covers |
| --- | --- |
| [TMDB](https://www.themoviedb.org) | Film and television |
| [AniList](https://anilist.co) | Anime and manga |
| [Open Library](https://openlibrary.org) | Books |

Each one implements the contract in `src/lib/providers/types.ts` and registers
itself in `src/lib/providers/index.ts`. Adding a fourth source — games, podcasts,
board games — means writing one provider and touching nothing else.

## Stack

- **Next.js** App Router, with route groups splitting the authenticated shell
  from the public one
- **better-auth** for email and password sessions, with optional Google OAuth
  that turns itself on only when the credentials are present
- **Drizzle ORM** against **Postgres**
- **Zod** for validation, **Tailwind CSS** and **lucide-react** for the interface

## Data model

`src/lib/db/schema.ts` is the whole design in one file:

- **Catalogue** — `mediaItems`, deduplicated per provider and external id
- **Personal** — `logs` with a status enum, plus `ratings` and `reviews`
- **Social** — `follows`, `reviewLikes`, `reviewComments`, and an
  `activityEvents` feed
- **Curation** — `lists` and `listItems`
- **Auth** — `users`, `sessions`, `accounts`, `verifications`

Reviews carry a visibility enum, and users carry an `isPublic` flag, so the
social surface is opt-out rather than all-or-nothing.

## Running it locally

You need Node, pnpm, and a Postgres database.

```bash
pnpm install
cp .env.example .env.local   # then fill in DATABASE_URL and TMDB_API_KEY
pnpm drizzle-kit push        # create the tables
pnpm dev
```

A `docker-compose.yml` is included if you would rather not install Postgres
directly.

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string |
| `BETTER_AUTH_SECRET` | yes | Signs session cookies |
| `BETTER_AUTH_URL` | yes | Base URL of the app |
| `TMDB_API_KEY` | for film and TV | TMDB read access token |
| `GOOGLE_CLIENT_ID` | no | Enables Google sign-in when set with the secret |
| `GOOGLE_CLIENT_SECRET` | no | Paired with the client id |

AniList and Open Library need no key, so search still works for anime, manga and
books without a TMDB token.

## Scripts

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Next.js dev server |
| `pnpm build` | Production build |
| `pnpm start` | Serve a production build |
| `pnpm lint` | ESLint |
| `pnpm type-check` | `tsc --noEmit` |

## License

MIT.
