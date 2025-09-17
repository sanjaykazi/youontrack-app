# YouOnTrack Docker deployment

This stack runs three containers on one host (local or EC2):
- mongo: MongoDB Community
- api: Node/Express REST API
- web: nginx serving the built React app, proxying /api to api

## Prereqs
- Docker and docker-compose installed.

## Local dev
- Build and run:
  docker compose up --build
- App: http://localhost:5174
- API: http://localhost:8787 (proxied at http://localhost:5174/api)
- Mongo: mongodb://localhost:27017

The web app uses an anonymous device ID stored in localStorage and sends it as x-user-id header. Data persists per device. You can replace this with real auth later.

## Environment
- server (api):
  - MONGODB_URI (default mongodb://mongo:27017)
  - MONGODB_DB (default youontrack)
  - USER_HEADER (default x-user-id)
- web (vite build):
  - VITE_API_BASE=/api (set in .env.production for nginx proxy)
  - VITE_USER_HEADER=x-user-id

## Deploy on EC2
1) Provision a small EC2 (e.g., t3.small) with Docker installed.
2) Copy repo to server (or build images in CI and pull).
3) docker compose up -d --build
4) Open security group for HTTP 80 (and optionally 5174/8787 if debugging).
5) Optionally put Nginx/ALB in front with TLS, or attach an Elastic IP.

## Data persistence
- Mongo data is stored in a Docker volume named mongo_data. Back it up or map it to a host path if needed.
