-- Tables left behind by two features that were removed: the Obsidian integration and the Google Drive library.
-- The Obsidian tables only exist on the live database (their migration was rolled back in the code), hence IF EXISTS.
-- obsidian_fts was a virtual table, which also stopped `wrangler d1 export` from working.
DROP TABLE IF EXISTS obsidian_fts;
DROP TABLE IF EXISTS obsidian_chunks;
DROP TABLE IF EXISTS obsidian_commands;
DROP TABLE IF EXISTS obsidian_findings;
DROP TABLE IF EXISTS obsidian_pairing_codes;
DROP TABLE IF EXISTS obsidian_pdf_refs;
DROP TABLE IF EXISTS obsidian_pdf_documents;
DROP TABLE IF EXISTS obsidian_revocations;
DROP TABLE IF EXISTS obsidian_sync_state;
DROP TABLE IF EXISTS obsidian_documents;
DROP TABLE IF EXISTS obsidian_devices;
DROP TABLE IF EXISTS google_drive_auth;
