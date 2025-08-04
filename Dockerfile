FROM node:24-alpine
EXPOSE 8080

COPY . .

RUN FILES=`ls ./ | grep -v dist`

ENV API_BASE_URL=http://localhost:8004

RUN npm install --global http-server && npm ci && npm run build && \
    rm -rf $FILES

WORKDIR "./dist"

CMD ["http-server", "./", "-p", "8080"]

