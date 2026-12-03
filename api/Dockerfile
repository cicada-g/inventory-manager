# =============================================================================
# Inventory Manager · imagen de la API (AD-10)
# =============================================================================
# Dos etapas: la de compilacion lleva las dependencias de desarrollo y la final
# solo las de produccion. La imagen final no incluye TypeScript ni el codigo
# fuente.
# =============================================================================

FROM node:22-alpine AS compilacion

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

FROM node:22-alpine AS produccion

ENV NODE_ENV=production
WORKDIR /app

# se copia el paquete para reinstalar solo las dependencias de produccion
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=compilacion /app/dist ./dist
COPY db ./db

# la API no corre como root
RUN addgroup -S inventory && adduser -S inventory -G inventory && chown -R inventory:inventory /app
USER inventory

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:3000/api/v1/health', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "dist/main.js"]
