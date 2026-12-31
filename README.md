# Ocean Frontend

Ocean is a polished maritime knowledge chat interface for the
`ocean-agent-api` backend.

## Stack

- React and TypeScript
- Vite
- Tailwind CSS
- React Router
- Lucide icons
- React Markdown with GitHub-flavored Markdown

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` to the deployed or local Ocean Agent API:

```env
VITE_API_URL=http://localhost:8000
```

`VITE_` values are public in the browser. Never add API keys or secrets to
this project.

## Production build

```bash
npm run build
npm run preview
```

The deployable output is the `dist` directory.

## Deploy (GitHub Pages)

The site is published by `.github/workflows/deploy-pages.yml` on every push to
`main`. It builds with `npm run build` and uploads `dist`.

- Repository secret: `VITE_API_URL` (the public URL of the Ocean Agent API).
- `vite.config.ts` sets `base: '/ocean-frontend/'`, the sub-path GitHub Pages
  serves this repository from.
- GitHub Pages has no SPA fallback. The app currently has a single route, so
  direct links are not an issue; adding routes needs a `404.html` redirect or a
  hash router.

## Security headers (CSP)

`npm run build` generates a Content-Security-Policy using the origin from
`VITE_API_URL` (so `connect-src` only allows the app itself and the API):

a `<meta http-equiv="Content-Security-Policy">` tag in `dist/index.html`.
GitHub Pages cannot set HTTP headers, so directives that only work as headers
(`frame-ancestors`) and headers such as `X-Content-Type-Options` are not available.

The policy is not injected by `npm run dev`. If you add third-party scripts, fonts or
images, extend the directives in `vite.config.ts`.

## Backend API

The frontend uses the verified Ocean Agent API contract:

- `POST /api/v1/chat`
- `GET /api/v1/conversations`
- `GET /api/v1/conversations/{conversation_id}`
- `DELETE /api/v1/conversations/{conversation_id}`

Chat requests send `{ "message": "...", "conversation_id": "..." }`.
The response provides `conversation_id`, `response`, `request_id`, and
`duration_ms`, plus `sources`. Subsequent messages reuse `conversation_id`.
Sources are also restored from the stored assistant message metadata when
opening an existing conversation.

## CORS and session

The API installs `CORSMiddleware` with `allow_credentials=True`, and this client sends every
request with `credentials: 'include'`. Conversation ownership is a signed `ocean_session`
cookie set by the API, so the browser must be allowed to store a cross-site cookie
(the frontend and the API live on different sites). There is no client-side identifier.

The API must list the frontend origins in its `CORS_ORIGINS` setting (origins only, no path):

```text
CORS_ORIGINS=http://localhost:5173,https://rodrigogalvao9.github.io
```

If you add a custom domain, add its origin as well. This frontend repository does not modify or
bypass the backend.

Errors the client handles on purpose:

- `404` on a conversation (API restarted or the session changed): the conversation is dropped,
  a new one is started with the same message and the user is told.
- `429`: shows the wait from the `Retry-After` header (exposed by the API's CORS config).
- `413`: asks the user to shorten the message.

## Implemented conversation capabilities

The app supports sending messages, immediate user-message rendering,
Markdown assistant responses, loading and error states, reset/new chat,
conversation listing, conversation retrieval, and deletion. The backend
repository is in-memory, so list and retrieval availability is tied to that
API process's lifetime; it does not require a fake local chat implementation.
