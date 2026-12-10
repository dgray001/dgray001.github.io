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
if (!hasPermission('sendEmail', $_SESSION["user_role"])) {
  echo json_encode(array(
    'success' => false,
    'error_message' => 'You don\'t have permission to mass send email',
  ));
  exit(1);
}

// get post data
$received_data = json_decode(file_get_contents('php://input'), true);

require_once(__DIR__ . '/../includes/db_connection.php');
require_once(__DIR__ . '/../includes/login_util.php');

$conn = connectToTable();
$emails = getUserEmailsByIds($conn, $received_data["user_ids"] ?? array());
if (is_string($emails)) {
  echo json_encode(array(
    'success' => false,
    'error_message' => $emails,
  ));
  exit(1);
}

require_once(__DIR__ . '/../includes/send_email.php');

$sent_count = 0;
$errors = [];
foreach ($emails as $email) {
  if (sendEmail($email, $received_data["subject"], $received_data["body"])) {
    $sent_count++;
  } else {
    $errors[] = 'Email failed to send to ' . $email;
  }
}

require_once(__DIR__ . '/../includes/changelog_util.php');
logChange($conn, 'mass_email', $received_data["subject"], null, "$sent_count sent, " . count($errors) . ' failed');

echo json_encode(array(
  'success' => true,
  'data' => array(
    'sent_count' => $sent_count,
    'errors' => $errors,
  ),
));

exit();
