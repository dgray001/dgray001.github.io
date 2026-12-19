<?php

require_once(__DIR__ . '/includes/prevent_get.php');
require_once(__DIR__ . '/includes/util.php');

function failRegister(string $message): never {
  echo json_encode(array('success' => false, 'error_message' => $message));
  exit(1);
}

$data = json_decode(file_get_contents('php://input'), true);
if (!validateData($data, array('email', 'first_name', 'last_name', 'phone', 'address_line1', 'city', 'state', 'zip', 'country'))) {
  failRegister('Please fill out all required fields');
}
$data['address_line2'] = (string) ($data['address_line2'] ?? '');
foreach (array('first_name', 'last_name', 'phone', 'address_line1', 'address_line2', 'city', 'state', 'zip', 'country') as $field) {
  $data[$field] = trim((string) $data[$field]);
  if (mb_strlen($data[$field]) > 255) {
    failRegister('One of the fields is too long');
  }
}
$email = trim((string) $data['email']);
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 320) {
  failRegister('Please enter a valid email address');
}

require_once(__DIR__ . '/includes/recaptcha_util.php');
if (!requireRecaptchaVerified()) {
  failRegister('Recaptcha verification failed, please try again');
}

require_once(__DIR__ . '/includes/db_connection.php');
require_once(__DIR__ . '/includes/login_util.php');
$conn = connectToTable();

mysqli_set_charset($conn, 'utf8mb4');
list($existing, $lookup_error) = userEmailExists($conn, $email);
if ($existing && $existing['activated']) {
  failRegister('An account with this email already exists. Please log in or reset your password.');
}
$columns = array($data['first_name'], $data['last_name'], $data['phone'], $data['address_line1'],
  $data['address_line2'], $data['city'], $data['state'], $data['zip'], $data['country']);
if ($existing) {
  $stmt = mysqli_prepare($conn, 'UPDATE sjf_users SET first_name = ?, last_name = ?, phone = ?, address_line1 = ?, address_line2 = ?, city = ?, state = ?, zip = ?, country = ? WHERE email = ?');
  mysqli_stmt_bind_param($stmt, 'ssssssssss', ...$columns, ...array($email));
} else {
  $stmt = mysqli_prepare($conn, "INSERT INTO sjf_users (first_name, last_name, phone, address_line1, address_line2, city, state, zip, country, email, role, activated, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'member', 0, UNIX_TIMESTAMP())");
  mysqli_stmt_bind_param($stmt, 'ssssssssss', ...$columns, ...array($email));
}
mysqli_stmt_execute($stmt);

$error = sendVerificationCode($conn, $email, false, false);
echo json_encode(array('success' => !$error, 'error_message' => $error));

exit();
