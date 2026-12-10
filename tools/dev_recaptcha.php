<?php

if ($_SERVER['SCRIPT_NAME'] === '/server/recaptcha.php') {
  require_once($_SERVER['DOCUMENT_ROOT'] . '/server/includes/recaptcha_util.php');
  markRecaptchaVerified();
  echo json_encode(array(
    'success' => true,
  ));
  exit();
}
