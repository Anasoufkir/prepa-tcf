# Prépa TCF – image autonome (comptes, offres, autocorrection sans IA, IA optionnelle)
FROM node:22-alpine
WORKDIR /app
COPY docker/package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY docker/server.js docker/plans.json ./
COPY index.html app.js pdf.js autoeval.js data-*.js thumb.png ./public/
COPY vendor/ ./public/vendor/
COPY --chmod=755 docker/entrypoint.sh /entrypoint.sh
COPY docker/local-shim.js docker/access.js docker/login.html docker/compte.html ./public/
# Charge l'adaptateur local et la gestion des comptes avant les scripts de l'application
RUN sed -i 's#<script src="pdf.js"></script>#<script src="local-shim.js"></script>\n<script src="access.js"></script>\n<script src="pdf.js"></script>#' public/index.html \
 && grep -q access.js public/index.html
ENV PORT=8080 NODE_ENV=production DATA_DIR=/data
VOLUME /data
EXPOSE 8080
# Le script d'entrée crée /data avec les bons droits puis lance le serveur en utilisateur « node ».
ENTRYPOINT ["/entrypoint.sh"]
CMD ["node", "server.js"]
