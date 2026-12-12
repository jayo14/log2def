# Log2Def — Engineering & Security Audit and Remediation Plan

Audit date: 2026-12-12 · Branch: `claude/funny-cannon-111pnn` · Baseline commit: `e5bcfa5`

## 0. Scope, method, and limits

**Covered:** the whole Django backend (`backend/core`, `backend/api`), deployment files (`Dockerfile`, `entrypoint.sh`, `docker-compose.yml`, `render.yaml`, CI), and the Next.js frontend (`next.config.ts`, `lib/api.ts`, auth store, service worker, editor/dashboard).

**How:** I read the security-critical code paths in full: settings, auth, payments, exports, downloads, storage, sanitizer and AI provider. I ran the backend test suite and static tools: `ruff` (F/B rules), `bandit`, `pip-audit` and `manage.py check --deploy`. I confirmed three findings by running code: the sanitizer bypasses (F-02), the ignored static storage setting (F-16) and the undefined names (F-15).

**Not done:**
- The 9.8k-line `frontend/app/dashboard/page.tsx` was grepped, not read line by line.
- `report_generator.py`, `document_processor.py`, `document_quality.py` and `report_clustering.py` (about 5k lines) were skimmed for crashes and error handling only, not for business logic.
- The frontend was not built or linted because `node_modules` is not installed.
- No live penetration test was done.
- `pip-audit` passed (no known CVEs) against the versions resolved today. That says nothing about reproducibility, because the requirements are unpinned (F-27).

**Test baseline:** 93 passed, 3 failed, 1 skipped. The failures are:
- `test_multi_tenant_isolation::test_cross_tenant_fact_citation_blocked`
- `test_storage_and_db::test_migrate_db_data_dry_run_dump`
- `test_flow_acceptance::test_acceptance_3_replay_260_blockers…`

The two I inspected (tenant isolation, flow acceptance) fail with `TransactionManagementError`. I think the cause is tests that do not wrap DB access in a proper transaction and then query after an integrity error. I have not confirmed that, and I did not look at the third failure. Until it is fixed, the cross-tenant isolation guard has no passing test.

Severity: **Critical** = exploitable now, data or money at risk. **High** = serious, exploitable with some effort or under common conditions. **Medium** = real defect or hardening gap. **Low** = hygiene.

---

## 1. Findings

### Critical

| ID | Finding | Where | Impact |
|---|---|---|---|
| F-01 | **Password reset returns the reset token to the caller.** `POST /auth/password-reset/` responds with `reset_token` and `reset_url` for any existing email, and no email is sent. | `api/views.py:174-204` | Anyone who knows or guesses a student's email can reset the password and take over the account (all their logbooks, reports, orders). It also reveals which emails are registered. |
| F-02 | **Stored XSS in the HTML sanitizer.** I verified two bypasses by running the code. (a) `&lt;img src=x onerror=alert(1)&gt;` comes out as a live `<img … onerror>` tag, because `HTMLParser` decodes entities and `handle_data` writes the result back unescaped. (b) `class='a" onmouseover="alert(1)'` becomes `class="a" onmouseover="alert(1)"`, because attribute values are not escaped. | `api/security.py:96-143` | Section content saved through `SectionUpdateView` (`views.py:1601-1608`) is later written with `innerHTML` and `dangerouslySetInnerHTML` (`dashboard/page.tsx:539, 3870, 4173`). The JWT is in `localStorage` (F-09), so the script runs and steals the session. The AI output path also uses `sanitize_html`. |
| F-03 | **All uploaded and exported files are served publicly with no authentication.** In production, `re_path(r'^media/…', serve, …)` serves all of `MEDIA_ROOT`. Next also proxies `/media/*`. Paths are `projects/<sequential id>/…`. | `core/urls.py:44-50`, `frontend/next.config.ts` | Anyone can read any student's logbook scans, guidelines and exported reports by iterating project IDs. **Paywall bypass:** exports under `projects/<id>/exports/` can be fetched without paying, because file names are predictable (`get_export_filename`). Personal data leak (names, matric numbers, handwriting). |
| F-04 | **`PaymentOrderListCreateView.post` is mass-assignable.** The serializer leaves `amount`, `amount_kobo`, `transaction_reference`, `payment_method`, `callback_url` and `squad_metadata` writable. | `api/serializers.py:498-514`, `views.py:2397-2421` | A user can create orders with arbitrary amounts and references. These pending rows can collide with real references (unique constraint) and pollute reconciliation. Money is not directly unlocked, since `status` and `digital_files_unlocked` are read-only. The endpoint should not exist, because orders are created server-side by `SquadInitializeView`. |
| F-05 | **Gemini API key leaks to clients and logs.** The key is sent as `?key=` in the URL (`ai_provider.py:95`). Failures are wrapped as `str(last_error)`, and `requests` exceptions embed the full URL. The message is then stored in `doc.error_message` (`views.py:483`) and returned in API responses and `EXPORT_JOBS`. | `api/ai_provider.py:95,119`, `views.py:483,1733` | Any student who triggers an AI failure can read the server's Gemini key. |

