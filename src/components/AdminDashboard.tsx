/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, DollarSign, FileText, Settings, BarChart3, Bell, ListFilter, Search, 
  CheckCircle, XCircle, Printer, Eye, Lock, Shield, UserCheck, RefreshCw, 
  Download, Clock, TrendingUp, HelpCircle
} from 'lucide-react';
import { 
  Order, OrderStatus, PaymentStatus, User as AppUser, PriceList, 
  ActivityLog, NotificationLog, UserRole 
} from '../types';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface AdminDashboardProps {
  onLogout: () => void;
  currentUser: AppUser;
}

export default function AdminDashboard({ onLogout, currentUser }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'prices' | 'reports' | 'users' | 'logs' | 'notifications' | 'sheets'>('orders');
  
  // Data States
  const [orders, setOrders] = useState<Order[]>([]);
  const [prices, setPrices] = useState<PriceList[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [stats, setStats] = useState<any>(null);

  // Google Sheets integration state
  const [spreadsheetId, setSpreadsheetId] = useState<string>(() => localStorage.getItem('kiosprint_sheet_id') || '');
  const [accessToken, setAccessToken] = useState<string>(() => localStorage.getItem('kiosprint_sheet_token') || '');
  const [isSheetsConnected, setIsSheetsConnected] = useState<boolean>(() => localStorage.getItem('kiosprint_sheet_connected') === 'true');
  const [autoSheetsSync, setAutoSheetsSync] = useState<boolean>(() => localStorage.getItem('kiosprint_sheet_autosync') !== 'false');
  const [sheetLogs, setSheetLogs] = useState<string[]>([
    'System: Integrasi Google Sheets diinisialisasi.',
    'Status: Siap menghubungkan atau mensimulasikan sinkronisasi.'
  ]);
  const [sheetRows, setSheetRows] = useState<string[][]>([
    ['ID Pesanan', 'No Antrean', 'Nama Pelanggan', 'No HP / WhatsApp', 'Nama File', 'Total Harga', 'Status Pesanan', 'Metode Bayar', 'Status Bayar', 'Waktu Dibuat'],
    ['PRT-20260611-001', 'Q-001', 'Andi Wijaya', '081234567890', 'Laporan_Keuangan_Q1.pdf (2 copy)', 'Rp 40.000', 'completed', 'cash', 'paid', '2026-06-11 14:15'],
    ['PRT-20260611-002', 'Q-002', 'Rina Kartika', '089876543210', 'PasFoto_Terbaru.png (4 copy)', 'Rp 10.000', 'collected', 'qris', 'paid', '2026-06-11 15:02'],
    ['PRT-20260612-001', 'Q-003', 'Doni Pratama', '085511223344', 'Tugas_Kuliah_Kearsipan.docx (1 copy)', 'Rp 21.000', 'printing', 'transfer', 'paid', '2026-06-12 08:00'],
    ['PRT-20260612-002', 'Q-004', 'Sinta Permata', '087788990011', 'Sertifikat_Pelatihan_Web.pdf (3 copy)', 'Rp 9.000', 'waiting_process', 'cash', 'pending', '2026-06-12 10:10'],
    ['PRT-20260612-003', 'Q-005', 'Wahyu Ramadhan', '081299887766', 'Kenangan_Wisuda_SMA.jpg (2 copy)', 'Rp 17.400', 'waiting_payment', 'qris', 'pending', '2026-06-12 11:45']
  ]);
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  
  // UI & Loading States
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cashPaymentAmount, setCashPaymentAmount] = useState<string>('');
  
  // Price list editing state
  const [editedPrices, setEditedPrices] = useState<Record<string, number>>({});
  const [isUpdatingPrices, setIsUpdatingPrices] = useState(false);
  
  // Add user state
  const [newUserName, setNewUserName] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('operator');

  // Load everything
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [oRes, pRes, uRes, lRes, nRes, sRes] = await Promise.all([
        fetch('/api/orders'),
        fetch('/api/price-list'),
        fetch('/api/users'),
        fetch('/api/logs'),
        fetch('/api/notifications'),
        fetch('/api/stats')
      ]);

      if (oRes.ok) setOrders(await oRes.json());
      if (pRes.ok) {
        const pList = await pRes.json();
        setPrices(pList);
        // Prep price map
        const pMap: Record<string, number> = {};
        pList.forEach((p: PriceList) => { pMap[p.id] = p.price; });
        setEditedPrices(pMap);
      }
      if (uRes.ok) setUsers(await uRes.json());
      if (lRes.ok) setLogs(await lRes.json());
      if (nRes.ok) setNotifications(await nRes.json());
      if (sRes.ok) setStats(await sRes.json());
    } catch (err) {
      console.error('Error loading data in Admin', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const addSheetLog = (msg: string) => {
    setSheetLogs(prev => [ `[${new Date().toLocaleTimeString('id-ID')}] ${msg}`, ...prev.slice(0, 49) ]);
  };

  const handleConnectSheets = (token: string, existingId: string = '') => {
    const trimmedToken = token.trim();
    if (!trimmedToken) {
      alert('Mohon masukkan Access Token Google APIs yang valid.');
      return;
    }
    setAccessToken(trimmedToken);
    localStorage.setItem('kiosprint_sheet_token', trimmedToken);
    setIsSheetsConnected(true);
    localStorage.setItem('kiosprint_sheet_connected', 'true');
    if (existingId.trim()) {
      setSpreadsheetId(existingId.trim());
      localStorage.setItem('kiosprint_sheet_id', existingId.trim());
      addSheetLog(`Berhasil menghubungkan ke Spreadsheet ID: ${existingId.trim()}`);
    } else {
      addSheetLog('Kunci otorisasi diterima. Silakan klik "Buat Spreadsheet Baru" atau masukkan ID Spreadsheet yang ada.');
    }
  };

  const handleDisconnectSheets = () => {
    setAccessToken('');
    setSpreadsheetId('');
    setIsSheetsConnected(false);
    localStorage.removeItem('kiosprint_sheet_token');
    localStorage.removeItem('kiosprint_sheet_id');
    localStorage.setItem('kiosprint_sheet_connected', 'false');
    addSheetLog('Integrasi terputus secara manual.');
  };

  const handleToggleAutoSync = (checked: boolean) => {
    setAutoSheetsSync(checked);
    localStorage.setItem('kiosprint_sheet_autosync', String(checked));
    addSheetLog(`Auto-sync Google Sheets diubah ke: ${checked ? 'AKTIF' : 'NONAKTIF'}`);
  };

  const handleCreateRealSheet = async () => {
    if (!accessToken) {
      // Demo simulator mode
      setIsSyncingSheets(true);
      addSheetLog('Menghubungi Google API (Simulasi)...');
      setTimeout(() => {
        const mockId = '1sP_TmockSpreadsheetId' + Math.floor(Math.random() * 100005);
        setSpreadsheetId(mockId);
        localStorage.setItem('kiosprint_sheet_id', mockId);
        setIsSheetsConnected(true);
        localStorage.setItem('kiosprint_sheet_connected', 'true');
        addSheetLog(`Simulasi Google Sheet Berhasil Dibuat! ID: ${mockId}`);
        setIsSyncingSheets(false);
      }, 1200);
      return;
    }

    setIsSyncingSheets(true);
    addSheetLog('Meminta Google Sheets API membuat spreadsheet baru...');
    try {
      const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          properties: {
            title: 'KiosPrint - Laporan Antrean & Transaksi'
          },
          sheets: [
            {
              properties: {
                title: 'Data Antrean'
              }
            }
          ]
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || 'Gagal membuat spreadsheet.');
      }

      const data = await response.json();
      const newId = data.spreadsheetId;
      setSpreadsheetId(newId);
      localStorage.setItem('kiosprint_sheet_id', newId);
      addSheetLog(`Spreadsheet berhasil dibuat! ID: ${newId}`);

      // Initial headers write
      addSheetLog('Menulis baris header kolom...');
      await appendRowsToGoogleSheet(newId, accessToken, [
        ['ID Pesanan', 'No Antrean', 'Nama Pelanggan', 'No HP / WhatsApp', 'Nama File', 'Total Harga', 'Status Pesanan', 'Metode Bayar', 'Status Bayar', 'Waktu Dibuat']
      ]);
      addSheetLog('Baris header kolom berhasil dibuat!');
    } catch (err: any) {
      console.error(err);
      addSheetLog(`Error Google API: ${err.message}`);
      alert(`API Error: ${err.message}`);
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const appendRowsToGoogleSheet = async (sheetId: string, token: string, rows: string[][]) => {
    try {
      const range = 'Data Antrean!A1';
      const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${range}:append?valueInputOption=USER_ENTERED`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          values: rows
        })
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || 'Gagal append row.');
      }
    } catch (err: any) {
      console.error(err);
      addSheetLog(`Error Append: ${err.message}`);
    }
  };

  const handleSyncAllRows = async () => {
    setIsSyncingSheets(true);
    addSheetLog('Memulai ekspor riwayat antrean pesanan...');

    // Combine all current orders into a grid
    const headers = ['ID Pesanan', 'No Antrean', 'Nama Pelanggan', 'No HP / WhatsApp', 'Nama File', 'Total Harga', 'Status Pesanan', 'Metode Bayar', 'Status Bayar', 'Waktu Dibuat'];
    const newRows = orders.map(o => [
      o.id,
      o.queueNumber,
      o.customer.name,
      o.customer.phone,
      o.items.map(it => `${it.fileName} (${it.serviceType === 'document' ? it.documentSettings?.copies : it.photoSettings?.copies} copy)`).join(', '),
      `Rp ${o.totalPrice.toLocaleString('id-ID')}`,
      o.status,
      o.payment.method,
      o.payment.status,
      new Date(o.createdAt).toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', year: 'numeric', month: '2-digit', day: '2-digit' })
    ]);

    const finalGrid = [headers, ...newRows];

    if (!accessToken || !spreadsheetId) {
      // Demo local sync simulation
      setTimeout(() => {
        setSheetRows(finalGrid);
        addSheetLog(`Berhasil mensinkronkan ${newRows.length} pesanan ke spreadsheet lokal (Simulasi).`);
        setIsSyncingSheets(false);
      }, 1500);
      return;
    }

    try {
      addSheetLog(`Mengirimkan ${newRows.length} data ke Google Sheets API...`);
      const range = 'Data Antrean!A1';
      // Clear range first
      await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:clear`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });
      addSheetLog('Membersihkan range spreadsheet lama selesai.');

      // Update values
      const updateResponse = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          values: finalGrid
        })
      });

      if (!updateResponse.ok) {
        const err = await updateResponse.json();
        throw new Error(err.error?.message || 'Gagal update spreadsheet.');
      }

      setSheetRows(finalGrid);
      addSheetLog(`Berhasil mensinkronkan ${newRows.length} pesanan ke live Google Sheets!`);
    } catch (err: any) {
      console.error(err);
      addSheetLog(`Error Google API saat Sync: ${err.message}`);
      alert(`API Error saat Sync: ${err.message}`);
    } finally {
      setIsSyncingSheets(false);
    }
  };

  // Parity effect
  useEffect(() => {
    if (orders.length > 0) {
      const headers = ['ID Pesanan', 'No Antrean', 'Nama Pelanggan', 'No HP / WhatsApp', 'Nama File', 'Total Harga', 'Status Pesanan', 'Metode Bayar', 'Status Bayar', 'Waktu Dibuat'];
      const newRows = orders.map(o => [
        o.id,
        o.queueNumber,
        o.customer.name,
        o.customer.phone,
        o.items.map(it => `${it.fileName} (${it.serviceType === 'document' ? it.documentSettings?.copies : it.photoSettings?.copies} copy)`).join(', '),
        `Rp ${o.totalPrice.toLocaleString('id-ID')}`,
        o.status,
        o.payment.method,
        o.payment.status,
        new Date(o.createdAt).toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit', year: 'numeric', month: '2-digit', day: '2-digit' })
      ]);
      setSheetRows([headers, ...newRows]);
    }
  }, [orders]);

  // Auth/Role helpers
  const canManagePrices = ['super_admin', 'manager'].includes(currentUser.role);
  const canManageUsers = currentUser.role === 'super_admin';
  const canVerifyPayments = ['super_admin', 'kasir', 'manager'].includes(currentUser.role);
  const canProcessOrders = ['super_admin', 'operator', 'manager'].includes(currentUser.role);

  // Status handlers
  const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, userId: currentUser.id })
      });
      if (res.ok) {
        const updated = await res.json();
        setOrders(orders.map(o => o.id === orderId ? updated : o));
        if (selectedOrder?.id === orderId) {
          setSelectedOrder(updated);
        }
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Cash or Bank payment confirmation
  const handleConfirmPayment = async (orderId: string) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;
    
    const amount = Number(cashPaymentAmount) || targetOrder.totalPrice;
    try {
      const res = await fetch(`/api/orders/${orderId}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: targetOrder.payment.method,
          amountPaid: amount,
          userId: currentUser.id
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setOrders(orders.map(o => o.id === orderId ? updated : o));
        setSelectedOrder(updated);
        setCashPaymentAmount('');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Modify individual price list
  const handleSavePrices = async () => {
    setIsUpdatingPrices(true);
    try {
      const payload = Object.entries(editedPrices).map(([id, price]) => ({ id, price }));
      const res = await fetch('/api/price-list', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updatedPrices: payload, userId: currentUser.id })
      });
      if (res.ok) {
        alert('Daftar harga cetak berhasil disimpan!');
        fetchData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdatingPrices(false);
    }
  };

  // Add new user from Super Admin panel
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserUsername.trim()) return;
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newUserName,
          username: newUserUsername.toLowerCase(),
          role: newUserRole,
          userId: currentUser.id
        })
      });
      if (res.ok) {
        setNewUserName('');
        setNewUserUsername('');
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Gagal menambahkan.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleUserStatus = async (targetId: string) => {
    try {
      const res = await fetch(`/api/users/${targetId}/toggle`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Export report simulations
  const handleExport = (format: 'pdf' | 'excel') => {
    alert(`Laporan penjualan berformat ${format.toUpperCase()} berhasil diunduh ke komputer Anda.`);
  };

  // Filtering orders
  const filteredOrders = orders.filter(o => {
    const matchesSearch = 
      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.queueNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customer.phone.includes(searchQuery);

    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans" id="admin-dashboard-container">
      {/* Top Header */}
      <header className="bg-white border-b-2 border-[#E2E8F0] px-8 py-4 flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-[#6366F1] rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-150">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path>
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-[#0F172A]">DASHBOARD<span className="text-[#6366F1]">ADMIN</span></h1>
            <p className="text-[10px] font-black text-slate-400 tracking-wider">Multi-Role Authority</p>
          </div>
        </div>

        {/* User context information bar */}
        <div className="flex items-center gap-4 flex-wrap">
          <span className="bg-[#0F172A] text-white py-2 px-4 rounded-xl text-xs font-semibold flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            Role: <span className="uppercase text-amber-400 font-bold ml-1">{currentUser.role.replace('_', ' ')}</span>
          </span>
          <span className="text-sm font-bold text-slate-700">
            {currentUser.name}
          </span>
          <button 
            onClick={onLogout}
            className="bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition px-4 py-2 rounded-xl text-xs font-bold uppercase"
          >
            Keluar Dashboard
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Navigation Sidebar */}
        <aside className="w-full lg:w-72 bg-white border-r border-[#E2E8F0] p-6 flex flex-col gap-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Navigasi Utama</p>
          
          <button 
            onClick={() => setActiveTab('orders')}
            className={`w-full text-left py-3.5 px-4 rounded-2xl flex items-center gap-3 font-bold transition ${
              activeTab === 'orders' 
                ? 'bg-indigo-50 border-2 border-indigo-200 text-[#6366F1]' 
                : 'text-slate-600 hover:bg-slate-50 border-2 border-transparent'
            }`}
          >
            <Printer className="w-5 h-5" />
            Antrean Cetak
            {orders.filter(o => ['waiting_payment', 'waiting_process'].includes(o.status)).length > 0 && (
              <span className="ml-auto w-5 h-5 rounded-full bg-[#10B981] text-white text-[10px] flex items-center justify-center font-bold">
                {orders.filter(o => ['waiting_payment', 'waiting_process'].includes(o.status)).length}
              </span>
            )}
          </button>

          {canManagePrices && (
            <button 
              onClick={() => setActiveTab('prices')}
              className={`w-full text-left py-3.5 px-4 rounded-2xl flex items-center gap-3 font-bold transition ${
                activeTab === 'prices' 
                  ? 'bg-indigo-50 border-2 border-indigo-200 text-[#6366F1]' 
                  : 'text-slate-600 hover:bg-slate-50 border-2 border-transparent'
              }`}
            >
              <Settings className="w-5 h-5" />
              Manajemen Harga
            </button>
          )}

          <button 
            onClick={() => setActiveTab('reports')}
            className={`w-full text-left py-3.5 px-4 rounded-2xl flex items-center gap-3 font-bold transition ${
              activeTab === 'reports' 
                ? 'bg-indigo-50 border-2 border-indigo-200 text-[#6366F1]' 
                : 'text-slate-600 hover:bg-slate-50 border-2 border-transparent'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            Laporan & Finansial
          </button>

          <button 
            onClick={() => setActiveTab('sheets')}
            className={`w-full text-left py-3.5 px-4 rounded-2xl flex items-center gap-3 font-bold transition ${
              activeTab === 'sheets' 
                ? 'bg-indigo-50 border-2 border-indigo-200 text-[#6366F1]' 
                : 'text-slate-600 hover:bg-slate-50 border-2 border-transparent'
            }`}
          >
            <span className="w-5 h-5 rounded bg-emerald-600/10 text-emerald-600 flex items-center justify-center font-bold text-xs ring-1 ring-emerald-500/20">田</span>
            Integrasi Google Sheets
          </button>

          <button 
            onClick={() => setActiveTab('notifications')}
            className={`w-full text-left py-3.5 px-4 rounded-2xl flex items-center gap-3 font-bold transition ${
              activeTab === 'notifications' 
                ? 'bg-indigo-50 border-2 border-indigo-200 text-[#6366F1]' 
                : 'text-slate-600 hover:bg-slate-50 border-2 border-transparent'
              }`}
          >
            <Bell className="w-5 h-5" />
            Log Notifikasi WA
          </button>

          {canManageUsers && (
            <button 
              onClick={() => setActiveTab('users')}
              className={`w-full text-left py-3.5 px-4 rounded-2xl flex items-center gap-3 font-bold transition ${
                activeTab === 'users' 
                  ? 'bg-indigo-50 border-2 border-indigo-200 text-[#6366F1]' 
                  : 'text-slate-600 hover:bg-slate-50 border-2 border-transparent'
              }`}
            >
              <Users className="w-5 h-5" />
              Keluar Pengguna (RBAC)
            </button>
          )}

          <button 
            onClick={() => setActiveTab('logs')}
            className={`w-full text-left py-3.5 px-4 rounded-2xl flex items-center gap-3 font-bold transition ${
              activeTab === 'logs' 
                ? 'bg-indigo-50 border-2 border-indigo-200 text-[#6366F1]' 
                : 'text-slate-600 hover:bg-slate-50 border-2 border-transparent'
            }`}
          >
            <ListFilter className="w-5 h-5" />
            Aktivitas Terakhir
          </button>

          <div className="mt-auto bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col gap-2">
            <div className="flex gap-2 items-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Printer Offline/Online
            </div>
            <p className="text-xs font-bold text-slate-700">Canon C3170 Series IV</p>
            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-550 h-full w-[85%]"></div>
            </div>
            <span className="text-[9px] text-slate-400">Tinta Hitam: 85% • Warna: 60%</span>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-10">
              <RefreshCw className="animate-spin text-[#6366F1]" />
              <span className="text-sm text-slate-550 font-bold">Memuat data dari server...</span>
            </div>
          )}

          {/* TAB 1: Antrean Cetak */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-150">
                {/* Search Bar */}
                <div className="relative flex-1 w-full">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari pesanan (No ID, nama pelanggan, No. HP)..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm text-[#0F172A] focus:outline-none focus:border-[#6366F1] font-medium"
                  />
                </div>

                {/* Filter */}
                <div className="flex items-center gap-2 w-full md:w-auto">
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Filter Status:</span>
                  <select 
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="flex-1 md:flex-initial py-2 px-4 rounded-xl border border-[#E2E8F0] text-xs font-bold text-slate-700 bg-white"
                  >
                    <option value="all">Semua Status</option>
                    <option value="waiting_payment">Menunggu Pembayaran</option>
                    <option value="waiting_process">Menunggu Proses</option>
                    <option value="printing">Sedang Dicetak</option>
                    <option value="completed">Selesai Dicetak</option>
                    <option value="collected">Sudah Diambil</option>
                    <option value="cancelled">Dibatalkan</option>
                  </select>
                </div>
              </div>

              {/* Layout split: Left is table, Right is detail if selected */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 space-y-4">
                  {filteredOrders.length === 0 ? (
                    <div className="p-12 text-center bg-white border border-slate-200 rounded-3xl">
                      <p className="text-slate-400 font-medium">Tidak ada antrean cetak yang sesuai filter saat ini.</p>
                    </div>
                  ) : (
                    filteredOrders.map(order => {
                      const isSelected = selectedOrder?.id === order.id;
                      return (
                        <div 
                          key={order.id}
                          onClick={() => { setSelectedOrder(order); }}
                          className={`bg-white border rounded-3xl p-6 transition-all hover:shadow-md cursor-pointer ${
                            isSelected 
                              ? 'border-[#6366F1] ring-4 ring-[#6366F1]/10 bg-indigo-50/10' 
                              : 'border-slate-[#E2E8F0]'
                          }`}
                        >
                          <div className="flex justify-between items-start flex-wrap gap-2 mb-4">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900">{order.id}</span>
                                <span className="px-2 py-0.5 rounded bg-[#F1F5F9] text-[#0F172A] font-mono text-xs font-bold">
                                  Antrean: {order.queueNumber}
                                </span>
                              </div>
                              <p className="text-xs text-slate-450 mt-1">
                                {new Date(order.createdAt).toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit' })} • {order.customer.name} ({order.customer.phone})
                              </p>
                            </div>
                            
                            <div className="flex gap-2">
                              {/* Order Status Badge */}
                              <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
                                order.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                                order.status === 'collected' ? 'bg-zinc-100 text-zinc-800' :
                                order.status === 'printing' ? 'bg-indigo-150 text-indigo-800 animate-pulse' :
                                order.status === 'waiting_process' ? 'bg-blue-100 text-blue-800' :
                                order.status === 'waiting_payment' ? 'bg-amber-100 text-amber-800' :
                                'bg-rose-100 text-rose-800'
                              }`}>
                                {order.status === 'completed' ? 'Selesai' :
                                 order.status === 'collected' ? 'Sudah Diambil' :
                                 order.status === 'printing' ? 'Mencetak' :
                                 order.status === 'waiting_process' ? 'Menunggu Proses' :
                                 order.status === 'waiting_payment' ? 'Belum Bayar' :
                                 'Batal'}
                              </span>

                              {/* Paid Status */}
                              <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                                order.payment.status === 'paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                              }`}>
                                {order.payment.status === 'paid' ? 'Lunas' : 'Belum Lunas'}
                              </span>
                            </div>
                          </div>

                          <div className="text-xs text-slate-500 border-t border-slate-50 pt-3 flex justify-between items-center flex-wrap gap-2">
                            <span>
                              {order.items.length} file • {order.items.map(it => it.fileName).join(', ')}
                            </span>
                            <span className="font-bold text-slate-900 font-mono">
                              Total: Rp {order.totalPrice.toLocaleString('id-ID')}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* DETAIL SIDE PANEL */}
                <div className="bg-white border border-slate-[#E2E8F0] rounded-[2rem] p-6 lg:p-8 space-y-6">
                  {selectedOrder ? (
                    <div>
                      <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
                        <h3 className="font-extrabold text-[#0F172A] text-[15px]">Informasi Detail Pesanan</h3>
                        <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 py-1 px-2.5 rounded">
                          {selectedOrder.queueNumber}
                        </span>
                      </div>

                      <div className="space-y-4 mb-6 text-sm">
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Pelanggan</p>
                          <p className="font-bold text-[#0F172A]">{selectedOrder.customer.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{selectedOrder.customer.phone} {selectedOrder.customer.email ? `• ${selectedOrder.customer.email}` : ''}</p>
                        </div>

                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Nomor Pemesanan</p>
                          <p className="font-mono font-bold text-slate-800">{selectedOrder.id}</p>
                        </div>

                        <div className="border border-slate-100 rounded-2xl p-3 bg-slate-50/50">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Daftar File & Pengaturan</p>
                          <div className="space-y-3">
                            {selectedOrder.items.map((it, i) => (
                              <div key={i} className="text-xs text-slate-700">
                                <p className="font-bold text-slate-900 flex items-center gap-1.5 truncate">
                                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                                  {it.fileName}
                                </p>
                                {it.serviceType === 'document' ? (
                                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-1 text-slate-500 pl-5">
                                    <span>Ukuran: <strong>{it.documentSettings?.paperSize}</strong></span>
                                    <span>Warna: <strong>{it.documentSettings?.colorMode === 'bw' ? 'B&W' : 'Warna'}</strong></span>
                                    <span>Duplex: <strong>{it.documentSettings?.printMode === 'double' ? 'Ya' : 'Satu sisi'}</strong></span>
                                    <span>Copy: <strong>{it.documentSettings?.copies}</strong></span>
                                    <span className="col-span-2">Halaman: <strong>{it.documentSettings?.pagesRange === 'all' ? 'Semua' : 'Kustom ('+it.documentSettings?.customPages+')'}</strong> ({it.documentSettings?.totalPages} hal)</span>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-1 text-slate-500 pl-5">
                                    <span>Ukuran Foto: <strong>{it.photoSettings?.size}</strong></span>
                                    <span>Kertas: <strong>{it.photoSettings?.paperType}</strong></span>
                                    <span>Copies: <strong>{it.photoSettings?.copies}</strong></span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Status Keuangan</p>
                          <div className="flex gap-2">
                            <span className={`px-2.5 py-1 text-xs font-bold rounded-lg ${
                              selectedOrder.payment.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {selectedOrder.payment.status === 'paid' ? 'LUNAS' : 'PENDING'}
                            </span>
                            <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-bold">
                              {selectedOrder.payment.method.toUpperCase()}
                            </span>
                          </div>

                          {selectedOrder.payment.status !== 'paid' && selectedOrder.payment.method === 'transfer' && selectedOrder.payment.receiptUrl && (
                            <div className="mt-3">
                              <p className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">Bukti Transfer Pelanggan:</p>
                              <div className="mt-1.5 border border-indigo-200 rounded-xl overflow-hidden relative group">
                                <img src={selectedOrder.payment.receiptUrl} alt="Receipt" className="w-full h-32 object-cover" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                  <a href={selectedOrder.payment.receiptUrl} target="_blank" rel="noreferrer" className="text-white text-xs font-bold bg-indigo-600 px-3 py-1.5 rounded-lg">Buka File Asli</a>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="border-t border-slate-100 pt-4 flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-500 uppercase">Total Tagihan</span>
                          <span className="text-lg font-black text-indigo-600 font-mono">
                            Rp {selectedOrder.totalPrice.toLocaleString('id-ID')}
                          </span>
                        </div>
                      </div>

                      {/* Admin/Operator/Kasir Action Center */}
                      <div className="space-y-2 border-t border-slate-100 pt-4">
                        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2">Aksi Pengelolaan</p>

                        {/* KASIR ACTION: Realize pending payments */}
                        {canVerifyPayments && selectedOrder.payment.status !== 'paid' && (
                          <div className="bg-amber-50 rounded-2xl p-3.5 border border-amber-250 space-y-3">
                            <p className="text-xs font-semibold text-amber-900">Verifikasi & Konfirmasi Pembayaran</p>
                            
                            {selectedOrder.payment.method === 'cash' ? (
                              <div>
                                <label className="text-[10px] font-semibold text-amber-700 block mb-1">Diterima Tunai (Rp):</label>
                                <input 
                                  type="text" 
                                  placeholder={selectedOrder.totalPrice.toString()}
                                  value={cashPaymentAmount}
                                  onChange={(e) => setCashPaymentAmount(e.target.value)}
                                  className="w-full text-xs font-mono font-bold p-2 border border-amber-300 bg-white rounded-lg focus:outline-none"
                                />
                              </div>
                            ) : null}

                            <button 
                              onClick={() => handleConfirmPayment(selectedOrder.id)}
                              className="w-full py-2 bg-emerald-550 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition"
                            >
                              Konfirmasi Lunas ✔
                            </button>
                          </div>
                        )}

                        {/* OPERATOR ACTIONS: Transitions */}
                        {canProcessOrders && (
                          <div className="flex flex-col gap-2">
                            {selectedOrder.status === 'waiting_process' && (
                              <button 
                                onClick={() => handleUpdateStatus(selectedOrder.id, 'printing')}
                                className="w-full py-2.5 bg-[#6366F1] hover:bg-indigo-600 text-white text-xs font-black rounded-xl uppercase tracking-wider font-sans transition shadow-lg shadow-indigo-150"
                              >
                                Mulai Cetak File 🖨️
                              </button>
                            )}
                            
                            {selectedOrder.status === 'printing' && (
                              <button 
                                onClick={() => handleUpdateStatus(selectedOrder.id, 'completed')}
                                className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-xl uppercase tracking-wider font-sans transition"
                              >
                                Selesai Dicetak ✔
                              </button>
                            )}

                            {selectedOrder.status === 'completed' && (
                              <button 
                                onClick={() => handleUpdateStatus(selectedOrder.id, 'collected')}
                                className="w-full py-2.5 bg-[#0F172A] hover:bg-slate-900 text-white text-xs font-black rounded-xl uppercase tracking-wider font-sans transition"
                              >
                                Diserahkan Ke Pelanggan 📦
                              </button>
                            )}

                            {['waiting_payment', 'waiting_process', 'printing'].includes(selectedOrder.status) && (
                              <button 
                                onClick={() => handleUpdateStatus(selectedOrder.id, 'cancelled')}
                                className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-xl transition border border-rose-150"
                              >
                                Batalkan Pemesanan ✕
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <HelpCircle className="w-12 h-12 text-slate-350 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-slate-400">Pilih salah satu pesanan untuk mengelola status atau melakukan transaksi.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Price Management */}
          {activeTab === 'prices' && canManagePrices && (
            <div className="bg-white rounded-[2rem] border border-slate-150 p-6 md:p-8 space-y-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-[#0F172A]">Pengaturan & Daftar Harga Cetak</h2>
                  <p className="text-xs text-slate-450">Konfigurasi harga per lembar untuk berbagai ukuran, tipe warna, laminasi, dan jilid cover</p>
                </div>
                <button 
                  onClick={handleSavePrices}
                  disabled={isUpdatingPrices}
                  className="px-6 py-2.5 bg-[#6366F1] hover:bg-indigo-600 text-white text-xs font-black rounded-xl uppercase shadow-lg shadow-indigo-150 disabled:opacity-50"
                >
                  {isUpdatingPrices ? 'Sedang Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Category 1: Document printing */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase text-indigo-500 tracking-wider">Cetak Dokumen & Kertas</h3>
                  <div className="space-y-3 bg-slate-50 p-4 border border-slate-100 rounded-2xl">
                    {prices.filter(p => p.category === 'document').map(item => (
                      <div key={item.id} className="flex justify-between items-center text-sm gap-2">
                        <span className="text-slate-700 font-medium">{item.name}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">Rp</span>
                          <input 
                            type="number"
                            value={editedPrices[item.id] ?? item.price}
                            onChange={(e) => setEditedPrices({ ...editedPrices, [item.id]: Number(e.target.value) })}
                            className="w-24 p-1 text-right text-xs font-mono font-bold bg-white border border-slate-250 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Category 2: Photo sizes */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase text-indigo-500 tracking-wider">Cetak Foto</h3>
                  <div className="space-y-3 bg-slate-50 p-4 border border-slate-100 rounded-2xl">
                    {prices.filter(p => p.category === 'photo').map(item => (
                      <div key={item.id} className="flex justify-between items-center text-sm gap-2">
                        <span className="text-slate-700 font-medium">{item.name}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">Rp</span>
                          <input 
                            type="number"
                            value={editedPrices[item.id] ?? item.price}
                            onChange={(e) => setEditedPrices({ ...editedPrices, [item.id]: Number(e.target.value) })}
                            className="w-24 p-1 text-right text-xs font-mono font-bold bg-white border border-slate-250 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Category 3: Finishing processes */}
                <div className="space-y-4 md:col-span-2">
                  <h3 className="text-xs font-black uppercase text-indigo-500 tracking-wider">Finishing Cetak (Laminating & Jilid Buku)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 border border-slate-100 rounded-2xl">
                    {prices.filter(p => ['laminating', 'jilid'].includes(p.category)).map(item => (
                      <div key={item.id} className="flex justify-between items-center text-sm gap-2">
                        <span className="text-slate-700 font-medium">{item.name}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">Rp</span>
                          <input 
                            type="number"
                            value={editedPrices[item.id] ?? item.price}
                            onChange={(e) => setEditedPrices({ ...editedPrices, [item.id]: Number(e.target.value) })}
                            className="w-24 p-1 text-[#0F172A] text-right text-xs font-mono font-bold bg-white border border-slate-250 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Reports */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              {/* Report Stats widgets */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Selesai</span>
                    <p className="text-2xl font-black text-slate-900 mt-1">{stats?.completedCount || 0} Slip</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Pendapatan</span>
                    <p className="text-2xl font-black text-emerald-600 mt-1 font-mono">Rp {(stats?.revenue || 0).toLocaleString('id-ID')}</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                    <DollarSign className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Aktif Pemesanan</span>
                    <p className="text-2xl font-black text-slate-900 mt-1">{stats?.activeQueueCount || 0} Pesanan</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 animate-pulse">
                    <Clock className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Rerata Per Slip</span>
                    <p className="text-2xl font-black text-slate-900 mt-1 font-mono">
                      Rp {stats?.completedCount ? Math.floor(stats.revenue / stats.completedCount).toLocaleString('id-ID') : 0}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Chart & Breakdowns */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Revenue chart */}
                <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-150 p-6 shadow-sm flex flex-col justify-between min-h-[350px]">
                  <div className="flex justify-between items-center pb-4 mb-4 border-b border-slate-100">
                    <h3 className="font-extrabold text-slate-800 text-sm">Gelar Tren Pendapatan Kiosk (7 Hari Terakhir)</h3>
                    <div className="flex gap-2">
                      <button onClick={() => handleExport('excel')} className="text-[10px] font-bold bg-[#10B981] text-white px-3 py-1.5 rounded-lg hover:bg-emerald-600 flex items-center gap-1 uppercase">
                        Excel <Download className="w-3 h-3" />
                      </button>
                      <button onClick={() => handleExport('pdf')} className="text-[10px] font-bold bg-rose-600 text-white px-3 py-1.5 rounded-lg hover:bg-rose-500 flex items-center gap-1 uppercase">
                        PDF <Download className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 min-h-[220px]">
                    {stats?.chartData && stats.chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={stats.chartData}>
                          <defs>
                            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                          <XAxis dataKey="date" stroke="#94A3B8" fontSize={10} tickLine={false} />
                          <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                          <Tooltip formatter={(value) => `Rp ${value.toLocaleString()}`} />
                          <Area type="monotone" dataKey="revenue" stroke="#6366F1" strokeWidth={3} fillOpacity={1} fill="url(#revenueGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center p-12 text-slate-400 text-xs">
                        Tren finansial belum terbentuk. Buat beberapa pesanan lunas terlebih dahulu.
                      </div>
                    )}
                  </div>
                </div>

                {/* Popular Products & Methods */}
                <div className="bg-white rounded-3xl border border-slate-150 p-6 flex flex-col gap-6">
                  <div>
                    <h4 className="text-xs font-black uppercase text-slate-450 tracking-wider mb-3">Metode Pembayaran Paling Ramai</h4>
                    <div className="space-y-3">
                      {Object.entries(stats?.paymentMethods || {}).map(([method, count]: [string, any]) => (
                        <div key={method} className="flex justify-between items-center text-sm">
                          <span className="font-bold text-slate-700 uppercase font-sans text-xs">{method}</span>
                          <span className="font-mono bg-slate-100 px-2.5 py-0.5 rounded text-xs font-bold text-slate-700">{count} transaksi</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-5">
                    <h4 className="text-xs font-black uppercase text-slate-450 tracking-wider mb-3">Popularitas Produk</h4>
                    <div className="space-y-3 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600 font-medium">Cetak Dokumen Mandiri (A4, F4 etc.)</span>
                        <span className="font-bold text-[#0F172A]">{stats?.popularServices?.document || 0} Lembar</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600 font-medium">Cetak Foto Premium (2R s/d 10R)</span>
                        <span className="font-bold text-[#0F172A]">{stats?.popularServices?.photo || 0} Lembar</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Users (Super Admin Only) */}
          {activeTab === 'users' && canManageUsers && (
            <div className="bg-white rounded-[2rem] border border-slate-150 p-6 md:p-8 space-y-8">
              <div>
                <h2 className="text-xl font-extrabold text-[#0F172A]">Kelola Pengguna Sistem Kiosk (RBAC)</h2>
                <p className="text-xs text-slate-450">Tambah atau nonaktifkan akun staf yang berhak mengakses Dashboard dengan hak tertentu.</p>
              </div>

              {/* Form to add user */}
              <form onSubmit={handleAddUser} className="bg-slate-50 p-6 border border-slate-100 rounded-3xl grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 block mb-2">Nama Lengkap</label>
                  <input 
                    type="text"
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Budi Setiawan"
                    className="w-full text-xs font-semibold p-2.5 bg-white border border-slate-250 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 block mb-2">Username login</label>
                  <input 
                    type="text"
                    required
                    value={newUserUsername}
                    onChange={(e) => setNewUserUsername(e.target.value)}
                    placeholder="budi"
                    className="w-full text-xs font-semibold p-2.5 bg-white border border-slate-250 rounded-xl focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 block mb-2">Role Kewenangan</label>
                  <select 
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="w-full text-xs font-bold p-2.5 bg-white border border-slate-250 rounded-xl focus:outline-none"
                  >
                    <option value="manager">Manager</option>
                    <option value="operator">Operator</option>
                    <option value="kasir">Kasir</option>
                  </select>
                </div>
                <button 
                  type="submit"
                  className="bg-emerald-550 hover:bg-emerald-600 text-white text-xs font-black py-3 rounded-xl uppercase tracking-wider shadow-lg shadow-emerald-100"
                >
                  Tambah Pengguna
                </button>
              </form>

              {/* Users list table */}
              <div className="border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-[#0F172A] text-white text-xs uppercase font-extrabold tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Nama Lengkap</th>
                      <th className="px-6 py-4">Username</th>
                      <th className="px-6 py-4">Wewenang / Role</th>
                      <th className="px-6 py-4">Status Akun</th>
                      <th className="px-6 py-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] font-medium text-slate-700 bg-white">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-900">{u.name}</td>
                        <td className="px-6 py-4 font-mono text-xs font-bold">{u.username}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded bg-indigo-50 text-indigo-750 font-bold uppercase text-[10px]">
                            {u.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`w-3.5 h-3.5 inline-block rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {u.username !== 'admin' ? (
                            <button 
                              onClick={() => toggleUserStatus(u.id)}
                              className={`text-xs font-bold py-1 px-3 border rounded-xl transition ${
                                u.isActive ? 'border-red-200 text-red-650 bg-red-50 hover:bg-red-100' : 'border-emerald-250 text-emerald-650 bg-emerald-50 hover:bg-emerald-100'
                              }`}
                            >
                              {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-bold">DAPAT DIUBAH</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: Google Sheets */}
          {activeTab === 'sheets' && (
            <div className="space-y-6">
              {/* Top Summary Widgets */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white border border-slate-150 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status Integrasi</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`w-2.5 h-2.5 rounded-full ${isSheetsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
                      <p className="text-sm font-extrabold text-slate-800">
                        {isSheetsConnected ? 'TERHUBUNG (LIVE)' : 'SIMULATOR MODE'}
                      </p>
                    </div>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
                    isSheetsConnected ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                  }`}>
                    田
                  </div>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-sm flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Spreadsheet ID</span>
                    <p className="text-sm font-mono font-bold text-[#0F172A] truncate max-w-[200px]">
                      {spreadsheetId ? spreadsheetId : 'Belum Dihubungkan'}
                    </p>
                  </div>
                  <div className="bg-slate-50 text-slate-500 w-10 h-10 rounded-xl flex items-center justify-center font-mono text-xs font-bold">
                    ID
                  </div>
                </div>

                <div className="bg-white border border-slate-150 rounded-2xl p-5 shadow-sm flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Auto-Sync Status</span>
                    <p className="text-sm font-extrabold text-indigo-600">
                      {autoSheetsSync ? 'AKTIF (REAL-TIME)' : 'NON-AKTIF'}
                    </p>
                  </div>
                  <div className="bg-indigo-50 text-[#6366F1] w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs">
                    ⚡
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Config Panel */}
                <div className="bg-white border border-slate-150 rounded-3xl p-6 lg:p-8 space-y-6">
                  <div>
                    <h3 className="font-extrabold text-[#0F172A] text-base">Konfigurasi Google Otorisasi</h3>
                    <p className="text-xs text-slate-400 mt-1">Gunakan Akun Google Anda untuk mengekspor database secara otomatis.</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 block mb-1.5 uppercase">Google Web OAuth Access Token</label>
                      <input 
                        type="password"
                        placeholder="OAuth Access Token Google..."
                        value={accessToken}
                        onChange={(e) => setAccessToken(e.target.value)}
                        className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-250 rounded-xl focus:outline-none focus:bg-white"
                      />
                      <span className="text-[9px] text-slate-450 leading-relaxed block mt-1">
                        Dapatkan token dari Google Playground atau isi string sembarang untuk mencoba dalam <strong>Simulasi Mode</strong>.
                      </span>
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-slate-400 block mb-1.5 uppercase">Hubungkan Sheet ID (Opsionil)</label>
                      <input 
                        type="text"
                        placeholder="ID Spreadsheet existing..."
                        value={spreadsheetId}
                        onChange={(e) => setSpreadsheetId(e.target.value)}
                        className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-250 rounded-xl focus:outline-none focus:bg-white"
                      />
                    </div>

                    <div className="flex gap-2">
                      {isSheetsConnected ? (
                        <button 
                          onClick={handleDisconnectSheets}
                          className="flex-1 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 text-xs font-bold uppercase transition cursor-pointer"
                        >
                          Putuskan Koneksi
                        </button>
                      ) : (
                        <button 
                          onClick={() => handleConnectSheets(accessToken, spreadsheetId)}
                          className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase transition text-center shadow-md cursor-pointer"
                        >
                          Hubungkan Google Sheet
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Actions Block */}
                  <div className="border-t border-slate-100 pt-6 space-y-4">
                    <div>
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">Kontrol Aksi Spreadsheet</h4>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      <button 
                        onClick={handleCreateRealSheet}
                        disabled={isSyncingSheets}
                        className="w-full py-3 h-11 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl uppercase tracking-wider transition text-center shadow-lg shadow-emerald-50 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span className="text-sm">➕</span> {isSyncingSheets && !spreadsheetId ? 'Menghubungkan...' : 'Buat Spreadsheet Baru'}
                      </button>

                      <button 
                        onClick={handleSyncAllRows}
                        disabled={isSyncingSheets}
                        className="w-full py-3 h-11 bg-[#0F172A] hover:bg-slate-900 text-white text-xs font-bold rounded-xl uppercase tracking-wider transition disabled:opacity-50 text-center flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span className="text-sm">🔄</span> {isSyncingSheets && spreadsheetId ? 'Menyinkronkan...' : 'Singkronkan Seluruh Antrean'}
                      </button>

                      <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-800">Auto-Sync Aktif</p>
                          <p className="text-[10px] text-slate-400">Sync otomatis saat order berubah</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={autoSheetsSync}
                            onChange={(e) => handleToggleAutoSync(e.target.checked)}
                            className="sr-only peer" 
                          />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-550"></div>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Spreadsheet Live Preview Representation */}
                <div className="lg:col-span-2 bg-white border border-slate-150 rounded-3xl p-6 lg:p-8 flex flex-col justify-between">
                  <div className="space-y-1 pb-4 mb-4 border-b border-slate-100 flex justify-between items-center flex-wrap gap-2">
                    <div>
                      <h3 className="font-extrabold text-[#0F172A] text-base flex items-center gap-2">
                        <span className="text-emerald-600 font-extrabold">田</span> Tampilan visual live spreadsheet (Data Antrean)
                      </h3>
                      <p className="text-xs text-slate-400">Representasi kolom dan baris yang tersinkronisasi di Google Sheets cloud</p>
                    </div>

                    <div className="flex items-center gap-1.5 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span className="text-[10px] text-emerald-800 font-black">ACTIVE GRID</span>
                    </div>
                  </div>

                  {/* Spreadsheet Grid Design Component */}
                  <div className="flex-1 w-full overflow-auto max-h-[350px] border border-slate-200 rounded-xl relative">
                    <table className="w-full text-xs text-left border-collapse min-w-[900px]">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200 text-slate-500 font-mono text-[10px]">
                          <th className="px-1 border-r border-[#E2E8F0] w-6 text-center select-none bg-slate-150"></th>
                          {sheetRows[0]?.map((col, idx) => (
                            <th key={idx} className="px-3 py-2 border-r border-[#E2E8F0] text-center font-bold bg-[#F8FAFC]">
                              {String.fromCharCode(65 + idx)}
                            </th>
                          ))}
                        </tr>
                        <tr className="bg-emerald-50 text-slate-700 font-bold border-b border-[#E2E8F0]">
                          <td className="px-1 border-r border-[#E2E8F0] w-6 text-center bg-slate-100 select-none">1</td>
                          {sheetRows[0]?.map((col, idx) => (
                            <td key={idx} className="px-3 py-1.5 border-r border-[#E2E8F0] font-extrabold bg-emerald-50 text-emerald-850 font-sans text-[11px] truncate max-w-[150px]">
                              {col}
                            </td>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] font-sans text-slate-700 bg-white">
                        {sheetRows.slice(1).map((row, rowIdx) => (
                          <tr key={rowIdx} className="hover:bg-slate-50/50 transition-all">
                            <td className="px-1 border-r border-[#E2E8F0] text-center bg-slate-100/80 font-mono text-[9px] select-none text-slate-400">{rowIdx + 2}</td>
                            {row.map((cell, cellIdx) => (
                              <td key={cellIdx} className={`px-3 py-2.5 border-r border-[#E2E8F0] font-medium leading-normal text-[11px] max-w-[160px] truncate ${
                                cell.startsWith('PRT-') ? 'font-mono font-bold text-slate-900' :
                                cell === 'paid' || cell === 'completed' || cell === 'collected' ? 'text-emerald-700 font-extrabold animate-pulse' :
                                cell === 'waiting_process' || cell === 'printing' ? 'text-indigo-600 font-extrabold' :
                                cell === 'pending' || cell === 'waiting_payment' ? 'text-amber-600 font-extrabold' : cell
                              }`}>
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="text-[10px] text-slate-400 mt-3 flex justify-between items-center">
                    <span>* Visualisasi ini disinkronisasikan langsung dari data antrean Kiosk lokal Anda.</span>
                    <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Range: Data Antrean!A1:J{sheetRows.length}</span>
                  </div>
                </div>
              </div>

              {/* Console Logs Widget */}
              <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5 shadow-inner">
                <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-3">
                  <span className="text-xs font-black uppercase text-amber-500 tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> Konsol Aktivitas Google Sheets API
                  </span>
                  <button 
                    onClick={() => setSheetLogs(['System: Pembersihan log log selesai.'])}
                    className="text-[10px] font-bold text-slate-500 hover:text-white transition uppercase"
                  >
                    Hapus Log
                  </button>
                </div>

                <div className="font-mono text-xs text-slate-450 space-y-1.5 max-h-[140px] overflow-y-auto pl-2">
                  {sheetLogs.map((log, idx) => (
                    <div key={idx} className={
                      log.includes('Error') ? 'text-rose-450' : 
                      log.includes('Berhasil') || log.includes('success') ? 'text-emerald-450' : 
                      log.includes('Menghubungi') || log.includes('Meminta') ? 'text-indigo-400' : 'text-slate-400'
                    }>
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Notifications */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-[2rem] border border-slate-150 p-6 md:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-[#0F172A]">Simulasi Log Notifikasi WhatsApp</h2>
                <p className="text-xs text-slate-450">Lihat riwayat pesan WA otomatis yang terkirim ke WhatsApp pelanggan secara real-time demi mempermudah antrean.</p>
              </div>

              <div className="space-y-4">
                {notifications.length === 0 ? (
                  <p className="text-center py-10 text-slate-450 font-medium">Belum ada notifikasi terkirim hari ini.</p>
                ) : (
                  notifications.map((n, i) => (
                    <div key={i} className="border border-slate-150 rounded-2xl p-4 bg-slate-50 text-xs">
                      <div className="flex justify-between items-center text-slate-450 border-b border-slate-200/60 pb-2 mb-2 font-semibold">
                        <span>Penerima: <strong>{n.customerName} (+{n.phone})</strong></span>
                        <span>Dikirim: {new Date(n.sentAt).toLocaleTimeString('id-ID')}</span>
                      </div>
                      <p className="whitespace-pre-line text-slate-705 leading-relaxed font-mono">
                        {n.message}
                      </p>
                      <div className="flex justify-between items-center mt-3 pt-2 text-[10px] text-indigo-500 font-black tracking-widest uppercase">
                        <span>Status WhatsApp API: SENT ✔</span>
                        <span>Order ID: {n.orderId}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 6: Logs */}
          {activeTab === 'logs' && (
            <div className="bg-white rounded-[2rem] border border-slate-150 p-6 md:p-8 space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-[#0F172A]">Log Aktivitas Sistem (Auditing)</h2>
                <p className="text-xs text-slate-450">Tabel riwayat tindakan penting operator, kasir, dan integrasi QRIS gateway untuk transparansi data.</p>
              </div>

              <div className="border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-[#0F172A] text-white text-xs uppercase font-extrabold tracking-wider">
                    <tr>
                      <th className="px-6 py-3">Kasir / Operator</th>
                      <th className="px-6 py-3">Peran (Role)</th>
                      <th className="px-6 py-3">Tindakan</th>
                      <th className="px-6 py-3">Rincian Informasi</th>
                      <th className="px-6 py-3 text-right">Waktu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] font-medium text-slate-650 bg-white">
                    {logs.map((log, i) => (
                      <tr key={i} className="hover:bg-slate-50 transition-colors text-xs">
                        <td className="px-6 py-3.5 font-bold text-[#0F172A]">{log.username}</td>
                        <td className="px-6 py-3.5 font-bold uppercase text-[10px] text-indigo-650">{log.role.replace('_', ' ')}</td>
                        <td className="px-6 py-3.5 font-bold text-slate-800">{log.action}</td>
                        <td className="px-6 py-3.5 text-slate-550">{log.details}</td>
                        <td className="px-6 py-3.5 text-right font-mono text-[10px] text-slate-450">
                          {new Date(log.timestamp).toLocaleTimeString('id-ID')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
      
      {/* Mini footer */}
      <footer className="bg-white border-t border-slate-200 px-8 py-3 flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-slate-400">
        <span>Kiosk Administration Panel</span>
        <span>Version 1.0.4 • Security: RBAC Enabled</span>
      </footer>
    </div>
  );
}
