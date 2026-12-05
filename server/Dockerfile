FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund
COPY src ./src
# usuário sem conta na VPS (uid 1000 lá é o www do aaPanel)
USER 10001:10001
CMD ["node", "src/index.js"]
