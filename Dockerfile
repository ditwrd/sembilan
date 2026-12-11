# syntax=docker/dockerfile:1

# oven/bun:1.4.0, pinned by digest.
FROM oven/bun:1.4.0@sha256:18639686662e5cd8a963ffb967dd130034a2a2d076a52e65dfd4fe18f75cc038 AS web
WORKDIR /app/web
COPY web/package.json web/bun.lock ./
RUN bun install --frozen-lockfile
COPY web/ ./
RUN bun --bun run build

# golang:1.26.12-bookworm, pinned by digest.
FROM golang:1.26.12-bookworm@sha256:e3f6547f673c938b5f12db74f18a76c619f4c424cdd2939a56fd8b49d18e169c AS build
ARG VERSION=dev
ARG COMMIT=unknown
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=web /app/web/dist ./internal/web/dist/
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath \
    -ldflags "-s -w -X main.version=${VERSION} -X main.commit=${COMMIT}" \
    -o /out/sembilan ./cmd/sembilan

# gcr.io/distroless/static-debian12:nonroot, pinned by digest.
FROM gcr.io/distroless/static-debian12:nonroot@sha256:52dcfbabb7457ea47c82f6e13af8c8a4a1d9f7b0145142b3ecab20f2b888411d

COPY --from=build /out/sembilan /sembilan
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/sembilan"]
