<?php


require_once(__DIR__ . '/force_include.php');


/** Inactivity before automatically logged out */
function inactivityTime(): int {
  return 60 * 30;
}


const COOKIE_PREFIX = "sjf_";


function startSession(): void {
  if (session_status() === PHP_SESSION_ACTIVE) {
    return;
  }
  session_name(COOKIE_PREFIX . "session");
  session_set_cookie_params(array('samesite' => 'Lax'));
  session_start();
}


/** Refresh session cookies to prevent session from expiring */
function refreshCookies(): void {
  $expire = time() + inactivityTime(); // refresh cookies
  $secure = isset($_SERVER["HTTPS"]) ? $_SERVER["HTTPS"] !== "off" : false;
  $options = array(
    "expires" => $expire,
    "path" => "/",
    "domain" => "",
    "secure" => $secure,
    "httponly" => false, // setting to true will break frontend cookie lookup
    "samesite" => "Lax",
  );

  setcookie(session_name(), session_id(), $options);
  setcookie(COOKIE_PREFIX . "email", $_SESSION["user_email"], $options);
  setcookie(COOKIE_PREFIX . "role", $_SESSION["user_role"], $options);

  $_SESSION["session_expire"] = $expire;
}


function loggedIn(): bool {
  startSession();
  $loggedIn =
    isset($_SESSION["session_expire"]) &&
    isset($_SESSION["user_id"]) &&
    isset($_SESSION["user_email"]) &&
    isset($_SESSION["user_role"])
  ;

  if (!$loggedIn) {
    return false;
  }
  if (time() > $_SESSION["session_expire"]) {
    endSession(); // session expired
    return false;
  }

  refreshCookies();
  session_write_close();
  return true;
}


/**
 * Ends current session, example from:
 * https://www.php.net/manual/en/function.session-destroy.php#refsect1-function.session-destroy-examples
 */
function endSession(): void {
  startSession();

  $params = session_get_cookie_params();
  setcookie(session_name(), "", time(), $params["path"], $params["domain"], $params["secure"], $params["httponly"]);
  setcookie(COOKIE_PREFIX . "email", "", time(), $params["path"], $params["domain"], $params["secure"], $params["httponly"]);
  setcookie(COOKIE_PREFIX . "role", "", time(), $params["path"], $params["domain"], $params["secure"], $params["httponly"]);

  $_SESSION = array();
  session_destroy();
}


/** Returns tuple of result and string error message */
function userEmailExists($conn, $email): array {
  $sqlCommand = "SELECT * FROM sjf_users u WHERE u.email = ?;";
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, $sqlCommand)) {
    return array(null, 'Server can\'t log you in at this time');
  }
  if (!mysqli_stmt_bind_param($stmt, "s", $email)) {
    return array(null, 'Parameter binding failed');
  }
  if (!mysqli_stmt_execute($stmt)) {
    return array(null, 'Command execution failed');
  }

  $user = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
  if (is_null($user)) {
    return array(null, 'User doesn\'t exist');
  } else if (!$user) {
    return array(null, 'SQL server error');
  }

  return array($user, '');
}


/** Returns error message */
function loginUser($conn, $email, $password): string {
  if (loggedIn()) {
    return 'Already logged in';
  }
  list($user, $error) = userEmailExists($conn, $email);
  if ($error) {
    return $error;
  }
  if (!isset($user['activated']) || !$user['activated']) {
    return 'Account not activated';
  }
  $hashedPassword = $user["password_hash"];
  if (!password_verify($password, $hashedPassword)) {
    return 'Incorrect password';
  }
  $_SESSION["user_id"] = $user["id"];
  $_SESSION["user_email"] = $user["email"];
  $_SESSION["user_role"] = $user["role"];
  refreshCookies();

  $time = time();
  $userid = $user["id"];
  $cmd = "UPDATE sjf_users u SET last_logged_in = ? WHERE u.id = ?;";
  $stmt = mysqli_stmt_init($conn);
  mysqli_stmt_prepare($stmt, $cmd);
  mysqli_stmt_bind_param($stmt, "dd", $time, $userid);
  mysqli_stmt_execute($stmt);
  $result = mysqli_stmt_affected_rows($stmt);
  if ($result === -1) {
    return 'Unable to record login';
  }
  return '';
}


