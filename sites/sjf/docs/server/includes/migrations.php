<?php

require_once(__DIR__ . '/force_include.php');

function migrations(): array {
  return array(
    '001_initial_tables' => array(
      'CREATE TABLE IF NOT EXISTS sjf_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(320) NOT NULL UNIQUE,
        password_hash VARCHAR(255),
        role VARCHAR(32) NOT NULL,
        activated TINYINT NOT NULL DEFAULT 0,
        activation_code VARCHAR(255),
        activation_code_expiration BIGINT,
        last_logged_in BIGINT,
        last_activated BIGINT,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        phone VARCHAR(40),
        address_line1 VARCHAR(255),
        address_line2 VARCHAR(255),
        city VARCHAR(100),
        state VARCHAR(100),
        zip VARCHAR(20),
        country VARCHAR(100),
        created_at BIGINT
      ) DEFAULT CHARSET=utf8mb4',
      'CREATE TABLE IF NOT EXISTS api_rate_limits (
        ip_address VARCHAR(45) PRIMARY KEY,
        request_count INT NOT NULL,
        window_start BIGINT NOT NULL
      )',
      'CREATE TABLE IF NOT EXISTS sjf_migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(64) NOT NULL UNIQUE,
        applied_at BIGINT NOT NULL
      )',
    ),
    '002_changelog' => array(
      'CREATE TABLE IF NOT EXISTS sjf_changelog (
        id INT AUTO_INCREMENT PRIMARY KEY, changed_at BIGINT NOT NULL, user_id INT NOT NULL,
        user_email VARCHAR(320) NOT NULL, action VARCHAR(64) NOT NULL, target VARCHAR(512) NOT NULL,
        old_value TEXT, new_value TEXT, INDEX changed_at_index (changed_at)
      ) DEFAULT CHARSET=utf8mb4',
    ),
    '003_page_content' => array(
      'CREATE TABLE IF NOT EXISTS sjf_pages (
        page_key VARCHAR(64) PRIMARY KEY, description VARCHAR(512) NOT NULL DEFAULT \'\'
      ) DEFAULT CHARSET=utf8mb4',
      'CREATE TABLE IF NOT EXISTS sjf_page_sections (
        id INT AUTO_INCREMENT PRIMARY KEY, page_key VARCHAR(64) NOT NULL, position INT NOT NULL,
        kind VARCHAR(16) NOT NULL, level TINYINT NOT NULL, anchor VARCHAR(128) NOT NULL,
        title VARCHAR(255) NOT NULL, special_key VARCHAR(64), html MEDIUMTEXT,
        INDEX page_position_index (page_key, position)
      ) DEFAULT CHARSET=utf8mb4',
    ),
    '004_resources' => array(
      'CREATE TABLE IF NOT EXISTS sjf_resources (
        id INT AUTO_INCREMENT PRIMARY KEY, section VARCHAR(64) NOT NULL, title VARCHAR(512) NOT NULL DEFAULT \'\',
        summary MEDIUMTEXT, file_kind VARCHAR(16), created_at BIGINT NOT NULL,
        INDEX section_index (section)
      ) DEFAULT CHARSET=utf8mb4',
    ),
  );
}
