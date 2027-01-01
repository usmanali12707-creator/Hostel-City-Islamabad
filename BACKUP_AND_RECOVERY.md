# Backup and Recovery Plan — Hostel City Islamabad

## Scope
- **Database**: Cloud Firestore (`hip-carport-9skhn` / `ai-studio-4ffa3e0b-f10d-4a0a-87ae-42f34ec6b755`) containing users, hostels, restaurants, services, rides, events, reviews, conversations, advertisements, and platform settings.
- **Configuration**: Environment variables managed in hosting Secrets panel (never committed to Git).
- **Source Code**: Version-controlled in Git (not a substitute for database backups).

## Implemented In-App Backup Mechanism
- **Admin Portal -> Backups**: Triggers `POST /api/admin/backup/export` (protected by verified admin session).
- Generates downloadable **JSON** (full structured archive) or **CSV** (summary ledger) files with UTC timestamp, schema version, record counts, and **SHA-256 integrity checksum**.
- Records `lastBackupAt` in `platform_settings/global`.

## Production Automated Backup Strategy (Required on Upgraded GCP / Firebase Project)
1. **Firestore Point-in-Time Recovery (PITR)**: Enable 7-day PITR in Firebase/Google Cloud Console for granular recovery.
2. **Scheduled Cloud Exports**: Configure daily `gcloud firestore export` via Cloud Scheduler + Cloud Functions to a versioned, encrypted, access-restricted Google Cloud Storage (GCS) bucket (`uniform bucket-level access`, no public read).
3. **Retention Policy**:
   - Daily backups retained for 30 days.
   - Weekly snapshots retained for 12 weeks.
   - Monthly archives retained for 12 months.
4. **Failure Alerts**: Enable Cloud Monitoring alerting on export job failures routed to administrator email.

## Realistic Recovery Objectives
- **RPO (Recovery Point Objective)**: 24 hours with daily scheduled exports (or minutes with Firestore PITR enabled).
- **RTO (Recovery Time Objective)**: 1–2 hours to restore into a staging database, verify integrity, and switch traffic.

## Restoration Verification Runbook
1. Create an isolated staging Firestore database (never overwrite production directly).
2. Import the latest verified export (`gcloud firestore import gs://<bucket>/<prefix>`) or restore a verified JSON archive after checking its SHA-256 hash.
3. Verify document counts per collection, sample published events (`approvalStatus == 'approved' && isPublished == true`), and confirm `firestore.rules` match production.
4. Note: Full cloud restoration into a separate project could not be executed in this Starter Tier environment and must be tested once GCS scheduled exports are enabled.