| F-38 | **Live-looking object-storage credentials were hard-coded** as argparse defaults in `migrate_storage_assets.py` (`NEON_S3_ACCESS_KEY` / `NEON_S3_SECRET_KEY` fallbacks), together with the source endpoint and a real bucket name default. Found late because the initial secret scan did not cover this key format. | `backend/api/management/commands/migrate_storage_assets.py`, `core/settings.py`, `api/storage.py` | Anyone with read access to the repository could use them. They remain in git history (commit `cfec650` onward), so **they must be rotated**; removing them from the code does not revoke them. |

### High

| ID | Finding | Where | Impact |
|---|---|---|---|
| F-06 | **CORS is wide open and ignores its env var.** `CORS_ALLOW_ALL_ORIGINS = True` is hard-coded together with `CORS_ALLOW_CREDENTIALS = True`. The `.env.example` and `render.yaml` settings have no effect. `SessionAuthentication` is also enabled. | `core/settings.py:262-263` | Any origin can make credentialed cross-origin requests. CSRF checks on session auth are the only remaining defence. |
| F-07 | **Payment amount check compares naira to kobo.** Squad's verify response and webhook report `transaction_amount` in kobo (the repo's own plan doc says `"200000"`). The code compares it to `order.amount` (`2000.00`). Callback, webhook and the verify view all do this. | `squad_views.py:205-221, 363-388, 497` | Real successful payments land in `review_required` and digital files never unlock. The unit tests mock the wrong units, so they pass. **Please confirm against a sandbox transaction.** If Squad returns naira, the mock and docs are wrong instead. |
| F-08 | **Payment state machine can regress and races.** (a) `SquadCallbackView` sets `status='failed'` or `review_required` on an order that is already `paid`. It is unauthenticated, so anyone holding a transaction ref can replay it. (b) The webhook idempotency check is `exists()` then `create()`, which is a race with no unique constraint. (c) Amount and currency mismatch branches set `success=True` on the event. (d) The webhook trusts the body status without calling Squad's verify. (e) The unauthenticated callback takes the transaction ref from the query string. | `squad_views.py:166-290, 308-455` | Paying customers lose access. Double processing is possible. Reconciliation data is wrong. |
| F-09 | **Auth tokens.** The access token lives for 7 days and the refresh token for 30 days. There is no rotation or blacklist. The frontend keeps the JWT in `localStorage`, and there is no refresh flow in `apiRequest`. The JWT signing key is `SECRET_KEY` captured at import. The later reassignment `if 'insecure' in SECRET_KEY: SECRET_KEY = token_urlsafe()` (`settings.py:317`) means `SECRET_KEY` and `SIGNING_KEY` can differ. If `DJANGO_SECRET_KEY` is unset in prod, a random key is generated per process, so every restart or extra worker invalidates all sessions and tokens. | `core/settings.py:12-17, 253-260, 317`, `frontend/lib/api.ts:52-60` | A stolen token is valid for a week with no revocation. The XSS in F-02 makes theft easy. Multi-worker deployments break randomly. |
| F-10 | **Host header trust.** `ALLOWED_HOSTS` unconditionally appends `.vercel.app`, `.onrender.com`, `testserver`, `0.0.0.0` and `localhost` in production (`settings.py:30-36`). `USE_X_FORWARDED_HOST = True` and `SECURE_PROXY_SSL_HEADER` are always on. | `core/settings.py:30-36, 287-290` | Anyone can host an app on `*.vercel.app` or `*.onrender.com` and pass host validation. Absolute URLs built from the host are attacker-controlled. The unconditional forwarded-header trust assumes a trusted proxy that sets those headers. |
| F-11 | **Path containment check is a string-prefix check.** `resolved.startswith(media_root)` accepts `/app/media_evil/…`. Used in 5 places. | `views.py:694, 2002, 2057, 2113`, `squad_views.py:612` | The sibling-prefix hole is a known pattern. Use `Path.is_relative_to` or `commonpath`. |
| F-12 | **Upload limits are far too large.** `MAX_FILE_SIZE_BYTES = 1 GiB` (`security.py:19`) and `DATA_UPLOAD_MAX_MEMORY_SIZE = 1 GiB` (`settings.py:226`). The 15 MB `MAX_UPLOAD_SIZE_BYTES` setting is enforced only on the guideline upload. Report images (`views.py:526-531`) get no content validation or size or pixel cap before `PIL.Image.open`. DOCX validation only lists names and does not bound decompressed size (zip bomb), and the file is later parsed by python-docx and LibreOffice. | `security.py`, `settings.py`, `views.py` | Memory and disk exhaustion with a few requests on a 1-worker container. |
| F-13 | **`ProjectLongPollView` and `ExportStatusView` hold gunicorn threads with `time.sleep`.** The entrypoint runs 1 worker × 2 threads (`entrypoint.sh`). Each poll holds a thread for up to 25 s and runs several queries every 0.5 s. | `views.py:1131-1204, 1740-1892` | Two concurrent pollers occupy every thread, so the whole API (login, payments, health) stalls. This is easy to trigger accidentally from two open tabs. |
| F-14 | **Background work runs on in-process daemon threads and an in-memory dict.** OCR/extraction (`views.py:474,504`) and exports (`1817`) run as daemon threads. `EXPORT_JOBS` is a module global that is never evicted and is not shared between workers. | `views.py:1673, 1691-1737` | Work is lost on deploy or restart, and documents stay stuck in `uploaded`/`processing`. Status is wrong with more than one worker. Memory grows without bound. Render restarts and free-tier sleep make this routine. |
| F-15 | **Stale/dead-code crashes on error paths (found with `ruff F821`).** Undefined names: `UserTier` (`views.py:278`, hit when a user has no profile), `logger`/`time` (`document_processor.py:694-695, 750, 760, 1109, 1126`), `io` (`document_exporter.py:127, 135, 174`), `CondenseResult` (`document_exporter.py:1147`). | listed | Each turns an expected recoverable error into a `NameError` 500, often inside the very handler meant to log the error. |
| F-16 | **Static file storage setting is silently ignored.** The installed Django resolves `STORAGES` with plain `StaticFilesStorage`. `STATICFILES_STORAGE` was removed in Django 5.1 and requirements say `Django>=5.0`. | `core/settings.py:191` | No WhiteNoise compression, no hashed filenames, no long-lived cache headers, and it would break again on any version change. |

