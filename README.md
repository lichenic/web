# Lichenic Web

Work in progress. This branch uses **SvelteKit**.

### Usage

Make sure to install pnpm, configure the API origin, then install dependencies:

```bash
cp -n .env.example .env
pnpm i
```

The client uses `http://127.0.0.1:3011` by default. Override it with
`VITE_API_ORIGIN` before building. The API must allow the web and Tauri origins in
`CORS_ORIGINS`.

Then start the dev server:

```bash
pnpm dev
```

This will watch the project directory and restart as necessary.

## Licence

Lichenic Client is available under the GNU Affero General Public Licence.
