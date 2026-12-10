<?php

require_once(__DIR__ . '/../includes/prevent_get.php');

require_once(__DIR__ . '/../includes/config_path.php');
require_once($config_path . '/permissions.php');
require_once(__DIR__ . '/../includes/login_util.php');

// not logged in
if (!loggedIn()) {
  header('location: /server/logout.php?redirect=admin_dashboard');
  exit(1);
}

// logged in but doesn't have permission
if (!hasPermission('userManagement', $_SESSION["user_role"])) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'You don\'t have permission to view users',
  ));
  exit(1);
}

$users = getManagedUsers(connectToTable());
if (is_string($users)) {
  echo json_encode(array(
    'success' => false,
    'error_message' => $users,
  ));
  exit(1);
}

echo json_encode(array(
  'success' => true,
  'data' => $users,
));

exit();
