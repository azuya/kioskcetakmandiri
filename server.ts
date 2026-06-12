/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { 
  Order, 
  OrderItem, 
  OrderStatus, 
  PaymentStatus, 
  PriceList, 
  ActivityLog, 
  NotificationLog, 
  User,
  UserRole
} from './src/types.js';

const app = express();
const PORT = 3000;
const DB_PATH = path.join(process.cwd(), 'database.json');

app.use(express.json({ limit: '10mb' }));

const INITIAL_USERS: User[] = [
  { id: '1', username: 'admin', name: 'Budi Santoso', role: 'super_admin', isActive: true },
  { id: '2', username: 'manager', name: 'Siti Rahma', role: 'manager', isActive: true },
  { id: '3', username: 'operator', name: 'Joko Widodo', role: 'operator', isActive: true },
  { id: '4', username: 'kasir', name: 'Dewi Lestari', role: 'kasir', isActive: true }
];

const DEFAULT_PRICING: PriceList[] = [
  // Document base sizes
  { id: 'p1', category: 'document', name: 'Kertas A4', key: 'A4', price: 500 },
  { id: 'p2', category: 'document', name: 'Kertas F4 / Folio', key: 'F4', price: 600 },
  { id: 'p3', category: 'document', name: 'Kertas Letter', key: 'Letter', price: 500 },
  { id: 'p4', category: 'document', name: 'Kertas Legal', key: 'Legal', price: 700 },
  { id: 'p5', category: 'document', name: 'Kertas A3', key: 'A3', price: 1500 },
  // Document print modes
  { id: 'p6', category: 'document', name: 'Hitam Putih (BW)', key: 'bw', price: 500 },
  { id: 'p7', category: 'document', name: 'Berwarna (Color)', key: 'color', price: 1500 },
  { id: 'p8', category: 'document', name: 'Cetak Duplex / Bolak-balik', key: 'duplex', price: 300 },
  // Photo Sizes
  { id: 'p9', category: 'photo', name: 'Foto 2R', key: '2R', price: 1000 },
  { id: 'p10', category: 'photo', name: 'Foto 3R', key: '3R', price: 1500 },
  { id: 'p11', category: 'photo', name: 'Foto 4R', key: '4R', price: 2000 },
  { id: 'p12', category: 'photo', name: 'Foto 5R', key: '5R', price: 3000 },
  { id: 'p13', category: 'photo', name: 'Foto 6R', key: '6R', price: 4500 },
  { id: 'p14', category: 'photo', name: 'Foto 8R', key: '8R', price: 6000 },
  { id: 'p15', category: 'photo', name: 'Foto 10R', key: '10R', price: 8000 },
  { id: 'p16', category: 'photo', name: 'Foto Custom size', key: 'custom', price: 10000 },
  // Photo papers
  { id: 'p17', category: 'photo', name: 'Kertas Glossy Premium', key: 'glossy', price: 500 },
  { id: 'p18', category: 'photo', name: 'Kertas Matte / Doff', key: 'matte', price: 700 },
  // Laminating
  { id: 'p19', category: 'laminating', name: 'Laminating A4', key: 'A4', price: 4000 },
  { id: 'p20', category: 'laminating', name: 'Laminating F4', key: 'F4', price: 5000 },
  { id: 'p21', category: 'laminating', name: 'Laminating A3', key: 'A3', price: 10000 },
  // Jilid
  { id: 'p22', category: 'jilid', name: 'Jilid Soft Cover', key: 'soft', price: 10000 },
  { id: 'p23', category: 'jilid', name: 'Jilid Hard Cover', key: 'hard', price: 25000 }
];

