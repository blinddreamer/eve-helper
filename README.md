# EVE Helper

- [frontend/](frontend/): Next.js site
- [backend/](backend/): Spring Boot API

Each folder builds its own Docker image (`blinddreamer/eve-helper-frontend`, `blinddreamer/eve-helper-backend`); CI runs only for the folder a push changes.
