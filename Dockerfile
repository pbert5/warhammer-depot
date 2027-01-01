# Parent-owned production image for the pinned Depot submodule.
FROM node:24-bookworm-slim AS depot-source

WORKDIR /src

RUN corepack enable && corepack prepare pnpm@10.20.0 --activate

# Keep the upstream repository isolated under vendor/depot. The parent owns
# this Dockerfile and chooses which checked-out submodule contents to build.
COPY vendor/depot/ ./vendor/depot/
COPY scripts/depot-data-cache.mjs /tmp/depot-data-cache.mjs
COPY data/depot-source/ /src/vendor/depot/packages/cli/dist/source_data/
WORKDIR /src/vendor/depot

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @depot/web add --save-exact --ignore-scripts fflate@0.8.2
RUN node /tmp/depot-data-cache.mjs --validate /src/vendor/depot/packages/cli/dist/source_data
COPY --from=node:24-bookworm /usr/bin/patch /usr/bin/patch
COPY integration/depot-detachments.patch /tmp/depot-detachments.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-detachments.patch

COPY integration/depot-wargear/*.ts integration/depot-wargear/*.tsx packages/web/src/components/shared/wargear-table/
COPY integration/depot-wargear/table.patch /tmp/depot-wargear.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-wargear.patch

COPY integration/depot-chips/src/ packages/web/src/
COPY integration/depot-chips/ui.patch /tmp/depot-chips.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-chips.patch

COPY integration/depot-loadout/core/ packages/core/src/utils/
COPY integration/depot-loadout/web/ packages/web/src/components/shared/unit-edit/
COPY integration/depot-loadout/e2e/ packages/web/e2e/
COPY integration/depot-loadout/*.patch /tmp/loadout/
RUN for part in persistence editor e2e cost; do \
      patch --batch --forward --fuzz=0 -p1 -i "/tmp/loadout/$part.patch" || exit 1; \
    done

COPY integration/inventory/ /tmp/inventory/
RUN sh /tmp/inventory/apply.sh
COPY integration/depot-roster-export.patch /tmp/depot-roster-export.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-roster-export.patch
COPY integration/unit-art/models/ packages/web/src/unit-art/models/
COPY integration/unit-art/asset-index.mjs packages/web/src/unit-art/asset-index.mjs
# Read the optional published manifests without copying image bytes into the test image.
RUN --mount=type=bind,source=data/unit-art,target=/art \
    --mount=type=bind,source=integration/unit-art,target=/local-art \
    node packages/web/src/unit-art/asset-index.mjs /local-art/model-photo-public /art/model-photo-public
COPY integration/unit-art/asset-index.test.mjs integration/unit-art/*.ts integration/unit-art/*.tsx integration/unit-art/*.css packages/web/src/unit-art/
COPY integration/weapon-icons/ packages/web/src/weapon-icons/
COPY integration/ork-symbol-guide/faction.patch /tmp/ork-symbol-guide.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/ork-symbol-guide.patch
COPY integration/battle/web/ packages/web/src/battle/
COPY integration/battle/e2e/ packages/web/e2e/
COPY integration/battle/roster.patch /tmp/battle.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/battle.patch

COPY integration/roster-collection/*.patch /tmp/roster-collection/
RUN for part in editor roster picker; do \
      patch --batch --forward --fuzz=0 -p1 -i "/tmp/roster-collection/$part.patch" || exit 1; \
    done

COPY integration/depot-roster-navigation.patch /tmp/depot-roster-navigation.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-roster-navigation.patch

COPY integration/depot-context-popup/ui.patch /tmp/depot-context-popup.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-context-popup.patch
COPY integration/ork-symbol-guide/settings.patch /tmp/symbol-settings.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/symbol-settings.patch
COPY data/symbols/assignments.json packages/web/src/weapon-icons/assignments.json
RUN node packages/web/src/weapon-icons/catalogue.mjs
COPY integration/configuration/ packages/web/src/configuration/
RUN patch --batch --forward --fuzz=0 -p1 -i packages/web/src/configuration/test-theme.patch

COPY integration/profile-sharing/client/*.patch /tmp/profile-sharing-client/
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/profile-sharing-client/client.patch \
    && patch --batch --forward --fuzz=0 -p1 -i /tmp/profile-sharing-client/roster-creation.patch
COPY integration/profile-sharing/web/src/ packages/web/src/
COPY integration/profile-sharing/web/ui.patch /tmp/profile-sharing-ui.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/profile-sharing-ui.patch
COPY integration/depot-detachment-info.patch /tmp/depot-detachment-info.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-detachment-info.patch
COPY integration/collection-edit/ui.patch /tmp/collection-edit.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/collection-edit.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/roster-collection/constraint.patch

# Derive editable presets only from the pinned reference seed, without a Supabase connection.
COPY vendor/mundamanager/supabase/seed.sql /tmp/vendor/mundamanager/supabase/seed.sql
COPY integration/necromunda/reference/ /tmp/integration/necromunda/reference/
RUN node --test /tmp/integration/necromunda/reference/extract.test.mjs \
    && node /tmp/integration/necromunda/reference/extract.mjs /tmp/vendor/mundamanager/supabase/seed.sql /tmp/catalogue.json
COPY integration/necromunda/*.patch /tmp/necromunda/
RUN for part in shell backup playwright; do \
      patch --batch --forward --fuzz=0 -p1 -i "/tmp/necromunda/$part.patch" || exit 1; \
    done \
    && sed -i 's|"include": \["src",|"include": ["src", "src/necromunda/*.json", "src/gorkamunda/*.json", "src/aos/*.json",|' packages/web/tsconfig.json
COPY integration/necromunda/web/ packages/web/src/necromunda/
RUN mv /tmp/catalogue.json packages/web/src/necromunda/catalogue.json
COPY integration/gorkamunda/web/ packages/web/src/gorkamunda/
COPY integration/gorkamunda/reference/ /tmp/integration/gorkamunda/reference/
RUN node --test /tmp/integration/gorkamunda/reference/extract.test.mjs \
    && node /tmp/integration/gorkamunda/reference/extract.mjs /tmp/vendor/mundamanager/supabase/seed.sql packages/web/src/gorkamunda/catalogue.json
COPY integration/epic/reference/validate.mjs /tmp/integration/epic/reference/validate.mjs
COPY integration/epic/web/*.json /tmp/integration/epic/web/
RUN node /tmp/integration/epic/reference/validate.mjs
COPY integration/epic/backup.patch /tmp/epic-backup.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/epic-backup.patch \
    && sed -i 's|"include": \["src",|"include": ["src", "src/epic/*.json",|' packages/web/tsconfig.json
COPY integration/epic/web/ packages/web/src/epic/

COPY integration/aos/backup-*.patch /tmp/aos/
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/aos/backup-util.patch \
    && patch --batch --forward --fuzz=0 -p1 -i /tmp/aos/backup-panel.patch
COPY integration/aos/web/ packages/web/src/aos/

COPY integration/mobile-back/use-swipe-back.ts packages/web/src/components/layout/
COPY integration/mobile-back/layout.patch /tmp/mobile-back.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/mobile-back.patch

COPY integration/battle/transports.patch integration/battle/transport-ui.patch /tmp/transport/
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/transport/transports.patch \
    && patch --batch --forward --fuzz=0 -p1 -i /tmp/transport/transport-ui.patch

COPY integration/stratagems/web/ packages/web/src/stratagems/
COPY integration/stratagems/views.patch /tmp/stratagems.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/stratagems.patch

COPY integration/stratagem-dedup/web/ packages/web/src/stratagem-dedup/
COPY integration/stratagem-dedup/roster.patch /tmp/stratagem-dedup.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/stratagem-dedup.patch

COPY integration/battle/rules-tab.patch /tmp/rules-tab.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/rules-tab.patch

COPY integration/collection-edit/card-navigation.patch /tmp/collection-card-navigation.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/collection-card-navigation.patch
COPY integration/depot-card-navigation.patch /tmp/depot-card-navigation.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-card-navigation.patch

# Generate the configuration index after all core roster types are patched.
RUN pnpm regen-data && node packages/web/src/configuration/catalogue.mjs

COPY integration/depot-lan/web/ packages/web/src/depot-lan/
COPY integration/depot-lan/settings.patch /tmp/depot-lan-settings.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-lan-settings.patch

COPY integration/battle/detachment-summaries.patch /tmp/detachment-summaries.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/detachment-summaries.patch \
    && sed -i 's|"include": \["src",|"include": ["src", "src/battle/detachment-summaries/*.json",|' packages/web/tsconfig.json

COPY integration/keyword-help/ packages/web/src/keyword-help/
RUN patch --batch --forward --fuzz=0 -p1 -i packages/web/src/keyword-help/render.patch

COPY integration/catalogue-filters/multi-category.patch /tmp/catalogue-filters.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/catalogue-filters.patch

COPY integration/filter-controls/disposition.patch /tmp/disposition.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/disposition.patch

COPY integration/inventory/multi-state.patch /tmp/multi-state.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/multi-state.patch

COPY integration/puppy-copy.patch /tmp/puppy-copy.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/puppy-copy.patch \
    && sed -i 's|"include": \["src",|"include": ["src", "src/configuration/neon/*.json", "src/configuration/messages/*.json",|' packages/web/tsconfig.json \
    && pnpm --filter @depot/web add --save-exact --ignore-scripts @google/model-viewer@4.4.0 three@0.183.2

COPY integration/battle/model-guide.patch /tmp/model-guide.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/model-guide.patch
COPY integration/battle/overview-hp.patch /tmp/overview-hp.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/overview-hp.patch

COPY integration/navigation/src/ packages/web/src/
COPY integration/navigation/routes.patch /tmp/navigation.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/navigation.patch

COPY integration/depot-authentik/session.patch /tmp/depot-authentik-session.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/depot-authentik-session.patch

FROM depot-source AS test
RUN pnpm --filter @depot/web exec playwright install --with-deps chromium
COPY integration/profile-sharing/api/*.sql packages/api/migrations/
COPY integration/profile-sharing/api/*.patch /tmp/profile-sharing-api/
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/profile-sharing-api/server.patch \
    && patch --batch --forward --fuzz=0 -p1 -i /tmp/profile-sharing-api/migration-contract.patch
COPY integration/configuration/schema.ts packages/api/src/configuration-schema.ts
COPY integration/configuration-api/configuration.ts packages/api/src/configuration.ts
COPY integration/configuration-api/*.sql packages/api/migrations/
COPY integration/configuration-api/server.patch /tmp/configuration-server.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/configuration-server.patch
COPY integration/necromunda/api/*.sql packages/api/migrations/
COPY integration/necromunda/web/gang-model.ts packages/api/src/gang-model.ts
COPY integration/necromunda/api/server.patch /tmp/necromunda-api.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/necromunda-api.patch
COPY integration/necromunda/api/migration-contract.patch /tmp/necromunda-contract.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/necromunda-contract.patch
COPY integration/epic/api/*.sql packages/api/migrations/
COPY integration/epic/api/epic-migration.test.ts packages/api/src/
COPY integration/epic/web/epic-model.ts packages/api/src/epic-model.ts
COPY integration/epic/api/server.patch /tmp/epic-api.patch
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/epic-api.patch
COPY integration/aos/api/*.sql packages/api/migrations/
COPY integration/aos/web/army-model.ts packages/api/src/aos-army-model.ts
COPY integration/aos/api/*.patch /tmp/aos-api/
RUN patch --batch --forward --fuzz=0 -p1 -i /tmp/aos-api/server.patch \
    && patch --batch --forward --fuzz=0 -p1 -i /tmp/aos-api/migration-contract.patch
COPY integration/inventory/check-catalogue.mjs ./check-catalogue.mjs
COPY integration/ork-symbol-guide/faction.test.tsx packages/web/src/routes/factions/[factionSlug]/index.test.tsx
COPY integration/ork-symbol-guide/settings.test.tsx packages/web/src/routes/settings/index.test.tsx
RUN pnpm --filter @depot/core build && pnpm --filter @depot/api build
COPY integration/roster-collection/*.spec.ts packages/web/e2e/
COPY integration/depot-context-popup/context-popup.spec.ts packages/web/e2e/
COPY integration/profile-sharing/e2e/*.spec.ts packages/web/e2e/
COPY integration/collection-edit/*.spec.ts packages/web/e2e/
COPY integration/necromunda/e2e/ packages/web/e2e/
COPY integration/epic/e2e/ packages/web/e2e/
COPY integration/aos/e2e/ packages/web/e2e/
COPY integration/mobile-back/mobile-back.spec.ts packages/web/e2e/
COPY integration/navigation/navigation.spec.ts packages/web/e2e/
# Use the same optional art checkout as the web build without embedding photos in the test image.
RUN --mount=type=bind,source=data/unit-art,target=/art \
    if [ -f /art/aos/catalogue.json ]; then ls -1 /art/aos/large > packages/web/e2e/aos-art-files.txt; fi
CMD ["pnpm", "test"]

FROM depot-source AS source
COPY data/unit-art/ packages/web/src/unit-art/
COPY integration/unit-art/ packages/web/src/unit-art/
COPY integration/neon-art/ packages/web/public/neon-art/
COPY integration/slaanesh-art/ packages/web/public/slaanesh-art/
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