/** Returns error message */
function sendVerificationCode($conn, $email, $expect_activated, $expect_logged_in): string {
  $logged_in = loggedIn();
  if ($logged_in && !$expect_logged_in) {
    return 'Already logged in';
  }
  else if (!$logged_in && $expect_logged_in) {
    return 'Not logged in';
  }
  list($user, $error) = userEmailExists($conn, $email);
  if ($error) {
    return $error;
  }
  if ($expect_activated && !$user['activated']) {
    return 'Account not activated';
  }
  else if (!$expect_activated && $user['activated']) {
    return 'Account already activated';
  }
  $code = bin2hex(random_bytes(6));
  $expiration = time() + 60 * 10;
  require_once(__DIR__ . '/send_email.php');

  $cmd = 'UPDATE sjf_users SET activation_code = ?, activation_code_expiration = ? WHERE email = ?';
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, $cmd)) {
    return 'Server send activation code at this time';
  }
  $hashed_code = password_hash($code, PASSWORD_DEFAULT);
  if (!mysqli_stmt_bind_param($stmt, "sds", $hashed_code, $expiration, $email)) {
    return 'Parameter binding failed';
  }
  if (!mysqli_stmt_execute($stmt)) {
    return 'Command execution failed';
  }
  $result = mysqli_stmt_affected_rows($stmt);
  if ($result != 1) {
    return 'Command did not affect a single row';
  }

  $email_body = "
  <html>
    <head>
      <title>SJF Single Use Email Verification Code</title>
    </head>
    <body>
      <p>
        Below is your single-use email verification code. This code will expire in 10 minutes. If you did not request this code, someone may be trying to access your St. Joseph Foundation account
      </p>
      <p>
        $code
      </p>
    </body>
  </html>
  ";
  if (!sendEmail($email, 'SJF Single Use Email Verification Code', json_decode(json_encode($email_body)))) {
    return 'Email didn\'t send';
  }
  return '';
}


/** Returns error message */
function verifyEmail($conn, $email, $code, $expect_activated, $expect_logged_in): string {
  $logged_in = loggedIn();
  if ($logged_in && !$expect_logged_in) {
    return 'Already logged in';
  }
  else if (!$logged_in && $expect_logged_in) {
    return 'Not logged in';
  }
  list($user, $error) = userEmailExists($conn, $email);
  if ($error) {
    return $error;
  }
  if ($expect_activated && !$user['activated']) {
    return 'Account not activated';
  }
  else if (!$expect_activated && $user['activated']) {
    return 'Account already activated';
  }
  if (time() > $user['activation_code_expiration']) {
    return 'Single use code expired';
  }
  if (!password_verify($code, $user['activation_code'])) {
    return 'Incorrect code';
  }
  return '';
}


/** Returns error message */
function activateAccount($conn, $email, $code, $password, $expect_activated, $expect_logged_in): string {
  $error = verifyEmail($conn, $email, $code, $expect_activated, $expect_logged_in);
  if ($error) {
    return $error;
  }

  $cmd = 'UPDATE sjf_users SET password_hash = ?, activated = ? WHERE email = ?';
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, $cmd)) {
    return 'Server can\'t activate account at this time';
  }
  $hashed_password = password_hash($password, PASSWORD_DEFAULT);
  $activated = 1;
  if (!mysqli_stmt_bind_param($stmt, "sds", $hashed_password, $activated, $email)) {
    return 'Parameter binding failed';
  }
  if (!mysqli_stmt_execute($stmt)) {
    return 'Command execution failed';
  }
  $result = mysqli_stmt_affected_rows($stmt);
  if ($result != 1) {
    return 'Command did not affect a single row';
  }
  return '';
}


/** Returns error message */
function resetPassword($conn, $email, $code, $password, $expect_activated, $expect_logged_in): string {
  $error = verifyEmail($conn, $email, $code, $expect_activated, $expect_logged_in);
  if ($error) {
    return $error;
  }

  $cmd = 'UPDATE sjf_users SET password_hash = ? WHERE email = ?';
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, $cmd)) {
    return 'Server can\'t activate account at this time';
  }
  $hashed_password = password_hash($password, PASSWORD_DEFAULT);
  if (!mysqli_stmt_bind_param($stmt, "ss", $hashed_password, $email)) {
    return 'Parameter binding failed';
  }
  if (!mysqli_stmt_execute($stmt)) {
    return 'Command execution failed';
  }
  $result = mysqli_stmt_affected_rows($stmt);
  if ($result != 1) {
    return 'Command did not affect a single row';
  }
  return '';
}


/** Returns error message */
function changePassword($conn, $email, $old_password, $new_password): string {
  if (!loggedIn()) {
    return 'Must be logged in to change password';
  }
  list($user, $error) = userEmailExists($conn, $email);
  if ($error) {
    return $error;
  }
  if (!$user['activated']) {
    return 'Account not activated';
  }
  if (!password_verify($old_password, $user['password_hash'])) {
    return 'Incorrect old password';
  }

  $cmd = 'UPDATE sjf_users SET password_hash = ? WHERE email = ?';
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, $cmd)) {
    return 'Server can\'t activate account at this time';
  }
  $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);
  if (!mysqli_stmt_bind_param($stmt, "ss", $hashed_password, $email)) {
    return 'Parameter binding failed';
  }
  if (!mysqli_stmt_execute($stmt)) {
    return 'Command execution failed';
  }
  $result = mysqli_stmt_affected_rows($stmt);
  if ($result != 1) {
    return 'Command did not affect a single row';
  }
  return '';
}