### Medium

| ID | Finding | Where |
|---|---|---|
| F-17 | **Callback URL is client-controlled** and is sent to Squad as the post-payment redirect, then stored. This is an open-redirect/phishing vector. Allow only `FRONTEND_URL`-prefixed URLs. | `squad_views.py:101-105` |
| F-18 | **Internal error text returned to clients** in many handlers (`f"…{exc}"`): payment init, verify, download, image processing, export failures. Includes upstream Squad and DB messages. | `squad_views.py:143, 483, 632`, `views.py:483, 536, 1733` |
| F-19 | **Guideline upload skips content validation** and uploads to S3 under `guidelines/<client filename>`, so users overwrite each other's objects. Errors are swallowed with `except Exception: pass`. | `views.py:340-372` |
| F-20 | **No account lockout or per-account throttle.** Throttling is per scope, not per account, and the `auth` rate is 30/minute. Registration lets an attacker enumerate emails (`"already exists"`). Together with F-01 this is the weakest area of the app. | `settings.py:213-220`, `serializers.py:35` |
| F-21 | **Password reset token design.** It is a `TimestampSigner` token containing the last 16 chars of the password hash, valid 24 h. It is not tied to user email or ID in the signed purpose, and an exposed hash tail leaks hash material. Replace with Django's `PasswordResetTokenGenerator`. | `views.py:188-189`, `serializers.py:465-495` |
| F-22 | **Service worker caches authenticated API responses.** All `/api/` GETs (projects, reports, payment orders, signed download URLs) are put in Cache Storage and replayed offline. Nothing is cleared on logout. On a shared phone or lab PC the next user can read them. Navigation responses are cached the same way. | `frontend/public/sw.js:134-156` |
| F-23 | **Tier and payment gating is scattered and duplicated.** The "is paid or pro" logic is written separately in at least 5 places (`ExportStatusView`, `ExportDownloadView`, `run_export_background`, `SecureDigitalDownloadView`, serializer `is_paid`). Quality-gate fallbacks differ between them: for paying users it silently falls back to `enforce_quality=False`, and for others it blocks. Any one that drifts becomes a bypass. | `views.py`, `squad_views.py` |
| F-24 | **`SecureDigitalDownloadView`** wraps the whole body in `except Exception` and returns a 500 with the message. It increments `download_count` non-atomically. It writes S3 bytes into `MEDIA_ROOT` on each stale-cache request. | `squad_views.py:520-636` |
| F-25 | **Deleting a project or document does not reliably remove stored files.** Custom `delete()` overrides exist (`models.py:147, 218, 471`), but cascades and queryset deletes bypass them, and nothing deletes the S3 copies. Privacy risk, since the UI promises permanent deletion. | `models.py`, `views.py` |
| F-26 | **Unbounded analytics endpoint.** `AnalyticsEventView` stores arbitrary client JSON in `metadata` and arbitrary `step_name` per request, with the default 300/min user throttle. | `views.py:2424-2467` |
| F-27 | **Dependency and build reproducibility.** `requirements.txt` uses `>=` for everything and has no lock file. `openai` is declared but never imported. There is no dev/test requirements file (pytest, pytest-django). Dockerfile runs as root and keeps `gcc` in the image. | `backend/requirements.txt`, `Dockerfile` |
| F-28 | **Container startup masks failures.** `entrypoint.sh` runs `migrate` in a retry loop but starts gunicorn even if every attempt failed. `collectstatic` stderr is discarded. Migrations run on every instance start. | `backend/entrypoint.sh` |
| F-29 | **`docker-compose.yml`** sets `DEBUG=True`, `ALLOWED_HOSTS=*`, `CORS_ALLOW_ALL_ORIGINS=True`, exposes Postgres on host `5432` with the default `postgres/postgres` credentials, and uses the obsolete `version:` key. The default secret contains `insecure`. | `docker-compose.yml` |
| F-30 | **Settings correctness.** DB selection depends on `sys.argv` words (`'test'`, `'shell'`, …), so `manage.py shell` uses a different DB URL than the app. A hard-coded S3 bucket name and region are used as defaults, and a Neon S3 endpoint is the default in a management command. Both leak infrastructure identifiers. `SECURE_BROWSER_XSS_FILTER` is a no-op in modern Django. No HSTS, and `SECURE_SSL_REDIRECT` defaults to off. | `settings.py`, `storage.py:62`, `migrate_storage_assets.py:22` |
| F-31 | **`keep-alive.yml`** pings production every 10 minutes from a public workflow to defeat free-tier sleep. This burns Actions minutes and hides the real fix (a paid plan or a cron-based wake). | `.github/workflows/keep-alive.yml` |

