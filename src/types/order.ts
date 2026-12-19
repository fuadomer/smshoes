export type PaymentMethod = "cash" | "ebirr" | "kaafi" | "cbe";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  productId: string;
  productName: string;
  slug: string;
  imageUrl: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  address: string;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  paymentProofUrl: string;
  isPaid?: boolean;
  paidAt?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}
