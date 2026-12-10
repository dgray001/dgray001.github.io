<?php

require_once(__DIR__ . '/../includes/prevent_get.php');

require_once(__DIR__ . '/../includes/config_path.php');
require_once($config_path . '/permissions.php');
require_once(__DIR__ . '/../includes/login_util.php');
require_once(__DIR__ . '/../includes/util.php');

// not logged in
if (!loggedIn()) {
  header('location: /server/logout.php?redirect=admin_dashboard');
  exit(1);
}

function failUserSave(string $message): void {
  echo json_encode(array(
    'success' => false,
    'error_message' => $message,
  ));
  exit(1);
}

$caller_role = $_SESSION["user_role"];
if (!hasPermission('userManagement', $caller_role)) {
  failUserSave('You don\'t have permission to modify users');
}

$data = json_decode(file_get_contents('php://input'), true);
if (!validateData($data, array('id', 'email', 'role')) || !validateData($data, array('activated'), true)) {
  failUserSave('Bad user data sent to server');
}
$id = (int) $data['id'];
$email = trim($data['email']);
$role = $data['role'];
$activated = (bool) $data['activated'];

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 320) {
  failUserSave('Please enter a valid email address');
}
if (!in_array($role, array('admin', 'admin_assistant', 'employee', 'member'), true)) {
  failUserSave('Unknown user role');
}

$conn = connectToTable();
$current = getManagedUserById($conn, $id);
$current_role = $current['role'] ?? null;
if ($current_role === null) {
  failUserSave('User doesn\'t exist');
}
if ($caller_role !== 'admin' && ($current_role !== 'member' || $role !== 'member')) {
  failUserSave('You can only edit members');
}
if ($id === (int) $_SESSION["user_id"] && ($role !== $current_role || !$activated)) {
  failUserSave('You can\'t change your own role or deactivate yourself');
}

$error = updateManagedUser($conn, $id, $email, $role, $activated);
if ($error) {
  failUserSave($error);
}

require_once(__DIR__ . '/../includes/changelog_util.php');
logDiff($conn, 'user_edit', $current['email'], $current, array('email' => $email, 'role' => $role, 'activated' => $activated));

echo json_encode(array(
  'success' => true,
));

exit();
