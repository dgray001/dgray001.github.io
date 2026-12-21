<?php

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(403);
  exit();
}

require_once(__DIR__ . '/includes/stripe_util.php');
require_once(__DIR__ . '/includes/donation_email_util.php');
require_once(__DIR__ . '/includes/send_email.php');

$payload = file_get_contents('php://input');
$signature = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '';
if (!stripeSignatureValid($payload, $signature, stripeConfig()['webhook_secret'] ?? '', time())) {
  http_response_code(400);
  exit();
}

$event = json_decode($payload, true);
$session = emailGroup($event['data']['object'] ?? null);
if (($event['type'] ?? '') === 'checkout.session.completed' && ($session['payment_status'] ?? '') === 'paid') {
  require_once($config_path . '/mail_config.php');
  sendEmail($donate_form_recipient, 'CUF | Donation Received', donationEmailBody(donationEmailRows($session)));
}

http_response_code(200);
exit();
