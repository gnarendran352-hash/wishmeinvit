import { test } from "node:test";
import assert from "node:assert/strict";

import {
  formatMessage,
  generateSampleCSV,
  generateWhatsAppLink,
  normalizePhone,
  parseCSV,
  validatePhone,
} from "../src/lib/whatsapp.ts";

test("parseCSV parses quoted fields, CRLF line endings, and BOM", () => {
  const csv = [
    "\uFEFFName,Phone,Relationship",
    'John Smith,+1 234 567 890,Family',
    '"Doe, Jane",9876543210,"Friend, College"',
    '"Bob ""The Builder"" Wilson",+44 7700 900123,Colleague',
  ].join("\r\n");

  const guests = parseCSV(csv);

  assert.equal(guests.length, 3);
  assert.equal(guests[0].name, "John Smith");
  assert.equal(guests[0].phone, "+1234567890");
  assert.equal(guests[0].relationship, "Family");
  assert.equal(guests[1].name, "Doe, Jane");
  assert.equal(guests[1].phone, "+919876543210");
  assert.equal(guests[1].relationship, "Friend, College");
  assert.equal(guests[2].name, 'Bob "The Builder" Wilson');
  assert.equal(guests[2].phone, "+447700900123");
});

test("parseCSV deduplicates guests by normalized phone number", () => {
  const csv = [
    "Name,Mobile",
    "Alice,+91 98765 43210",
    "Alicia,9876543210",
    "Bob,98765 00000",
  ].join("\n");

  const guests = parseCSV(csv);

  assert.equal(guests.length, 2);
  assert.equal(guests[0].name, "Alice");
  assert.equal(guests[1].name, "Bob");
});

test("parseCSV skips blank rows and rejects missing required columns", () => {
  assert.deepEqual(parseCSV("Name,Phone\n\n   \n"), []);
  assert.deepEqual(parseCSV(""), []);
  assert.throws(
    () => parseCSV("Name,Email\nAlice,alice@example.com"),
    /Name.*Phone/
  );
});

test("normalizePhone handles common country and trunk prefixes", () => {
  assert.equal(normalizePhone("9876543210"), "+919876543210");
  assert.equal(normalizePhone("09876543210"), "+919876543210");
  assert.equal(normalizePhone("919876543210"), "+919876543210");
  assert.equal(normalizePhone("0091 98765 43210"), "+919876543210");
  assert.equal(normalizePhone("+1 (234) 567-8901"), "+12345678901");
  assert.equal(normalizePhone(""), "");
});

test("validatePhone checks digit length boundaries", () => {
  assert.equal(validatePhone("+91 98765 43210"), true);
  assert.equal(validatePhone("123456789"), false);
  assert.equal(validatePhone("1234567890123456"), false);
});

test("formatMessage replaces placeholders safely", () => {
  const template = {
    id: "t",
    name: "Test",
    body: "Hi {{GuestName}}, view {{InvitationURL}}. Love, {{BrideName}} & {{GroomName}}.",
  };
  const guest = {
    id: "g",
    name: "A$&B",
    phone: "+919876543210",
    status: "pending" as const,
  };

  const message = formatMessage(
    template,
    guest,
    "https://example.com/card/abc",
    "Asha",
    "Arun"
  );

  assert.equal(
    message,
    "Hi A$&B, view https://example.com/card/abc. Love, Asha & Arun."
  );
});

test("generateWhatsAppLink normalizes phone and encodes message", () => {
  const link = generateWhatsAppLink(
    "98765 43210",
    "Hello & welcome! https://example.com/a?b=1"
  );

  assert.equal(
    link,
    "https://wa.me/919876543210?text=Hello%20%26%20welcome!%20https%3A%2F%2Fexample.com%2Fa%3Fb%3D1"
  );
});

test("generateSampleCSV includes required headers", () => {
  const csv = generateSampleCSV();
  assert.match(csv, /^Name,Phone,Relationship/);
});
