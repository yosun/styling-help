# Stage 1: Build Vite React client & compile TypeScript server
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json tsconfig*.json vite.config.ts index.html ./
RUN npm ci

COPY server ./server
COPY src ./src
COPY public ./public

RUN npm run build

# Stage 2: Minimal Production Node 22 Alpine Runner
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-server ./dist-server
COPY --from=builder /app/public ./public

# Ephemeral uploads directory for request processing
RUN mkdir -p /app/uploads

EXPOSE 8080

CMD ["node", "dist-server/server/server.js"]
