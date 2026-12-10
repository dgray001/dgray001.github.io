CREATE DATABASE IF NOT EXISTS stjose14_cuf;
USE stjose14_cuf;

CREATE TABLE IF NOT EXISTS cuf_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(320) NOT NULL UNIQUE,
  password_hash VARCHAR(255),
  role VARCHAR(32) NOT NULL,
  activated TINYINT NOT NULL DEFAULT 0,
  activation_code VARCHAR(255),
  activation_code_expiration BIGINT,
  last_logged_in BIGINT,
  last_activated BIGINT
);

INSERT IGNORE INTO cuf_users (email, password_hash, role, activated) VALUES
  ('admin@dev.test', '$2y$12$HMSfckW2VzTowrLauXs3/OukL4Doum5M.MCfVEBNwkempFnXgDK9.', 'admin', 1),
  ('member@dev.test', '$2y$12$HMSfckW2VzTowrLauXs3/OukL4Doum5M.MCfVEBNwkempFnXgDK9.', 'member', 1),
  ('new@dev.test', NULL, 'member', 0);
