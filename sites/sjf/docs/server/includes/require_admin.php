<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/login_util.php');

if (!loggedIn() || $_SESSION['user_role'] !== 'admin') {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'Only admins can manage database migrations',
  ));
  exit(1);
}
