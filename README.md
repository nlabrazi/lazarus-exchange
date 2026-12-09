<a id="readme-top"></a>

<!-- PROJECT SHIELDS -->
[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]
[![MIT License][license-shield]][license-url]
[![LinkedIn][linkedin-shield]][linkedin-url]

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#description">Description</a></li>
        <li><a href="#how-fair-exchange-works">How Fair Exchange Works</a></li>
        <li><a href="#planned-features">Planned Features</a></li>
        <li><a href="#built-with">Built With</a></li>
      </ul>
    </li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
        <li><a href="#configuration">Configuration</a></li>
        <li><a href="#usage">Usage</a></li>
        <li><a href="#docker-deployment">Docker Deployment</a></li>
        <li><a href="#tests">Tests</a></li>
      </ul>
    </li>
    <li>
      <a href="#contributing">Contributing</a>
      <ul>
        <li><a href="#license">License</a></li>
        <li><a href="#contact">Contact</a></li>
      </ul>
    </li>
  </ol>
</details>

<!-- ABOUT THE PROJECT -->
<a id="about-the-project"></a>
# 🔐 About The Project — Lazarus Exchange

<p align="center">
  <a href="https://lazarus-exchange.nabster.dev/">
    <img src="public/assets/images/screenshot.png" alt="Reviewing a partial file preview before accepting an exchange" width="100%" />
  </a>
</p>

<a id="description"></a>
### ℹ️ Description

**Lazarus Exchange** is a lightweight, fair-exchange web application that lets two parties swap sensitive files privately without trusting each other upfront. Each participant can inspect a partial preview. The original files unlock once both participants have uploaded their files and accepted the exchange.

- 🔐 **Fair-exchange state machine**: Unlocks the originals on mutual acceptance. A grace period then protects outstanding downloads from an early session reset.
- 🧾 **Blurred peer previews & SHA-256 checksums**: Generates partial/blurred previews (using `sharp` for images and `pdf-parse` for PDFs) alongside SHA-256 digests so each party can verify the payload before committing.
- 🔑 **Session-scoped auth & expiring invites**: Issues signed session tokens (`Authorization: Bearer`) with one-time/expiring invite links (`/join/<inviteCode>`) and epoch revocation on session reset.
- 📡 **Real-time synchronization**: Streams instant state changes over Server-Sent Events (`GET /exchange/events`) with background polling. The workspace shows both file offers, supports drag-and-drop selection and displays upload progress.
- 🛡️ **Abuse protection & file policy**: Enforces strict MIME/extension allowlists (`.jpg`, `.jpeg`, `.png`, `.webp`, `.pdf`, `.txt`), configurable size caps, and per-IP/per-route rate limits and daily byte quotas.
- 💾 **Pluggable storage drivers**: Uses local disk storage (`LocalStorageDriver`) out of the box and supports private **Supabase Storage** buckets (`SupabaseStorageDriver`) with signed preview URLs.
- 📊 **Privacy-conscious telemetry**: Includes a static Umami tracker scoped to `lazarus-exchange.nabster.dev` with `data-do-not-track="true"` enabled.
- 🚀 **CI/CD & quality**: `@nlabrazi/config-biome` checks, Vitest unit tests (75% line coverage threshold), Playwright multi-user E2E tests (`@nlabrazi/config-playwright`), Jenkins CI (`nabster-ci`) publishing `lazarus-exchange-api` and `lazarus-exchange-ui` images to GHCR, and Renovate (`base` + `automerge`).

---

<a id="how-fair-exchange-works"></a>
### 🔄 How Fair Exchange Works

