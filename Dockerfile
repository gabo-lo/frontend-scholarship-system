# Etapa 1: compilar la app Angular
FROM node:24-alpine AS build
WORKDIR /app

# Copiamos primero los manifiestos para aprovechar la caché de Docker
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Etapa 2: servir los archivos compilados con nginx
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/frontend-scholarship-system/browser /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
