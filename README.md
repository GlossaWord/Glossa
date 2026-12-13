<div align="center">

# Glossa

**English vocabulary trainer for Ukrainian speakers — quizzes, flashcards and sentence practice**

[![Live demo](https://img.shields.io/badge/Live_demo-open-2EA44F?style=flat&logo=googlechrome&logoColor=white)](https://p01--glossa-web--4ksl8wmzj5b8.code.run/)
[![CI](https://github.com/GlossaWord/Glossa/actions/workflows/ci.yml/badge.svg)](https://github.com/GlossaWord/Glossa/actions/workflows/ci.yml)
[![CodeQL](https://github.com/GlossaWord/Glossa/actions/workflows/codeql.yml/badge.svg)](https://github.com/GlossaWord/Glossa/actions/workflows/codeql.yml)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=GlossaWord_Glossa&metric=alert_status)](https://sonarcloud.io/project/overview?id=GlossaWord_Glossa)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=GlossaWord_Glossa&metric=coverage)](https://sonarcloud.io/project/overview?id=GlossaWord_Glossa)

![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=flat&logo=vite&logoColor=white)
![Tailwind 4](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![NestJS 11](https://img.shields.io/badge/NestJS-11-E0234E?style=flat&logo=nestjs&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white)
![Prisma 6](https://img.shields.io/badge/Prisma-6-2D3748?style=flat&logo=prisma&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat&logo=postgresql&logoColor=white)
![pnpm 10](https://img.shields.io/badge/pnpm-10-F69220?style=flat&logo=pnpm&logoColor=white)

[Live demo](https://p01--glossa-web--4ksl8wmzj5b8.code.run/) · [About](#-about) · [Quickstart](#-quickstart) · [Architecture](#-architecture) · [Scripts](#-scripts) · [Workflow](#-workflow) · [Documentation](#-documentation)

</div>

**Glossa** — a web app for learning C1-level English vocabulary. Pick a lesson, take a quiz, drill flashcards or practise words in sentences, and keep your own word sets.

🌐 **Try it live:** <https://p01--glossa-web--4ksl8wmzj5b8.code.run/>

---

## 📖 About

Glossa helps Ukrainian speakers learn **C1-level English vocabulary**. It is built around 1,001 curated words split into 75 short lessons, and you move through them in four ways:

| Section        | What you do                                                                                              |
| :------------- | :------------------------------------------------------------------------------------------------------- |
| **Quiz**       | Pick the right answer for each word. You have `3 hearts` and `20 seconds` per word; a wrong answer costs a heart. |
| **Vocabulary** | Flip flashcards (swipe to move between cards) in 25 always-open sets, or build your own sets of up to 40 words. |
| **Practice**   | Write two sentences with words from lessons you finished; a checker underlines what is right and wrong and explains why. |
| **Settings**   | Theme, font size, heart colour, Ukrainian / English interface, and a support form to message the developer. |

**How progress works**

- Lessons come in two levels: `50 Easy` and `25 Hard`. `Easy 1` and `Hard 1` are open from the start.
- Finish a lesson with at least one heart left to unlock the next one in the same level.
- Each Hard lesson contains two Easy lessons; finishing it opens them in Practice, so you never replay them.
- Guests can read the in-app guide and open Settings. **Log in** to save progress.

---


## ⚡ Quickstart

**Prerequisites:** `Node 24` · `pnpm 10` · `Docker` _(local PostgreSQL)_

```bash
git clone https://github.com/GlossaWord/Glossa.git
cd Glossa
pnpm install
```

**Backend**

```bash
cd packages/backend
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
# set POSTGRES_PASSWORD and the matching (URL-encoded) password in DATABASE_URL
docker compose up -d        # PostgreSQL 16 on :5432
pnpm prisma:generate
pnpm prisma:migrate         # creates the schema
pnpm seed                   # loads the 1,001-word dataset
cd ../..
pnpm dev:backend
```

**Web** (in a second terminal)

```bash
pnpm dev:web
```

| Service    | Local URL                                              | Notes                          |
| :--------- | :----------------------------------------------------- | :----------------------------- |
| **Web**    | [localhost:5173](http://localhost:5173)                | Vite dev server, proxies `/api` |
| **API**    | `localhost:3001/api`                                   | NestJS base path (no `GET /api` route) |
| **Swagger**| [localhost:3001/api/docs](http://localhost:3001/api/docs) | Disabled in production      |
| **Health** | [localhost:3001/api/health](http://localhost:3001/api/health) | `GET`                    |

> [!NOTE]
> **Production:** `JWT_SECRET` is required when `NODE_ENV=production`. Set `TRUST_PROXY_HOPS` to the number of reverse proxies in front of the API and `CORS_ORIGIN` if the web build uses a cross-origin `VITE_API_URL`. Details in [packages/backend/README.md](packages/backend/README.md).

---

## 🏗 Architecture

```text
Glossa/
├── packages/
│   ├── web/                # React 19 + Vite + Tailwind SPA (Dockerfile, port 8080)
│   │   └── src/
│   │       ├── pages/      # Home, Quiz, Practice, Vocabulary, Settings, auth
│   │       ├── components/ # shared UI (QuizRun, FlashDeck, WordWheel, …)
│   │       ├── api/        # typed API client
│   │       └── i18n/       # UI strings
│   └── backend/            # NestJS API (Dockerfile, port 3001)
│       ├── src/            # auth, lessons, quiz, vocabulary, practice, settings, support
│       └── prisma/         # schema, migrations, seed + 1,001-word dataset
├── .github/                # CI, CodeQL, labeler, Dependabot, PR template
└── pnpm-workspace.yaml
```

---

## 🛠 Scripts

Run from the repository root.

| Command                           | Purpose                                  |
| :-------------------------------- | :--------------------------------------- |
| `pnpm dev:web` / `dev:backend`    | Start the web / API dev servers          |
| `pnpm build`                      | Build every package                      |
| `pnpm typecheck`                  | Typecheck every package                  |
| `pnpm test`                       | Run unit tests (Jest)                    |
| `pnpm lint` / `lint:fix`          | Lint with Oxlint (warnings are errors)   |

<details>
<summary><strong>More scripts (backend)</strong></summary>

```bash
pnpm --filter @glossa/backend prisma:generate   # regenerate the Prisma client
pnpm --filter @glossa/backend prisma:migrate    # apply / create migrations
pnpm --filter @glossa/backend seed              # first-time load; deletes user progress on C1 content if the dataset grows
```

</details>

---

## 🔄 Workflow

- **Branches:** work from `develop`; open PRs into `develop`. `main` is the release branch.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org) — `feat:`, `fix:`, `chore:`, …
- **PRs:** fill in the [PR template](.github/pull_request_template.md); CI must pass.
- **CI:** Oxlint → typecheck → build → unit tests with coverage → SonarCloud, plus CodeQL.

---

## 📚 Documentation

| Document                                          | Topic                                      |
| :------------------------------------------------ | :----------------------------------------- |
| [packages/backend/README.md](packages/backend/README.md) | Backend setup, env vars, production config |
| [.github/pull_request_template.md](.github/pull_request_template.md) | Pull request checklist     |

---

## License

[MIT](LICENSE) © 2026 GlossaWord
