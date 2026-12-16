# ---- build ---------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# The app talks to the API at /api on its own origin; nginx proxies it.
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
# 'true' shows a test-copy strip on every screen, with a link to the test inbox if one is given (deploy/house). Off by default.
ARG VITE_TEST_NOTICE=
ARG VITE_TEST_MAIL_URL=
ENV VITE_TEST_NOTICE=$VITE_TEST_NOTICE VITE_TEST_MAIL_URL=$VITE_TEST_MAIL_URL
RUN npm run build

# ---- runtime -------------------------------------------------------------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:80/healthz || exit 1
CMD ["nginx", "-g", "daemon off;"]
