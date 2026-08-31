# ==========================================
# VortexOps Production Multi-Stage Dockerfile
# ==========================================

# Stage 1: Build Frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Build Backend Daemon
FROM node:22-alpine AS backend-builder
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npx prisma generate

# Stage 3: Production Runtime
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
ENV HOST=0.0.0.0

# Install OpenSSH client and Certbot utilities for agentless management
RUN apk add --no-cache openssh-client certbot bash

# Copy backend
COPY --from=backend-builder /app/server /app/server

# Copy built frontend assets to server public directory
COPY --from=frontend-builder /app/dist /app/server/public

WORKDIR /app/server

# Expose ports: 3001 (REST + WS + Frontend)
EXPOSE 3001

# Volume for SQLite database persistence
VOLUME ["/app/server/prisma"]

CMD ["npm", "run", "start"]
