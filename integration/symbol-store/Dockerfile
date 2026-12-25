FROM node:24-bookworm-slim

WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY --chown=node:node data/symbols/assignments.json /data/assignments.json
RUN mkdir /configuration /state && chown node:node /configuration /state
COPY --chown=node:node data/configuration/ /configuration/
COPY --chown=node:node data/configuration/ /app/seeds/configuration/
RUN mkdir /app/symbol-store
COPY integration/symbol-store/server.mjs ./symbol-store/server.mjs
COPY integration/configuration/ ./configuration/
RUN mkdir /app/unit-art /app/weapon-icons
COPY integration/unit-art/ork-roles.ts ./unit-art/ork-roles.ts
COPY integration/weapon-icons/drukhari-symbols.json ./weapon-icons/drukhari-symbols.json
COPY integration/weapon-icons/ork-glyphs.ts ./weapon-icons/ork-glyphs.ts

USER node
EXPOSE 8787
HEALTHCHECK --interval=5s --timeout=3s --retries=12 \
  CMD node -e "fetch('http://127.0.0.1:8787/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "symbol-store/server.mjs"]
