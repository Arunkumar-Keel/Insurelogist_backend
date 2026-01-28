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
COPY apps/operation-svc/prisma ./prisma

COPY apps/operation-svc/package.json ./apps/operation-svc/
COPY apps/operation-svc/tsconfig.app.json ./apps/operation-svc/

RUN pnpm install

RUN pnpm prisma generate

COPY apps/operation-svc/src ./apps/operation-svc/src
COPY proto ./proto
COPY libs ./libs
COPY .env.development ./
# COPY .env.production ./

# COPY . .

RUN pnpm run build operation-svc
