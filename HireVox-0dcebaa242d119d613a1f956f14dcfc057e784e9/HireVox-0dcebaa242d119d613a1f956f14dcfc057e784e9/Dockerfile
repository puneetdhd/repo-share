# Step 1: Build the Next.js app
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Build optimized Next.js app
RUN npm run build

# Step 2: Run the Next.js app
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Environment variables baked into the image
ENV NEXT_PUBLIC_SUPABASE_URL=https://gpdtmfyrfygdpxlmfmup.supabase.co/
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdwZHRtZnlyZnlnZHB4bG1mbXVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTcyNjY1MzksImV4cCI6MjA3Mjg0MjUzOX0.7si8_sFgSauL5G5F42W0EGMg-P3_q-8Zkig6RtziVGM
ENV NEXT_PUBLIC_HOST_URL=http://48qkt15vq1fbt59o18up05co3o.ingress.boogle.cloud/interview
ENV NEXT_PUBLIC_VAPI_API_KEY=673f9288-26be-4712-a7ab-4ae69e0bd9a5
ENV OPENROUTER_API_KEY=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
ENV AKASH_API_KEY=sk-AkkvNiz3CLxB3cyW9Dbn-Q

# Create a non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy only required files with proper ownership
COPY --from=builder --chown=nextjs:nodejs /app/package*.json ./
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Switch to non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000 || exit 1

# Set hostname to bind to all interfaces
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

# Run production server
CMD ["npm", "run", "start"]