# Etapa 1: Compilación de Angular
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2: Servidor web Nginx ligero para producción
FROM nginx:alpine
# Copia los archivos compilados (ajusta el nombre si tu carpeta en dist/ es distinta)
COPY --from=build /app/dist/ht-cactus-museum/browser /usr/share/nginx/html
# Configuración para que las rutas de Angular (/catalog, /admin, etc.) no den 404 al recargar
RUN printf 'server {\n\
    listen 8080;\n\
    server_name localhost;\n\
    root /usr/share/nginx/html;\n\
    index index.html;\n\
    location / {\n\
        try_files $uri $uri/ /index.html;\n\
    }\n\
}\n' > /etc/nginx/conf.d/default.conf
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]