const INITIAL_ORDERS: Order[] = [
  {
    id: 'PRT-20260611-001',
    queueNumber: 'Q-001',
    customer: { name: 'Andi Wijaya', phone: '081234567890', email: 'andi@example.com' },
    items: [
      {
        id: 'item-1',
        fileId: 'file-101',
        fileName: 'Laporan_Keuangan_Q1.pdf',
        serviceType: 'document',
        documentSettings: {
          paperSize: 'A4',
          colorMode: 'color',
          printMode: 'single',
          orientation: 'portrait',
          copies: 2,
          pagesRange: 'all',
          totalPages: 10
        },
        subtotal: 40000 // (500 + 1500) * 10 * 2
      }
    ],
    totalPrice: 40000,
    status: 'completed',
    payment: {
      method: 'cash',
      status: 'paid',
      amountPaid: 40000,
      paymentTime: '2026-06-11T14:30:00Z'
    },
    createdAt: '2026-06-11T14:15:00Z',
    updatedAt: '2026-06-11T14:35:00Z'
  },
  {
    id: 'PRT-20260611-002',
    queueNumber: 'Q-002',
    customer: { name: 'Rina Kartika', phone: '089876543210' },
    items: [
      {
        id: 'item-2',
        fileId: 'file-102',
        fileName: 'PasFoto_Terbaru.png',
        serviceType: 'photo',
        photoSettings: {
          size: '4R',
          paperType: 'glossy',
          copies: 4
        },
        subtotal: 10000 // (2000 + 500) * 4
      }
    ],
    totalPrice: 10000,
    status: 'collected',
    payment: {
      method: 'qris',
      status: 'paid',
      amountPaid: 10000,
      paymentTime: '2026-06-11T15:10:00Z',
      qrisCode: '00020101021226300010ID.CO.QRIS.WWW011893600002001235123452045812530336054000100005802ID5918KioskCetakMandiri6006Jakarta6105123456304E67A'
    },
    createdAt: '2026-06-11T15:02:00Z',
    updatedAt: '2026-06-11T16:00:00Z'
  },
  {
    id: 'PRT-20260612-001',
    queueNumber: 'Q-003',
    customer: { name: 'Doni Pratama', phone: '085511223344', email: 'doni.pratama@email.com' },
    items: [
      {
        id: 'item-3',
        fileId: 'file-103',
        fileName: 'Tugas_Kuliah_Kearsipan.docx',
        serviceType: 'document',
        documentSettings: {
          paperSize: 'F4',
          colorMode: 'bw',
          printMode: 'double',
          orientation: 'portrait',
          copies: 1,
          pagesRange: 'all',
          totalPages: 15
        },
        subtotal: 12300 // (600 + 500) * 15 - (approx logic paper pricing) F4 Paper (600) + BW (500) + Duplex penalty (300)? Per lembar: paper + bw + duplex = 1400. 15 * 1400 = 21000. Let's make it fixed subtotal
      }
    ],
    totalPrice: 21000,
    status: 'printing',
    payment: {
      method: 'transfer',
      status: 'paid',
      amountPaid: 21000,
      bankName: 'Bank BCA',
      accountNumber: '8830129381',
      paymentTime: '2026-06-12T08:15:00Z',
      receiptUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
    },
    createdAt: '2026-06-12T08:00:00Z',
    updatedAt: '2026-06-12T08:20:00Z'
  },
  {
    id: 'PRT-20260612-002',
    queueNumber: 'Q-004',
    customer: { name: 'Sinta Permata', phone: '087788990011' },
    items: [
      {
        id: 'item-4',
        fileId: 'file-104',
        fileName: 'Sertifikat_Pelatihan_Web.pdf',
        serviceType: 'document',
        documentSettings: {
          paperSize: 'A3',
          colorMode: 'color',
          printMode: 'single',
          orientation: 'landscape',
          copies: 3,
          pagesRange: 'all',
          totalPages: 1
        },
        subtotal: 9000 // (A3 Paper size 1500 + Color 1500) * 1 * 3 = 9000
      }
    ],
    totalPrice: 9000,
    status: 'waiting_process',
    payment: {
      method: 'cash',
      status: 'pending',
      amountPaid: 0
    },
    createdAt: '2026-06-12T10:10:00Z',
    updatedAt: '2026-06-12T10:10:00Z'
  },
  {
    id: 'PRT-20260612-003',
    queueNumber: 'Q-005',
    customer: { name: 'Wahyu Ramadhan', phone: '081299887766' },
    items: [
      {
        id: 'item-5',
        fileId: 'file-105',
        fileName: 'Kenangan_Wisuda_SMA.jpg',
        serviceType: 'photo',
        photoSettings: {
          size: '10R',
          paperType: 'matte',
          copies: 2
        },
        subtotal: 17400 // (10R Size 8000 + Matte 700) * 2 = 17400
      }
    ],
    totalPrice: 17400,
    status: 'waiting_payment',
    payment: {
      method: 'qris',
      status: 'pending',
      amountPaid: 0,
      qrisCode: '00020101021226300010ID.CO.QRIS.WWW011893600002001235123452045812530336054000174005802ID5918KioskCetakMandiri6006Jakarta6105123456304E67A'
    },
    createdAt: '2026-06-12T11:45:00Z',
    updatedAt: '2026-06-12T11:45:00Z'
  }
];

