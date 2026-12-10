<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/db_connection.php');
require_once(__DIR__ . '/migration_util.php');
require_once(__DIR__ . '/content_read.php');
require_once(__DIR__ . '/changelog_util.php');

function contentInDb(mysqli $conn): bool {
  return in_array('003_import_content', appliedMigrations($conn), true);
}

function writeContentFile(string $key, string $raw): void {
  require_once(__DIR__ . '/file_util.php');
  $data_dir = $_SERVER['DOCUMENT_ROOT'] . '/data/';
  forceFilePutContents($data_dir . "$key/$key.json", $raw);
  $data_control = json_decode(file_get_contents($data_dir . 'data_control.json'), true);
  $data_control["$key/$key.json"] = time();
  forceFilePutContents($data_dir . 'data_control.json', json_encode($data_control));
}

function saveContentResponse(string $key, string $raw): never {
  $conn = connectToTable();
  $error = '';
  if (!contentInDb($conn)) {
    writeContentFile($key, $raw);
  } else {
    try {
      prepareContentConnection($conn);
      $old = readContent($conn, $key);
      mysqli_begin_transaction($conn);
      replaceContent($conn, $key, json_decode($raw, true));
      mysqli_commit($conn);
      logDiff($conn, 'content_save', $key, $old, json_decode($raw, true) ?? array());
    } catch (RuntimeException $e) {
      mysqli_rollback($conn);
      $error = 'Unable to save: ' . $e->getMessage();
    }
  }
  echo json_encode(array('success' => !$error, 'error_message' => $error));
  exit();
}

function replaceContent(mysqli $conn, string $key, mixed $json): void {
  $table = array('chapters' => 'cuf_chapters', 'links' => 'cuf_links', 'lay_witness' => 'cuf_lay_witness_issues')[$key] ?? null;
  if ($table) {
    mysqli_query($conn, "DELETE FROM $table");
  }
  foreach (array('cuf_entries', 'cuf_sections') as $shared) {
    mysqli_query($conn, "DELETE FROM $shared WHERE section_key = '" . mysqli_real_escape_string($conn, $key) . "'");
  }
  importContent($conn, $key, $json);
}
