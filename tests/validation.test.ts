import { test } from "node:test";
import assert from "node:assert/strict";

import {
  clamp,
  escapeHtml,
  isNonEmptyString,
  isValidEmail,
  isValidHttpUrl,
  isValidPhoneNumber,
  normalizeEmail,
  normalizeWhitespace,
  sanitizeFilename,
  sanitizeHttpUrl,
  toSlug,
} from "../src/lib/validation.ts";

test("normalizes whitespace and email addresses", () => {
  assert.equal(normalizeWhitespace("  hello   world \n"), "hello world");
  assert.equal(normalizeEmail("  User@Example.COM "), "user@example.com");
});

test("validates email addresses", () => {
  assert.equal(isValidEmail("hello@wishmeinvites.com"), true);
  assert.equal(isValidEmail("  hello@wishmeinvites.com  "), true);
  assert.equal(isValidEmail("hello@"), false);
  assert.equal(isValidEmail("not-an-email"), false);
  assert.equal(isValidEmail("hello@localhost"), false);
});

test("validates and sanitizes HTTP URLs", () => {
  assert.equal(isValidHttpUrl("https://wishmeinvites.com/templates"), true);
  assert.equal(isValidHttpUrl("http://localhost:3000"), true);
  assert.equal(isValidHttpUrl("javascript:alert(1)"), false);
  assert.equal(isValidHttpUrl("ftp://example.com/file"), false);
  assert.equal(isValidHttpUrl("not a url"), false);
  assert.equal(sanitizeHttpUrl(""), null);
  assert.equal(sanitizeHttpUrl("  https://wishmeinvites.com/blog?x=1  "), "https://wishmeinvites.com/blog?x=1");
  assert.equal(sanitizeHttpUrl("javascript:alert(1)"), null);
});

test("validates phone numbers by digit count", () => {
  assert.equal(isValidPhoneNumber("+91 98765 43210"), true);
  assert.equal(isValidPhoneNumber("12345"), false);
  assert.equal(isValidPhoneNumber("1234567890123456"), false);
  assert.equal(isValidPhoneNumber("1234567890123456", 10, 16), true);
});

test("creates URL-safe slugs", () => {
  assert.equal(toSlug("Café Wedding Invitation — 2026!"), "cafe-wedding-invitation-2026");
  assert.equal(toSlug("  Multiple   Spaces  "), "multiple-spaces");
  assert.equal(toSlug("___"), "");
});

test("sanitizes download filenames", () => {
  assert.equal(sanitizeFilename("WishmeInvites / Invitation: 2026"), "WishmeInvites-Invitation-2026");
  assert.equal(sanitizeFilename("../../etc/passwd"), "etc-passwd");
  assert.equal(sanitizeFilename("   "), "download");
  assert.equal(sanitizeFilename("...hidden..."), "hidden");
  assert.equal(sanitizeFilename("abcdef", "fallback", 3), "abc");
});

test("escapes HTML special characters", () => {
  assert.equal(
    escapeHtml(`<script>alert("x" & 'y')</script>`),
    "&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;"
  );
});

test("clamps values and rejects non-finite numbers", () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(99, 0, 10), 10);
  assert.equal(clamp(Number.NaN, 2, 10), 2);
});

test("detects non-empty strings", () => {
  assert.equal(isNonEmptyString("hello"), true);
  assert.equal(isNonEmptyString("   "), false);
  assert.equal(isNonEmptyString(null), false);
});