// Initialize JSON database
function loadDatabase() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Error loading database, resetting default', err);
  }
  const defaultDB = {
    users: INITIAL_USERS,
    priceLists: DEFAULT_PRICING,
    orders: INITIAL_ORDERS,
    notifications: [] as NotificationLog[],
    logs: [
      {
        id: 'log-1',
        userId: '1',
        username: 'admin',
        role: 'super_admin' as UserRole,
        action: 'INITIALIZE',
        details: 'Merestart sistem database mandiri',
        timestamp: new Date().toISOString()
      }
    ] as ActivityLog[]
  };
  saveDatabase(defaultDB);
  return defaultDB;
}

function saveDatabase(data: any) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving database', err);
  }
}

// Ensure the database is loaded
let db = loadDatabase();

// Format WhatsApp notification mock
function simulateWhatsAppNotification(phone: string, customerName: string, status: OrderStatus | 'payment_received', orderId: string, total: number, queue: string) {
  let message = `*Kiosk Cetak Mandiri*\n\nHalo Kak *${customerName}*,\n`;
  if (status === 'waiting_payment') {
    message += `Pesanan Anda dengan Kode *${orderId}* (No. Antrean: *${queue}*) telah berhasil dibuat.\n\nTotal Tagihan: *Rp ${total.toLocaleString('id-ID')}*\nSilakan lakukan pembayaran sesuai metode yang Anda pilih di Layanan Kiosk.`;
  } else if (status === 'payment_received') {
    message += `Pembayaran sebesar *Rp ${total.toLocaleString('id-ID')}* untuk Pesanan *${orderId}* telah berhasil diterima/lunas. Pesanan Anda kini masuk ke dalam antrean produksi.\n\nNo. Antrean Anda: *${queue}*`;
  } else if (status === 'waiting_process') {
    message += `Pesanan dengan Kode *${orderId}* sedang menunggu verifikasi file dari operator.`;
  } else if (status === 'printing') {
    message += `Kabar baik! File Anda untuk Pesanan *${orderId}* sedang dalam *Proses Cetak/Produksi* oleh tim operator kami. Mohon ditunggu ya!`;
  } else if (status === 'completed') {
    message += `Pesanan dengan Kode *${orderId}* (No. Antrean: *${queue}*) telah *Selesai Dicetak*! ✨\n\nSilakan tunjukkan pesan ini atau sebutkan No. Antrean ke kasir/operator untuk pengambilan pesanan Anda. Terima kasih!`;
  } else if (status === 'collected') {
    message += `Pesanan *${orderId}* telah *Diambil/Diserahkan* kepada pemesan. Terima kasih telah mencetak menggunakan KIOSK Layanan Mandiri kami!`;
  } else if (status === 'cancelled') {
    message += `Pesanan Anda *${orderId}* telah dinonaktifkan atau *Dibatalkan* oleh sistem/admin. Silakan hubungi petugas kasir jika ada kendala.`;
  }

  const notification: NotificationLog = {
    id: 'notif-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    orderId,
    customerName,
    phone,
    status,
    message,
    sentAt: new Date().toISOString()
  };

  db.notifications.unshift(notification);
  saveDatabase(db);
  console.log(`[WhatsApp Simulated Webhook] Sent to +${phone}: "${message}"`);
}

