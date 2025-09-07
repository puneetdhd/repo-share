# Build stage
FROM golang:1.24-alpine AS builder

# Install build dependencies
RUN apk add --no-cache git ca-certificates tzdata

# Set working directory
WORKDIR /app

# Copy go mod and sum files
COPY go.mod go.sum ./

# Download dependencies
RUN go mod download

# Copy source code
COPY . .

# Build the application with optimizations
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build \
    -ldflags='-w -s -extldflags "-static"' \
    -a -installsuffix cgo \
    -o main .

# Final stage
FROM scratch

# Copy ca-certificates for HTTPS requests
COPY --from=builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=builder /etc/passwd /etc/passwd
COPY --from=builder /usr/share/zoneinfo /usr/share/zoneinfo

# Copy binary from builder stage
COPY --from=builder /app/main /main

# Create non-root user (already copied from builder)
USER 65534:65534

# Expose port
EXPOSE 8000

# Health check (using built-in Go binary capabilities if your app supports it)
# Note: wget is not available in scratch image, so you might need to implement 
# health check endpoint in your Go app and use a different approach

# Environment variables
ENV GIN_MODE=release
ENV PORT=8000

# Run the application
ENTRYPOINT ["/main"]