### Low / hygiene

| ID | Finding |
|---|---|
| F-32 | **God files.** `frontend/app/dashboard/page.tsx` is 9,805 lines with 116 hook calls and 77 `any`s. `report_generator.py` is 2,172 lines, `views.py` 2,545, `document_processor.py` 1,198, `document_exporter.py` 1,157. Hard to test, review or change safely. |
| F-33 | **Dead and duplicated code.** `backend/api/tests.py` (2,372 lines) is shadowed by the `backend/api/tests/` package and never runs. 111 unused imports, 59 empty f-strings, 3 duplicate set members in `answer_validator.py`, a loop-variable closure bug in `document_model.py:113`, and 26 `except: pass` blocks that swallow errors. |
| F-34 | **Every route is registered twice** (with and without trailing slash), so OpenAPI has ~20 operationId collisions. `APPEND_SLASH = False` is the root cause. |
| F-35 | **Weak hash use and style.** MD5 for ETag and poll hash (`views.py:995, 1167`) is not a security risk but triggers scanners; use `usedforsecurity=False` or SHA-256. Prices are hard-coded (`2000.00`, `4000.00`) in the view. |
| F-36 | **`plans/` directory documents a different project** (`super_admin`, `accounts`, Role/Parent/School). It is stale and misleading in this repo. `neon.ts` and root `package.json` (`@neon/*`) are unused by the build. |
| F-37 | **Frontend.** `console.*` in production code (7 places). Retry-on-502/503/504 for `PATCH`/`PUT` is treated as safe. Eight `target="_blank"` links need `rel="noopener noreferrer"` verified. |

