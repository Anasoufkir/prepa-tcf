# Prépa TCF – image autonome
FROM node:22-alpine
WORKDIR /app
COPY docker/package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY docker/server.js ./
COPY index.html app.js pdf.js data-*.js thumb.png ./public/
COPY vendor/ ./public/vendor/
COPY docker/local-shim.js ./public/
# Charge l'adaptateur local avant le script de l'application
RUN sed -i 's#<script src="pdf.js"></script>#<script src="local-shim.js"></script>\n<script src="pdf.js"></script>#' public/index.html
ENV PORT=8080 NODE_ENV=production
EXPOSE 8080
USER node
CMD ["node", "server.js"]
