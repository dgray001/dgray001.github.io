<?php

require_once(__DIR__ . '/../includes/prevent_get.php');
require_once(__DIR__ . '/../includes/resource_guard.php');
require_once(__DIR__ . '/../includes/import_util.php');

$data = json_decode(file_get_contents('php://input'), true);
$section = is_array($data) ? ($data['section'] ?? '') : '';
$title = trim((string) ($data['title'] ?? ''));
$summary = (string) ($data['summary'] ?? '');
$id = (int) ($data['id'] ?? 0);

if (!in_array($section, resourceSections(), true) || mb_strlen($title) > 512 || strlen($summary) > 200000) {
  failResource('Bad resource data sent to server');
}

mysqli_set_charset($conn, 'utf8mb4');
$old = $id ? readResource($conn, $id) : null;
if ($id && !$old) {
  failResource('Resource not found');
}
if ($old) {
  runQuery($conn, 'UPDATE sjf_resources SET section = ?, title = ?, summary = ? WHERE id = ?', $section, $title, $summary, (string) $id);
} else {
  $id = insertRow($conn, 'sjf_resources', array('section' => $section, 'title' => $title, 'summary' => $summary, 'created_at' => time()));
}
logDiff($conn, $old ? 'resource_edit' : 'resource_add', $title ?: "resource $id",
  $old ? resourceLogFields($old) : array(), resourceLogFields(readResource($conn, $id)));

echo json_encode(array('success' => true, 'data' => array('id' => $id)));

exit();