---

## 2. Remediation plan

Each step lists the change, the files it touches, and how to verify it. Steps within a phase are independent unless noted. Please do not ship Phase 0 steps one at a time to production. Release them together, because F-03 and F-09 change URL and token behaviour for the frontend.

### Phase 0 — Stop the bleeding (≈ 2-3 days, one PR per item)

1. **F-01 / F-21 — Fix password reset.**
   - Never return the token. Send an email (add an SMTP/transactional provider via env) containing a link built from `FRONTEND_URL`, not from the request host.
   - Always return the same neutral 200 response.
   - Use `django.contrib.auth.tokens.default_token_generator` with `urlsafe_base64_encode(pk)`.
   - Throttle per email and per IP.
   - Update `login/page.tsx` to read the `uid` and `token` from the link.
   - Test: response body has no token, and the same body for known and unknown emails. A token is single-use, and a password change invalidates old tokens.
2. **F-02 — Replace the sanitizer.** Add `nh3` (or `bleach`) and delete `HTMLSanitizer`. Allow the same tags, attributes `class`, `colspan`, `rowspan`, and style only through an allowlist of properties. Sanitize on write **and** on read of old rows with a one-off data migration or management command. On the frontend, run `DOMPurify` before `innerHTML` and `dangerouslySetInnerHTML`. Add the XSS payloads from this audit as regression tests, plus a Content-Security-Policy (see step 8).
3. **F-03 — Stop public media.** Remove the production `serve` route and the `/media/*` rewrite. Serve user files only through authenticated views (`DocumentDownloadView` and the export views already exist) or short-lived presigned S3 URLs. Keep only the organogram image public if the cover needs it, and then key it by an unguessable ID. Move exports to non-guessable object keys (include a random per-export token). Test: `GET /media/projects/1/exports/x.pdf` returns 404 without and with auth.
4. **F-05 — Protect the Gemini key.** Send it in the `x-goog-api-key` header, not the URL. Catch exceptions and raise `AIProviderUnavailableError("AI provider request failed")` with only status code and model name. Rotate the Gemini key now, because it may already be in client-visible error messages and logs. Stop persisting `str(exception)` into `error_message`; store a short enum-like reason.
5. **F-04 — Remove or lock down `PaymentOrderListCreateView.post`.** Make the serializer read-only, or delete the POST handler. Orders are created only by `SquadInitializeView`.
6. **F-06 — CORS.** Read `CORS_ALLOWED_ORIGINS` from env and default to the frontend URL. Set `CORS_ALLOW_CREDENTIALS = False` unless cookies are actually used (they are not; auth is a Bearer header). Remove `SessionAuthentication` from the DRF defaults unless the admin or browsable API needs it.
7. **F-10 — Hosts.** Remove the unconditional appends (including `testserver`). Require `DJANGO_ALLOWED_HOSTS` when `DEBUG=False`, and fail fast if it is missing. Set `USE_X_FORWARDED_HOST` and `SECURE_PROXY_SSL_HEADER` from env (default off) and enable them only behind the known proxy.
8. **Security headers.** Add `SECURE_HSTS_SECONDS`, `SECURE_SSL_REDIRECT` default on in prod, `SESSION_COOKIE_SECURE`, and a CSP. For the frontend, add CSP and security headers in `next.config.ts` `headers()`.

