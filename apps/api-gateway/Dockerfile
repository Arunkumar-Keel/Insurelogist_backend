FROM node:20-alpine AS development
WORKDIR /usr/src/ipl

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

COPY pnpm-workspace.yaml ./
COPY package.json ./
COPY pnpm-lock.yaml ./
COPY nest-cli.json ./
COPY tsconfig.json ./

COPY apps/api-gateway/package.json ./apps/api-gateway/
COPY apps/api-gateway/tsconfig.app.json ./apps/api-gateway/
COPY libs/shared/package.json ./libs/shared/

RUN pnpm install

COPY apps/api-gateway/src ./apps/api-gateway/src
COPY proto ./proto
COPY libs ./libs



# COPY . .

RUN pnpm run build api-gateway