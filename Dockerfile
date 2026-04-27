# =====================================================================
# Dockerfile partagé par les deux apps du monorepo NestJS.
# On choisit l'app à builder/exécuter via le build arg APP_NAME
# (exemple : --build-arg APP_NAME=gateway).
# =====================================================================

# ---------- 1) Étape "deps" : install des dépendances (cache friendly) ----------
FROM node:22-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# ---------- 2) Étape "build" : compilation TypeScript de l'app cible ----------
FROM node:22-alpine AS build
ARG APP_NAME
ENV APP_NAME=${APP_NAME}
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN test -n "$APP_NAME" || (echo "ERREUR: build arg APP_NAME requis (gateway ou hello-service)" && exit 1)
RUN npx nest build ${APP_NAME}

# ---------- 3) Étape "runner" : image finale légère ----------
FROM node:22-alpine AS runner
ARG APP_NAME
ENV APP_NAME=${APP_NAME}
ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

COPY --from=build /app/dist ./dist

# Petit shim pour pouvoir lancer la bonne app via $APP_NAME au runtime.
CMD ["sh", "-c", "node dist/apps/${APP_NAME}/main.js"]
