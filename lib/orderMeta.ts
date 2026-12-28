// Order constants and types shared by server and client code.
import { site } from "@/content/site";

export const ORDER_STATUSES = ["placed", "confirmed", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_METHODS = ["Cash on delivery", "Whish"] as const;
export const ZONES: string[] = site.deliveryZones.map((z) => z.zone);

export interface OrderItem {
  /** null when the product is no longer sold. */
  slug: string | null;
  name: string;
  brand: string | null;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  /** Short reference to say on the phone, e.g. "3F2A91BC". */
  number: string;
  name: string;
  zone: string;
  address: string;
  payment: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  /** 0 when hader has no fee set: the pharmacist confirms it. */
  delivery: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

/** "Pure Encapsulations Zinc 30", but just "Maxiflora" when the name already starts with the brand. */
export const itemTitle = (i: { brand: string | null; name: string }) =>
  i.brand && !i.name.toLowerCase().startsWith(i.brand.toLowerCase()) ? `${i.brand} ${i.name}` : i.name;
