"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { PAYMENT_METHODS, ZONES, createOrder, ordersForUser, resolveLines, type Order } from "@/lib/orders";
import { toE164 } from "@/lib/phone";

export type PlaceOrderResult = { ok: true; order: Order } | { ok: false; error: string; field?: string; saveFailed?: boolean };

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export async function placeOrder(form: {
  key: string;
  name: string;
  phone: string;
  zone: string;
  address: string;
  notes: string;
  payment: string;
  lines: { slug: string; qty: number }[];
}): Promise<PlaceOrderResult> {
  const name = clip(form.name, 120);
  const phone = toE164(clip(form.phone, 40));
  const zone = clip(form.zone, 60);
  const address = clip(form.address, 400);
  const notes = clip(form.notes, 600);
  const payment = clip(form.payment, 40);

  if (name.length < 2) return { ok: false, field: "name", error: "Enter the name for the delivery." };
  if (!phone) return { ok: false, field: "phone", error: "Enter a phone number we can call or WhatsApp, with the country code if it isn’t Lebanese." };
  if (!ZONES.includes(zone)) return { ok: false, field: "zone", error: "Choose a delivery area." };
  if (address.length < 5) return { ok: false, field: "address", error: "Enter the delivery address — street, building and floor." };
  if (!(PAYMENT_METHODS as readonly string[]).includes(payment)) return { ok: false, field: "payment", error: "Choose how you’d like to pay." };

  const refused = (problems: string[]) => ({ ok: false as const, error: [...new Set(problems)].join(" ") + " Update your bag and try again." });
  try {
    // hader returns the existing order for a key it has seen, so only a real random one is accepted.
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(form.key)) throw new Error("bad order key");
    const { items, problems } = await resolveLines(Array.isArray(form.lines) ? form.lines : []);
    if (problems.length) return refused(problems);
    if (!items.length) return { ok: false, error: "Your bag is empty." };

    const { userId } = await auth();
    const email = userId ? ((await currentUser())?.primaryEmailAddress?.emailAddress ?? null) : null;
    const res = await createOrder({
      idempotencyKey: `web_${form.key}`,
      customer: { name, phone, email },
      customerRef: userId ?? null,
      items,
      fields: { address, area: zone, payment, ...(notes ? { notes } : {}) },
    });
    return "order" in res ? { ok: true, order: res.order } : refused(res.problems);
  } catch (e) {
    console.error("[placeOrder]", e);
    return { ok: false, saveFailed: true, error: "We couldn’t save your order. Try again, or send it to our pharmacist on WhatsApp." };
  }
}

export async function myOrders(): Promise<Order[] | null> {
  const { userId } = await auth();
  if (!userId) return null;
  return ordersForUser(userId);
}
