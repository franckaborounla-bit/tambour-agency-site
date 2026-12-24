-- =========================================================
-- Migration : ajout de la réinitialisation de mot de passe
-- À exécuter UNE SEULE FOIS dans la console D1 de Cloudflare
-- (ta base de données existe déjà, cette migration ajoute juste
-- 2 colonnes à la table "creators" sans toucher aux données).
-- =========================================================

ALTER TABLE creators ADD COLUMN reset_token TEXT;
ALTER TABLE creators ADD COLUMN reset_expires TEXT;
