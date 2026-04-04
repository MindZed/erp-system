# Step 1: Install dependencies
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Copy prisma schema so client generation works
COPY prisma ./prisma
RUN npm ci

# Step 2: Build the app
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Memory Optimization to prevent OOM errors during build
ENV NODE_OPTIONS="--max-old-space-size=4096"

# Dummy Server-Side Variables (So Next.js doesn't crash during pre-rendering)
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"
ENV AUTH_SECRET="dummy_secret_for_build_purposes_only"
ENV RESEND_API_KEY="dummy_resend"
ENV AUTH_TRUST_HOST="true"
ENV NEXTAUTH_URL="http://localhost:3000"
ENV UPLOADTHING_TOKEN="dummy_uploadthing"
ENV PUSHER_APP_ID="dummy"
ENV PUSHER_SECRET="dummy"

# Catch the real Client-Side variables passed from GitHub Actions
ARG NEXT_PUBLIC_PUSHER_KEY
ARG NEXT_PUBLIC_PUSHER_CLUSTER
ENV NEXT_PUBLIC_PUSHER_KEY=$NEXT_PUBLIC_PUSHER_KEY
ENV NEXT_PUBLIC_PUSHER_CLUSTER=$NEXT_PUBLIC_PUSHER_CLUSTER

# Generate Prisma and build Next.js
RUN npx prisma generate
RUN npm run build

# Step 3: Run the production runner
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV="production"
ENV PORT=3000
# Ensures Next.js binds to the Docker network correctly
ENV HOSTNAME="0.0.0.0"

# Copy the Next.js standalone output and static assets
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static 
# Add this when we want to serve the public folder as well. For now, we don't have any static assets in there, so it's not needed and causes some issues with the build output structure.
# COPY --from=builder /app/public ./public 

# THE CRASH LOOP FIX: Overwrite the broken standalone node_modules with the fully working one
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000

CMD ["node", "server.js"]