<?php

require_once(__DIR__ . '/includes/prevent_post.php');
require_once(__DIR__ . '/includes/db_connection.php');
require_once(__DIR__ . '/includes/login_util.php');
require_once(__DIR__ . '/includes/resource_util.php');

if (!loggedIn()) {
  header('HTTP/1.0 403 Forbidden', TRUE, 403);
  exit();
}

$resource = readResource(connectToTable(), (int) ($_GET['id'] ?? 0));
$path = $resource && $resource['file_kind'] ? resourceFilePath((int) $resource['id'], $resource['file_kind']) : '';

if (!$path || !is_file($path)) {
  header('HTTP/1.0 404 Not Found', TRUE, 404);
  exit();
}

$mime = array_flip(resourceFileTypes())[$resource['file_kind']];
$size = filesize($path);
$start = 0;
$end = $size - 1;
if (preg_match('/^bytes=(\d*)-(\d*)$/', $_SERVER['HTTP_RANGE'] ?? '', $range) && ($range[1] !== '' || $range[2] !== '')) {
  $start = $range[1] === '' ? max(0, $size - (int) $range[2]) : (int) $range[1];
  $end = $range[1] === '' || $range[2] === '' ? $end : min((int) $range[2], $end);
  if ($start > $end) {
    header('HTTP/1.1 416 Range Not Satisfiable');
    header("Content-Range: bytes */$size");
    exit();
  }
  header('HTTP/1.1 206 Partial Content');
  header("Content-Range: bytes $start-$end/$size");
}

header("Content-Type: $mime");
header('Accept-Ranges: bytes');
header('Content-Length: ' . ($end - $start + 1));
header('Cache-Control: private, no-store');
$in = fopen($path, 'rb');
fseek($in, $start);
$left = $end - $start + 1;
while ($left > 0 && !feof($in)) {
  $chunk = fread($in, min(8192, $left));
  echo $chunk;
  $left -= strlen($chunk);
}
fclose($in);

exit();
