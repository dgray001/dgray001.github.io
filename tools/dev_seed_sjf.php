<?php

$_SERVER['SCRIPT_FILENAME'] = 'cli';
require(__DIR__ . '/../sites/sjf/docs/server/includes/migrations.php');
require(__DIR__ . '/../sites/sjf/config_sjf/db_login.php');

$conn = mysqli_connect($serverName, $dbUsername, $dbPassword, $dbName);
mysqli_query($conn, migrations()['001_initial_tables'][0]);
$hash = '$2y$12$HMSfckW2VzTowrLauXs3/OukL4Doum5M.MCfVEBNwkempFnXgDK9.';
mysqli_query($conn, "INSERT IGNORE INTO sjf_users (email, password_hash, role, activated) VALUES
  ('admin@dev.test', '$hash', 'admin', 1), ('member@dev.test', '$hash', 'member', 1)");
