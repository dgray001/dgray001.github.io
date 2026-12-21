<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/cuf_content_tables.php');
require_once(__DIR__ . '/cuf_content_import.php');
require_once(__DIR__ . '/cuf_faith_fact_pdf_rename.php');
require_once(__DIR__ . '/cuf_faith_fact_add_orphans.php');
require_once(__DIR__ . '/cuf_page_content_seed.php');

function migrations(): array {
  return array(
    '001_initial_tables' => array(
      'CREATE TABLE IF NOT EXISTS cuf_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(320) NOT NULL UNIQUE,
        password_hash VARCHAR(255),
        role VARCHAR(32) NOT NULL,
        activated TINYINT NOT NULL DEFAULT 0,
        activation_code VARCHAR(255),
        activation_code_expiration BIGINT,
        last_logged_in BIGINT,
        last_activated BIGINT
      )',
      'CREATE TABLE IF NOT EXISTS api_rate_limits (
        ip_address VARCHAR(45) PRIMARY KEY,
        request_count INT NOT NULL,
        window_start BIGINT NOT NULL
      )',
      'CREATE TABLE IF NOT EXISTS cuf_migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(64) NOT NULL UNIQUE,
        applied_at BIGINT NOT NULL
      )',
    ),
    '002_content_tables' => cufContentTables(),
    '003_import_content' => array(Closure::fromCallable('importCufContent')),
    '004_rename_faith_fact_pdfs' => array(
      Closure::fromCallable('renameFaithFactPdfs'),
      Closure::fromCallable('addOrphanFaithFacts'),
    ),
    '005_changelog' => array(
      'CREATE TABLE IF NOT EXISTS cuf_changelog (
        id INT AUTO_INCREMENT PRIMARY KEY, changed_at BIGINT NOT NULL, user_id INT NOT NULL,
        user_email VARCHAR(320) NOT NULL, action VARCHAR(64) NOT NULL, target VARCHAR(512) NOT NULL,
        old_value TEXT, new_value TEXT, INDEX changed_at_index (changed_at)
      ) DEFAULT CHARSET=utf8mb4',
    ),
    '006_page_content' => array(
      'CREATE TABLE IF NOT EXISTS cuf_pages (
        page_key VARCHAR(64) PRIMARY KEY, description VARCHAR(512) NOT NULL DEFAULT \'\'
      ) DEFAULT CHARSET=utf8mb4',
      'CREATE TABLE IF NOT EXISTS cuf_page_sections (
        id INT AUTO_INCREMENT PRIMARY KEY, page_key VARCHAR(64) NOT NULL, position INT NOT NULL,
        kind VARCHAR(16) NOT NULL, level TINYINT NOT NULL, anchor VARCHAR(128) NOT NULL,
        title VARCHAR(255) NOT NULL, special_key VARCHAR(64), html MEDIUMTEXT,
        INDEX page_position_index (page_key, position)
      ) DEFAULT CHARSET=utf8mb4',
      Closure::fromCallable('seedPageContent'),
    ),
  );
}