1. **Create a session**: User A opens Lazarus Exchange, receives a signed session token (`POST /exchange/auth/new`), and generates an invite link (`POST /exchange/invite`).
2. **Join the exchange**: User B opens the `/join/<inviteCode>` link (`POST /exchange/invite/accept/:inviteCode`) to bind into the two-party session.
3. **Choose a file**: Each participant selects or drops one file, then clicks **Upload file** (`POST /exchange/upload`). The backend stores it privately, computes its SHA-256 checksum, and generates a blurred preview.
4. **Review the offer**: Open the partial preview under **Their file**. Replacing a file clears both acceptances and the other participant sees the updated offer.
5. **Accept and download**: The workspace sends the two file IDs when you click **Accept exchange**. If an offer changed since review, the API returns `409 Conflict` and the workspace asks for a new review. Once both participants accept, **Download their file** retrieves the other original.
6. **Automatic expiry & cleanup**: Sessions expire automatically and expired temporary files are purged in the background.

---

<a id="planned-features"></a>
## 🚀 Planned Features

- 🧩 Optional passphrase protection per exchange session
- 🔍 Expanded file preview renderers while maintaining strict upload sandboxing

---

<a id="built-with"></a>
### 🏗️ Built With

* [![NestJS][NestJS.io]][NestJS-url]
* [![TypeScript][TypeScript.io]][TypeScript-url]
* [![Node.js][NodeJS.io]][NodeJS-url]
* [![JavaScript][JavaScript.io]][JavaScript-url]
* [![Nginx][Nginx.io]][Nginx-url]
* [![Docker][Docker.io]][Docker-url]
* [![Vitest][Vitest.io]][Vitest-url]
* [![Playwright][Playwright.io]][Playwright-url]
* [![Biome][Biome.io]][Biome-url]

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- GETTING STARTED -->
<a id="getting-started"></a>
# ✅ Getting Started

<a id="prerequisites"></a>
### 📋 Prerequisites

- **Node.js 22+** and **npm**
- Optional: **Docker & Docker Compose** for containerized deployment
- Optional: **Supabase** project credentials if using `SupabaseStorageDriver` instead of local disk storage

<a id="installation"></a>
### 💻 Installation

```bash
# Clone the repository
git clone https://github.com/nlabrazi/lazarus-exchange.git
cd lazarus-exchange

# Install root tooling (Biome, Playwright, concurrently, serve)
npm ci

# Install NestJS API dependencies
cd api && npm ci && cd ..
```

<a id="configuration"></a>
### 🧩 Configuration

Copy the API environment template and adjust values for your environment:

```bash
cp api/.env.example api/.env
```

Key environment variables in `api/.env`:

| Variable | Description |
| :--- | :--- |
| `HOST` / `PORT` | API bind address and port (default `0.0.0.0:3000`) |
| `CORS_ORIGINS` | Comma-separated list of allowed frontend origins |
| `TRUST_PROXY` | Set to `true` behind Caddy / Nginx so rate limiting uses the real client IP |
| `JWT_SECRET` | Signing secret for session tokens (`JWT_TTL_SECONDS`, `INVITE_TTL_SECONDS`) |
| `STORAGE_DRIVER` | `local` (default when Supabase vars are empty) or Supabase via `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET` |
| `MAX_FILE_MB`, `MAX_UPLOADS_PER_DAY`, `MAX_MB_PER_DAY` | Upload size and daily quota limits |
| `RL_*` | Per-IP route rate limits (`auth_new`, `upload`, `invite_accept`) |

<a id="usage"></a>
### ▶️ Usage

```bash
# Start both the NestJS API (port 3000) and exchange workspace (port 5173)
npm run dev

# Or run them individually
npm run dev:api
npm run dev:ui

# Build the NestJS API for production
npm run build
```

Open `http://localhost:5173?api=http://localhost:3000/exchange` in your browser during local development. The `?api=` override is intentionally restricted to same-origin or loopback targets. The API also exposes `GET /health` for health checks.

<a id="docker-deployment"></a>
### 🐳 Docker Deployment

The repository ships a unified `docker-compose.yml` pairing `api/Dockerfile` (`lazarus-exchange-api`) and `ui/Dockerfile` (`lazarus-exchange-ui`, unprivileged Nginx proxying `/exchange/` and `/health` to the API).

```bash
# Prepare API environment variables
cp api/.env.example api/.env

# Local start (UI on http://127.0.0.1:3000, API proxied under /exchange)
docker compose up -d --build

# VPS deployment behind an external Caddy reverse proxy network
docker network create web  # once, if not already created
DOCKER_NETWORK_NAME=web DOCKER_NETWORK_EXTERNAL=true docker compose up -d --build
```

