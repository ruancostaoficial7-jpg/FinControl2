# Contexto de build: a raiz do projeto
FROM node:22-alpine
WORKDIR /srv/api
ENV NODE_ENV=production
COPY api/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY api/src ./src
COPY api/scripts ./scripts
COPY db /srv/db
COPY frontend /srv/frontend
USER node
EXPOSE 3000
CMD ["sh", "-c", "node scripts/migrate.js && node src/server.js"]
