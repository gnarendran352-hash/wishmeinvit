/* ========================================
   WEDDINGCRAFT - WHATSAPP INTEGRATION
   Guest list parsing and message sending
   ======================================== */

import type { Guest, MessageTemplate } from "./types";
import { v4 as uuidv4 } from "uuid";

/**
 * Parse CSV content into guest list
 */
export function parseCSV(csvContent: string): Guest[] {
  const lines = csvContent
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCSVLine(lines[0]).map((h) => h.trim().toLowerCase());
  const nameIdx = headers.findIndex((h) => h.includes("name"));
  const phoneIdx = headers.findIndex((h) => h.includes("phone") || h.includes("mobile") || h.includes("number"));
  const relIdx = headers.findIndex((h) => h.includes("relation") || h.includes("group"));

  if (nameIdx === -1 || phoneIdx === -1) {
    throw new Error("CSV must contain 'Name' and 'Phone' columns");
  }

  const guests: Guest[] = [];
  const seenPhones = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const name = cols[nameIdx]?.trim();
    const phone = normalizePhone(cols[phoneIdx]?.trim() || "");
    const relationship = relIdx >= 0 ? cols[relIdx]?.trim() : undefined;

    if (!name || !phone) continue;

    // Duplicate removal
    if (seenPhones.has(phone)) continue;
    seenPhones.add(phone);

    guests.push({
      id: uuidv4(),
      name,
      phone,
      relationship,
      status: "pending",
    });
  }

  return guests;
}

/**
 * Parse a single CSV line handling quoted values and escaped quotes
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);

  return result;
}

/**
 * Normalize phone number to international format
 */
export function normalizePhone(phone: string): string {
  let cleaned = phone.replace(/[^\d+]/g, "");

  if (cleaned.startsWith("+")) {
    cleaned = "+" + cleaned.slice(1).replace(/\+/g, "");
  } else {
    cleaned = cleaned.replace(/\+/g, "");
  }

  if (cleaned.startsWith("00")) {
    cleaned = "+" + cleaned.slice(2);
  }

  if (!cleaned.startsWith("+")) {
    if (cleaned.length === 10) {
      cleaned = "+91" + cleaned;
    } else if (cleaned.length === 11 && cleaned.startsWith("0")) {
      cleaned = "+91" + cleaned.slice(1);
    } else if (cleaned.length === 12 && cleaned.startsWith("91")) {
      cleaned = "+" + cleaned;
    }
  }

  return cleaned;
}

/**
 * Validate phone number format
 */
export function validatePhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Format message with variables
 */
export function formatMessage(
  template: MessageTemplate,
  guest: Guest,
  invitationUrl: string,
  brideName: string = "Bride",
  groomName: string = "Groom"
): string {
  return template.body
    .replace(/\{\{GuestName\}\}/g, () => guest.name)
    .replace(/\{\{InvitationURL\}\}/g, () => invitationUrl)
    .replace(/\{\{BrideName\}\}/g, () => brideName)
    .replace(/\{\{GroomName\}\}/g, () => groomName);
}

/**
 * Send WhatsApp message via web link (demo mode)
 * In production, this would use Twilio/Meta API
 */
export function generateWhatsAppLink(phone: string, message: string): string {
  const encodedMessage = encodeURIComponent(message);
  const cleanPhone = normalizePhone(phone).replace(/\D/g, "");
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}

/**
 * Simulate bulk send (demo mode)
 * Returns a generator for progress tracking
 */
export async function* bulkSendMessages(
  guests: Guest[],
  template: MessageTemplate,
  invitationUrl: string,
  brideName: string,
  groomName: string
): AsyncGenerator<{
  guest: Guest;
  success: boolean;
  error?: string;
  message: string;
  progress: number;
}> {
  for (let i = 0; i < guests.length; i++) {
    const guest = guests[i];

    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 1000));

    const message = formatMessage(template, guest, invitationUrl, brideName, groomName);

    // Simulate success/failure (95% success rate in demo)
    const success = Math.random() > 0.05;

    // In production, this would call Twilio API:
    // const result = await twilioClient.messages.create({
    //   body: message,
    //   from: 'whatsapp:+14155238886',
    //   to: `whatsapp:${guest.phone}`
    // });

    yield {
      guest: {
        ...guest,
        status: success ? "sent" : "failed",
        sentAt: success ? new Date().toISOString() : undefined,
        error: success ? undefined : "Simulated failure - demo mode",
      },
      success,
      error: success ? undefined : "Demo mode - configure Twilio for real sending",
      message,
      progress: ((i + 1) / guests.length) * 100,
    };
  }
}

/**
 * Generate sample CSV content for download
 */
export function generateSampleCSV(): string {
  return `Name,Phone,Relationship
John Smith,+1234567890,Family
Jane Doe,+0987654321,Friend
Bob Wilson,+1122334455,Colleague`;
}