Example Caddy reverse-proxy configuration:

```caddy
lazarus-exchange.nabster.dev {
    reverse_proxy /exchange* lazarus-api:3000
    reverse_proxy /health lazarus-api:3000
    reverse_proxy lazarus-ui:8080
}
```

<a id="tests"></a>
### 🧪 Tests

```bash
# Lint and format check (Biome)
npm run check

# Run API unit tests (Vitest)
npm test

# Run API tests with coverage (75% line coverage threshold)
npm --prefix api run test:cov

# Build the API and run multi-user Playwright E2E scenarios
npm run build && npm run test:e2e
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- CONTRIBUTING -->
<a id="contributing"></a>
# 🙌 Contributing

Contributions are welcome! Whether it is hardening exchange edge cases, improving tests, or refining the terminal UI, every contribution helps.

To contribute:
1. 🍴 Fork the repository
2. 🔧 Create a feature branch (`git checkout -b feat/my-feature`)
3. 💬 Commit your changes (`git commit -m "feat: add my feature"`)
4. 🚀 Push your branch (`git push origin feat/my-feature`)
5. 📨 Open a Pull Request

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- LICENSE -->
<a id="license"></a>
### 📄 License

Distributed under the **MIT License**. See [LICENSE](LICENSE) for full details.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- CONTACT -->
<a id="contact"></a>
### 📬 Contact

- 💼 [LinkedIn][linkedin-url]
- 🌐 [Portfolio](https://www.nabster.dev/)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->
[contributors-shield]: https://img.shields.io/github/contributors/nlabrazi/lazarus-exchange.svg?style=for-the-badge
[contributors-url]: https://github.com/nlabrazi/lazarus-exchange/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/nlabrazi/lazarus-exchange.svg?style=for-the-badge
[forks-url]: https://github.com/nlabrazi/lazarus-exchange/network/members
[stars-shield]: https://img.shields.io/github/stars/nlabrazi/lazarus-exchange.svg?style=for-the-badge
[stars-url]: https://github.com/nlabrazi/lazarus-exchange/stargazers
[issues-shield]: https://img.shields.io/github/issues/nlabrazi/lazarus-exchange.svg?style=for-the-badge
[issues-url]: https://github.com/nlabrazi/lazarus-exchange/issues
[license-shield]: https://img.shields.io/badge/license-MIT-green?style=for-the-badge
[license-url]: LICENSE
[linkedin-shield]: https://img.shields.io/badge/-LinkedIn-black.svg?style=for-the-badge&logo=linkedin&colorB=555
[linkedin-url]: https://www.linkedin.com/in/nabil-labrazi/
[NestJS.io]: https://img.shields.io/badge/NestJS_11-E0234E?style=for-the-badge&logo=nestjs&logoColor=white
[NestJS-url]: https://nestjs.com/
[TypeScript.io]: https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white
[TypeScript-url]: https://www.typescriptlang.org/
[NodeJS.io]: https://img.shields.io/badge/Node.js_22-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white
[NodeJS-url]: https://nodejs.org/
[JavaScript.io]: https://img.shields.io/badge/JavaScript-323330?style=for-the-badge&logo=javascript&logoColor=F7DF1E
[JavaScript-url]: https://developer.mozilla.org/en-US/docs/Web/JavaScript
[Nginx.io]: https://img.shields.io/badge/Nginx-009639?style=for-the-badge&logo=nginx&logoColor=white
[Nginx-url]: https://nginx.org/
[Docker.io]: https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white
[Docker-url]: https://www.docker.com/
[Vitest.io]: https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white
[Vitest-url]: https://vitest.dev/
[Playwright.io]: https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white
[Playwright-url]: https://playwright.dev/
[Biome.io]: https://img.shields.io/badge/Biome-60A5FA?style=for-the-badge&logo=biome&logoColor=white
[Biome-url]: https://biomejs.dev/
