# Container recipe for hosting (Render, Railway, Fly.io, or any server with Docker).
# The project has no packages to install: it uses only what is built into Node.js.
FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json ./
COPY src ./src
COPY public ./public
COPY admin-public ./admin-public
COPY scripts ./scripts

# The booking database and uploaded photos live on a persistent disk mounted here.
# (Set DATABASE_PATH=/var/data/bookings.db — uploaded photos are kept in the database too.)
RUN mkdir -p /var/data

EXPOSE 3000
CMD ["node", "--disable-warning=ExperimentalWarning", "src/server.ts", "both"]
