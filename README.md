# Hello World — Microservices NestJS + NATS

Mini projet pédagogique : 2 microservices **NestJS** dans un **monorepo** qui
communiquent via **NATS**, le tout orchestré avec **Docker Compose**.

## Architecture

```
┌────────────┐        HTTP        ┌─────────────┐     NATS      ┌────────────────┐
│  Client    │ ─────────────────▶ │   gateway   │ ────────────▶ │ hello-service  │
│  (curl /   │                    │  (NestJS    │   { cmd:      │  (NestJS       │
│   browser) │ ◀───────────────── │   HTTP)     │ ◀ "say-hello" │   microservice)│
└────────────┘    JSON response   └─────────────┘  → réponse    └────────────────┘
                                          ▲
                                          │
                                   ┌──────┴───────┐
                                   │  NATS broker │
                                   └──────────────┘
```

- **`gateway`** : service public HTTP (port `3000`). Reçoit les requêtes REST et
  les transmet via NATS au `hello-service`.
- **`hello-service`** : microservice NestJS qui écoute sur NATS le pattern
  `{ cmd: 'say-hello' }` et renvoie un message de salutation.
- **`nats`** : broker de messages (image officielle `nats:2.10-alpine`).

## Structure du monorepo

```
.
├── apps/
│   ├── gateway/                # service HTTP (entrée publique)
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── app.controller.ts
│   │   │   └── app.service.ts
│   │   └── tsconfig.app.json
│   └── hello-service/          # microservice NATS
│       ├── src/
│       │   ├── main.ts
│       │   ├── hello.module.ts
│       │   └── hello.controller.ts
│       └── tsconfig.app.json
├── Dockerfile                  # Dockerfile partagé (build arg APP_NAME)
├── docker-compose.yml
├── nest-cli.json               # config monorepo NestJS
├── package.json                # un seul package.json racine
├── tsconfig.json
└── README.md
```

> **Pourquoi un seul `Dockerfile` ?** Les deux services partagent les mêmes
> dépendances (`package.json` racine du monorepo). On paramètre l'app à
> compiler avec un build arg `APP_NAME`, ce qui évite de dupliquer le
> Dockerfile entre `gateway` et `hello-service`.

## Lancement avec Docker Compose

```bash
docker compose up --build
```

Cela démarre 3 conteneurs :

| Conteneur       | Rôle                          | Port exposé sur l'hôte |
| --------------- | ----------------------------- | ---------------------- |
| `nats`          | Broker de messages            | `4222`, `8222` (mon.)  |
| `hello-service` | Microservice NATS             | —                      |
| `gateway`       | API HTTP publique             | `3030` (→ 3000 dans le conteneur) |

> Le port hôte par défaut est **3030** pour éviter les conflits avec d'autres
> projets locaux. Modifie `ports:` dans `docker-compose.yml` si besoin.

### Tester

```bash
# racine du gateway
curl http://localhost:3030

# l'endpoint qui passe par NATS
curl http://localhost:3030/hello/Louis
```

Réponse attendue :

```json
{
  "service": "gateway",
  "forwardedTo": "hello-service",
  "greeting": "Hello, Louis!",
  "from": "hello-service",
  "at": "2026-04-27T09:42:00.123Z"
}
```

Pour arrêter et nettoyer :

```bash
docker compose down
```

## Lancement en local (sans Docker)

```bash
# 1. installer les deps (une seule fois)
npm install

# 2. lancer un broker NATS local
docker run --rm -p 4222:4222 nats:2.10-alpine

# 3. dans deux terminaux séparés
npm run start:hello-service:dev
npm run start:gateway:dev
```

## Flux d'un appel

1. Le client envoie `GET /hello/Louis` au `gateway` (port 3000).
2. Le `gateway` (`AppService`) émet un message NATS avec le pattern
   `{ cmd: 'say-hello' }` et le payload `{ name: "Louis" }` via `ClientProxy`.
3. NATS route le message au `hello-service` qui a déclaré
   `@MessagePattern({ cmd: 'say-hello' })`.
4. Le `hello-service` retourne un objet JSON, qui est renvoyé au `gateway`,
   puis au client.

## Stack technique

- **NestJS** 10 (mode monorepo natif via `nest-cli.json`)
- **`@nestjs/microservices`** + driver `nats` (^2.28)
- **NATS** 2.10
- **Node.js** 22 (alpine)
- **Docker Compose** v2
