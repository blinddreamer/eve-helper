-- EVE SSO login was never launched and its code is removed: drop its tables
-- (created by V12, V13 and V16, which stay so Flyway's history still validates).
DROP TABLE IF EXISTS `user_sessions`;
DROP TABLE IF EXISTS `character_info`;
DROP TABLE IF EXISTS evesde.oauth_tokens;
