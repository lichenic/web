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

To show a [Cap](https://trycap.dev) captcha on login and signup, set `VITE_CAP_ENDPOINT`
to your Cap server URL followed by the site key, such as
`https://cap.example.com/<site-key>/`. Leave it empty to turn the captcha off.

Then start the dev server:

```bash
pnpm dev
```

This will watch the project directory and restart as necessary.

## Licence

Lichenic Client is available under the GNU Affero General Public Licence.
