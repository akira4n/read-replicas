# --- Base ---
FROM node:24-alpine AS base
WORKDIR /app

# --- Dependencies (includes devDeps for TypeScript build) ---
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# --- Build TypeScript ---
FROM deps AS builder
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# --- Production dependencies only ---
FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# --- Minimal runtime image ---
FROM base AS prod
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY package.json ./

USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
