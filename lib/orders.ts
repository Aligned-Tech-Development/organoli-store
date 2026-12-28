// Orders live in hader.ai: placed with POST /storefront/orders (scope write:orders),
// read back per customer with GET /storefront/orders (scope read:orders). Staff manage
// them on hader's Orders page. Server-only.
import { getCatalog, type Catalog } from "./catalog";
import { canBuy } from "./format";
import { fromMinor, haderFetch } from "./hader";
import type { Order, OrderStatus } from "./orderMeta";

export * from "./orderMeta";

interface HaderOrder {
  id: string;
  number: string;
  status: "new" | "confirmed" | "completed" | "cancelled";
  currency: string;
  subtotalMinor: number;
  discountMinor: number;
  deliveryMinor: number;
  totalMinor: number;
  customerName: string | null;
  fields: { key: string; value: string | number | boolean | null }[];
  items: { sku: string | null; name: string; quantity: number; unitPriceMinor: number }[];
  createdAt: string;
}

const STATUS: Record<HaderOrder["status"], OrderStatus> = { new: "placed", confirmed: "confirmed", completed: "delivered", cancelled: "cancelled" };

function toOrder(o: HaderOrder, catalog: Catalog): Order {
  const field = (key: string) => o.fields.find((f) => f.key === key)?.value?.toString() ?? "";
  const money = (minor: number) => fromMinor(minor, o.currency);
  return {
    id: o.id,
    number: o.number,
    name: o.customerName ?? "",
    zone: field("area"),
    address: field("address"),
    payment: field("payment"),
    // Names and photos come from today's catalogue; a product no longer sold keeps the name it was ordered under.
    items: o.items.map((i) => {
      const p = i.sku ? catalog.getBySku(i.sku) : null;
      return { slug: p?.slug ?? null, name: p?.name ?? i.name, brand: p?.brand ?? null, price: money(i.unitPriceMinor), qty: i.quantity };
    }),
    subtotal: money(o.subtotalMinor),
    discount: money(o.discountMinor),
    delivery: money(o.deliveryMinor),
    total: money(o.totalMinor),
    status: STATUS[o.status],
    createdAt: o.createdAt,
  };
}

/** Cart lines → hader SKUs, with a message for each line that can't be sold. */
export async function resolveLines(lines: { slug: string; qty: number }[]) {
  const catalog = await getCatalog();
  const items: { sku: string; quantity: number }[] = [];
  const problems: string[] = [];
  for (const l of lines.slice(0, 50)) {
    const p = catalog.getProduct(l.slug);
    if (!p) problems.push("One of the products in your bag is no longer sold.");
    else if (!canBuy(p)) problems.push(unavailable(p));
    else items.push({ sku: p.sku ?? p.slug, quantity: Math.min(20, Math.max(1, Math.floor(Number(l.qty) || 0))) });
  }
  return { items, problems };
}

const unavailable = (p: { brand: string | null; name: string }) => `${p.brand ? `${p.brand} ` : ""}${p.name} is not available right now.`;

export interface NewOrder {
  /** Same key, same order: a retry after a lost answer never creates a second one. */
  idempotencyKey: string;
  customer: { name: string; phone: string; email: string | null };
  /** The Clerk user id; null for a guest. */
  customerRef: string | null;
  items: { sku: string; quantity: number }[];
  fields: Record<string, string>;
}

/** Something about the order the customer can fix; anything else throws. */
export type CreateOrderResult = { order: Order } | { problems: string[] };

export async function createOrder(input: NewOrder): Promise<CreateOrderResult> {
  const res = await haderFetch("/storefront/orders", { method: "POST", body: JSON.stringify(input) });
  const catalog = await getCatalog();
  if (res.ok) return { order: toOrder(((await res.json()) as { data: HaderOrder }).data, catalog) };

  const text = await res.text();
  if (res.status === 422) {
    const d = (JSON.parse(text) as { error: { details?: { reason?: string; lines?: { sku: string }[]; minOrderMinor?: number; currency?: string } } }).error.details;
    if (d?.reason === "lines" && d.lines)
      return {
        problems: d.lines.map((l) => {
          const p = catalog.getBySku(l.sku);
          return p ? unavailable(p) : "One of the products in your bag is no longer sold.";
        }),
      };
    if (d?.reason === "below_min" && d.minOrderMinor) return { problems: [`The minimum order is $${fromMinor(d.minOrderMinor, d.currency ?? "USD")}.`] };
  }
  throw new Error(`hader refused the order: ${res.status} ${text.slice(0, 300)}`);
}

export async function ordersForUser(userId: string): Promise<Order[]> {
  const res = await haderFetch(`/storefront/orders?limit=100&customerRef=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`hader answered ${res.status} for a customer's orders: ${(await res.text()).slice(0, 300)}`);
  const catalog = await getCatalog();
  return ((await res.json()) as { data: HaderOrder[] }).data.map((o) => toOrder(o, catalog));
}
