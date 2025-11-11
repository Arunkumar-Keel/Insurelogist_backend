-- ======================================================
--  Enterprise Partial Unique Index Migration (Audit)
--  Project: Audit & Logging Service
--  Purpose: Enforce uniqueness only on non-deleted records
--  Date: 2025-11-10
-- ======================================================

DROP INDEX IF EXISTS audit_event_type_name_isdeleted_key;
CREATE UNIQUE INDEX audit_event_type_name_unique
ON audit_event_type (name)
WHERE is_deleted = false;