function addActivityLog(userId: string, action: string, details: string) {
  const user = db.users.find(u => u.id === userId) || { username: 'Kiosk', role: 'operator' as UserRole };
  const log: ActivityLog = {
    id: 'log-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    userId,
    username: user.username,
    role: user.role as UserRole,
    action,
    details,
    timestamp: new Date().toISOString()
  };
  db.logs.unshift(log);
  saveDatabase(db);
}

// APIs

// 1. Price List endpoints
app.get('/api/price-list', (req, res) => {
  res.json(db.priceLists);
});

app.put('/api/price-list', (req, res) => {
  const { updatedPrices, userId } = req.body;
  if (!Array.isArray(updatedPrices)) {
    return res.status(400).json({ error: 'Data harus berupa array harga' });
  }

  db.priceLists = db.priceLists.map(original => {
    const updated = updatedPrices.find((u: any) => u.id === original.id);
    return updated ? { ...original, price: Number(updated.price) } : original;
  });

  saveDatabase(db);
  addActivityLog(userId || '1', 'UPDATE_PRICE_LIST', `Mengupdate daftar harga cetak`);
  res.json({ message: 'Daftar harga berhasil diperbarui!', data: db.priceLists });
});

// 2. Orders endpoints
app.get('/api/orders', (req, res) => {
  res.json(db.orders);
});

app.post('/api/orders', (req, res) => {
  const { customer, items, paymentMethod } = req.body;

  if (!customer?.name || !customer?.phone) {
    return res.status(400).json({ error: 'Nama dan Nomor HP wajib diisi' });
  }

  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'Daftar item cetak tidak boleh kosong' });
  }

  const dateNow = new Date();
  const dateStr = dateNow.toISOString().slice(0, 10).replace(/-/g, '');
  const dayOrders = db.orders.filter(o => o.id.startsWith(`PRT-${dateStr}`));
  const dailyCount = dayOrders.length + 1;
  const orderId = `PRT-${dateStr}-${String(dailyCount).padStart(3, '0')}`;
  const queueNumber = `Q-${String(db.orders.length + 1).padStart(3, '0')}`;

  const totalPrice = items.reduce((sum: number, it: OrderItem) => sum + it.subtotal, 0);

  // Set initial status of order and payment
  let orderStatus: OrderStatus = 'waiting_payment';
  let paymentStatus: PaymentStatus = 'pending';
  let qrisCode = '';

  if (paymentMethod === 'qris') {
    // Generate valid static mock-QRIS code payload with correct amount
    qrisCode = `00020101021226300010ID.CO.QRIS.WWW01189360000200123512345204581253033605400${totalPrice}5802ID5918KioskCetakMandiri6006Jakarta6105123456304E67A`;
  }

  const newOrder: Order = {
    id: orderId,
    queueNumber,
    customer,
    items,
    totalPrice,
    status: orderStatus,
    payment: {
      method: paymentMethod,
      status: paymentStatus,
      amountPaid: 0,
      qrisCode
    },
    createdAt: dateNow.toISOString(),
    updatedAt: dateNow.toISOString()
  };

  db.orders.unshift(newOrder);
  saveDatabase(db);

  // Send created notifications
  simulateWhatsAppNotification(
    customer.phone, 
    customer.name, 
    'waiting_payment', 
    orderId, 
    totalPrice, 
    queueNumber
  );

  res.status(201).json(newOrder);
});

