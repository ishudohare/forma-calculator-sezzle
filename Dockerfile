# Compilers and dependencies stay in build stages, outside the runtime image.
FROM node:24.23.0-alpine3.24 AS frontend
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY .prettierrc.json /src/.prettierrc.json
COPY frontend/ ./
RUN npm run format:check && npm run lint && npm run coverage && npm run build

FROM golang:1.27.4-alpine AS backend
WORKDIR /src
RUN go install gotest.tools/gotestsum@v1.13.0
COPY backend/ ./
RUN mkdir -p /out \
 && test -z "$(gofmt -l .)" \
 && go vet ./... \
 && CGO_ENABLED=0 gotestsum --junitfile=/out/backend-tests.xml -- -count=1 -coverprofile=/out/backend-coverage.out ./... \
 && go tool cover -html=/out/backend-coverage.out -o /out/backend-coverage.html \
 && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/forma ./cmd/server

# Allure reads standard JUnit XML from both runners; no custom report UI.
FROM frontend AS report-build
COPY --from=backend /out/backend-tests.xml /backend-results/backend.xml
RUN npx allure generate \
 && mkdir -p /out/reports/frontend /out/reports/backend \
 && cp -r coverage/. /out/reports/frontend/
COPY --from=backend /out/backend-coverage.out /out/reports/backend/backend-coverage.out
COPY --from=backend /out/backend-coverage.html /out/reports/backend/backend-coverage.html

# Optional export target for the same reports served by the running app.
FROM scratch AS reports
COPY --from=report-build /out/reports /

# Alpine supplies the small HTTP probe used by the startup health check.
FROM alpine:3.24.3 AS runtime
RUN addgroup -S forma && adduser -S -G forma forma
WORKDIR /app
COPY --from=backend /out/forma /app/forma
COPY --from=frontend /src/frontend/dist /app/public
COPY --from=report-build /out/reports /app/public/reports
ENV ADDR=:8080 STATIC_DIR=/app/public
USER forma
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=10 CMD ["wget", "--spider", "-q", "http://127.0.0.1:8080/api/health"]
ENTRYPOINT ["/app/forma"]
