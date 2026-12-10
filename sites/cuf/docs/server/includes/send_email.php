<?php

require_once(__DIR__ . '/force_include.php');

function environmentLabel(): string {
  require(__DIR__ . '/config_path.php');
  require($config_path . '/is_prod.php');
  if ($is_prod) {
    return '';
  }
  $host = $_SERVER['HTTP_HOST'] ?? '';
  return preg_match('/^(localhost|127\.0\.0\.1)(:|$)/', $host) ? 'CUF DEV' : 'CUF STAGING';
}

/** Returns whether the email was sent */
function sendEmail($recipient, $title, $body): bool {
  $label = environmentLabel();
  if ($label !== '') {
    $title = preg_match('/^CUF\b/', $title) ?
      preg_replace('/^CUF\b(\s*\|)?\s*/', $label . ' | ', $title) :
      $label . ' | ' . $title;
  }
  $headers[] = 'X-Mailer: PHP/' . phpversion();
  $headers[] = 'MIME-Version: 1.0';
  $headers[] = 'Content-type: text/html; charset=iso-8859-1';
  $headers[] = 'From: Catholics United for the Faith <noreply@cuf.org>';
  return mail($recipient, $title, $body, implode("\r\n", $headers));
}