### Phase 1 — Money and sessions (≈ 1 week)

9. **F-07 / F-08 — Rebuild the payment state machine.**
   - Confirm Squad's units in sandbox and fix all three comparison sites with one helper, `squad_amount_to_kobo(value)`, compared to `order.amount_kobo` as integers.
   - Order status transitions go through one function `apply_squad_result(order, verified_payload)` using `select_for_update`. Forward-only: `pending → paid | failed | review_required`. `paid` is terminal (a later failure event never downgrades).
   - Webhook: add a `unique` constraint on `SquadWebhookEvent.event_id`, create inside the transaction, catch `IntegrityError` as a duplicate. Always re-verify with Squad's verify API before marking paid. Return 200 for events that were recorded, even when they were rejected, and keep `success` truthful.
   - Callback view: only redirect, with the order looked up by reference. Do the state change through the same function.
   - Replace hard-coded prices with settings.
   - Tests: real kobo fixtures, replayed callbacks, concurrent webhook delivery, failure after paid.
10. **F-17 — Callback URL allowlist.** Ignore the client value or accept it only when it starts with `settings.FRONTEND_URL`.
11. **F-23 — One entitlement helper.** Add `project.can_download_digital(user)` (a model method or `entitlements.py`) and use it in every export and download path. Decide one quality-gate policy and apply it everywhere.
12. **F-09 — Token policy.**
    - Reduce the access token to 15-60 minutes and the refresh token to ≤ 14 days. Turn on `ROTATE_REFRESH_TOKENS` and `BLACKLIST_AFTER_ROTATION` (add `rest_framework_simplejwt.token_blacklist`).
    - Make `SECRET_KEY` mandatory when `DEBUG=False`, and fail fast instead of generating a random one. Delete the reassignment at `settings.py:317`.
    - Frontend: add a refresh-on-401 flow in `apiRequest`. If you want to drop `localStorage`, move the refresh token to an `HttpOnly; Secure; SameSite=Lax` cookie via a small same-origin route.
13. **F-22 — Service worker.** Never cache `/api/` responses (or cache only an explicit allowlist of public GETs such as `/api/templates/`). On logout, `caches.delete(...)` all runtime caches and unregister the sync registration. Do not cache navigations that contain user data.
14. **F-20 — Auth abuse controls.** Add per-account and per-IP login throttles (for example with `django-axes` or a custom throttle keyed on the username), make registration return a generic message for duplicate emails (or accept enumeration deliberately and document it), and verify email ownership.

### Phase 2 — Reliability and resource safety (≈ 1-2 weeks)

