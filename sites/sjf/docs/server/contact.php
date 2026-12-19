<?php

require_once(__DIR__ . '/includes/prevent_get.php');
require_once(__DIR__ . '/includes/util.php');

function failContact(string $message): never {
  echo json_encode(array('success' => false, 'error_message' => $message));
  exit(1);
}

$data = json_decode(file_get_contents('php://input'), true);
if (!validateData($data, array('message')) || mb_strlen($data['message']) > 20000) {
  failContact('Please enter a message');
}

require_once(__DIR__ . '/includes/recaptcha_util.php');
if (!requireRecaptchaVerified()) {
  failContact('Recaptcha verification failed, please try again');
}

require_once(__DIR__ . '/includes/db_connection.php');
require_once(__DIR__ . '/includes/login_util.php');
if (!loggedIn()) {
  failContact('Please log in to contact the Foundation');
}
list($user, $lookup_error) = userEmailExists(connectToTable(), $_SESSION['user_email']);
if ($lookup_error) {
  failContact($lookup_error);
}

require_once(__DIR__ . '/includes/send_email.php');
require_once(__DIR__ . '/includes/config_path.php');
require_once($config_path . '/mail_config.php');

$address = implode(', ', array_filter(array($user['address_line1'], $user['address_line2'], $user['city'], $user['state'], $user['zip'], $user['country'])));
$rows = array(
  'Name' => trim(($user['first_name'] ?? '') . ' ' . ($user['last_name'] ?? '')),
  'Email' => $user['email'],
  'Phone' => $user['phone'] ?? '',
  'Address' => $address,
  'Message' => $data['message'],
);
$body = '<html><body><table cellpadding="6">';
foreach ($rows as $label => $value) {
  $body .= '<tr><td><strong>' . $label . '</strong></td><td>' . nl2br(htmlspecialchars((string) $value)) . '</td></tr>';
}
$body .= '</table></body></html>';

$sent = sendEmail($contact_form_recipient, 'SJF | Contact Form Submission', $body);
echo json_encode(array('success' => $sent, 'error_message' => $sent ? '' : 'Email failed to send'));

exit();