/**
 * Returns all users
 *
 * @param mysqli $conn The MySQLi database connection object
 */
function getAllUsers($conn) {
  $cmd = 'SELECT email, role, activated, last_activated, last_logged_in FROM sjf_users';
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, $cmd)) {
    return 'Server can\'t activate account at this time';
  }
  if (!mysqli_stmt_execute($stmt)) {
    return 'Command execution failed';
  }
  $result = mysqli_stmt_get_result($stmt);
  if ($result === false) {
    return 'Failed to get result set';
  }
  $results = [];
  while ($row = mysqli_fetch_assoc($result)) {
    $results[] = $row;
  }
  mysqli_free_result($result);
  mysqli_stmt_close($stmt);
  return $results;
}


/**
 * Returns every user as shown on the user management page, or an error message
 *
 * @param mysqli $conn The MySQLi database connection object
 */
function getManagedUsers($conn) {
  $cmd = 'SELECT id, email, role, activated, last_logged_in, first_name, last_name, phone FROM sjf_users ORDER BY email';
  $result = mysqli_query($conn, $cmd);
  if ($result === false) {
    return 'Command execution failed';
  }
  $results = [];
  while ($row = mysqli_fetch_assoc($result)) {
    $results[] = array(
      'id' => (int) $row['id'],
      'email' => $row['email'],
      'name' => trim(($row['first_name'] ?? '') . ' ' . ($row['last_name'] ?? '')),
      'phone' => $row['phone'] ?? '',
      'role' => $row['role'],
      'activated' => (bool) $row['activated'],
      'last_logged_in' => $row['last_logged_in'] === null ? null : (int) $row['last_logged_in'],
    );
  }
  mysqli_free_result($result);
  return $results;
}

/** Returns the role of the user with the input id, or null if there is no such user */
function getUserRoleById($conn, int $id): ?string {
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, 'SELECT role FROM sjf_users WHERE id = ?')) {
    return null;
  }
  mysqli_stmt_bind_param($stmt, "i", $id);
  mysqli_stmt_execute($stmt);
  $row = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
  return $row ? $row['role'] : null;
}

function getManagedUserById($conn, int $id): ?array {
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, 'SELECT email, role, activated FROM sjf_users WHERE id = ?')) {
    return null;
  }
  mysqli_stmt_bind_param($stmt, "i", $id);
  mysqli_stmt_execute($stmt);
  $row = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
  return $row ? array('email' => $row['email'], 'role' => $row['role'], 'activated' => (bool) $row['activated']) : null;
}

/** Returns the emails of the users with the input ids, or an error message */
function getUserEmailsByIds($conn, array $ids) {
  $ids = array_map('intval', $ids);
  if (count($ids) === 0) {
    return array();
  }
  $placeholders = implode(',', array_fill(0, count($ids), '?'));
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, "SELECT email FROM sjf_users WHERE id IN ($placeholders)")) {
    return 'Server can\'t look up these users at this time';
  }
  mysqli_stmt_bind_param($stmt, str_repeat('i', count($ids)), ...$ids);
  if (!mysqli_stmt_execute($stmt)) {
    return 'Command execution failed';
  }
  $result = mysqli_stmt_get_result($stmt);
  return array_column(mysqli_fetch_all($result, MYSQLI_ASSOC), 'email');
}

/** Returns error message */
function updateManagedUser($conn, int $id, string $email, string $role, bool $activated): string {
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, 'UPDATE sjf_users SET email = ?, role = ?, activated = ? WHERE id = ?')) {
    return 'Server can\'t update this user at this time';
  }
  $activated_flag = $activated ? 1 : 0;
  mysqli_stmt_bind_param($stmt, "ssii", $email, $role, $activated_flag, $id);
  try {
    mysqli_stmt_execute($stmt);
  } catch (mysqli_sql_exception $e) {
    return 'That email address is already in use';
  }
  return '';
}

/**
 * Returns all users based on whether they are activated
 *
 * @param mysqli $conn The MySQLi database connection object
 * @param bool $active Whether to search for active or inactive users
 */
function getAllUsersActivated($conn, $active) {
  $cmd = 'SELECT email, role, activated, last_activated, last_logged_in FROM sjf_users WHERE activated = ?';
  $stmt = mysqli_stmt_init($conn);
  if (!mysqli_stmt_prepare($stmt, $cmd)) {
    return 'Server can\'t activate account at this time';
  }
  $activated = $active ? 1 : 0;
  if (!mysqli_stmt_bind_param($stmt, "d", $activated)) {
    return 'Parameter binding failed';
  }
  if (!mysqli_stmt_execute($stmt)) {
    return 'Command execution failed';
  }
  $result = mysqli_stmt_get_result($stmt);
  if ($result === false) {
    return 'Failed to get result set';
  }
  $results = [];
  while ($row = mysqli_fetch_assoc($result)) {
    $results[] = $row;
  }
  mysqli_free_result($result);
  mysqli_stmt_close($stmt);
  return $results;
}
