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

COPY apps/api-gateway/package.json ./apps/api-gateway/
COPY apps/api-gateway/tsconfig.app.json ./apps/api-gateway/

RUN pnpm install

COPY apps/api-gateway/src ./apps/api-gateway/src
COPY proto ./proto
COPY libs ./libs
COPY .env.development ./
# COPY .env.production ./



# COPY . .

RUN pnpm run build api-gateway