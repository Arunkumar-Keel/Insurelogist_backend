
# FROM node:20-alpine AS development
# WORKDIR /usr/src/ipl

# COPY package.json ./
# COPY pnpm-lock.yaml ./
# COPY tsconfig.json ./
# COPY nest-cli.json ./

# RUN npm install -g pnpm
# RUN pnpm install

# # COPY apps/api-gateway apps/api-gateway
# COPY . .

# RUN pnpm run build master-management-svc


FROM node:20-alpine AS development
WORKDIR /usr/src/ipl

COPY pnpm-workspace.yaml ./
COPY package.json ./
COPY pnpm-lock.yaml ./
COPY nest-cli.json ./
COPY tsconfig.json ./
COPY apps/master-management-svc/prisma ./prisma

COPY apps/master-management-svc/package.json ./apps/master-management-svc/
COPY apps/master-management-svc/tsconfig.app.json ./apps/master-management-svc/


RUN npm install -g pnpm
RUN pnpm install

RUN pnpm prisma generate

COPY apps/master-management-svc/src ./apps/master-management-svc/src
COPY proto ./proto
COPY libs ./libs

# COPY . .

RUN pnpm run build master-management-svc