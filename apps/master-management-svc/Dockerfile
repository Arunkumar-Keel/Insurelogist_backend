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
COPY apps/master-management-svc/prisma ./prisma

COPY apps/master-management-svc/package.json ./apps/master-management-svc/
COPY apps/master-management-svc/tsconfig.app.json ./apps/master-management-svc/

RUN pnpm install

RUN pnpm prisma generate

COPY apps/master-management-svc/src ./apps/master-management-svc/src
COPY proto ./proto
COPY libs ./libs
COPY .env.development ./
# COPY .env.production ./

# COPY . .

RUN pnpm run build master-management-svc
