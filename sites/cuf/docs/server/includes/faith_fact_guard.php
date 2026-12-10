<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/config_path.php');
require_once($config_path . '/permissions.php');
require_once(__DIR__ . '/login_util.php');
require_once(__DIR__ . '/content_save.php');
require_once(__DIR__ . '/content_read.php');
require_once(__DIR__ . '/faith_fact_util.php');

if (!loggedIn()) {
  header('location: /server/logout.php?redirect=admin_dashboard');
  exit(1);
}

$conn = connectToTable();
$guard_error = !hasPermission('faithFacts', $_SESSION["user_role"]) ? 'You don\'t have permission to modify faith facts'
  : (!contentInDb($conn) ? 'Apply migration 003_import_content first' : '');

if ($guard_error) {
  echo json_encode(array(
    'success' => false,
    'error_message' => $guard_error,
  ));
  exit(1);
}

prepareContentConnection($conn);
