# EVE Helper Backend

Spring Boot API behind [eve-helper.com](https://eve-helper.com). It keeps a copy of EVE Online's
static data (SDE) and market data, and does the industry, planetary-interaction and appraisal maths
for the [frontend](../frontend/).

## Features

- **Industry calculator**: blueprint materials with ME/TE, structure and rig bonuses, job install
  costs, and build-vs-buy for components.
- **Planetary interaction**: schematics and production chains.
- **Market**: orders, price history and market groups, refreshed on a schedule from ESI.
- **Appraisal**: price pasted item lists, including reprocessing and compression values, with
  shareable saved results.
- **SDE updater**: downloads new static-data releases from CCP and applies them automatically,
  with an optional [ntfy](https://ntfy.sh) notification.

## Stack

Java 17, Spring Boot 3.5 (Web, Data JPA, Cache, Validation), MariaDB with Flyway migrations,
Caffeine cache, OpenFeign for ESI calls, and springdoc-openapi for the API docs.

## Running locally

Needs Java 17, Maven and a MariaDB database. Flyway creates the schema on first start.

```bash
DB_URL=jdbc:mariadb://localhost:3306/evesde DB_USER=... DB_PASS=... mvn spring-boot:run
```

The API serves on `http://localhost:8080/api/v1/`, with interactive docs at
`http://localhost:8080/swagger-ui/index.html`.

Run the tests with `mvn test`. They need the same database settings.

## Configuration

| Variable | Required | What |
|---|---|---|
| `DB_URL` | yes | JDBC URL, e.g. `jdbc:mariadb://host:3306/evesde` |
| `DB_USER`, `DB_PASS` | yes | Database credentials |
| `CORS_ALLOWED_ORIGINS` | no | Comma-separated; default `https://eve-helper.com,http://localhost:3000` |
| `NTFY_ADDRESS`, `NTFY_TOKEN` | no | ntfy server and token for SDE-update notifications |
| `ENABLE_REACTIONS` | no | `true` makes reaction materials buildable in the calculator; default `false` treats them as bought (old name: `SKIP_REACTIONS`) |
| `ENABLE_DEBUG` | no | `true` turns on Spring debug logging |

The SDE updater writes its downloads and generated migrations to `temp_sde_downloads/`, `data/` and
`db/sde_migrations/` in the working directory; mount these as volumes in Docker to keep them across
restarts.

## Docker

```bash
docker build -t eve-helper-backend .
docker run -p 8080:8080 -e DB_URL=... -e DB_USER=... -e DB_PASS=... eve-helper-backend
```

## License

[GPL-3.0](LICENSE)
