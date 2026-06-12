/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Printer, User, FileText, CreditCard, ChevronRight, CheckCircle2, 
  Trash2, Plus, Clock, HelpCircle, LogIn, RefreshCw, Smartphone, 
  BookOpen, Compass, Grid, ArrowLeft, Eye, ShieldAlert, Check, Settings
} from 'lucide-react';
import { 
  PaperSize, PrintColor, PrintMode, PrintOrientation, 
  PhotoSize, PhotoPaperType, UploadedFile, OrderItem, 
  PaymentMethod, Customer, Order, PriceList, User as AppUser,
  PrintServiceType, DocumentSettings, PhotoSettings
} from './types';
import KioskStepper from './components/KioskStepper';
import OrderTracker from './components/OrderTracker';
import AdminDashboard from './components/AdminDashboard';

// Mock files template options to simulate custom uploads instantly
const MOCK_FILE_TEMPLATES = [
  { name: 'Proposal_Keren_Selesai.pdf', type: 'application/pdf', size: 2450000, pages: 12, serviceType: 'document' },
  { name: 'Foto_Wajah_Pasfoto.jpg', type: 'image/jpeg', size: 1200000, pages: 1, serviceType: 'photo' },
  { name: 'Slide_Metodologi_Penelitian.pptx', type: 'application/vnd.ms-powerpoint', size: 4500000, pages: 8, serviceType: 'document' },
  { name: 'Tabel_Analisis_Data.xlsx', type: 'application/vnd.ms-excel', size: 850000, pages: 3, serviceType: 'document' }
];

