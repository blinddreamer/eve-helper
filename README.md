# EVE Helper

Industry, market and planetary-interaction tools for EVE Online, live at
[eve-helper.com](https://eve-helper.com).

| Folder | What | Stack | Docker image |
|---|---|---|---|
| [`frontend/`](frontend/) | The website | Next.js 15, React 19 | [`blinddreamer/eve-helper-frontend`](https://hub.docker.com/r/blinddreamer/eve-helper-frontend) |
| [`backend/`](backend/) | REST API, EVE data sync | Spring Boot 3.5, Java 17, MariaDB | [`blinddreamer/eve-helper-backend`](https://hub.docker.com/r/blinddreamer/eve-helper-backend) |

## Running locally

Start the backend first (it needs a MariaDB database), then the frontend:

```bash
# terminal 1: API on http://localhost:8080
cd backend
DB_URL=jdbc:mariadb://localhost:3306/evesde DB_USER=... DB_PASS=... mvn spring-boot:run

# terminal 2: site on http://localhost:3000
cd frontend
npm ci
npm run dev
```

See each folder's README for configuration and details.

## CI and deploys

Each folder has its own workflow in [`.github/workflows/`](.github/workflows/), and it runs only when
that folder (or the workflow file) changes:

1. Lint (MegaLinter, plus ESLint for the frontend) and run the tests.
2. Build the Docker image and scan it with Trivy. CRITICAL or HIGH findings fail the build; accepted
   exceptions go in [`.trivyignore`](.trivyignore).
3. On `main`, push the image to Docker Hub as `:latest`.

Production runs the two images as separate containers.
