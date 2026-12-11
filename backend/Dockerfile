FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY backend ./backend
CMD ["npm", "run", "dev:backend"]
