/**
 * Shared test fixtures. Values are illustrative — production data comes
 * from the shop_settings table.
 */

import type { Conversation, Lead, ShopSettings, Ticket } from "@/ports/types";

const split = [
  { open: "10:00", close: "14:00" },
  { open: "17:00", close: "21:00" },
];

export function makeShopSettings(overrides: Partial<ShopSettings> = {}): ShopSettings {
  return {
    shop_name: "Test Computers and Services",
    short_name: "Test Computers",
    tagline: "The Test Shop",
    quality_policy: "",
    owner_name: "Asha Owner",
    founded_year: 2012,
    phone_mobile: "+919000000001",
    phone_landline: "022-0000000",
    email: "shop@example.com",
    address_street: "Shop 1, Test Road",
    address_locality: "Testnagar",
    address_region: "Maharashtra",
    postal_code: "400001",
    country: "IN",
    latitude: 19.1,
    longitude: 73.1,
    service_area: "Testnagar",
    time_zone: "Asia/Kolkata",
    brand_partners: ["Dell", "HP"],
    instagram_url: null,
    facebook_url: null,
    assistant_enabled: true,
    weekly_hours: {
      mon: [{ open: "10:00", close: "13:00" }],
      tue: split,
      wed: split,
      thu: split,
      fri: split,
      sat: split,
      sun: split,
    },
    updated_at: "2026-09-01T00:00:00Z",
    ...overrides,
  };
}

export function makeLead(overrides: Partial<Lead> = {}): Lead {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    conversation_id: null,
    suggested_product_id: null,
    customer_name: "Priya Sharma",
    customer_phone: "+919876543210",
    intent: "laptop for college",
    requirements: { budget: "50000", useCase: "engineering" },
    notes: null,
    owner_notes: null,
    status: "new",
    created_at: "2026-09-22T08:30:00Z",
    updated_at: "2026-09-22T08:30:00Z",
    ...overrides,
  };
}

export function makeTicket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    conversation_id: null,
    customer_name: "Rohan Patil",
    customer_phone: "+919812345678",
    device_type: "printer",
    brand_model: "HP LaserJet",
    problem_description: "Shows offline even after restart",
    urgency: "medium",
    estimated_price_min: null,
    estimated_price_max: null,
    preferred_time: null,
    is_installation: false,
    status: "new",
    owner_notes: null,
    created_at: "2026-09-22T08:30:00Z",
    updated_at: "2026-09-22T08:30:00Z",
    ...overrides,
  };
}

export function makeConversation(overrides: Partial<Conversation> = {}): Conversation {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    session_id: "44444444-4444-4444-8444-444444444444",
    messages: [
      { role: "user", content: "Need a laptop for college", timestamp: "2026-09-22T08:29:00Z" },
      { role: "assistant", content: "What's your budget?", timestamp: "2026-09-22T08:29:05Z" },
    ],
    language: "en",
    detected_intent: null,
    message_count: 2,
    customer_name: null,
    customer_phone: null,
    created_at: "2026-09-22T08:29:00Z",
    updated_at: "2026-09-22T08:30:00Z",
    ...overrides,
  };
}
