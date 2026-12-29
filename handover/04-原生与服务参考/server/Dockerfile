FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && mkdir -p /app/data && chown -R node:node /app
COPY --chown=node:node src ./src
USER node
ENV HOST=0.0.0.0 PORT=8787 DATA_FILE=/app/data/tuned.json
EXPOSE 8787
CMD ["node", "src/index.mjs"]
