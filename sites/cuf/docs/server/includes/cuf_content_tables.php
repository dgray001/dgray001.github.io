<?php

require_once(__DIR__ . '/force_include.php');

function cufContentTables(): array {
  return array(
    'CREATE TABLE IF NOT EXISTS cuf_sections (
      id INT AUTO_INCREMENT PRIMARY KEY, section_key VARCHAR(64) NOT NULL UNIQUE,
      header VARCHAR(255) NOT NULL, header_link VARCHAR(2048)
    ) DEFAULT CHARSET=utf8mb4',
    'CREATE TABLE IF NOT EXISTS cuf_entries (
      id INT AUTO_INCREMENT PRIMARY KEY, section_key VARCHAR(64) NOT NULL,
      kind VARCHAR(16) NOT NULL, title VARCHAR(512), title_link VARCHAR(2048),
      description TEXT, position INT NOT NULL
    ) DEFAULT CHARSET=utf8mb4',
    'CREATE TABLE IF NOT EXISTS cuf_chapters (
      id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL, other_lines TEXT NOT NULL,
      website VARCHAR(2048), email VARCHAR(320), facebook VARCHAR(2048), position INT NOT NULL
    ) DEFAULT CHARSET=utf8mb4',
    'CREATE TABLE IF NOT EXISTS cuf_links (
      id INT AUTO_INCREMENT PRIMARY KEY, group_name VARCHAR(255) NOT NULL, group_position INT NOT NULL,
      title VARCHAR(512), url VARCHAR(2048), description TEXT, position INT NOT NULL
    ) DEFAULT CHARSET=utf8mb4',
    'CREATE TABLE IF NOT EXISTS cuf_lay_witness_issues (
      id INT AUTO_INCREMENT PRIMARY KEY, volume INT NOT NULL, year INT NOT NULL, issue INT NOT NULL,
      title VARCHAR(512) NOT NULL, insert_number INT, addendum_number INT
    ) DEFAULT CHARSET=utf8mb4',
    'CREATE TABLE IF NOT EXISTS cuf_faith_fact_categories (
      id INT AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(64) NOT NULL UNIQUE,
      display_name VARCHAR(255) NOT NULL, position INT NOT NULL
    ) DEFAULT CHARSET=utf8mb4',
    'CREATE TABLE IF NOT EXISTS cuf_faith_facts (
      id INT AUTO_INCREMENT PRIMARY KEY, category_id INT NOT NULL, title VARCHAR(512) NOT NULL,
      question TEXT, summary TEXT NOT NULL, pdf_filename VARCHAR(255) NOT NULL, position INT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES cuf_faith_fact_categories (id)
    ) DEFAULT CHARSET=utf8mb4',
  );
}
