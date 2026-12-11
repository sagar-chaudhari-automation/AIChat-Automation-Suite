FROM mcr.microsoft.com/playwright:v1.52.0-noble
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json playwright.config.ts ./
COPY pages ./pages
COPY fixtures ./fixtures
COPY tests ./tests
COPY frontend ./frontend
CMD ["npm", "test"]
