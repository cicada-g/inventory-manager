# =============================================================================
# Inventory Manager · imagen de la interfaz web (AD-10)
# =============================================================================
# Vite compila la aplicacion y Nginx sirve los archivos estaticos.
# El proxy hacia la API lo configura nginx/nginx.conf.
# =============================================================================

FROM node:22-alpine AS compilacion

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine AS produccion

COPY --from=compilacion /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
