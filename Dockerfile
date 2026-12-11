# base: all dependencies and the source code
FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN chown node:node /app
USER node
# listen on every interface: localhost is unreachable from outside the container
ENV HOST=0.0.0.0
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=node:node . .

# build: compile TypeScript to dist/
FROM base AS build
RUN npm run build

# runtime: runtime dependencies and dist/ only
FROM node:24-bookworm-slim
WORKDIR /app
RUN chown node:node /app
USER node
ENV NODE_ENV=production
# listen on every interface: localhost is unreachable from outside the container
ENV HOST=0.0.0.0
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --from=build /app/dist ./dist
# SQL migrations, applied by the server at startup
COPY --from=build /app/drizzle ./drizzle
# JWT keys: a bind mount in production; owned by node so that an empty named volume mounted
# here (demo bundle) takes this owner and dist/src/db/init.js can create the keys in it
RUN mkdir certs
EXPOSE 3000
CMD ["node", "dist/src/server.js"]