// Update order status (Admin operation)
app.put('/api/orders/:id/status', (req, res) => {
  const { id } = req.params;
  const { status, userId } = req.body;

  const orderIndex = db.orders.findIndex(o => o.id === id);
  if (orderIndex === -1) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
  }

  const order = db.orders[orderIndex];
  const oldStatus = order.status;
  order.status = status as OrderStatus;
  order.updatedAt = new Date().toISOString();

  // Handle status actions automatically
  if (status === 'collected') {
    order.payment.status = 'paid';
    if (order.payment.amountPaid === 0) {
      order.payment.amountPaid = order.totalPrice;
    }
    if (!order.payment.paymentTime) {
      order.payment.paymentTime = new Date().toISOString();
    }
  }

  db.orders[orderIndex] = order;
  saveDatabase(db);

  addActivityLog(
    userId || '1', 
    'UPDATE_ORDER_STATUS', 
    `Mengubah status pesanan ${id} dari ${oldStatus} menjadi ${status}`
  );

  // Notify WhatsApp immediately for the transition
  simulateWhatsAppNotification(
    order.customer.phone,
    order.customer.name,
    status as OrderStatus,
    order.id,
    order.totalPrice,
    order.queueNumber
  );

  res.json(order);
});

// Pay for order (Cash / upload transfer receipt)
app.post('/api/orders/:id/payment', (req, res) => {
  const { id } = req.params;
  const { method, amountPaid, bankName, accountNumber, receiptUrl, userId } = req.body;

  const orderIndex = db.orders.findIndex(o => o.id === id);
  if (orderIndex === -1) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
  }

  const order = db.orders[orderIndex];
  order.payment.method = method;
  order.payment.paymentTime = new Date().toISOString();

  if (method === 'cash') {
    const paid = Number(amountPaid);
    order.payment.amountPaid = paid;
    if (paid >= order.totalPrice) {
      order.payment.status = 'paid';
      order.status = 'waiting_process'; // move dynamically to waiting_process after payment
    } else {
      order.payment.status = 'waiting_verification';
    }
    addActivityLog(userId || '4', 'CASH_PAYMENT', `Pembayaran tunai sebanyak Rp ${paid.toLocaleString('id-ID')} untuk ${id}`);
  } else if (method === 'transfer') {
    order.payment.status = 'waiting_verification';
    order.payment.bankName = bankName;
    order.payment.accountNumber = accountNumber;
    if (receiptUrl) {
      order.payment.receiptUrl = receiptUrl;
    }
  }

  db.orders[orderIndex] = order;
  saveDatabase(db);

  // Send receipt notification
  if (order.payment.status === 'paid') {
    simulateWhatsAppNotification(
      order.customer.phone,
      order.customer.name,
      'payment_received',
      order.id,
      order.totalPrice,
      order.queueNumber
    );
  } else {
    simulateWhatsAppNotification(
      order.customer.phone,
      order.customer.name,
      'waiting_process', // notify that it requires verification
      order.id,
      order.totalPrice,
      order.queueNumber
    );
  }

  res.json(order);
});

// Simulate QRIS absolute real-time payment webhook
app.post('/api/orders/:id/simulate-qris-pay', (req, res) => {
  const { id } = req.params;
  const orderIndex = db.orders.findIndex(o => o.id === id);
  if (orderIndex === -1) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
  }

  const order = db.orders[orderIndex];
  order.payment.status = 'paid';
  order.payment.amountPaid = order.totalPrice;
  order.payment.paymentTime = new Date().toISOString();
  order.status = 'waiting_process'; // Automatically transition to waiting process queue

  db.orders[orderIndex] = order;
  saveDatabase(db);

  // Add Log
  addActivityLog('System', 'QRIS_COMPLETED_WEBHOOK', `Verifikasi otomatis pembayaran QRIS lunas Rp ${order.totalPrice.toLocaleString('id-ID')} untuk ${order.id}`);

  // Send notifications
  simulateWhatsAppNotification(
    order.customer.phone,
    order.customer.name,
    'payment_received',
    order.id,
    order.totalPrice,
    order.queueNumber
  );

  res.json({ success: true, order });
});

