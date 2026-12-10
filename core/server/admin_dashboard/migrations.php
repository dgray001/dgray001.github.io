<?php

require_once(__DIR__ . '/../includes/prevent_get.php');
require_once(__DIR__ . '/../includes/require_admin.php');
require_once(__DIR__ . '/../includes/migration_util.php');

$applied = appliedMigrations(connectToTable());

echo json_encode(array(
  'success' => true,
  'data' => array_map(fn(string $name): array => array(
    'name' => $name,
    'applied' => in_array($name, $applied, true),
  ), array_keys(migrations())),
));

exit();
