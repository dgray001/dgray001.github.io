<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/page_content_util.php');

function pageContentSpecialTags(): array {
  return array(
    'cuf-chapters-list' => 'chapters_list',
    'cuf-laywitness-list' => 'lay_witness_list',
    'cuf-faith-fact-category-list' => 'faith_fact_categories',
  );
}

function pageSeedTidy(string $html): string {
  $html = preg_replace('/\s+/', ' ', $html);
  $html = preg_replace('#(<(?:p|li|ul|ol|div|h[1-6])\b[^>]*>) #', '$1', $html);
  $html = preg_replace('# (</(?:p|li|ul|ol|div|h[1-6])>)#', '$1', $html);
  $html = preg_replace('#(<(?:ul|ol|div)\b[^>]*>|</(?:p|li|ul|ol|div|h[1-6])>) ?#', "$1\n", $html);
  $html = preg_replace('#(?<=\S) +(<(?:ul|ol)\b)#', "\n$1", $html);
  return trim($html);
}

final class PageSeed {
  public array $sections = array();
  private ?int $current = null;
  private string $anchor = '';
  private ?string $trailing_h3 = null;

  public function setAnchor(string $anchor): void {
    $this->anchor = $anchor ?: $this->anchor;
  }

  public function startSection(string $title, string $anchor): void {
    $this->sections[] = array('kind' => 'html', 'level' => 2, 'anchor' => $anchor ?: $this->anchor, 'title' => $title, 'chunks' => array());
    $this->current = array_key_last($this->sections);
    $this->anchor = '';
    $this->trailing_h3 = null;
  }

  public function addChunk(string $html, ?string $h3_title = null): void {
    if ($this->current === null) {
      $this->startSection('', '');
    }
    $this->sections[$this->current]['chunks'][] = $html;
    $this->trailing_h3 = $h3_title;
  }

  public function addSpecial(string $special_key): void {
    $section = $this->current === null ? null : $this->sections[$this->current];
    $heading = array('level' => 2, 'title' => '', 'anchor' => '');
    if ($this->trailing_h3 !== null) {
      array_pop($this->sections[$this->current]['chunks']);
      $heading = array('level' => 3, 'title' => $this->trailing_h3, 'anchor' => '');
    } elseif ($section !== null && $section['chunks'] === array()) {
      array_pop($this->sections);
      $heading = array('level' => 2, 'title' => $section['title'], 'anchor' => $section['anchor']);
    }
    $this->sections[] = array('kind' => 'special', 'special_key' => $special_key) + $heading;
    $this->current = null;
    $this->trailing_h3 = null;
  }

  public function finish(): array {
    $sections = array();
    foreach ($this->sections as $section) {
      if ($section['kind'] === 'html') {
        $section['html'] = pageSeedTidy(implode("\n", $section['chunks']));
        unset($section['chunks']);
      }
      $section['title'] = trim(preg_replace('/\s+/', ' ', $section['title']));
      if ($section['kind'] === 'special' || $section['html'] !== '' || $section['title'] !== '') {
        $sections[] = $section;
      }
    }
    return pageContentAssignAnchors($sections);
  }
}

function pageSeedInnerHtml(DOMNode $node): string {
  $html = '';
  foreach ($node->childNodes as $child) {
    $html .= $node->ownerDocument->saveHTML($child);
  }
  return trim($html);
}

function pageSeedClasses(DOMElement $node): array {
  return preg_split('/\s+/', trim($node->getAttribute('class')), -1, PREG_SPLIT_NO_EMPTY);
}

function pageSeedTitle(DOMElement $heading): string {
  $title = pageSeedInnerHtml($heading);
  return in_array('ff', pageSeedClasses($heading), true) ? '<span class="ff">' . $title . '</span>' : $title;
}

function pageSeedHasSpecial(DOMElement $node): bool {
  foreach (array_keys(pageContentSpecialTags()) as $tag) {
    if ($node->getElementsByTagName($tag)->length > 0) {
      return true;
    }
  }
  return false;
}

function pageSeedContentDiv(DOMElement $node, PageSeed $seed): void {
  $extra = array_diff(pageSeedClasses($node), array('section-content'));
  if ($extra && !pageSeedHasSpecial($node)) {
    $seed->addChunk('<div class="' . implode(' ', $extra) . '">' . pageSeedInnerHtml($node) . '</div>');
  } else {
    pageSeedWalk($node, $seed);
  }
}

function pageSeedWalk(DOMNode $parent, PageSeed $seed): void {
  foreach (iterator_to_array($parent->childNodes) as $node) {
    if (!($node instanceof DOMElement)) {
      $text = trim($parent->ownerDocument->saveHTML($node));
      $text === '' || $seed->addChunk($text);
      continue;
    }
    $classes = pageSeedClasses($node);
    if ($node->nodeName === 'h2') {
      $seed->startSection(pageSeedTitle($node), $node->getAttribute('id'));
    } elseif ($node->nodeName === 'h3') {
      $seed->addChunk('<h3>' . pageSeedInnerHtml($node) . '</h3>', pageSeedInnerHtml($node));
    } elseif (isset(pageContentSpecialTags()[$node->nodeName])) {
      $seed->addSpecial(pageContentSpecialTags()[$node->nodeName]);
    } elseif ($node->nodeName === 'div' && in_array('section', $classes, true)) {
      $seed->setAnchor($node->getAttribute('id'));
      pageSeedWalk($node, $seed);
    } elseif ($node->nodeName === 'div' && in_array('section-content', $classes, true)) {
      pageSeedContentDiv($node, $seed);
    } else {
      $seed->addChunk(trim($parent->ownerDocument->saveHTML($node)));
    }
  }
}

function pageContentSeedSections(string $html): array {
  $doc = new DOMDocument();
  libxml_use_internal_errors(true);
  $doc->loadHTML('<?xml encoding="utf-8"?><body>' . $html . '</body>');
  $seed = new PageSeed();
  pageSeedWalk($doc->getElementsByTagName('body')->item(0), $seed);
  return $seed->finish();
}

function pageContentLegacyHtml(string $page): string {
  $file = $_SERVER['DOCUMENT_ROOT'] . "/secondary_page_html/$page.html";
  if (!is_file($file)) {
    throw new RuntimeException("$page: missing page file");
  }
  $raw = file_get_contents($file);
  return preg_match('#<template>(.*)</template>#s', $raw, $match) ? $match[1] : $raw;
}

function seedPageContent(mysqli $conn): void {
  foreach (array_keys(pageContentPages()) as $page) {
    writePageContent($conn, $page, '', pageContentSeedSections(pageContentLegacyHtml($page)));
  }
}
