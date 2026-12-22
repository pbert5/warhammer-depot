# Parent-owned production image for the pinned Depot submodule.
FROM node:24-bookworm-slim AS source

WORKDIR /src

RUN corepack enable && corepack prepare pnpm@10.20.0 --activate

# Keep the upstream repository isolated under vendor/depot. The parent owns
# this Dockerfile and chooses which checked-out submodule contents to build.
COPY vendor/depot/ ./vendor/depot/
COPY scripts/depot-data-cache.mjs /tmp/depot-data-cache.mjs
COPY data/depot-source/ /src/vendor/depot/packages/cli/dist/source_data/
WORKDIR /src/vendor/depot

RUN pnpm install --frozen-lockfile
RUN node /tmp/depot-data-cache.mjs --validate /src/vendor/depot/packages/cli/dist/source_data
COPY integration/unit-art/ packages/web/src/unit-art/
RUN node packages/web/src/unit-art/install.mjs

FROM source AS standalone-build
RUN pnpm --filter @depot/core build && pnpm --filter @depot/web build

# Preserve the standalone installation’s exact catalogue and proxy configuration.
FROM depot:local AS standalone
COPY --from=standalone-build /src/vendor/depot/packages/web/dist/ /usr/share/nginx/html/

FROM source AS build
RUN pnpm build

FROM nginx:1.29-alpine AS production

ARG WARHAMMER_PARENT_REVISION=unknown
ARG DEPOT_SOURCE_REVISION=unknown
LABEL org.opencontainers.image.source.revision=$WARHAMMER_PARENT_REVISION \
      com.warhammer.depot.revision=$DEPOT_SOURCE_REVISION

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/vendor/depot/packages/web/dist/ /usr/share/nginx/html/

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --spider --quiet http://127.0.0.1/ || exit 1
