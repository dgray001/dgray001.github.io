<?php

require_once(__DIR__ . '/force_include.php');

function emailText(mixed $value): string {
  return is_string($value) ? mb_substr($value, 0, 5000) : '';
}

function emailGroup(mixed $value): array {
  return is_array($value) ? $value : array();
}

function donationEmailRows(array $session): array {
  $details = emailGroup($session['customer_details'] ?? null);
  $address = emailGroup($details['address'] ?? null);
  $region = trim(emailText($address['city'] ?? null) . ', ' . emailText($address['state'] ?? null) . ' ' . emailText($address['postal_code'] ?? null), ', ');
  $lines = array(emailText($address['line1'] ?? null), emailText($address['line2'] ?? null), $region, emailText($address['country'] ?? null));
  return array(
    'Name' => emailText($details['name'] ?? null),
    'Email' => emailText($details['email'] ?? null),
    'Phone' => emailText($details['phone'] ?? null),
    'Address' => implode("\n", array_filter($lines)),
    'Donation' => sprintf('$%.2f, %s', (int) ($session['amount_total'] ?? 0) / 100, ($session['mode'] ?? '') === 'subscription' ? 'monthly' : 'one-time'),
    'Stripe Reference' => emailText($session['id'] ?? null),
  );
}

function donationEmailBody(array $rows): string {
  $html = '<html><body><p><em>A donation was completed through Stripe on CUF.org/donate. Stripe has the full record and sends the donor their receipt.</em></p><table cellpadding="6">';
  foreach ($rows as $label => $value) {
    $html .= '<tr><td><strong>' . $label . '</strong></td><td>' . nl2br(htmlspecialchars($value)) . '</td></tr>';
  }
  return $html . '</table></body></html>';
}
