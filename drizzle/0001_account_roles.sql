-- Hand-written (data, not schema): the account roles every installation needs. Signup gives
-- 'user'; 'youtube-stream-control' lets a user control the shared music. Before this
-- migration only the development db:init created them: a new production database had none.
-- Inserts only the missing ones: existing databases keep theirs.
INSERT INTO "roles" ("role_key")
SELECT v.role_key
FROM (VALUES ('user'), ('admin'), ('youtube-stream-control')) AS v(role_key)
WHERE NOT EXISTS (SELECT 1 FROM "roles" r WHERE r."role_key" = v.role_key);
