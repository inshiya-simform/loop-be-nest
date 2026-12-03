# loop-backend

NestJS + PostgreSQL + Prisma API for the Loop short-video app (web client in `../loop`).

```bash
cp .env.example .env
docker compose up -d     # local PostgreSQL
npm install              # npm 10 may crash on this tree: use `npx npm@11 install`
npm run start:dev        # http://localhost:3000  ·  docs at /docs  ·  health at /health, /ready
```

Architecture, conventions and all scripts: see [CLAUDE.md](./CLAUDE.md).