export default function App() {
  // Navigation Screens: 'kiosk_home' | 'kiosk_booking' | 'tracking' | 'admin_dashboard'
  const [screen, setScreen] = useState<'kiosk_home' | 'kiosk_booking' | 'tracking' | 'admin_dashboard'>('kiosk_home');
  
  // Admin Authorization State
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Kiosk Booking State
  const [currentStep, setCurrentStep] = useState(0);
  const [customer, setCustomer] = useState<Customer>({ name: '', phone: '', email: '' });
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('qris');
  const [finalCreatedOrder, setFinalCreatedOrder] = useState<Order | null>(null);

  // Storage / Pricing list loaded from backend
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  
  // Real-time payment simulation
  const [qrisPaidSimulated, setQrisPaidSimulated] = useState(false);
  const [isQrisVerifying, setIsQrisVerifying] = useState(false);
  const [bankTransferReceipt, setBankTransferReceipt] = useState<string>('');

  useEffect(() => {
    // Load initial price list
    fetch('/api/price-list')
      .then(res => res.json())
      .then(data => setPriceLists(data))
      .catch(err => console.error('Error fetching price lists', err));
  }, [screen]);

  // Pricing formula helpers
  const getPrinceOfKey = (key: string): number => {
    const found = priceLists.find(p => p.key === key);
    return found ? found.price : 0;
  };

  const calculateItemSubtotal = (
    serviceType: PrintServiceType,
    docSettings?: DocumentSettings,
    photoSettings?: PhotoSettings
  ): number => {
    if (serviceType === 'document' && docSettings) {
      const basePaperPrice = getPrinceOfKey(docSettings.paperSize);
      const colorPrice = getPrinceOfKey(docSettings.colorMode);
      const duplexPenalty = docSettings.printMode === 'double' ? getPrinceOfKey('duplex') : 0;
      
      const pricePerPage = basePaperPrice + colorPrice + duplexPenalty;
      return pricePerPage * docSettings.totalPages * docSettings.copies;
    } 
    
    if (serviceType === 'photo' && photoSettings) {
      const baseSizePrice = getPrinceOfKey(photoSettings.size);
      const paperTypePrice = getPrinceOfKey(photoSettings.paperType);
      
      return (baseSizePrice + paperTypePrice) * photoSettings.copies;
    }

    return 0;
  };

  // Stepper titles
  const STOPS = [
    { title: 'Identitas', desc: 'Isi data pemesan', icon: User },
    { title: 'Upload', desc: 'Unggah file cetak', icon: FileText },
    { title: 'Spesifikasi', desc: 'Atur kertas & ukuran', icon: Settings },
    { title: 'Pembayaran', desc: 'Pilih tipe bayar', icon: CreditCard }
  ];

  // Simulated drop/upload trigger
  const handleSimulateUpload = (templateIdx: number) => {
    const template = MOCK_FILE_TEMPLATES[templateIdx];
    const newFile: UploadedFile = {
      id: 'file-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      name: template.name,
      size: template.size,
      type: template.type,
      totalPages: template.pages,
    };

    setUploadedFiles([...uploadedFiles, newFile]);

    // Create default print details based on service type
    const defaultItem: OrderItem = {
      id: 'item-' + Date.now() + '-' + Math.floor(Math.random() * 100),
      fileId: newFile.id,
      fileName: newFile.name,
      serviceType: template.serviceType as PrintServiceType,
      subtotal: 0
    };

    if (template.serviceType === 'document') {
      defaultItem.documentSettings = {
        paperSize: 'A4',
        colorMode: 'bw',
        printMode: 'single',
        orientation: 'portrait',
        copies: 1,
        pagesRange: 'all',
        totalPages: template.pages
      };
      defaultItem.subtotal = calculateItemSubtotal('document', defaultItem.documentSettings);
    } else {
      defaultItem.photoSettings = {
        size: '4R',
        paperType: 'glossy',
        copies: 1
      };
      defaultItem.subtotal = calculateItemSubtotal('photo', undefined, defaultItem.photoSettings);
    }

    setOrderItems([...orderItems, defaultItem]);
  };

  const handleRemoveFile = (fileId: string) => {
    setUploadedFiles(uploadedFiles.filter(f => f.id !== fileId));
    setOrderItems(orderItems.filter(item => item.fileId !== fileId));
  };

  // Update configuration parameters for Document Item
  const handleUpdateDocSettings = (itemId: string, key: keyof DocumentSettings, value: any) => {
    setOrderItems(orderItems.map(item => {
      if (item.id === itemId && item.documentSettings) {
        const nextSettings = { ...item.documentSettings, [key]: value };
        return {
          ...item,
          documentSettings: nextSettings,
          subtotal: calculateItemSubtotal('document', nextSettings)
        };
      }
      return item;
    }));
  };

  // Update configuration parameters for Photo Item
  const handleUpdatePhotoSettings = (itemId: string, key: keyof PhotoSettings, value: any) => {
    setOrderItems(orderItems.map(item => {
      if (item.id === itemId && item.photoSettings) {
        const nextSettings = { ...item.photoSettings, [key]: value };
        return {
          ...item,
          photoSettings: nextSettings,
          subtotal: calculateItemSubtotal('photo', undefined, nextSettings)
        };
      }
      return item;
    }));
  };

  const runningTotalCost = orderItems.reduce((acc, it) => acc + it.subtotal, 0);

  // Authenticate Admin panel
  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername })
      });
      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data.user);
        setIsLoginModalOpen(false);
        setScreen('admin_dashboard');
      } else {
        const errorData = await response.json();
        setLoginError(errorData.error || 'Login gagal.');
      }
    } catch (err) {
      console.error(err);
      setLoginError('Koneksi server bermasalah.');
    }
  };

  // Submit Order flow from KIOSK
  const submitKioskOrder = async () => {
    setIsSubmittingOrder(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer,
          items: orderItems,
          paymentMethod: selectedPaymentMethod
        })
      });

      if (response.ok) {
        const finalOrder: Order = await response.json();
        setFinalCreatedOrder(finalOrder);
        
        // If transfer selected and a screenshot has been uploaded, immediately finalize upload
        if (selectedPaymentMethod === 'transfer' && bankTransferReceipt) {
          await fetch(`/api/orders/${finalOrder.id}/payment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              method: 'transfer',
              bankName: 'Simulated Bank',
              accountNumber: '99201923',
              receiptUrl: bankTransferReceipt
            })
          });
          // Reload status of created order
          finalOrder.payment.status = 'waiting_verification';
          finalOrder.payment.receiptUrl = bankTransferReceipt;
          setFinalCreatedOrder(finalOrder);
        }

        setCurrentStep(4); // Trigger antrean ticket completed!
      } else {
        alert('Gagal mengirim pesanan ke server. Cobalah beberapa saat lagi.');
      }
    } catch (err) {
      console.error(err);
      alert('Koneksi server error.');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Real-time simulate QRIS payment verification
  const handleVerifyQrisInstant = async () => {
    if (!finalCreatedOrder) return;
    setIsQrisVerifying(true);
    try {
      const res = await fetch(`/api/orders/${finalCreatedOrder.id}/simulate-qris-pay`, { method: 'POST' });
      if (res.ok) {
        setQrisPaidSimulated(true);
        const data = await res.json();
        setFinalCreatedOrder(data.order);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsQrisVerifying(false);
    }
  };

  // Clear everything & start new print booking
  const startNewOrder = () => {
    setCustomer({ name: '', phone: '', email: '' });
    setUploadedFiles([]);
    setOrderItems([]);
    setFinalCreatedOrder(null);
    setCurrentStep(0);
    setQrisPaidSimulated(false);
    setBankTransferReceipt('');
    setScreen('kiosk_booking');
  };

  // Receipt transfer file mockup
  const handleReceiptMockUpload = () => {
    setBankTransferReceipt('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');
  };

  // Router for rendering
  if (screen === 'admin_dashboard' && currentUser) {
    return (
      <AdminDashboard 
        currentUser={currentUser}
        onLogout={() => {
          setCurrentUser(null);
          setScreen('kiosk_home');
        }}
      />
    );
  }

  if (screen === 'tracking') {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <nav className="bg-white border-b-2 border-[#E2E8F0] px-8 py-4 flex justify-between items-center shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#6366F1] rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-150">
              <Printer className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-[#0F172A]">KIOS<span className="text-[#6366F1]">PRINT</span></h1>
              <p className="text-xs font-bold text-slate-400 tracking-wider">Self-service Antrean Cetak</p>
            </div>
          </div>
        </nav>
        <OrderTracker 
          onBack={() => setScreen('kiosk_home')}
          onPayUnpaid={(o) => {
            setFinalCreatedOrder(o);
            setCustomer(o.customer);
            setSelectedPaymentMethod(o.payment.method);
            setScreen('kiosk_booking');
            setCurrentStep(3); // jump directly to payment action
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col select-none text-[#1E293B] font-sans" id="root-viewport">
      
      {/* GLOBAL NAVBAR */}
      <nav className="bg-white border-b-2 border-[#E2E8F0] px-6 md:px-8 py-4 flex justify-between items-center shadow-sm relative z-20">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-[#6366F1] rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-150">
            <Printer className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#0F172A]">KIOS<span className="text-[#6366F1]">PRINT</span></h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tempat Cetak Pintar Mandiri</p>
          </div>
        </div>

        {screen === 'kiosk_booking' && currentStep < 4 && (
          <div className="hidden lg:block">
            <KioskStepper currentStep={currentStep} steps={STOPS} />
          </div>
        )}

        <div className="flex gap-2">
          {screen === 'kiosk_home' ? (
            <button 
              onClick={() => setIsLoginModalOpen(true)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold uppercase transition flex items-center gap-1.5"
            >
              <LogIn className="w-4 h-4" /> Admin
            </button>
          ) : (
            <button 
              onClick={() => setScreen('kiosk_home')}
              className="px-4 py-2 border border-slate-250 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold uppercase transition"
            >
              Batal & Keluar
            </button>
          )}
        </div>
      </nav>

      {/* 1. WELCOME SCREEN */}
      {screen === 'kiosk_home' && (
        <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center" id="home-panel">
          
          {/* Welcome Text Panel */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-block px-4 py-1.5 bg-indigo-50 text-indigo-700 font-bold rounded-2xl text-xs tracking-wider uppercase">
              ⚡ Digital Self-Service KIOSK
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-[#0F172A] tracking-tight leading-tight">
              Cetak Dokumen & Foto <br />
              <span className="text-[#6366F1]">Mudah Tanpa Antre!</span>
            </h1>
            <p className="text-md text-slate-500 leading-relaxed max-w-xl">
              Unggah proposal, tugas kuliah, ataupun foto kenangan terbaik Anda di layar sentuh ini secara mandiri. Lakukan pembayaran instan lewat QRIS, tunjukkan tiket Anda ke operator, dan cetakan siap dibawa pulang!
            </p>

            {/* CTA action buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button 
                onClick={startNewOrder}
                className="px-8 py-5 bg-[#10B981] hover:bg-emerald-600 active:scale-95 text-white font-black text-lg md:text-xl rounded-[2rem] shadow-xl shadow-emerald-150 tracking-wide uppercase flex items-center justify-center gap-3 transition-all"
              >
                Mulai Cetak Mandiri
                <ChevronRight className="w-6 h-6" />
              </button>

              <button 
                onClick={() => setScreen('tracking')}
                className="px-8 py-5 border-2 border-slate-250 bg-white text-slate-705 font-bold text-md rounded-[2rem] active:scale-95 tracking-wide shadow-sm hover:border-indigo-300 transition-all flex items-center justify-center gap-2"
              >
                Lacak Status Pesanan
                <Clock className="w-5 h-5 text-indigo-500" />
              </button>
            </div>

            {/* Instructions */}
            <div className="pt-8 border-t border-slate-200">
              <p className="text-xs font-black uppercase text-indigo-500 tracking-widest mb-3">4 Langkah Mudah Penggunaan Kiosk</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { n: '1', t: 'Data Diri', d: 'Isi Nama & No. HP' },
                  { n: '2', t: 'Upload file', d: 'Pilih PDF/Gambar' },
                  { n: '3', t: 'Setting', d: 'Pilih Kertas & Copy' },
                  { n: '4', t: 'Bayar QRIS', d: 'Struk otomatis jadi' }
                ].map((item, i) => (
                  <div key={i} className="bg-white border border-slate-150 p-4 rounded-2xl shadow-sm hover:border-slate-350 transition">
                    <span className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 text-xs font-black flex items-center justify-center mb-1.5">{item.n}</span>
                    <h4 className="text-xs font-black text-[#0F172A]">{item.t}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">{item.d}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pricing Quick-reference lists */}
          <div className="lg:col-span-5 bg-white border border-slate-150 rounded-[2.5rem] p-6 shadow-xl lg:p-8 relative overflow-hidden self-start">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 opacity-20 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>
            
            <h3 className="text-md font-extrabold text-[#0F172A] pb-3 border-b-2 border-slate-100 mb-4 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#6366F1]"></span>
              Informasi Biaya Dasar Cetak
            </h3>

            {priceLists.length === 0 ? (
              <p className="text-xs text-slate-400">Loading harga...</p>
            ) : (
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-450 uppercase mb-2">Cetak Dokumen (Per Lembar)</h4>
                  <div className="space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
                    <div className="flex justify-between font-medium">
                      <span>Kertas A4 / F4 (Hitam Putih)</span>
                      <strong className="text-slate-900 font-mono">Rp {(getPrinceOfKey('A4') + getPrinceOfKey('bw')).toLocaleString('id-ID')} / lembar</strong>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Kertas A4 / F4 (Full Warna)</span>
                      <strong className="text-slate-900 font-mono">Rp {(getPrinceOfKey('A4') + getPrinceOfKey('color')).toLocaleString('id-ID')} / lembar</strong>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Duplex Bolak-balik (Double Side)</span>
                      <strong className="text-indigo-650 font-mono">+ Rp {getPrinceOfKey('duplex').toLocaleString('id-ID')}</strong>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-450 uppercase mb-2">Cetak Foto Premium</h4>
                  <div className="space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
                    <div className="flex justify-between font-medium">
                      <span>Ukuran 3R / 4R (Glossy)</span>
                      <strong className="text-slate-900 font-mono">Rp {(getPrinceOfKey('4R') + getPrinceOfKey('glossy')).toLocaleString('id-ID')} / lbr</strong>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Ukuran 10R Premium (Matte)</span>
                      <strong className="text-slate-900 font-mono">Rp {(getPrinceOfKey('10R') + getPrinceOfKey('matte')).toLocaleString('id-ID')} / lbr</strong>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-450 uppercase mb-2">Finishing Buku & Jilid</h4>
                  <div className="space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
                    <div className="flex justify-between font-medium">
                      <span>Jilid Lakban / Soft Cover</span>
                      <strong className="text-slate-900 font-mono">Rp {getPrinceOfKey('soft').toLocaleString('id-ID')}</strong>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Jilid Hard Cover Eksklusif</span>
                      <strong className="text-slate-900 font-mono">Rp {getPrinceOfKey('hard').toLocaleString('id-ID')}</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* 2. KIOSK BOOKING FORM FLOW */}
      {screen === 'kiosk_booking' && (
        <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col lg:flex-row gap-6">
          
          {/* Main workspace (Left panel) */}
          <div className="flex-1 bg-white border border-slate-150 p-6 md:p-10 rounded-[2.5rem] shadow-sm space-y-6 flex flex-col justify-between">
            <div>
              {/* STAGE 0: Customer details */}
              {currentStep === 0 && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-2xl font-black text-[#0F172A] flex items-center gap-2">
                      <span className="w-2 h-6 bg-[#6366F1] rounded-full"></span>
                      Data Lengkap Pelanggan
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">Isi informasi untuk mempermudah antrean produksi dan notifikasi WhatsApp otomatis jika cetakan selesai.</p>
                  </div>

                  <div className="space-y-4 max-w-md">
                    <div>
                      <label className="text-xs font-black uppercase text-slate-450 ml-1">Nama Lengkap Anda *</label>
                      <input 
                        type="text"
                        required
                        value={customer.name}
                        onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                        placeholder="Contoh: Muhammad Rafli"
                        className="w-full mt-2 p-4 rounded-2xl bg-[#F8FAFC] border-2 border-slate-200 text-[#0F172A] font-bold text-md focus:border-[#6366F1] focus:ring-0 outline-none transition-all placeholder:text-slate-300"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-black uppercase text-slate-450 ml-1">Nomor HP / WhatsApp Aktif *</label>
                      <input 
                        type="text"
                        required
                        value={customer.phone}
                        onChange={(e) => setCustomer({ ...customer, phone: e.target.value.replace(/[^0-9]/g, '') })}
                        placeholder="Contoh: 081234567890 (Wajib nomor aktif)"
                        className="w-full mt-2 p-4 rounded-2xl bg-[#F8FAFC] border-2 border-slate-200 text-[#0F172A] font-bold text-md focus:border-[#6366F1] focus:ring-0 outline-none transition-all placeholder:text-slate-300 font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-black uppercase text-slate-450 ml-1">Email (Opsional)</label>
                      <input 
                        type="email"
                        value={customer.email || ''}
                        onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                        placeholder="Contoh: rafli@example.com"
                        className="w-full mt-2 p-4 rounded-2xl bg-[#F8FAFC] border-2 border-slate-200 text-[#0F172A] font-bold text-md focus:border-[#6366F1] focus:ring-0 outline-none transition-all placeholder:text-slate-300"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STAGE 1 & 2 COMBINED: File selection & Specs setup */}
              {(currentStep === 1 || currentStep === 2) && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-2xl font-black text-[#0F172A] flex items-center gap-2">
                      <span className="w-2 h-6 bg-[#6366F1] rounded-full"></span>
                      Unggah File & Pilih Spesifikasi Cetak
                    </h2>
                    <p className="text-xs text-slate-450 mt-1">
                      Pilih atau simulasikan file digital Anda (PDF, DOCX, JPG, PNG) lalu atur ukuran kertas serta warna hasil cetak.
                    </p>
                  </div>

                  {/* Drop zone UI */}
                  {uploadedFiles.length === 0 ? (
                    <div className="border-4 border-dashed border-slate-200 rounded-[2rem] p-8 md:p-12 text-center bg-slate-50/50 flex flex-col items-center justify-center gap-4 hover:border-indigo-300/60 transition-all">
                      <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center">
                        <FileText className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="font-extrabold text-[#0F172A] text-lg">Sentuh layar atau letakkan file di sini</p>
                        <p className="text-xs text-slate-450 mt-1">Dapat mengupload beberapa file berformat PDF, Word (DOCX), Excel, PPT, JPEG, atau PNG</p>
                      </div>

                      {/* Simulation File Helper Button (crucial for frictionless sandbox experience) */}
                      <div className="border-t border-slate-200 pt-6 w-full max-w-md">
                        <span className="text-[10px] font-black uppercase text-indigo-600 block mb-2 tracking-widest">Simulasikan Upload Mandiri:</span>
                        <div className="grid grid-cols-2 gap-2">
                          {MOCK_FILE_TEMPLATES.map((item, idx) => (
                            <button 
                              key={idx}
                              onClick={() => handleSimulateUpload(idx)}
                              className="p-3 bg-white hover:bg-slate-50 border border-slate-250 hover:border-indigo-400 rounded-xl text-left text-xs transition-all flex flex-col justify-between"
                            >
                              <strong className="text-slate-[#0F172A] text-[11px] truncate block w-full">{item.name}</strong>
                              <span className="text-[9px] text-indigo-500 font-bold uppercase mt-1">Simulate {item.serviceType}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Active File spec editor panels */}
                      <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-150">
                        <div className="flex gap-2 items-center">
                          <CheckCircle2 className="text-emerald-500 w-5 h-5 animate-bounce" />
                          <span className="text-xs font-black uppercase tracking-wider text-slate-600">{uploadedFiles.length} file berhasil diunggah</span>
                        </div>
                        <button 
                          onClick={() => {
                            // Quick simulate upload another
                            handleSimulateUpload(0);
                          }}
                          className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl transition flex items-center gap-1"
                        >
                          <Plus className="w-4 h-4" /> Tambah File Baru
                        </button>
                      </div>

                      <div className="space-y-6">
                        {orderItems.map((item, idx) => {
                          const fileDetail = uploadedFiles.find(f => f.id === item.fileId);
                          if (!fileDetail) return null;

                          return (
                            <div 
                              key={item.id}
                              className="border-2 border-slate-200 bg-white rounded-3xl p-6 shadow-sm flex flex-col gap-6 relative"
                              id={`item-configure-${item.id}`}
                            >
                              <button 
                                onClick={() => handleRemoveFile(item.fileId)}
                                className="absolute top-5 right-5 text-rose-500 hover:text-rose-700 font-bold p-1 hover:bg-rose-50 rounded-lg transition"
                                title="Batal cetak file ini"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>

                              {/* Document header info */}
                              <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#6366F1] flex items-center justify-center">
                                  <FileText className="w-5 h-5" />
                                </div>
                                <div className="max-w-[80%]">
                                  <p className="font-extrabold text-sm text-[#0F172A] truncate">{item.fileName}</p>
                                  <p className="text-[10px] text-slate-450">
                                    {(fileDetail.size / (1024 * 1024)).toFixed(2)} MB • {item.serviceType === 'document' ? 'Layanan Cetak Dokumen' : 'Layanan Cetak Foto'}
                                  </p>
                                </div>
                              </div>

                              {/* Configurations Panel based on Service Type */}
                              {item.serviceType === 'document' && item.documentSettings && (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
                                  {/* Paper sizes */}
                                  <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-slate-450 ml-1">Ukuran Kertas</label>
                                    <select 
                                      value={item.documentSettings.paperSize}
                                      onChange={(e) => handleUpdateDocSettings(item.id, 'paperSize', e.target.value as PaperSize)}
                                      className="w-full py-2.5 px-3 rounded-xl border border-slate-250 text-xs font-bold bg-[#F8FAFC] text-slate-700"
                                    >
                                      <option value="A4">A4 (Standard)</option>
                                      <option value="F4">F4 / Folio (Legal)</option>
                                      <option value="Letter">Letter</option>
                                      <option value="Legal">Legal</option>
                                      <option value="A3">A3 (Besar / Poster)</option>
                                    </select>
                                  </div>

                                  {/* Color mode */}
                                  <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-slate-450 ml-1">Warna Hasil</label>
                                    <select 
                                      value={item.documentSettings.colorMode}
                                      onChange={(e) => handleUpdateDocSettings(item.id, 'colorMode', e.target.value as PrintColor)}
                                      className="w-full py-2.5 px-3 rounded-xl border border-slate-250 text-xs font-bold bg-[#F8FAFC] text-slate-700"
                                    >
                                      <option value="bw">Hitam Putih (B&W)</option>
                                      <option value="color">Berwarna (Full color)</option>
                                    </select>
                                  </div>

                                  {/* Print duplex mode */}
                                  <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-slate-450 ml-1">Mode Dupleks</label>
                                    <select 
                                      value={item.documentSettings.printMode}
                                      onChange={(e) => handleUpdateDocSettings(item.id, 'printMode', e.target.value as PrintMode)}
                                      className="w-full py-2.5 px-3 rounded-xl border border-slate-250 text-xs font-bold bg-[#F8FAFC] text-slate-700"
                                    >
                                      <option value="single">Satu Sisi (Single-sided)</option>
                                      <option value="double">Bolak-balik (Double-sided)</option>
                                    </select>
                                  </div>

                                  {/* Orientation */}
                                  <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-slate-450 ml-1">Orientasi Layout</label>
                                    <select 
                                      value={item.documentSettings.orientation}
                                      onChange={(e) => handleUpdateDocSettings(item.id, 'orientation', e.target.value as PrintOrientation)}
                                      className="w-full py-2.5 px-3 rounded-xl border border-slate-250 text-xs font-bold bg-[#F8FAFC] text-slate-700"
                                    >
                                      <option value="portrait">Tegak (Portrait)</option>
                                      <option value="landscape">Mendatar (Landscape)</option>
                                    </select>
                                  </div>

                                  {/* Copies counter */}
                                  <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-slate-450 ml-1 block">Jumlah Tiruan (Copies)</label>
                                    <div className="flex items-center gap-2">
                                      <button 
                                        type="button" 
                                        onClick={() => handleUpdateDocSettings(item.id, 'copies', Math.max(1, (item.documentSettings?.copies || 1) - 1))}
                                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-sm"
                                      >
                                        -
                                      </button>
                                      <span className="w-8 text-center font-bold font-mono text-sm">{item.documentSettings.copies}</span>
                                      <button 
                                        type="button" 
                                        onClick={() => handleUpdateDocSettings(item.id, 'copies', (item.documentSettings?.copies || 1) + 1)}
                                        className="w-8 h-8 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-750 font-bold flex items-center justify-center text-sm"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>

                                  {/* Range Halaman choice */}
                                  <div className="space-y-2 md:col-span-2">
                                    <label className="text-[10px] font-black uppercase text-slate-450 ml-1">Range Halaman Cetak</label>
                                    <div className="grid grid-cols-2 gap-2">
                                      <button 
                                        type="button"
                                        onClick={() => handleUpdateDocSettings(item.id, 'pagesRange', 'all')}
                                        className={`py-1.5 px-3 border text-xs font-bold rounded-lg transition-all ${
                                          item.documentSettings.pagesRange === 'all' 
                                            ? 'bg-indigo-50 border-indigo-300 text-[#6366F1]' 
                                            : 'border-slate-200 text-slate-500 hover:border-slate-350'
                                        }`}
                                      >
                                        Semua Halaman ({item.documentSettings.totalPages} hal)
                                      </button>
                                      <button 
                                        type="button"
                                        onClick={() => handleUpdateDocSettings(item.id, 'pagesRange', 'custom')}
                                        className={`py-1.5 px-3 border text-xs font-bold rounded-lg transition-all ${
                                          item.documentSettings.pagesRange === 'custom' 
                                            ? 'bg-indigo-50 border-indigo-300 text-[#6366F1]' 
                                            : 'border-slate-200 text-slate-500 hover:border-slate-350'
                                        }`}
                                      >
                                        Halaman Tertentu
                                      </button>
                                    </div>
                                    {item.documentSettings.pagesRange === 'custom' && (
                                      <input 
                                        type="text" 
                                        placeholder="Contoh: 1-5, 8, 11 (Total 12 hal)"
                                        value={item.documentSettings.customPages || ''}
                                        onChange={(e) => handleUpdateDocSettings(item.id, 'customPages', e.target.value)}
                                        className="w-full mt-1.5 p-2 rounded-xl bg-[#F8FAFC] border border-slate-250 text-xs font-semibold focus:border-indigo-400 outline-none"
                                      />
                                    )}
                                  </div>

                                  {/* Row showing individual price */}
                                  <div className="flex flex-col justify-end text-right border-l-2 border-slate-100 pl-4">
                                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Estimasi Harga File</span>
                                    <span className="text-md font-extrabold text-slate-800 font-mono mt-1">
                                      Rp {item.subtotal.toLocaleString('id-ID')}
                                    </span>
                                  </div>
                                </div>
                              )}

                              {/* Photo options */}
                              {item.serviceType === 'photo' && item.photoSettings && (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
                                  {/* Photo layout size */}
                                  <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-slate-450 ml-1">Ukuran Foto</label>
                                    <select 
                                      value={item.photoSettings.size}
                                      onChange={(e) => handleUpdatePhotoSettings(item.id, 'size', e.target.value as PhotoSize)}
                                      className="w-full py-2.5 px-3 rounded-xl border border-slate-250 text-xs font-bold bg-[#F8FAFC] text-slate-700"
                                    >
                                      <option value="2R">2R</option>
                                      <option value="3R">3R</option>
                                      <option value="4R">4R (Pasfoto Standard)</option>
                                      <option value="5R">5R</option>
                                      <option value="6R">6R</option>
                                      <option value="8R">8R</option>
                                      <option value="10R">10R (Besar)</option>
                                      <option value="custom">Ukuran Custom</option>
                                    </select>
                                  </div>

                                  {/* Paper Quality */}
                                  <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-slate-450 ml-1">Jenis Kertas Foto</label>
                                    <select 
                                      value={item.photoSettings.paperType}
                                      onChange={(e) => handleUpdatePhotoSettings(item.id, 'paperType', e.target.value as PhotoPaperType)}
                                      className="w-full py-2.5 px-3 rounded-xl border border-slate-250 text-xs font-bold bg-[#F8FAFC] text-slate-700"
                                    >
                                      <option value="glossy">Glossy (Mengkilap Premium)</option>
                                      <option value="matte">Matte / Doff (Anti Sidik Jari)</option>
                                    </select>
                                  </div>

                                  {/* Photo Copies Counter */}
                                  <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-slate-450 ml-1 block">Jumlah Cetak (Lembar)</label>
                                    <div className="flex items-center gap-2">
                                      <button 
                                        type="button" 
                                        onClick={() => handleUpdatePhotoSettings(item.id, 'copies', Math.max(1, (item.photoSettings?.copies || 1) - 1))}
                                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-xs"
                                      >
                                        -
                                      </button>
                                      <span className="w-8 text-center font-bold font-mono text-sm">{item.photoSettings.copies}</span>
                                      <button 
                                        type="button" 
                                        onClick={() => handleUpdatePhotoSettings(item.id, 'copies', (item.photoSettings?.copies || 1) + 1)}
                                        className="w-8 h-8 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-750 font-bold flex items-center justify-center text-xs"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>

                                  {/* Estimasi subtotal */}
                                  <div className="flex flex-col justify-end text-right border-l-2 border-slate-100 pl-4">
                                    <span className="text-[10px] font-black uppercase text-slate-440 tracking-wider">Estimasi Harga</span>
                                    <span className="text-md font-extrabold text-slate-800 font-mono mt-1">
                                      Rp {item.subtotal.toLocaleString('id-ID')}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STAGE 3: Final pricing Summary, Method selection, confirmation */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-2xl font-black text-[#0F172A] flex items-center gap-2">
                      <span className="w-2 h-6 bg-[#6366F1] rounded-full"></span>
                      Metode Pembayaran Mandiri
                    </h2>
                    <p className="text-xs text-slate-450 mt-1">Konfirmasi data tagihan pemesanan cetak serta pilih salah satu cara pembayaran praktis di bawah.</p>
                  </div>

                  {/* Customer Information summary */}
                  <div className="bg-slate-50 rounded-2xl p-5 border border-slate-150 grid grid-cols-3 gap-4 text-xs font-medium text-slate-600">
                    <div className="col-span-3 pb-3 border-b border-slate-200 flex justify-between items-center text-[#0F172A] font-black uppercase tracking-wider text-[10px]">
                      <span>Data Pemesan</span>
                      <span className="text-[#6366F1]">KIOSK SLIP</span>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Nama Lengkap</p>
                      <p className="font-bold text-slate-900">{customer.name}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Nomor HP</p>
                      <p className="font-mono font-bold text-slate-950">{customer.phone}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Metode Utama</p>
                      <p className="uppercase font-bold text-slate-900">{selectedPaymentMethod}</p>
                    </div>
                  </div>

                  {/* Method choice blocks list */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    {/* Method 1: QRIS Instant */}
                    <div 
                      onClick={() => setSelectedPaymentMethod('qris')}
                      className={`border-2 rounded-[2rem] p-6 cursor-pointer flex flex-col justify-between transition-all ${
                        selectedPaymentMethod === 'qris' 
                          ? 'border-[#6366F1] bg-indigo-50/20 ring-4 ring-[#6366F1]/5' 
                          : 'border-slate-200 bg-white hover:border-slate-350 shadow-sm'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-4">
                        <span className="font-black text-sm text-[#0F172A]">Otomatis QRIS</span>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedPaymentMethod === 'qris' ? 'border-[#6366F1] bg-[#6366F1]' : 'border-slate-300'
                        }`}>
                          {selectedPaymentMethod === 'qris' && <span className="w-2 h-2 rounded-full bg-white"></span>}
                        </div>
                      </div>
                      <p className="text-xs text-slate-450 leading-relaxed mb-6">Metode prioritas kami. QR code otomatis terbit seketika, dan divalidasi langsung oleh server.</p>
                      <span className="px-3 py-1 bg-indigo-50 text-[#6366F1] font-black rounded-lg text-[9px] w-fit uppercase">Verifikasi Instant ✔</span>
                    </div>

                    {/* Method 2: Cashier payment */}
                    <div 
                      onClick={() => setSelectedPaymentMethod('cash')}
                      className={`border-2 rounded-[2rem] p-6 cursor-pointer flex flex-col justify-between transition-all ${
                        selectedPaymentMethod === 'cash' 
                          ? 'border-[#6366F1] bg-indigo-50/20 ring-4 ring-[#6366F1]/5' 
                          : 'border-slate-200 bg-white hover:border-slate-350 shadow-sm'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-4">
                        <span className="font-black text-sm text-[#0F172A]">Tunai di Kasir</span>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedPaymentMethod === 'cash' ? 'border-[#6366F1] bg-[#6366F1]' : 'border-slate-300'
                        }`}>
                          {selectedPaymentMethod === 'cash' && <span className="w-2 h-2 rounded-full bg-white"></span>}
                        </div>
                      </div>
                      <p className="text-xs text-slate-450 leading-relaxed mb-6">Pesan cetak via kiosk kemudian bawa tiket registrasi Anda ke operator kasir untuk melunasi.</p>
                      <span className="px-3 py-1 bg-amber-50 text-amber-705 font-black rounded-lg text-[9px] w-fit uppercase">Bayar Di Counter</span>
                    </div>

                    {/* Method 3: Bank Transfer receipt */}
                    <div 
                      onClick={() => setSelectedPaymentMethod('transfer')}
                      className={`border-2 rounded-[2rem] p-6 cursor-pointer flex flex-col justify-between transition-all ${
                        selectedPaymentMethod === 'transfer' 
                          ? 'border-[#6366F1] bg-indigo-50/20 ring-4 ring-[#6366F1]/5' 
                          : 'border-slate-200 bg-white hover:border-slate-350 shadow-sm'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-4">
                        <span className="font-black text-sm text-[#0F172A]">Transfer Virtual</span>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedPaymentMethod === 'transfer' ? 'border-[#6366F1] bg-[#6366F1]' : 'border-slate-300'
                        }`}>
                          {selectedPaymentMethod === 'transfer' && <span className="w-2 h-2 rounded-full bg-white"></span>}
                        </div>
                      </div>
                      <p className="text-xs text-slate-450 leading-relaxed mb-3">Kirim dana ke Bank Mandiri percetakan kami dan lampirkan jaminan bukti bayar di tempat.</p>
                      
                      {selectedPaymentMethod === 'transfer' && (
                        <div className="mt-2 space-y-2">
                          <button 
                            type="button"
                            onClick={handleReceiptMockUpload}
                            className={`w-full py-1.5 text-center text-[10px] font-bold rounded-lg border ${
                              bankTransferReceipt ? 'bg-emerald-55 text-white border-emerald-600' : 'bg-slate-100 border-slate-300 text-slate-700'
                            }`}
                          >
                            {bankTransferReceipt ? 'Bukti Bayar Terlampir ✔' : '+ Simulasikan Bukti Transfer'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STAGE 4: Final Queue Ticket details after success create */}
              {currentStep === 4 && finalCreatedOrder && (
                <div className="space-y-6">
                  <div className="text-center space-y-3 pb-6 border-b border-slate-100">
                    <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2 shadow-lg shadow-emerald-50">
                      <CheckCircle2 className="w-10 h-10" />
                    </div>
                    <span className="inline-block px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-black uppercase">
                      Pesanan Berhasil Dikirim! ✔
                    </span>
                    <h2 className="text-3xl font-extrabold text-[#0F172A]">Antrean {finalCreatedOrder.queueNumber} Terdaftar</h2>
                    <p className="text-xs text-slate-450 max-w-md mx-auto">
                      Struk pesanan dengan ID <strong>{finalCreatedOrder.id}</strong> telah masuk ke basis data operator production.
                    </p>
                  </div>

                  {/* Flow specific to selected payment */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start pt-4">
                    {/* Left details receipt */}
                    <div className="bg-slate-50 border border-slate-150 p-6 rounded-[2rem] space-y-4">
                      <h3 className="font-extrabold text-sm text-[#0F172A] border-b border-slate-200 pb-2">Rincian Slip Antrean Kiosk</h3>
                      <div className="space-y-3 text-xs leading-relaxed text-slate-650">
                        <div className="flex justify-between">
                          <span>Kode Pemesanan:</span>
                          <strong className="text-[#0F172A] font-mono">{finalCreatedOrder.id}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Hari, Tanggal:</span>
                          <strong>{new Date(finalCreatedOrder.createdAt).toLocaleDateString('id-ID', { dateStyle: 'long' })}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Nama Pemesan:</span>
                          <strong className="text-[#0F172A]">{finalCreatedOrder.customer.name}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Nomor HP (WhatsApp):</span>
                          <strong className="font-mono text-slate-800">{finalCreatedOrder.customer.phone}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Metode Pembayaran:</span>
                          <strong className="uppercase">{finalCreatedOrder.payment.method}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Status Pembayaran:</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                            finalCreatedOrder.payment.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {finalCreatedOrder.payment.status === 'paid' ? 'LUNAS' : 'MEMBUTUHKAN VERIFIKASI / KASIR'}
                          </span>
                        </div>
                        <div className="border-t border-slate-200 pt-3 flex justify-between items-center text-sm font-extrabold">
                          <span className="text-slate-900">Total Pembayaran:</span>
                          <span className="text-lg text-indigo-600 font-mono">Rp {finalCreatedOrder.totalPrice.toLocaleString('id-ID')}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right Dynamic Action Payment visual */}
                    <div className="bg-white border-2 border-dashed border-slate-200 p-6 rounded-[2rem] space-y-4 text-center">
                      {finalCreatedOrder.payment.method === 'qris' && (
                        <div className="space-y-4">
                          <span className="block text-[10px] font-black uppercase text-indigo-500 tracking-wider">Pindai QRIS QR Code dibawah</span>
                          {/* Beautiful mockup QRIS barcode box */}
                          <div className="bg-slate-50 p-4 border rounded-2xl w-48 h-48 mx-auto flex items-center justify-center relative">
                            {/* Standard pixel artwork barcode visualization */}
                            <div className="grid grid-cols-4 gap-1 w-32 h-32 opacity-80">
                              {[...Array(16)].map((_, i) => (
                                <div key={i} className={`w-8 h-8 ${i % 3 === 0 || i % 5 === 0 ? 'bg-[#0F172A]' : 'bg-transparent'}`}></div>
                              ))}
                            </div>
                            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-2 py-1 border font-black text-[10px] rounded text-pink-650 tracking-tight">QRIS</span>
                          </div>

                          {finalCreatedOrder.payment.status === 'paid' ? (
                            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 animate-bounce">
                              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              Verifikasi Berhasil! Pembayaran Lunas
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <p className="text-xs text-slate-450">Simulasikan real-time payment webhook gateway di sini untuk pelunasan instan:</p>
                              <button 
                                onClick={handleVerifyQrisInstant}
                                disabled={isQrisVerifying}
                                className="w-full py-3 bg-[#10B981] hover:bg-[#059669] text-white text-xs font-black rounded-xl uppercase transition flex items-center justify-center gap-2"
                              >
                                {isQrisVerifying ? <RefreshCw className="animate-spin w-4 h-4" /> : 'Pembayaran QRIS Sukses Instan'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {finalCreatedOrder.payment.method === 'cash' && (
                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-left space-y-2">
                          <p className="text-xs font-black uppercase tracking-wider">Menunggu Pembayaran Tunai Ke Kasir</p>
                          <p className="text-xs leading-relaxed text-amber-800">
                            Silakan hampiri counter kasir percetakan, tunjukkan Nomor Antrean Anda (<strong>{finalCreatedOrder.queueNumber}</strong>), dan lakukan pelunasan Rp {finalCreatedOrder.totalPrice.toLocaleString('id-ID')} kepada petugas kasir agar file Anda bisa langsung diproduksi.
                          </p>
                        </div>
                      )}

                      {finalCreatedOrder.payment.method === 'transfer' && (
                        <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl text-blue-900 text-left space-y-2">
                          <p className="text-xs font-black uppercase tracking-wider">Pemeriksaan Bukti Transfer Bank</p>
                          <p className="text-xs leading-relaxed text-blue-850">
                            Terima kasih telah melampirkan bukti jaminan transfer. Tim kasir kami akan segera memverifikasi kuitansi tersebut pada monitor operasional dalam perkiraan waktu 1-3 menit.
                          </p>
                        </div>
                      )}

                      <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
                        <button 
                          onClick={startNewOrder}
                          className="w-full py-3.5 bg-[#6366F1] hover:bg-indigo-600 text-white font-bold text-xs uppercase rounded-xl transition"
                        >
                          Cetak Dokumen Lainnya
                        </button>
                        <button 
                          onClick={() => {
                            setScreen('kiosk_home');
                          }}
                          className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-705 text-xs font-bold rounded-xl transition"
                        >
                          Selesai & Keluar Layanan
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Stepper buttons (Kiosk footer controls) */}
            {currentStep < 4 && (
              <div className="flex justify-between items-center pt-8 border-t border-slate-100 mt-8">
                {currentStep > 0 ? (
                  <button 
                    type="button" 
                    onClick={() => setCurrentStep(currentStep - 1)}
                    className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-705 font-bold text-sm uppercase rounded-xl transition-all"
                  >
                    Sebelumnya
                  </button>
                ) : (
                  <button 
                    type="button" 
                    onClick={() => setScreen('kiosk_home')}
                    className="px-6 py-3 border border-slate-250 hover:bg-slate-50 text-slate-705 font-bold text-sm uppercase rounded-xl transition-all"
                  >
                    Batal
                  </button>
                )}

                {currentStep === 0 && (
                  <button 
                    type="button" 
                    onClick={() => {
                      if (!customer.name.trim() || !customer.phone.trim()) {
                        alert('Silakan lengkapi Nama Anda dan Nomor HP WhatsApp terlebih dahulu!');
                        return;
                      }
                      setCurrentStep(1);
                    }}
                    className="px-8 py-3 bg-[#6366F1] hover:bg-indigo-600 text-white font-black text-sm uppercase rounded-xl shadow-lg shadow-indigo-150 transition-all flex items-center gap-1"
                  >
                    Lanjutkan <ChevronRight className="w-4 h-4" />
                  </button>
                )}

                {(currentStep === 1 || currentStep === 2) && (
                  <button 
                    type="button" 
                    onClick={() => {
                      if (uploadedFiles.length === 0) {
                        alert('Silakan upload file dokumen/foto Anda terlebih dahulu. Silakan sentuh tombol di bawah untuk simulasi upload.');
                        return;
                      }
                      setCurrentStep(3); // Jump straight to payment method picker
                    }}
                    className="px-8 py-3 bg-[#6366F1] hover:bg-indigo-600 text-white font-black text-sm uppercase rounded-xl shadow-lg shadow-indigo-150 transition-all flex items-center gap-1"
                  >
                    Pilih Pembayaran <ChevronRight className="w-4 h-4" />
                  </button>
                )}

                {currentStep === 3 && (
                  <button 
                    type="button" 
                    onClick={submitKioskOrder}
                    disabled={isSubmittingOrder}
                    className="px-8 py-4 bg-[#10B981] hover:bg-emerald-600 active:scale-95 text-white font-black text-sm uppercase rounded-xl shadow-xl shadow-emerald-100 transition-all flex items-center gap-2"
                  >
                    {isSubmittingOrder ? <RefreshCw className="animate-spin w-4 h-4" /> : 'Buat Pesanan & Antrean 🚀'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Sidebar checkout breakdown details summary (Always visible except final step 4) */}
          {currentStep < 4 && (
            <aside className="w-full lg:w-80 flex flex-col gap-6">
              <div className="bg-[#0F172A] text-white p-6 md:p-8 rounded-[2.5rem] shadow-2xl flex flex-col justify-between flex-1 relative overflow-hidden min-h-[380px]">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 opacity-20 blur-3xl rounded-full translate-x-10 -translate-y-10"></div>
                
                <div className="relative z-10 space-y-6">
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#6366F1]">Konfirmasi Tagihan Cetak</h3>
                  
                  {orderItems.length === 0 ? (
                    <div className="py-12 text-center text-slate-500 text-xs font-semibold">
                      Belum ada file terpilih.
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                      {orderItems.map((item, id) => (
                        <div key={id} className="flex flex-col border-b border-slate-800/80 pb-3">
                          <span className="text-[10px] text-slate-500 font-bold uppercase">Item {id+1}</span>
                          <span className="font-bold truncate text-xs text-slate-200 mt-0.5">{item.fileName}</span>
                          <div className="flex justify-between items-end mt-1">
                            <span className="text-[10px] text-slate-400">
                              {item.serviceType === 'document' 
                                ? `${item.documentSettings?.paperSize} • ${item.documentSettings?.colorMode === 'bw' ? 'B&W' : 'Warna'} (${item.documentSettings?.copies} ex)`
                                : `${item.photoSettings?.size} • ${item.photoSettings?.paperType} (${item.photoSettings?.copies} lbr)`
                              }
                            </span>
                            <span className="font-bold text-xs font-mono text-emerald-450">Rp {item.subtotal.toLocaleString('id-ID')}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative z-10 mt-6 border-t border-slate-850 pt-4">
                  <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Total Biaya Cetak</div>
                  <div className="text-3xl font-black font-mono text-[#10B981]">Rp {runningTotalCost.toLocaleString('id-ID')}</div>
                </div>
              </div>
            </aside>
          )}

        </div>
      )}

      {/* ADMIN LOGIN MODAL */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl p-8 max-w-md w-full relative">
            <button 
              onClick={() => setIsLoginModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 font-bold"
            >
              ✕
            </button>

            <div className="text-center space-y-2 mb-6">
              <h3 className="text-xl font-extrabold text-[#0F172A] flex items-center justify-center gap-1.5">
                <ShieldAlert className="w-6 h-6 text-[#6366F1]" />
                Masuk Dashboard Admin
              </h3>
              <p className="text-xs text-slate-450">Pilih salah satu username di bawah untuk mensimulasikan otorisasi Multi-Role secara cepat:</p>
            </div>

            <form onSubmit={handleAdminLoginSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-400 block mb-2">Username login</label>
                <input 
                  type="text"
                  required
                  placeholder="admin / manager / operator / kasir"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="w-full p-3 bg-slate-50 border-2 border-slate-205 rounded-xl text-sm font-bold focus:outline-none focus:border-indigo-400"
                />
              </div>

              {loginError && (
                <p className="text-xs text-rose-600 font-semibold text-center">{loginError}</p>
              )}

              <button 
                type="submit"
                className="w-full py-3 bg-[#6366F1] hover:bg-indigo-600 text-white font-black text-xs uppercase tracking-widest rounded-xl transition shadow-lg shadow-indigo-150"
              >
                Masuk Sekarang
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col gap-2">
              <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Coba Akun Simulasi:</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { user: 'admin', role: 'Super Admin' },
                  { user: 'manager', role: 'Manager' },
                  { user: 'operator', role: 'Operator' },
                  { user: 'kasir', role: 'Kasir/Penerimaan' }
                ].map((account) => (
                  <button 
                    key={account.user}
                    onClick={() => { setLoginUsername(account.user); setLoginError(''); }}
                    className="p-2 border border-slate-200 bg-slate-50 rounded-lg text-left hover:border-indigo-300 transition-colors"
                  >
                    <p className="text-xs font-bold text-slate-800">{account.user}</p>
                    <p className="text-[9px] text-indigo-500 font-bold">{account.role}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER GENERAL */}
      <footer className="bg-white border-t border-slate-100 px-6 md:px-8 py-4 flex flex-col sm:flex-row justify-between items-center text-[10px] font-black uppercase tracking-widest text-[#94A3B8] gap-2 mt-auto">
        <div className="flex gap-6">
          <span>Panduan: Hubungi Operator</span>
          <span>ID KIOSK: K-710 / CENTRAL JKT</span>
        </div>
        <div>
          <span>Status Printer: Online ✔</span>
        </div>
      </footer>
    </div>
  );
}