// Stats API (Manager/Super Admin)
app.get('/api/stats', (req, res) => {
  const orders = db.orders;
  
  // High-level calculations
  const totalOrders = orders.length;
  const paidOrders = orders.filter(o => o.payment.status === 'paid');
  const revenue = paidOrders.reduce((sum, o) => sum + o.totalPrice, 0);

  // Daily revenue for the past 7 days
  const dailyStats: Record<string, { revenue: number, count: number }> = {};
  const popularServices = { document: 0, photo: 0 };
  const paymentMethods: Record<string, number> = { cash: 0, qris: 0, transfer: 0 };

  orders.forEach(o => {
    const day = o.createdAt.slice(0, 10);
    if (!dailyStats[day]) {
      dailyStats[day] = { revenue: 0, count: 0 };
    }
    dailyStats[day].count += 1;
    if (o.payment.status === 'paid') {
      dailyStats[day].revenue += o.totalPrice;
    }

    o.items.forEach(it => {
      if (it.serviceType === 'document') popularServices.document += it.documentSettings?.copies || 1;
      if (it.serviceType === 'photo') popularServices.photo += it.photoSettings?.copies || 1;
    });

    if (o.payment.method) {
      paymentMethods[o.payment.method] = (paymentMethods[o.payment.method] || 0) + 1;
    }
  });

  const chartData = Object.keys(dailyStats).sort().map(day => ({
    date: day,
    revenue: dailyStats[day].revenue,
    orders: dailyStats[day].count
  }));

  res.json({
    totalOrders,
    revenue,
    activeQueueCount: orders.filter(o => ['waiting_payment', 'waiting_process', 'printing'].includes(o.status)).length,
    completedCount: orders.filter(o => o.status === 'completed' || o.status === 'collected').length,
    popularServices,
    paymentMethods,
    chartData
  });
});

// Logs API
app.get('/api/logs', (req, res) => {
  res.json(db.logs);
});

// Notifications API
app.get('/api/notifications', (req, res) => {
  res.json(db.notifications);
});

// Verify login details (simple RBAC demonstration)
app.post('/api/auth/login', (req, res) => {
  const { username } = req.body;
  const user = db.users.find(u => u.username === username.toLowerCase());
  if (user) {
    res.json({ success: true, user });
  } else {
    res.status(401).json({ error: 'Username salah. Coba: admin, manager, operator, atau kasir' });
  }
});

// Users management (Super Admin)
app.get('/api/users', (req, res) => {
  res.json(db.users);
});

app.post('/api/users', (req, res) => {
  const { name, username, role, userId } = req.body;
  if (!name || !username || !role) {
    return res.status(400).json({ error: 'Nama, username, dan role wajib diisi' });
  }

  const id = 'user-' + (db.users.length + 1);
  const newUser: User = { id, name, username: username.toLowerCase(), role: role as UserRole, isActive: true };
  db.users.push(newUser);
  saveDatabase(db);

  addActivityLog(userId || '1', 'CREATE_USER', `Menambahkan user baru ${username} dengan role ${role}`);
  res.status(201).json(newUser);
});

app.put('/api/users/:id/toggle', (req, res) => {
  const { id } = req.params;
  const { userId } = req.body;
  const userIndex = db.users.findIndex(u => u.id === id);
  if (userIndex === -1) {
    return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
  }

  db.users[userIndex].isActive = !db.users[userIndex].isActive;
  saveDatabase(db);

  addActivityLog(userId || '1', 'TOGGLE_USER_STATUS', `Mengubah status keaktifan user ID ${id}`);
  res.json(db.users[userIndex]);
});

// Set up Vite middleware for single-page applications or standard production server
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Express Backend] Relational Server running on http://0.0.0.0:${PORT}`);
    console.log(`[Database status] Loaded persistent db at ${DB_PATH}`);
  });
}

startServer();
