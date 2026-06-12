/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'super_admin' | 'manager' | 'operator' | 'kasir';

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  isActive: boolean;
}

export type PaperSize = 'A4' | 'F4' | 'Letter' | 'Legal' | 'A3';
export type PrintColor = 'bw' | 'color'; // bw = Hitam Putih, color = Berwarna
export type PrintMode = 'single' | 'double'; // single = Single Side, double = Duplex
export type PrintOrientation = 'portrait' | 'landscape';

export interface DocumentSettings {
  paperSize: PaperSize;
  colorMode: PrintColor;
  printMode: PrintMode;
  orientation: PrintOrientation;
  copies: number;
  pagesRange: 'all' | 'custom';
  customPages?: string; // e.g. "1-5, 8"
  totalPages: number;
}

export type PhotoSize = '2R' | '3R' | '4R' | '5R' | '6R' | '8R' | '10R' | 'custom';
export type PhotoPaperType = 'glossy' | 'matte';

export interface PhotoSettings {
  size: PhotoSize;
  paperType: PhotoPaperType;
  copies: number;
}

export type PrintServiceType = 'document' | 'photo';

export interface UploadedFile {
  id: string;
  name: string;
  size: number; // in bytes
  type: string; // mime-type
  previewUrl?: string;
  totalPages?: number; // specifically for PDF/Docs
}

export interface OrderItem {
  id: string;
  fileId: string;
  fileName: string;
  serviceType: PrintServiceType;
  documentSettings?: DocumentSettings;
  photoSettings?: PhotoSettings;
  subtotal: number;
}

export type OrderStatus =
  | 'waiting_payment'  // Menunggu Pembayaran
  | 'waiting_process'  // Menunggu Proses
  | 'printing'         // Sedang Dicetak
  | 'completed'        // Selesai
  | 'collected'        // Sudah Diambil
  | 'cancelled';       // Dibatalkan

export type PaymentStatus =
  | 'pending'          // Pending
  | 'waiting_verification' // Menunggu Verifikasi
  | 'paid'             // Lunas
  | 'failed';          // Gagal

export type PaymentMethod = 'cash' | 'qris' | 'transfer';

export interface Customer {
  name: string;
  phone: string;
  email?: string;
}

export interface PaymentDetails {
  method: PaymentMethod;
  status: PaymentStatus;
  amountPaid: number;
  paymentTime?: string;
  qrisCode?: string; // Simulated QRIS code string or image Url
  bankName?: string;
  accountNumber?: string;
  receiptUrl?: string; // simulated base64 uploaded transfer receipt
}

export interface Order {
  id: string; // Order code e.g. ORD-20260612-001
  queueNumber: string; // e.g., Q-005
  customer: Customer;
  items: OrderItem[];
  totalPrice: number;
  status: OrderStatus;
  payment: PaymentDetails;
  createdAt: string;
  updatedAt: string;
}

// Pricing Rules & Settings
export interface PriceList {
  id: string;
  category: 'document' | 'photo' | 'laminating' | 'jilid';
  name: string; // description, e.g. "Kertas A4", "Hitam Putih (BW)", "Laminating A4"
  key: string;  // internal code keys
  price: number;
}

export interface NotificationLog {
  id: string;
  orderId: string;
  customerName: string;
  phone: string;
  status: OrderStatus | 'payment_received';
  message: string;
  sentAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  username: string;
  role: UserRole;
  action: string;
  details: string;
  timestamp: string;
}

export interface WebhookMessage {
  id: string;
  phone: string;
  text: string;
  status: 'sent' | 'pending';
}
