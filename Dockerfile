# Step 1: Install dependencies
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# Step 2: Build the app
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# ADD THIS: Give Prisma a dummy URL just so it passes your config checks and generates types
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"

# Generate Prisma and build Next.js
RUN npx prisma generate
RUN npm run build

# Step 3: Run the production runner
FROM node:22-alpine AS runner
WORKDIR /app

# FIXED: Modern Docker syntax for ENV variables
ENV NODE_ENV="production"
ENV PORT=3000

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000

CMD ["node", "server.js"]