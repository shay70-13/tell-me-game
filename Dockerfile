FROM node:20-alpine

WORKDIR /app

# Install dependencies without running postinstall before source files are copied
COPY package*.json ./
RUN npm ci --ignore-scripts

# Copy application files owned by UID 1000 (node), required by Hugging Face Spaces
COPY --chown=node:node . .

# Build minified static assets into dist/
RUN npm run build && chown -R node:node /app/dist

USER node

ENV NODE_ENV=production
ENV PORT=7860
EXPOSE 7860

CMD ["npm", "start"]
