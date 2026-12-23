FROM node:24-bookworm-slim

WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY --chown=node:node data/symbols/assignments.json /data/assignments.json
COPY integration/symbol-store/server.mjs ./server.mjs
COPY integration/unit-art/ork-roles.ts integration/weapon-icons/ork-glyphs.ts ./
COPY integration/weapon-icons/drukhari-symbols.json ./

USER node
EXPOSE 8787
HEALTHCHECK --interval=5s --timeout=3s --retries=12 \
  CMD node -e "fetch('http://127.0.0.1:8787/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.mjs"]
