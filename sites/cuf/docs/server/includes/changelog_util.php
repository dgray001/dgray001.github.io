<?php

require_once(__DIR__ . '/force_include.php');

function changelogMaxLength(): int {
  return 10000;
}

function changelogTruncate(?string $value): ?string {
  if ($value === null || mb_strlen($value) <= changelogMaxLength()) {
    return $value;
  }
  return mb_substr($value, 0, changelogMaxLength()) . '... [truncated]';
}

function changelogSorted(mixed $value): mixed {
  if (!is_array($value)) {
    return $value;
  }
  $sorted = array_map('changelogSorted', $value);
  if (!array_is_list($sorted)) {
    ksort($sorted);
  }
  return $sorted;
}

function changelogKey(mixed $value): string {
  return json_encode(changelogSorted($value));
}

function changelogEncode(mixed $value): string {
  return is_string($value) ? $value : json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

function changelogLabel(mixed $item): string {
  foreach (array('title', 'name', 'subheader', 'number') as $field) {
    if (is_array($item) && isset($item[$field]) && is_scalar($item[$field])) {
      return mb_substr((string) $item[$field], 0, 30);
    }
  }
  return '';
}

/** Items of $items that have no equal item left in $others (multiset difference) */
function changelogUnmatched(array $items, array $others): array {
  $counts = array_count_values(array_map('changelogKey', $others));
  $unmatched = array();
  foreach ($items as $item) {
    $key = changelogKey($item);
    if (($counts[$key] ?? 0) > 0) {
      $counts[$key]--;
    } else {
      $unmatched[] = $item;
    }
  }
  return $unmatched;
}

function changelogListDiff(array $old, array $new, string $path): array {
  $removed = changelogUnmatched($old, $new);
  $added = changelogUnmatched($new, $old);
  if (count($removed) === count($added)) {
    return array_merge(...array_map(
      fn(mixed $before, mixed $after): array => changelogDiff($before, $after, $path . '[' . changelogLabel($after) . ']'),
      $removed,
      $added
    ));
  }
  $changes = array();
  foreach ($removed as $item) {
    $changes[] = array($path . '[' . changelogLabel($item) . ']', $item, null);
  }
  foreach ($added as $item) {
    $changes[] = array($path . '[' . changelogLabel($item) . ']', null, $item);
  }
  return $changes;
}

/** Returns the list of [path, old, new] leaf changes between two decoded json values */
function changelogDiff(mixed $old, mixed $new, string $path = ''): array {
  if ($old == $new) {
    return array();
  }
  if (is_array($old) && is_array($new) && array_is_list($old) && array_is_list($new)) {
    return changelogListDiff($old, $new, $path);
  }
  if (is_array($old) && is_array($new)) {
    $changes = array();
    foreach (array_unique(array_merge(array_keys($old), array_keys($new))) as $key) {
      $changes = array_merge($changes, changelogDiff($old[$key] ?? null, $new[$key] ?? null, ltrim("$path.$key", '.')));
    }
    return $changes;
  }
  return array(array($path, $old, $new));
}

function changelogDiffText(array $changes, int $side): ?string {
  $lines = array();
  foreach ($changes as $change) {
    if ($change[$side] !== null) {
      $lines[] = $change[0] . ': ' . changelogEncode($change[$side]);
    }
  }
  return $lines ? implode("\n", $lines) : null;
}

/** Logs only the fields that differ between the old and new values */
function logDiff(mysqli $conn, string $action, string $target, array $old, array $new): void {
  $changes = changelogDiff(json_decode(json_encode($old), true), json_decode(json_encode($new), true));
  if ($changes) {
    logChange($conn, $action, $target, changelogDiffText($changes, 1), changelogDiffText($changes, 2));
  }
}

/** Records who changed what; never blocks the change itself if the table is missing */
function logChange(mysqli $conn, string $action, string $target, ?string $old = null, ?string $new = null): void {
  $user_id = (int) ($_SESSION['user_id'] ?? 0);
  $user_email = (string) ($_SESSION['user_email'] ?? '');
  $old = changelogTruncate($old);
  $new = changelogTruncate($new);
  try {
    mysqli_set_charset($conn, 'utf8mb4');
    $stmt = mysqli_prepare($conn, 'INSERT INTO cuf_changelog (changed_at, user_id, user_email, action, target, old_value, new_value) VALUES (UNIX_TIMESTAMP(), ?, ?, ?, ?, ?, ?)');
    mysqli_stmt_bind_param($stmt, 'isssss', $user_id, $user_email, $action, $target, $old, $new);
    mysqli_stmt_execute($stmt);
  } catch (mysqli_sql_exception $e) {
    error_log('changelog write failed: ' . $e->getMessage());
  }
}
