<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/config_path.php');
require_once($config_path . '/permissions.php');
require_once(__DIR__ . '/login_util.php');
require_once(__DIR__ . '/resource_util.php');
require_once(__DIR__ . '/file_util.php');

if (!loggedIn()) {
  header('location: /server/logout.php?redirect=admin_dashboard');
  exit(1);
}

function failResource(string $message): never {
  echo json_encode(array('success' => false, 'error_message' => $message));
  exit(1);
}

if (!hasPermission('resources', $_SESSION["user_role"])) {
  failResource('You don\'t have permission to modify resources');
}

$conn = connectToTable();
if (!resourcesInDb($conn)) {
  failResource('Apply migration 004_resources first');
}
