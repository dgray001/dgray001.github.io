<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/config_path.php');

function stripeDonationParams(int $amount_cents, bool $monthly, string $origin): array {
  $price = array(
    'currency' => 'usd',
    'unit_amount' => $amount_cents,
    'product_data' => array('name' => 'Donation to Catholics United for the Faith'),
  );
  if ($monthly) {
    $price['recurring'] = array('interval' => 'month');
  }
  $params = array(
    'mode' => $monthly ? 'subscription' : 'payment',
    'success_url' => "$origin/donate/receipt",
    'cancel_url' => "$origin/donate",
    'line_items' => array(array('quantity' => 1, 'price_data' => $price)),
  );
  if (!$monthly) {
    $params['submit_type'] = 'donate';
  }
  return $params;
}

function stripeRequest(string $secret_key, array $params): array {
  $ch = curl_init('https://api.stripe.com/v1/checkout/sessions');
  curl_setopt($ch, CURLOPT_POST, 1);
  curl_setopt($ch, CURLOPT_PROTOCOLS, CURLPROTO_HTTPS);
  curl_setopt($ch, CURLOPT_USERPWD, $secret_key . ':');
  curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($params));
  curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
  curl_setopt($ch, CURLOPT_TIMEOUT, 20);
  $output = curl_exec($ch);
  curl_close($ch);
  return is_string($output) ? (json_decode($output, true) ?? array()) : array();
}

function stripeConfig(): array {
  global $config_path;
  if (!is_file($config_path . 'stripe_key.php')) {
    return array();
  }
  require($config_path . 'stripe_key.php');
  return array('secret_key' => $stripe_secret_key ?? '', 'webhook_secret' => $stripe_webhook_secret ?? '');
}

function stripeSignatureValid(string $payload, string $header, string $secret, int $now): bool {
  $timestamp = 0;
  $signatures = array();
  foreach (explode(',', $header) as $part) {
    list($key, $value) = array_pad(explode('=', $part, 2), 2, '');
    if ($key === 't') {
      $timestamp = (int) $value;
    } elseif ($key === 'v1') {
      $signatures[] = $value;
    }
  }
  $expected = hash_hmac('sha256', "$timestamp.$payload", $secret);
  $matches = array_filter($signatures, fn(string $signature): bool => hash_equals($expected, $signature));
  return $secret !== '' && abs($now - $timestamp) <= 300 && count($matches) > 0;
}

function createDonationCheckout(int $amount_cents, bool $monthly, string $origin): array {
  $secret_key = stripeConfig()['secret_key'] ?? '';
  if ($secret_key === '') {
    return array('', 'Online donations are not available right now');
  }
  $result = stripeRequest($secret_key, stripeDonationParams($amount_cents, $monthly, $origin));
  if (!isset($result['url'])) {
    error_log('Stripe checkout failed: ' . ($result['error']['message'] ?? 'no response'));
    return array('', 'Unable to start the payment, please try again');
  }
  return array($result['url'], '');
}
