<?php

require_once(__DIR__ . '/includes/prevent_get.php');
require_once(__DIR__ . '/includes/util.php');
require_once(__DIR__ . '/includes/recaptcha_util.php');
require_once(__DIR__ . '/includes/stripe_util.php');

function failDonate(string $message): never {
  echo json_encode(array('success' => false, 'error_message' => $message));
  exit(1);
}

$data = json_decode(file_get_contents('php://input'), true);
if (!validateData($data, array('amount_cents', 'frequency')) || !is_int($data['amount_cents'])
  || $data['amount_cents'] < 50 || $data['amount_cents'] > 99999999
  || !in_array($data['frequency'], array('once', 'monthly'), true)) {
  failDonate('Please enter a valid donation');
}
if (!requireRecaptchaVerified()) {
  failDonate('Recaptcha verification failed, please try again');
}

$scheme = ($_SERVER['HTTPS'] ?? 'off') !== 'off' ? 'https' : 'http';
list($url, $error) = createDonationCheckout($data['amount_cents'], $data['frequency'] === 'monthly', "$scheme://" . $_SERVER['HTTP_HOST']);
if ($error) {
  failDonate($error);
}

echo json_encode(array('success' => true, 'data' => array('url' => $url)));

exit();
