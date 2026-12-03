# Etapa 1: Compilación de Angular
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
# Detecta automáticamente la ruta donde Angular dejó index.html dentro de dist/
RUN mkdir -p /app/final_dist && \
    INDEX_DIR=$(dirname "$(find /app/dist -name index.html | head -n 1)") && \
    cp -r "$INDEX_DIR"/* /app/final_dist/

# Etapa 2: Servidor web Nginx ligero para producción
FROM nginx:alpine
COPY --from=build /app/final_dist /usr/share/nginx/html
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