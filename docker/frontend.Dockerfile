FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY frontend ./frontend
CMD ["npm", "run", "dev:frontend"]
