# Background worker (RQ + Redis)

OCR/extraction and PDF/DOCX exports run on an RQ worker when `REDIS_URL` is set. Without it the web process falls back to in-process threads (fine for local development, not for production: jobs are lost on restart).

## Topology

- **Web** (Render): enqueues jobs and serves status. Needs `REDIS_URL`.
- **Redis**: any managed Redis reachable from both web and worker (use a `rediss://` URL with a password).
- **Worker** (any Linux host that can reach Redis, the database and S3): `python manage.py run_worker`.

The worker has no access to the web server's disk, so **S3 must be configured** on both sides (uploads and exports are exchanged through the bucket). If a document could not be copied to S3, the web process processes it locally instead of queueing it.

## Worker environment

Same image as the backend (it contains LibreOffice and Tesseract). Required variables:
`DJANGO_SECRET_KEY`, `DJANGO_DEBUG=False`, `DJANGO_ALLOWED_HOSTS`, `DATABASE_URL`, `REDIS_URL`, `AWS_*`/`S3_BUCKET`, `GEMINI_API_KEY`.

```
docker run --env-file worker.env --entrypoint python <backend-image> manage.py run_worker
```

(The image's default entrypoint starts gunicorn; override it as above and disable the HTTP `HEALTHCHECK`.)

## Operating notes

- On start the worker re-queues documents stuck in `uploaded`/`processing` for more than 15 minutes and fails export jobs that were interrupted. Use `--no-recover` to skip.
- Failed jobs stay in Redis for 24h (`failure_ttl`) for inspection with `rq info` / `rq-dashboard`.
- Job timeout defaults to 900s (`RQ_JOB_TIMEOUT`); queue name `log2def` (`RQ_QUEUE_NAME`).
- Run several workers for concurrency; each handles one job at a time.
- Render's free Postgres only allows external connections via its external URL and expires after 30 days; plan a paid or external database before relying on a remote worker.