15. **F-12 — Limits.** `MAX_FILE_SIZE_BYTES` = 15-25 MB, `DATA_UPLOAD_MAX_MEMORY_SIZE` = 10 MB. Enforce `MAX_UPLOAD_SIZE_BYTES` on every upload view, add `validate_file_content` to report images and guideline upload, set `Image.MAX_IMAGE_PIXELS`, and cap the DOCX uncompressed total size and entry count. Put the same limits in the reverse proxy.
16. **F-13 / F-14 — Job queue.** Replace daemon threads and `EXPORT_JOBS` with a durable queue (for example Celery or RQ with Redis, or a DB-backed queue such as `django-tasks`/`procrastinate`). Persist job state in a model (`ExportJob`: project, format, status, progress, error, path). Make the status endpoints non-blocking (return immediately; the client polls every 2-3 s) or move to SSE. Add startup recovery that re-queues documents stuck in `processing`. This also removes the thread-exhaustion issue.
17. **F-11 — Safe path checks.** Add `safe_media_path(path)` using `Path(path).resolve().is_relative_to(Path(MEDIA_ROOT).resolve())` and use it in all 5 places.
18. **F-15 — Fix undefined names.** Add the missing imports in `views.py`, `document_processor.py` and `document_exporter.py`. Add `ruff check --select F` to CI so this class of bug cannot return.
19. **F-16 — Static storage.** Use the Django 5.1+ `STORAGES` dict, with `whitenoise.storage.CompressedManifestStaticFilesStorage` for `staticfiles`. Pin Django to a supported range (see step 23).
20. **F-18 / F-24 — Error handling.** Return generic messages plus a correlation ID; log the exception with the ID. Remove blanket `except Exception` in download views. Use `F('download_count') + 1` for the counter.
21. **F-25 — Deletion.** Add `post_delete` signals (or a service function) that remove local and S3 objects for documents, images and exports, and make project deletion call it. Add a test that asserts the S3 delete call.
22. **F-19 / F-26** — Namespace S3 keys by `projects/<id>/guidelines/<uuid><ext>`, validate content, log failures. Bound analytics metadata size and use a dedicated throttle scope.

### Phase 3 — Build, deploy, and hygiene (≈ 1 week, parallelisable)

