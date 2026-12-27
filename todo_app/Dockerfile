FROM node:22-alpine
WORKDIR /app
COPY index.mjs photo.mjs index.html ./
ENV PORT=3000
USER node
CMD ["node", "index.mjs"]
