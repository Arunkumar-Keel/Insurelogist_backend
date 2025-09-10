# # For sep deploy
# FROM node:20-alpine AS development
# WORKDIR /usr/src/ipl

# COPY package.json ./
# COPY pnpm-lock.yaml ./
# COPY tsconfig.json ./
# COPY nest-cli.json ./

# RUN npm install -g pnpm
# RUN pnpm install

# COPY apps/api-gateway/ ./
# # COPY . .

# RUN pnpm run build api-gateway

# For sep deploy
FROM node:20-alpine AS development
WORKDIR /usr/src/ipl

COPY pnpm-workspace.yaml ./
COPY package.json ./
COPY pnpm-lock.yaml ./
COPY nest-cli.json ./
COPY tsconfig.json ./

COPY apps/api-gateway/package.json ./apps/api-gateway/
COPY apps/api-gateway/tsconfig.app.json ./apps/api-gateway/


RUN npm install -g pnpm
RUN pnpm install

COPY apps/api-gateway/src ./apps/api-gateway/src
COPY proto ./proto
COPY libs ./libs



# COPY . .

RUN pnpm run build api-gateway