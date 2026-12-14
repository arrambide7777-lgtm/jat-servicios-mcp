FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY bin ./bin
RUN chmod +x ./bin/jat-mcp.js
ENTRYPOINT ["node", "/app/bin/jat-mcp.js"]
