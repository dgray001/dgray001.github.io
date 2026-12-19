<?php

require_once(__DIR__ . '/includes/prevent_get.php');
require_once(__DIR__ . '/includes/resource_util.php');

$data = json_decode(file_get_contents('php://input'), true);
$section = is_array($data) ? ($data['section'] ?? '') : '';

if (!in_array($section, resourceSections(), true)) {
  echo json_encode(array('success' => false, 'error_message' => 'Unknown section'));
  exit(1);
}

echo json_encode(array(
  'success' => true,
  'data' => resourcesInDb($conn) ? readResources($conn, $section) : array(),
));

exit();
