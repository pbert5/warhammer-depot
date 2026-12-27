FROM node:24-bookworm-slim
WORKDIR /app
COPY integration/depot-lan/server.mjs .
RUN install -d -m 0750 -o 101 -g 101 /run/depot-lan /state
USER 101:101
ENTRYPOINT ["node", "/app/server.mjs"]
