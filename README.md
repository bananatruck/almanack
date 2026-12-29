# almanack

Log books, films, shows, anime and manga on one shelf. Rate and review them, keep lists, and follow other people. You run it on your own server.

[Website](https://bananatruck.github.io/almanack/)

![A profile: a shelf of coloured spines with scores, one review and one list](site/shots/profile.png)

The picture is the running app with test data. There is no public server.

## What works

- **Search** across [TMDB](https://www.themoviedb.org) (films, shows), [AniList](https://anilist.co) (anime, manga) and [Open Library](https://openlibrary.org) (books). A source that is down is left out.
- **Log** with a status, dates and how far you got.
- **Rate** 1 to 5 and mark favourites.
- **Review** once per item, for everyone, your followers or only you, with a spoiler cover.
- **Lists** that can mix types, be numbered, and be private.
- **Follow** people. Home shows what they and you did lately.
- **Private profile**, which hides everything from everyone else.
- **Your data**: download it as JSON, or delete the account and everything in it.

## What does not

- Games, comics and music. The database has types for them, but no source is connected.
- Import from other sites.
- Email. There is no password reset and addresses are not verified.
- Comments, likes and notifications.

## Run it

You need Node 22 or newer, pnpm 10, and Docker or your own Postgres.

```bash
git clone https://github.com/bananatruck/almanack
cd almanack
pnpm install
docker compose up -d         # Postgres on port 5432
cp .env.example .env.local   # then fill in BETTER_AUTH_SECRET
pnpm db:migrate
pnpm build
pnpm start                   # http://localhost:3000
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. The example matches `docker-compose.yml` |
| `BETTER_AUTH_SECRET` | yes | Signs session cookies. `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | yes | The address people open |
| `TMDB_API_KEY` | for films and shows | TMDB read access token |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Shows a Google button when both are set. Not tested yet |

To host it you need somewhere that runs Node and a Postgres database, such as Vercel with Neon. Set the same variables and run `pnpm db:migrate` against that database once.

## How it is built

Next.js 16, React 19, Drizzle on Postgres, better-auth and Tailwind 4.

```
src/lib/library.ts     every read and write, and the rules on who can see what
src/lib/actions.ts     server actions: check the session and input, then call library
src/lib/providers/     one file per media source, behind one interface
src/lib/db/            schema and migrations
src/app/               pages
site/                  the landing page
```

To add a source, write a provider that fits `src/lib/providers/types.ts`, then register its type in `src/lib/providers/index.ts` and in `SEARCHABLE_TYPES`.

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm test` | Tests. They run the real SQL in an in-process Postgres |
| `pnpm lint`, `pnpm type-check` | ESLint and TypeScript |
| `pnpm db:generate` | Write a migration after changing the schema |
| `pnpm check:site` | Open the landing page in Chrome and hold it to its privacy page |

`plan.md` is the original plan and covers much more than exists.

## Privacy

Whoever runs a copy can read its database. The app sets one cookie, for signing in, and has no analytics. Search words go from the server to the three sources. The [privacy page](https://bananatruck.github.io/almanack/privacy.html) and `/privacy` in the app have the details.

## License

MIT. This product uses the TMDB API but is not endorsed or certified by TMDB. The font in `site/fonts` is under the SIL Open Font License.
