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
COPY apps/motor-insurance-svc/prisma ./prisma

COPY apps/motor-insurance-svc/package.json ./apps/motor-insurance-svc/
COPY apps/motor-insurance-svc/tsconfig.app.json ./apps/motor-insurance-svc/

RUN pnpm install

RUN pnpm prisma generate

COPY apps/motor-insurance-svc/src ./apps/motor-insurance-svc/src
COPY proto ./proto
COPY libs ./libs
COPY .env.development ./
# COPY .env.production ./

# COPY . .

RUN pnpm run build motor-insurance-svc