FROM node:20-alpine AS development
RUN apk add --no-cache netcat-openbsd wget
WORKDIR /usr/src/ipl

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

COPY pnpm-workspace.yaml ./
COPY package.json ./
COPY pnpm-lock.yaml ./
COPY nest-cli.json ./
COPY tsconfig.json ./
# COPY apps/audit-svc/prisma ./prisma

# COPY apps/queue-svc/package.json ./apps/queue-svc/
COPY apps/queue-svc/tsconfig.app.json ./apps/queue-svc/

RUN pnpm install

# RUN pnpm prisma generate

COPY apps/queue-svc/src ./apps/queue-svc/src
COPY proto ./proto
COPY libs ./libs
COPY .env.development ./
# COPY .env.production ./

# COPY . .

RUN pnpm run build queue-svc
