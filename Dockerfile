# Image de production : Next.js (sortie « standalone ») + Payload.
FROM node:24-alpine AS base
RUN apk add --no-cache libc6-compat

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Le build n'a pas besoin de la vraie base : les pages publiques sont rendues à la demande.
RUN DATABASE_URL=postgres://build:build@localhost:5432/build PAYLOAD_SECRET=build npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Documentation affichée dans l'onglet « Guide » de l'administration
COPY --from=builder /app/GUIDE-EDITRICE.md /app/README.md /app/DECISIONS.md ./docs/
# Dossier des fichiers envoyés (monté sur le volume « media »)
RUN mkdir -p /app/media && chown -R nextjs:nodejs /app/media
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
