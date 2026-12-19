<?php

require_once(__DIR__ . '/force_include.php');

/**
 * @return string client IP or 'unknown' if unknown
 */
function get_ip_address(): string {
  return $_SERVER['REMOTE_ADDR'] ?? 'unknown';
}

/**
 * @param array $data data to validate
 * @param array $fields fields to validate
 * @param bool $allow_empty whether empty() will be called
 * @return bool whether all fields are valid
 */
function validateData($data, $fields, $allow_empty = false): bool {
  if (!isset($data)) {
    return false;
  }
  foreach ($fields as & $field) {
    if (!isset($data[$field])) {
      return false;
    }
    if (!$allow_empty && empty($data[$field])) {
      return false;
    }
  }
  unset($field);
  return true;
}
