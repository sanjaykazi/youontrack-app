# syntax=docker/dockerfile:1
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY vite.config.* ./
COPY tsconfig*.json ./
COPY index.html ./
COPY .env.production ./
COPY tailwind.config.* ./
COPY postcss.config.* ./
COPY src ./src
COPY public ./public
RUN npm ci && npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
