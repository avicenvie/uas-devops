FROM postgres:16-alpine

ENV TZ=Asia/Jakarta
ENV POSTGRES_USER=carbonquest
ENV POSTGRES_DB=carbonquest_db

EXPOSE 5432

HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" || exit 1
