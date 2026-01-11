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
COPY apps/api-engine-svc/prisma ./prisma

COPY apps/api-engine-svc/package.json ./apps/api-engine-svc/
COPY apps/api-engine-svc/tsconfig.app.json ./apps/api-engine-svc/

RUN pnpm install

RUN pnpm prisma generate

COPY apps/api-engine-svc/src ./apps/api-engine-svc/src
COPY proto ./proto
COPY libs ./libs
COPY .env.development ./
# COPY .env.production ./

# COPY . .

RUN pnpm run build api-engine-svc
