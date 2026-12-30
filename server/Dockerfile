FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY index.js rooms.js ./
USER node
ENV HOST=0.0.0.0 TRUST_PROXY=1
CMD ["node", "index.js"]
