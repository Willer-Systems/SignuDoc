FROM node:24-bookworm

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ARG APP_LOCALE=pt-BR
ENV NEXT_PUBLIC_APP_LOCALE=${APP_LOCALE}

RUN npm run build

ENV NODE_ENV=production

EXPOSE 3000

CMD ["npm", "run", "start"]
