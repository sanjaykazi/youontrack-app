# syntax=docker/dockerfile:1
FROM node:20-alpine
WORKDIR /app
COPY server/package.json ./package.json
RUN npm i --only=production
COPY server/index.js ./index.js
ENV PORT=8787
EXPOSE 8787
CMD ["node", "index.js"]
