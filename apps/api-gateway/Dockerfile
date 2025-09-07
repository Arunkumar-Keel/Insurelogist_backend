# FROM node:20-alpine AS base
# WORKDIR /usr/src
# RUN npm install -g pnpm
# COPY package.json pnpm-lock.yaml tsconfig.json nest-cli.json ./
# RUN pnpm install

# FROM base AS development

# WORKDIR /usr/src/api-gateway

# COPY . .

# RUN pnpm run build api-gateway
# CMD ["pnpm", "run", "start:dev", "api-gateway"]


# For sep deploy
FROM node:20-alpine AS development
WORKDIR /usr/src/api-gateway

COPY package.json ./
COPY pnpm-lock.yaml ./
COPY tsconfig.json tsconfig.json
COPY nest-cli.json nest-cli.json

RUN npm install -g pnpm
RUN pnpm install

# COPY apps/api-gateway apps/api-gateway
COPY . .

RUN cd apps/api-gateway && pnpm install

RUN pnpm run build api-gateway
