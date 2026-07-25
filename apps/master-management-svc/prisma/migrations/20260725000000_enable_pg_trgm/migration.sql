-- ===========================================
--  Extension Migration
--  Project: Master Management Service
--  Purpose: Enable pg_trgm extension for trigram-based text search/similarity
--  Date: 2026-07-25
-- ===========================================

-- Enable pg_trgm extension if not already installed
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Verify extension is active
-- SELECT * FROM pg_extension WHERE extname = 'pg_trgm';