23. **F-27 / F-29 / F-28 — Build.** Add `requirements.in` + a hashed lock (`pip-compile`) and `requirements-dev.txt`. Remove `openai`. Run the container as a non-root user, drop `gcc` after install (multi-stage build). Make the entrypoint fail the container when migrations fail, preserve collectstatic errors, and run migrations as a separate release step. Fix `docker-compose.yml` (remove `version:`, bind Postgres to `127.0.0.1`, require a password, drop `CORS_ALLOW_ALL_ORIGINS`, and don't enable `DEBUG` by default).
24. **F-30 — Settings cleanup.** Remove `sys.argv` DB switching (use an explicit `DATABASE_URL`/`TEST` env), remove hard-coded bucket and endpoint defaults, remove the dead `SECURE_BROWSER_XSS_FILTER`, and add startup validation that fails fast on missing prod settings.
25. **CI (new).** Add a workflow that runs backend tests, `ruff`, `bandit -ll`, `pip-audit`, `manage.py check --deploy`, and frontend `npm ci && npm run lint && npm test && npm run build`. Today only the keep-alive workflow exists. Make **F-31** go away by moving to an always-on instance or an external uptime monitor.
26. **F-33 / F-34 / F-36 — Delete dead code.** Remove `api/tests.py` (after checking that nothing in it is missing from `api/tests/`), `plans/` (belongs to another project), and the unused `neon.ts` / root `@neon/*` dependencies if not needed. Remove the duplicate slashless routes by using `re_path(r'^…/?$')` or a `DefaultRouter(trailing_slash=...)` wrapper, then re-run `spectacular --validate`.
27. **Fix the 3 failing tests** (transaction handling and test setup) so the tenant-isolation check actually runs and passes.

### Phase 4 — Structural refactors (ongoing, after the above)

28. **F-32 — Split the big files.** Backend: `views.py` into `views/{auth,projects,documents,reports,exports,defence,payments}.py`, and `report_generator.py` into prompt building, section writers and orchestration. Frontend: break `dashboard/page.tsx` into route segments and feature components, use the existing Zustand stores for state, and type API responses (remove `any`). Each split is behaviour-preserving, covered first by tests.
29. **F-35 / F-37 — Cleanup.** `hashlib.sha256` or `usedforsecurity=False`, remove `console.*`, add `rel="noopener noreferrer"`, and do not retry non-idempotent writes.

---

## 3. Suggested order and effort

| Phase | Items | Goal | Rough effort |
|---|---|---|---|
| 0 | 1-8 | Close account takeover, XSS, data exposure, key leak | 2-3 days |
| 1 | 9-14 | Correct payments and sessions, stop offline data leakage | ~1 week |
| 2 | 15-22 | No resource-exhaustion or lost-job paths; fix runtime crashes | 1-2 weeks |
| 3 | 23-27 | Reproducible, safe builds; CI; clean repo | ~1 week |
| 4 | 28-29 | Maintainability | ongoing |

**Definition of done for each item:** a regression test that fails before the fix, `ruff`/`bandit`/`pip-audit` clean for the touched area, and the item's ID in the commit message.

## 4. Decisions and progress

Decisions (2026-12-12): email via **Resend** (HTTPS API); Squad amounts are **integer kobo** (confirmed from Squad's docs; not yet exercised against a live sandbox call); job queue is an **external Redis worker** hosted outside Render's free tier; private files are served by **presigned S3 URLs**.

Done on this branch: F-01, F-02, F-03 (exports and guidelines no longer public; uuid-named images remain fetchable), F-04, F-05, F-06, F-07, F-08, F-09, F-10, F-11, F-12, F-13, F-14 (RQ worker, see `docs/WORKER.md`), F-15, F-16, F-17, F-18, F-22, F-24 (counter and error text), F-26, F-28, F-30 (hard-coded bucket/credential defaults), F-35 (MD5 flags), F-38, presigned URLs for exports and images, HTTPS redirect/HSTS defaults, frontend security headers, non-root container, CI workflow (`.github/workflows/ci.yml`), and the three previously failing tests.

Still open: F-19 (guideline S3 key now namespaced and validated; swallowed upload errors remain elsewhere), F-20 (per-account login lockout, registration enumeration), F-21 (done via Django's token generator), F-23 (single entitlement helper), F-25 (file cleanup on delete), F-27 (pinned requirements/lock file), F-29 (compose `version:` key), F-31 (keep-alive workflow), F-32 (splitting the god files), F-33 to F-34 (dead `api/tests.py`, duplicate slash routes), F-36 (`plans/` belongs to another project), F-37, and a Content-Security-Policy.

**Rotate immediately:** the Neon storage access key and secret that were committed in `migrate_storage_assets.py` (F-38). Also rotate the Gemini, S3, Squad and Telegram credentials once these changes are deployed.

## Phase 5: document quality, UX and SEO

Findings and status:

| ID | Finding | Status |
|----|---------|--------|
| D-01 | TOC was hard coded: fixed entries and invented page numbers, unrelated to the real document | Fixed: built from real sections, page numbers measured from the rendered PDF |
| D-02 | Footer page number never rendered (`w:fldSimple` nested in a run is invalid OOXML) | Fixed |
| D-03 | Heading styles unused in v1 and blue by default (TOC and navigation pane could not work) | Fixed: Heading 1-3, black Times New Roman, keep-with-next |
| D-04 | Tables had faint borders, no repeating header row, rows could split across pages | Fixed |
| D-05 | Front-matter sections had no visible heading in v1 | Fixed |
| P-01 | Render-blocking Google Fonts links plus CSS `@import`, two unused Geist fonts | Fixed: self-hosted via next/font |
| S-01 | OG image was a 512px square; JSON-LD claimed a free offer; duplicate robots sources | Fixed |
| A-01 | No skip link, reduced motion only on some pages | Fixed |

Still open: the 9.8k-line client `dashboard/page.tsx` should be split and lazy loaded; `public/logo.png` and `logo-full.png` (1.1 MB each) look unused; content pages (guides) for SEO; Next.js 16.4.2 reports a security advisory, so an upgrade is worth scheduling.
