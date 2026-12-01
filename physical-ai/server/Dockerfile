FROM node:22-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json server.mjs password.mjs portable-support.mjs ./
USER node
ENV HOST=0.0.0.0 PORT=8787
EXPOSE 8787
CMD ["node", "server.mjs"]
