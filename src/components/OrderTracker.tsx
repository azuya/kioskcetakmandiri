/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, MapPin, Receipt, ArrowLeft, RefreshCw, FileText, CheckCircle2, Clock, Ban } from 'lucide-react';
import { Order, OrderStatus, PaymentStatus } from '../types';

interface OrderTrackerProps {
  onBack: () => void;
  onPayUnpaid: (order: Order) => void;
}

export default function OrderTracker({ onBack, onPayUnpaid }: OrderTrackerProps) {
  const [searchMethod, setSearchMethod] = useState<'id' | 'phone'>('id');
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<Order[]>([]);
  const [searched, setSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const STATUS_LABELS: Record<OrderStatus, { text: string; color: string; icon: any }> = {
    waiting_payment: { text: 'Menunggu Pembayaran', color: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900', icon: Clock },
    waiting_process: { text: 'Menunggu Proses/Verifikasi', color: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900', icon: Clock },
    printing: { text: 'Sedang Dicetak 🖨️', color: 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900 animate-pulse', icon: RefreshCw },
    completed: { text: 'Selesai Dicetak ✨', color: 'bg-emerald-150 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-450 dark:border-emerald-900', icon: CheckCircle2 },
    collected: { text: 'Sudah Diambil', color: 'bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-zinc-800/40 dark:text-zinc-400 dark:border-zinc-700', icon: CheckCircle2 },
    cancelled: { text: 'Dibatalkan', color: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/40 dark:text-rose-450 dark:border-rose-900', icon: Ban },
  };

  const PAYMENT_LABELS: Record<PaymentStatus, { text: string; color: string }> = {
    pending: { text: 'Belum Lunas', color: 'bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400' },
    waiting_verification: { text: 'Menunggu Verifikasi', color: 'bg-blue-100 text-blue-800 dark:bg-blue-950/30 dark:text-blue-400' },
    paid: { text: 'Lunas', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400' },
    failed: { text: 'Gagal', color: 'bg-rose-100 text-rose-800 dark:bg-rose-950/30 dark:text-rose-400' }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setSearched(true);
    setErrorMsg('');
    try {
      const response = await fetch('/api/orders');
      if (!response.ok) throw new Error('Gagal mengambil data pesanan.');
      const allOrders: Order[] = await response.json();

      let matched: Order[] = [];
      if (searchMethod === 'id') {
        matched = allOrders.filter(o => o.id.toLowerCase() === query.trim().toLowerCase() || o.queueNumber.toLowerCase() === query.trim().toLowerCase());
      } else {
        matched = allOrders.filter(o => o.customer.phone.replace(/[^0-9]/g, '').includes(query.replace(/[^0-9]/g, '')));
      }

      setResults(matched);
      if (matched.length === 0) {
        setErrorMsg(searchMethod === 'id' 
          ? 'Pesanan dengan kode ini tidak ditemukan. Coba cek kembali nomor di struk atau antrean Anda.'
          : 'Nomor HP tidak terdaftar pada pesanan hari ini.'
        );
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Koneksi server bermasalah.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6" id="order-tracker-screen">
      <button 
        onClick={onBack}
        className="mb-8 flex items-center gap-2 text-zinc-600 dark:text-zinc-400 hover:text-emerald-500 font-semibold text-lg transition-colors"
        id="tracker-back-btn"
      >
        <ArrowLeft className="w-5 h-5" /> Kembali ke Kiosk
      </button>

      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xl p-6 md:p-10 mb-8">
        <h2 className="text-3xl font-extrabold text-zinc-950 dark:text-white mb-2 ml-1">
          Lacak Status Pesanan
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-450 mb-8 ml-1">
          Masukkan kode pesanan (misal: PRT-20260612-001) atau nomor HP WhatsApp yang digunakan saat mendaftar.
        </p>

        {/* Option Tabs */}
        <div className="flex border-b border-zinc-200 dark:border-zinc-800 mb-8">
          <button 
            onClick={() => { setSearchMethod('id'); setResults([]); setSearched(false); setQuery(''); }}
            className={`pb-4 px-6 text-sm font-bold border-b-2 transition-all ${
              searchMethod === 'id' 
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' 
                : 'border-transparent text-zinc-400 hover:text-zinc-600'
            }`}
          >
            Berdasarkan Kode Pesanan / No. Antrean
          </button>
          <button 
            onClick={() => { setSearchMethod('phone'); setResults([]); setSearched(false); setQuery(''); }}
            className={`pb-4 px-6 text-sm font-bold border-b-2 transition-all ${
              searchMethod === 'phone' 
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' 
                : 'border-transparent text-zinc-400 hover:text-zinc-600'
            }`}
          >
            Berdasarkan Nomor HP Pelanggan
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 w-5 h-5" />
            <input 
              type="text" 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchMethod === 'id' ? 'Masukkan PRT-20260612-XXX atau Q-XXX' : 'Masukkan No. HP WhatsApp (misal: 0812...)'}
              className="w-full pl-12 pr-4 py-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800 border-2 border-zinc-200 dark:border-zinc-700 text-zinc-950 dark:text-white font-medium focus:border-emerald-500 focus:ring-0 outline-none text-md transition-all placeholder:text-zinc-400"
            />
          </div>
          <button 
            type="submit"
            disabled={isLoading || !query.trim()}
            className="px-8 py-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold text-md rounded-2xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 min-w-[150px]"
          >
            {isLoading ? <RefreshCw className="animate-spin w-5 h-5" /> : 'Lacak Sekarang'}
          </button>
        </form>

        {/* Results Container */}
        {searched && (
          <div className="mt-8 transition-all">
            {errorMsg ? (
              <div className="p-6 text-center border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl bg-zinc-50/50 dark:bg-zinc-950/20">
                <p className="text-zinc-500 dark:text-zinc-400 font-semibold">{errorMsg}</p>
              </div>
            ) : (
              <div className="space-y-6">
                <h3 className="text-md uppercase font-bold text-zinc-400 tracking-wider">
                  Hasil Pencarian ({results.length} ditemukan)
                </h3>

                {results.map((order) => {
                  const statusInfo = STATUS_LABELS[order.status] || { text: order.status, color: 'bg-zinc-100 text-zinc-800', icon: Clock };
                  const paymentInfo = PAYMENT_LABELS[order.payment.status] || { text: order.payment.status, color: 'bg-zinc-100 text-zinc-800' };
                  const StatusIcon = statusInfo.icon;

                  return (
                    <div 
                      key={order.id}
                      className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/10 rounded-2xl p-6 hover:border-emerald-500/50 transition-all"
                      id={`order-card-${order.id}`}
                    >
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 pb-6 border-b border-zinc-200/60 dark:border-zinc-800/60">
                        <div>
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="text-xl font-extrabold text-zinc-950 dark:text-white">
                              {order.id}
                            </span>
                            <span className="px-3 py-1 font-mono text-sm font-black bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 rounded-lg">
                              Antrean: {order.queueNumber}
                            </span>
                          </div>
                          <p className="text-sm text-zinc-450 mt-1">
                            Dibuat: {new Date(order.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2 items-center">
                          <span className={`px-4 py-2 border rounded-full text-xs font-bold flex items-center gap-2 ${statusInfo.color}`}>
                            <StatusIcon className="w-4 h-4" /> {statusInfo.text}
                          </span>
                          <span className={`px-3 py-1.5 rounded-lg text-xs font-bold ${paymentInfo.color}`}>
                            Keuangan: {paymentInfo.text}
                          </span>
                        </div>
                      </div>

                      {/* Items breakdown */}
                      <div className="space-y-3 mb-6">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Spesifikasi Cetak</span>
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-start text-sm">
                            <div>
                              <p className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                                <FileText className="w-4 h-4 text-zinc-400" /> {item.fileName}
                              </p>
                              <p className="text-xs text-zinc-500 dark:text-zinc-450 mt-0.5">
                                {item.serviceType === 'document' ? (
                                  <>
                                    Dokumen • Kertas {item.documentSettings?.paperSize} • {item.documentSettings?.colorMode === 'bw' ? 'Hitam Putih' : 'Warna'} • {item.documentSettings?.copies} copy ({item.documentSettings?.totalPages} hal)
                                  </>
                                ) : (
                                  <>
                                    Foto • Ukuran {item.photoSettings?.size} • Kertas {item.photoSettings?.paperType} • {item.photoSettings?.copies} lembar
                                  </>
                                )}
                              </p>
                            </div>
                            <span className="font-mono font-bold text-zinc-700 dark:text-zinc-300">
                              Rp {item.subtotal.toLocaleString('id-ID')}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Summary Section */}
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-zinc-200/30 dark:bg-zinc-800/30 rounded-xl p-4">
                        <div>
                          <p className="text-xs text-zinc-450 uppercase font-semibold">Total Pembayaran</p>
                          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                            Rp {order.totalPrice.toLocaleString('id-ID')}
                          </p>
                        </div>

                        {order.status === 'waiting_payment' && (
                          <button 
                            onClick={() => onPayUnpaid(order)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm px-6 py-3 rounded-xl transition-all shadow-md hover:shadow-emerald-550/20"
                          >
                            Metode Pembayaran / Bayar Sekarang
                          </button>
                        )}
                        {order.status === 'completed' && (
                          <span className="text-xs font-bold text-emerald-650 dark:text-emerald-450 animate-bounce">
                            Silakan tunjukkan struk ke Counter/Kasir untuk pengambilan!
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
