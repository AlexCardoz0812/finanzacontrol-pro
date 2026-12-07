import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Scale,
  CalendarRange,
  Plus,
  Trash2,
  Printer,
  Download,
  TrendingUp,
  TrendingDown,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  Building2,
  CreditCard,
  Banknote,
  Cloud,
  CloudOff,
  SlidersHorizontal,
  Edit3,
  Laptop,
  X
} from 'lucide-react';
import {
  collection,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { db, auth, initFirebaseAuth } from './firebase';

// --- CONFIGURACIÓN DE ROLES Y PERMISOS ---
const ROLES = {
  admin: {
    id: 'admin',
    name: 'Administrador',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    description: 'Control total: registrar, auditar, eliminar y configurar plantilla.',
    canCreateTx: true,
    canDeleteTx: true,
    canCreateAudit: true,
    canDeleteAudit: true,
    canEditHeader: true,
    tabs: ['dashboard', 'transactions', 'audits', 'annual']
  },
  cashier: {
    id: 'cashier',
    name: 'Cajero / Operador',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Operación diaria: registro de ingresos/egresos y cierres de caja.',
    canCreateTx: true,
    canDeleteTx: false,
    canCreateAudit: true,
    canDeleteAudit: false,
    canEditHeader: false,
    tabs: ['dashboard', 'transactions', 'audits']
  },
  auditor: {
    id: 'auditor',
    name: 'Auditor / Gerencia',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'Supervisión ejecutiva: visualización integral e impresión de reportes.',
    canCreateTx: false,
    canDeleteTx: false,
    canCreateAudit: false,
    canDeleteAudit: false,
    canEditHeader: false,
    tabs: ['dashboard', 'transactions', 'audits', 'annual']
  }
};

const CATEGORIES = {
  ingreso: ['Ventas', 'Servicios', 'Cobros', 'Aportes / Capital', 'Otros Ingresos'],
  egreso: ['Compras / Inventario', 'Servicios Básicos', 'Planilla', 'Mantenimiento', 'Alquiler / Local', 'Gastos Operativos']
};

const PAYMENT_METHODS = ['Efectivo', 'Transferencia Bancaria', 'Tarjeta / POS', 'Pago Móvil'];

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const DENOMINATIONS = [
  { label: 'Billete $100.00', value: 100 },
  { label: 'Billete $50.00', value: 50 },
  { label: 'Billete $20.00', value: 20 },
  { label: 'Billete $10.00', value: 10 },
  { label: 'Billete $5.00', value: 5 },
  { label: 'Billete $1.00', value: 1 },
  { label: 'Moneda $1.00', value: 1 },
  { label: 'Moneda $0.25', value: 0.25 },
  { label: 'Moneda $0.10', value: 0.10 },
  { label: 'Moneda $0.05', value: 0.05 },
  { label: 'Moneda $0.01', value: 0.01 }
];

const INITIAL_SAMPLE_TRANSACTIONS = [
  {
    id: 'demo-1',
    date: '2026-01-12',
    type: 'ingreso',
    category: 'Ventas',
    description: 'Liquidación de ventas mostrador - Semana 2',
    amount: 2450.00,
    method: 'Efectivo',
    reference: 'FAC-1001',
    createdBy: 'Cajero / Operador'
  },
  {
    id: 'demo-2',
    date: '2026-01-20',
    type: 'egreso',
    category: 'Compras / Inventario',
    description: 'Reposición de mercadería e insumos principales',
    amount: 980.50,
    method: 'Transferencia Bancaria',
    reference: 'TRF-8841',
    createdBy: 'Administrador'
  },
  {
    id: 'demo-3',
    date: '2026-02-08',
    type: 'ingreso',
    category: 'Servicios',
    description: 'Contrato de mantenimiento y soporte técnico mensual',
    amount: 3120.00,
    method: 'Transferencia Bancaria',
    reference: 'FAC-1024',
    createdBy: 'Administrador'
  },
  {
    id: 'demo-4',
    date: '2026-02-18',
    type: 'egreso',
    category: 'Servicios Básicos',
    description: 'Pago de energía eléctrica, agua e internet fibra óptica',
    amount: 215.75,
    method: 'Transferencia Bancaria',
    reference: 'REC-309',
    createdBy: 'Administrador'
  },
  {
    id: 'demo-5',
    date: '2026-03-14',
    type: 'ingreso',
    category: 'Ventas',
    description: 'Facturación corporativa lote marzo',
    amount: 4280.00,
    method: 'Tarjeta / POS',
    reference: 'POS-552',
    createdBy: 'Cajero / Operador'
  },
  {
    id: 'demo-6',
    date: '2026-03-28',
    type: 'egreso',
    category: 'Planilla',
    description: 'Pago de planilla operativa y prestaciones de ley',
    amount: 1650.00,
    method: 'Transferencia Bancaria',
    reference: 'PLN-0326',
    createdBy: 'Administrador'
  },
  {
    id: 'demo-7',
    date: '2026-12-02',
    type: 'ingreso',
    category: 'Ventas',
    description: 'Ventas diarias en efectivo cierre de jornada',
    amount: 1890.00,
    method: 'Efectivo',
    reference: 'FAC-1488',
    createdBy: 'Cajero / Operador'
  },
  {
    id: 'demo-8',
    date: '2026-12-05',
    type: 'egreso',
    category: 'Mantenimiento',
    description: 'Mantenimiento preventivo de equipo de cómputo e impresión',
    amount: 145.00,
    method: 'Efectivo',
    reference: 'VAL-092',
    createdBy: 'Cajero / Operador'
  }
];

const INITIAL_SAMPLE_AUDITS = [
  {
    id: 'aud-demo-1',
    date: '2026-12-05',
    shift: 'Cierre Vespertino',
    expectedCash: 3214.50,
    countedCash: 3214.50,
    difference: 0,
    status: 'Cuadrado',
    notes: 'Cierre de caja sin novedades. Efectivo verificado contra corte Z.',
    auditor: 'Cajero / Operador'
  }
];

const DEFAULT_COMPANY = {
  name: 'Gestión Comercial y Servicios S.A. de C.V.',
  nit: '0614-180522-104-8',
  nrc: '318492-5',
  branch: 'Casa Matriz - San Salvador',
  manager: 'Dirección Administrativa y Financiera'
};

const formatUSD = (value) => {
  return new Intl.NumberFormat('es-SV', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(Number(value) || 0);
};

export default function App() {
  const [user, setUser] = useState(null);
  const [cloudSynced, setCloudSynced] = useState(false);

  // Estado de Rol y Navegación
  const [roleKey, setRoleKey] = useState('admin');
  const currentRole = ROLES[roleKey];
  const [activeTab, setActiveTab] = useState('dashboard');

  // Datos principales con respaldo en localStorage
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem('fc_transactions_sv');
    return saved ? JSON.parse(saved) : INITIAL_SAMPLE_TRANSACTIONS;
  });

  const [audits, setAudits] = useState(() => {
    const saved = localStorage.getItem('fc_audits_sv');
    return saved ? JSON.parse(saved) : INITIAL_SAMPLE_AUDITS;
  });

  const [companyInfo, setCompanyInfo] = useState(() => {
    const saved = localStorage.getItem('fc_company_sv');
    return saved ? JSON.parse(saved) : DEFAULT_COMPANY;
  });

  // Modales y notificaciones
  const [showHeaderModal, setShowHeaderModal] = useState(false);
  const [showDesktopGuide, setShowDesktopGuide] = useState(false);
  const [toast, setToast] = useState(null);

  // Estados de Formulario de Movimientos
  const [txForm, setTxForm] = useState({
    date: new Date().toISOString().split('T')[0],
    type: 'ingreso',
    category: 'Ventas',
    description: '',
    amount: '',
    method: 'Efectivo',
    reference: ''
  });

  // Filtros de Movimientos
  const [filterType, setFilterType] = useState('todos');
  const [filterCategory, setFilterCategory] = useState('todas');
  const [filterMethod, setFilterMethod] = useState('todos');
  const [filterMonth, setFilterMonth] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');

  // Estados de Arqueo Periódico
  const [auditDate, setAuditDate] = useState(new Date().toISOString().split('T')[0]);
  const [auditShift, setAuditShift] = useState('Cierre Diario');
  const [auditNotes, setAuditNotes] = useState('');
  const [counts, setCounts] = useState(() => {
    const initial = {};
    DENOMINATIONS.forEach((_, idx) => { initial[idx] = ''; });
    return initial;
  });

  // Estado de Reporte Anual
  const [selectedYear, setSelectedYear] = useState(2026);

  const showNotification = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // --- SINCRONIZACIÓN CON FIREBASE FIRESTORE ---
  useEffect(() => {
    initFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    localStorage.setItem('fc_transactions_sv', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('fc_audits_sv', JSON.stringify(audits));
  }, [audits]);

  useEffect(() => {
    localStorage.setItem('fc_company_sv', JSON.stringify(companyInfo));
  }, [companyInfo]);

  useEffect(() => {
    if (!user) return;

    const txRef = collection(db, 'finanzacontrol_transacciones');
    const unsubTx = onSnapshot(
      txRef,
      (snapshot) => {
        setCloudSynced(true);
        if (!snapshot.empty) {
          const cloudList = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          cloudList.sort((a, b) => new Date(b.date) - new Date(a.date));
          setTransactions(cloudList);
        }
      },
      () => setCloudSynced(false)
    );

    const audRef = collection(db, 'finanzacontrol_arqueos');
    const unsubAud = onSnapshot(
      audRef,
      (snapshot) => {
        if (!snapshot.empty) {
          const cloudAudits = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          cloudAudits.sort((a, b) => new Date(b.date) - new Date(a.date));
          setAudits(cloudAudits);
        }
      },
      () => {}
    );

    const companyDocRef = doc(db, 'finanzacontrol_config', 'encabezado');
    const unsubComp = onSnapshot(
      companyDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setCompanyInfo(docSnap.data());
        }
      },
      () => {}
    );

    return () => {
      unsubTx();
      unsubAud();
      unsubComp();
    };
  }, [user]);

  // Asegurar pestaña permitida al cambiar de rol
  useEffect(() => {
    if (!currentRole.tabs.includes(activeTab)) {
      setActiveTab('dashboard');
    }
  }, [roleKey, currentRole, activeTab]);

  // --- CÁLCULOS FINANCIEROS ---
  const financialSummary = useMemo(() => {
    let totalIngresos = 0;
    let totalEgresos = 0;
    let cashIngresos = 0;
    let cashEgresos = 0;
    let bankIngresos = 0;
    let bankEgresos = 0;

    transactions.forEach((t) => {
      const amt = Number(t.amount) || 0;
      if (t.type === 'ingreso') {
        totalIngresos += amt;
        if (t.method === 'Efectivo') cashIngresos += amt;
        else bankIngresos += amt;
      } else {
        totalEgresos += amt;
        if (t.method === 'Efectivo') cashEgresos += amt;
        else bankEgresos += amt;
      }
    });

    const balanceTotal = totalIngresos - totalEgresos;
    const expectedCash = cashIngresos - cashEgresos;
    const bankBalance = bankIngresos - bankEgresos;

    const now = new Date();
    const currentYearStr = String(now.getFullYear());
    const currentMonthStr = String(now.getMonth() + 1).padStart(2, '0');
    const monthPrefix = `${currentYearStr}-${currentMonthStr}`;

    let monthIngresos = 0;
    let monthEgresos = 0;
    transactions.forEach((t) => {
      if (t.date && t.date.startsWith(monthPrefix)) {
        if (t.type === 'ingreso') monthIngresos += Number(t.amount) || 0;
        else monthEgresos += Number(t.amount) || 0;
      }
    });

    return {
      totalIngresos,
      totalEgresos,
      balanceTotal,
      expectedCash,
      bankBalance,
      monthIngresos,
      monthEgresos,
      monthNet: monthIngresos - monthEgresos
    };
  }, [transactions]);

  const annualReport = useMemo(() => {
    const monthly = MONTHS.map((name, idx) => ({
      monthIndex: idx,
      monthName: name,
      ingresos: 0,
      egresos: 0,
      neto: 0,
      acumulado: 0,
      txCount: 0
    }));

    transactions.forEach((t) => {
      if (!t.date) return;
      const [yStr, mStr] = t.date.split('-');
      const yearNum = parseInt(yStr, 10);
      const monthIdx = parseInt(mStr, 10) - 1;

      if (yearNum === Number(selectedYear) && monthIdx >= 0 && monthIdx < 12) {
        const amt = Number(t.amount) || 0;
        if (t.type === 'ingreso') {
          monthly[monthIdx].ingresos += amt;
        } else {
          monthly[monthIdx].egresos += amt;
        }
        monthly[monthIdx].txCount += 1;
      }
    });

    let runningBalance = 0;
    let yearIngresos = 0;
    let yearEgresos = 0;

    monthly.forEach((m) => {
      m.neto = m.ingresos - m.egresos;
      runningBalance += m.neto;
      m.acumulado = runningBalance;
      yearIngresos += m.ingresos;
      yearEgresos += m.egresos;
    });

    const maxBarValue = Math.max(
      100,
      ...monthly.map((m) => Math.max(m.ingresos, m.egresos))
    );

    return {
      monthly,
      yearIngresos,
      yearEgresos,
      yearNet: yearIngresos - yearEgresos,
      maxBarValue
    };
  }, [transactions, selectedYear]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => t.type === 'egreso')
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + (Number(t.amount) || 0);
      });
    const total = Object.values(map).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(map)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: Math.round((amount / total) * 100)
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (filterType !== 'todos' && t.type !== filterType) return false;
      if (filterCategory !== 'todas' && t.category !== filterCategory) return false;
      if (filterMethod !== 'todos' && t.method !== filterMethod) return false;
      if (filterMonth !== 'todos' && t.date && !t.date.startsWith(filterMonth)) return false;
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const matchDesc = (t.description || '').toLowerCase().includes(q);
        const matchRef = (t.reference || '').toLowerCase().includes(q);
        const matchCat = (t.category || '').toLowerCase().includes(q);
        if (!matchDesc && !matchRef && !matchCat) return false;
      }
      return true;
    });
  }, [transactions, filterType, filterCategory, filterMethod, filterMonth, searchTerm]);

  const countedCashTotal = useMemo(() => {
    return DENOMINATIONS.reduce((sum, item, idx) => {
      const qty = parseInt(counts[idx], 10) || 0;
      return sum + qty * item.value;
    }, 0);
  }, [counts]);

  const auditDifference = useMemo(() => {
    return Number((countedCashTotal - financialSummary.expectedCash).toFixed(2));
  }, [countedCashTotal, financialSummary.expectedCash]);

  // --- MANEJADORES DE ACCIONES ---
  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!currentRole.canCreateTx) return;
    const numericAmount = parseFloat(txForm.amount);
    if (!txForm.description.trim() || isNaN(numericAmount) || numericAmount <= 0) {
      showNotification('Ingresa una descripción válida y un monto mayor a $0.00.', 'error');
      return;
    }

    const newTx = {
      date: txForm.date,
      type: txForm.type,
      category: txForm.category,
      description: txForm.description.trim(),
      amount: Number(numericAmount.toFixed(2)),
      method: txForm.method,
      reference: txForm.reference.trim() || `MOV-${Math.floor(1000 + Math.random() * 9000)}`,
      createdBy: currentRole.name,
      createdAt: new Date().toISOString()
    };

    const tempId = `local-${Date.now()}`;
    setTransactions((prev) => [{ id: tempId, ...newTx }, ...prev]);

    if (user && cloudSynced) {
      try {
        await addDoc(collection(db, 'finanzacontrol_transacciones'), newTx);
      } catch (err) {
        console.warn('Guardado localmente:', err);
      }
    }

    setTxForm((prev) => ({
      ...prev,
      description: '',
      amount: '',
      reference: ''
    }));
    showNotification(`${txForm.type === 'ingreso' ? 'Ingreso' : 'Egreso'} registrado por ${formatUSD(numericAmount)}.`);
  };

  const handleDeleteTransaction = async (id) => {
    if (!currentRole.canDeleteTx) return;
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    if (user && cloudSynced && !id.startsWith('demo-') && !id.startsWith('local-')) {
      try {
        await deleteDoc(doc(db, 'finanzacontrol_transacciones', id));
      } catch (err) {
        console.warn('Error eliminando en nube:', err);
      }
    }
    showNotification('Registro eliminado correctamente.');
  };

  const handleSaveAudit = async (e) => {
    e.preventDefault();
    if (!currentRole.canCreateAudit) return;

    let status = 'Cuadrado';
    if (auditDifference > 0) status = 'Sobrante';
    if (auditDifference < 0) status = 'Faltante';

    const newAudit = {
      date: auditDate,
      shift: auditShift,
      expectedCash: Number(financialSummary.expectedCash.toFixed(2)),
      countedCash: Number(countedCashTotal.toFixed(2)),
      difference: auditDifference,
      status,
      notes: auditNotes.trim() || 'Arqueo físico registrado en sistema.',
      auditor: currentRole.name,
      createdAt: new Date().toISOString()
    };

    const tempId = `aud-${Date.now()}`;
    setAudits((prev) => [{ id: tempId, ...newAudit }, ...prev]);

    if (user && cloudSynced) {
      try {
        await addDoc(collection(db, 'finanzacontrol_arqueos'), newAudit);
      } catch (err) {
        console.warn('Arqueo guardado en respaldo local:', err);
      }
    }

    const resetCounts = {};
    DENOMINATIONS.forEach((_, idx) => { resetCounts[idx] = ''; });
    setCounts(resetCounts);
    setAuditNotes('');
    showNotification(`Arqueo guardado (${status}: ${formatUSD(auditDifference)}).`);
  };

  const handleDeleteAudit = async (id) => {
    if (!currentRole.canDeleteAudit) return;
    setAudits((prev) => prev.filter((a) => a.id !== id));
    if (user && cloudSynced && !id.startsWith('aud-demo-') && !id.startsWith('aud-')) {
      try {
        await deleteDoc(doc(db, 'finanzacontrol_arqueos', id));
      } catch (err) {
        console.warn(err);
      }
    }
    showNotification('Registro de arqueo eliminado.');
  };

  const handleSaveCompanyInfo = async (e) => {
    e.preventDefault();
    setShowHeaderModal(false);
    if (user && cloudSynced) {
      try {
        await setDoc(doc(db, 'finanzacontrol_config', 'encabezado'), companyInfo);
      } catch (err) {
        console.warn(err);
      }
    }
    showNotification('Encabezado institucional actualizado.');
  };

  const handleExportAnnualCSV = () => {
    const headers = ['Mes', 'Ingresos (USD)', 'Egresos (USD)', 'Saldo Neto Mensual (USD)', 'Saldo Acumulado (USD)', 'Movimientos'];
    const rows = annualReport.monthly.map((m) => [
      m.monthName,
      m.ingresos.toFixed(2),
      m.egresos.toFixed(2),
      m.neto.toFixed(2),
      m.acumulado.toFixed(2),
      m.txCount
    ]);
    rows.push([
      `TOTAL ANUAL ${selectedYear}`,
      annualReport.yearIngresos.toFixed(2),
      annualReport.yearEgresos.toFixed(2),
      annualReport.yearNet.toFixed(2),
      annualReport.yearNet.toFixed(2),
      annualReport.monthly.reduce((s, m) => s + m.txCount, 0)
    ]);

    const csvContent = '\uFEFF' + [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Reporte_Anual_${selectedYear}_FinanzaControl.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification(`Reporte Anual ${selectedYear} descargado en formato Excel/CSV.`);
  };

  const handleExportTransactionsCSV = () => {
    const headers = ['Fecha', 'Tipo', 'Categoría', 'Descripción', 'Método de Pago', 'Comprobante', 'Monto (USD)', 'Registrado Por'];
    const rows = filteredTransactions.map((t) => [
      t.date,
      t.type === 'ingreso' ? 'Ingreso' : 'Egreso',
      `"${t.category}"`,
      `"${(t.description || '').replace(/"/g, '""')}"`,
      `"${t.method}"`,
      `"${t.reference || ''}"`,
      Number(t.amount).toFixed(2),
      `"${t.createdBy || ''}"`
    ]);

    const csvContent = '\uFEFF' + [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Movimientos_Financieros_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification('Historial de movimientos exportado a Excel/CSV.');
  };

  const handlePrint = () => {
    window.print();
  };

  const latestAudit = audits[0] || null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-16">
      <style>{`
        @media print {
          body { background: #ffffff !important; color: #000000 !important; }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          .print-shadow-none { box-shadow: none !important; border: 1px solid #cbd5e1 !important; }
          .print-break-inside { break-inside: avoid; }
        }
      `}</style>

      {/* NOTIFICACIÓN FLOTANTE */}
      {toast && (
        <div className={`no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
          toast.type === 'error'
            ? 'bg-rose-900 text-white border-rose-700'
            : 'bg-slate-900 text-white border-slate-700'
        }`}>
          {toast.type === 'error' ? <AlertTriangle className="w-4 h-4 text-rose-300" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* BARRA SUPERIOR DE CONTROL Y ROLES */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
              <Wallet className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">FinanzaControl PRO</h1>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  USD ($)
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                {cloudSynced ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                    <Cloud className="w-3.5 h-3.5" /> Sincronizado Web + PC
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                    <CloudOff className="w-3.5 h-3.5" /> Modo Local con Respaldo
                  </span>
                )}
                <span>•</span>
                <button
                  onClick={() => setShowDesktopGuide(true)}
                  className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-medium"
                >
                  <Laptop className="w-3.5 h-3.5" /> Instalar en PC
                </button>
              </div>
            </div>
          </div>

          {/* SELECTOR DE ROL ACTIVO */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
              <span className="text-xs font-semibold text-slate-500 pl-2 hidden sm:inline">Rol activo:</span>
              {Object.values(ROLES).map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRoleKey(r.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    roleKey === r.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  {r.name}
                </button>
              ))}
            </div>

            {currentRole.canEditHeader && (
              <button
                onClick={() => setShowHeaderModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                title="Personalizar encabezado de reportes"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Encabezado</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Reporte</span>
            </button>
          </div>
        </div>

        {/* BARRA DE NAVEGACIÓN PRINCIPAL */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-100">
          <nav className="flex items-center gap-1 overflow-x-auto py-1.5">
            {currentRole.tabs.includes('dashboard') && (
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  activeTab === 'dashboard'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                Panel Ejecutivo
              </button>
            )}

            {currentRole.tabs.includes('transactions') && (
              <button
                onClick={() => setActiveTab('transactions')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  activeTab === 'transactions'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <ArrowLeftRight className="w-4 h-4" />
                Ingresos y Egresos
              </button>
            )}

            {currentRole.tabs.includes('audits') && (
              <button
                onClick={() => setActiveTab('audits')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  activeTab === 'audits'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Scale className="w-4 h-4" />
                Arqueos Periódicos
              </button>
            )}

            {currentRole.tabs.includes('annual') && (
              <button
                onClick={() => setActiveTab('annual')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  activeTab === 'annual'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <CalendarRange className="w-4 h-4" />
                Reporte Anual
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* PLANTILLA DE ENCABEZADO FORMAL (VISIBLE SIEMPRE Y OPTIMIZADA PARA IMPRESIÓN) */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs print-shadow-none">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6 text-slate-700" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{companyInfo.name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  NIT: <span className="font-semibold text-slate-700">{companyInfo.nit}</span> • NRC: <span className="font-semibold text-slate-700">{companyInfo.nrc}</span> • {companyInfo.branch}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Responsable: <span className="font-medium text-slate-700">{companyInfo.manager}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1.5">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${currentRole.badge}`}>
                <ShieldCheck className="w-3.5 h-3.5" />
                Vista de {currentRole.name}
              </span>
              <p className="text-xs text-slate-500">
                Fecha de emisión: <span className="font-semibold text-slate-700">{new Date().toLocaleDateString('es-SV', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </p>
            </div>
          </div>

          <div className="no-print pt-3 flex items-center justify-between text-xs text-slate-500">
            <span>{currentRole.description}</span>
            <span className="hidden sm:inline font-medium text-slate-600">Moneda oficial: Dólar Estadounidense (USD $)</span>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* PESTAÑA 1: PANEL EJECUTIVO (DASHBOARD)                                */}
        {/* ===================================================================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* TARJETAS KPI PRINCIPALES */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs print-shadow-none">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Saldo Disponible Total</span>
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Wallet className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-3">{formatUSD(financialSummary.balanceTotal)}</p>
                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Efectivo: <strong className="text-slate-700">{formatUSD(financialSummary.expectedCash)}</strong></span>
                  <span>Banco: <strong className="text-slate-700">{formatUSD(financialSummary.bankBalance)}</strong></span>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs print-shadow-none">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ingresos Acumulados</span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-emerald-600 mt-3">{formatUSD(financialSummary.totalIngresos)}</p>
                <p className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
                  Este mes: <strong className="text-emerald-700">{formatUSD(financialSummary.monthIngresos)}</strong>
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs print-shadow-none">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Egresos y Gastos</span>
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                    <TrendingDown className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-2xl font-extrabold text-rose-600 mt-3">{formatUSD(financialSummary.totalEgresos)}</p>
                <p className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
                  Este mes: <strong className="text-rose-700">{formatUSD(financialSummary.monthEgresos)}</strong>
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs print-shadow-none">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Último Arqueo Físico</span>
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Scale className="w-5 h-5" />
                  </div>
                </div>
                {latestAudit ? (
                  <>
                    <div className="flex items-center gap-2 mt-3">
                      <p className="text-2xl font-extrabold text-slate-900">{formatUSD(latestAudit.countedCash)}</p>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        latestAudit.status === 'Cuadrado'
                          ? 'bg-emerald-100 text-emerald-700'
                          : latestAudit.status === 'Sobrante'
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}>
                        {latestAudit.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
                      Fecha: <strong>{latestAudit.date}</strong> • Dif: <strong>{formatUSD(latestAudit.difference)}</strong>
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-slate-500 mt-4">Sin arqueos registrados aún.</p>
                )}
              </div>
            </div>

            {/* GRÁFICO COMPARATIVO Y DISTRIBUCIÓN DE GASTOS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* GRÁFICO DE BARRAS MENSUAL */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs print-shadow-none print-break-inside">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Flujo Mensual de Ingresos vs. Egresos ({selectedYear})</h3>
                    <p className="text-xs text-slate-500">Comparativa visual en dólares estadounidenses (USD)</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <span className="w-3 h-3 rounded-xs bg-emerald-500"></span> Ingresos
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <span className="w-3 h-3 rounded-xs bg-rose-500"></span> Egresos
                    </span>
                  </div>
                </div>

                <div className="h-56 flex items-end gap-2 sm:gap-3 pt-4 border-b border-slate-200 pb-2">
                  {annualReport.monthly.map((m) => {
                    const incHeight = Math.round((m.ingresos / annualReport.maxBarValue) * 100);
                    const expHeight = Math.round((m.egresos / annualReport.maxBarValue) * 100);
                    return (
                      <div key={m.monthName} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group relative">
                        <div className="w-full flex items-end justify-center gap-1 h-44">
                          <div
                            style={{ height: `${Math.max(incHeight, m.ingresos > 0 ? 4 : 0)}%` }}
                            className="w-2.5 sm:w-3.5 bg-emerald-500 rounded-t-sm transition-all duration-300 group-hover:bg-emerald-600"
                            title={`${m.monthName} Ingresos: ${formatUSD(m.ingresos)}`}
                          />
                          <div
                            style={{ height: `${Math.max(expHeight, m.egresos > 0 ? 4 : 0)}%` }}
                            className="w-2.5 sm:w-3.5 bg-rose-500 rounded-t-sm transition-all duration-300 group-hover:bg-rose-600"
                            title={`${m.monthName} Egresos: ${formatUSD(m.egresos)}`}
                          />
                        </div>
                        <span className="text-[10px] sm:text-xs font-semibold text-slate-500">
                          {m.monthName.slice(0, 3)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* DISTRIBUCIÓN DE EGRESOS POR CATEGORÍA */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs print-shadow-none print-break-inside">
                <h3 className="text-base font-bold text-slate-900">Estructura de Gastos</h3>
                <p className="text-xs text-slate-500 mb-5">Distribución porcentual por categoría</p>

                {categoryBreakdown.length === 0 ? (
                  <p className="text-sm text-slate-500">No hay egresos registrados.</p>
                ) : (
                  <div className="space-y-4">
                    {categoryBreakdown.map((item) => (
                      <div key={item.category}>
                        <div className="flex items-center justify-between text-xs font-semibold mb-1">
                          <span className="text-slate-700">{item.category}</span>
                          <span className="text-slate-900">{formatUSD(item.amount)} ({item.percentage}%)</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-slate-800 rounded-full"
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ÚLTIMOS MOVIMIENTOS EN PANEL */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs print-shadow-none print-break-inside">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Últimos Movimientos Registrados</h3>
                  <p className="text-xs text-slate-500">Resumen reciente de operaciones financieras</p>
                </div>
                {currentRole.tabs.includes('transactions') && (
                  <button
                    onClick={() => setActiveTab('transactions')}
                    className="no-print text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    Ver historial completo →
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Fecha</th>
                      <th className="py-3 px-4">Categoría</th>
                      <th className="py-3 px-4">Descripción</th>
                      <th className="py-3 px-4">Método</th>
                      <th className="py-3 px-4">Comprobante</th>
                      <th className="py-3 px-4 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {transactions.slice(0, 6).map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600 font-medium">{t.date}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                            {t.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-800">{t.description}</td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600">{t.method}</td>
                        <td className="py-3 px-4 whitespace-nowrap text-xs font-mono text-slate-500">{t.reference}</td>
                        <td className={`py-3 px-4 whitespace-nowrap text-right font-bold ${
                          t.type === 'ingreso' ? 'text-emerald-600' : 'text-rose-600'
                        }`}>
                          {t.type === 'ingreso' ? '+' : '-'}{formatUSD(t.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* PESTAÑA 2: REGISTRO Y CONTROL DE INGRESOS Y EGRESOS                   */}
        {/* ===================================================================== */}
        {activeTab === 'transactions' && (
          <div className="space-y-6">
            {/* FORMULARIO DE REGISTRO (RESTRINGIDO SEGÚN ROL) */}
            {currentRole.canCreateTx ? (
              <section className="no-print bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Registrar Nuevo Movimiento</h3>
                    <p className="text-xs text-slate-500">Ingresa ingresos operativos o egresos de gastos con respaldo inmediato</p>
                  </div>
                </div>

                <form onSubmit={handleAddTransaction} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Movimiento</label>
                    <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setTxForm({ ...txForm, type: 'ingreso', category: CATEGORIES.ingreso[0] })}
                        className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                          txForm.type === 'ingreso'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        + Ingreso
                      </button>
                      <button
                        type="button"
                        onClick={() => setTxForm({ ...txForm, type: 'egreso', category: CATEGORIES.egreso[0] })}
                        className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                          txForm.type === 'egreso'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        - Egreso
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha</label>
                    <input
                      type="date"
                      required
                      value={txForm.date}
                      onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Categoría</label>
                    <select
                      value={txForm.category}
                      onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                    >
                      {CATEGORIES[txForm.type].map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Método de Pago</label>
                    <select
                      value={txForm.method}
                      onChange={(e) => setTxForm({ ...txForm, method: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                    >
                      {PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Monto (USD $)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="0.00"
                      value={txForm.amount}
                      onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">N° Comprobante</label>
                    <input
                      type="text"
                      placeholder="Ej. FAC-1050"
                      value={txForm.reference}
                      onChange={(e) => setTxForm({ ...txForm, reference: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-5">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Concepto o Detalle del Movimiento</label>
                    <input
                      type="text"
                      required
                      placeholder="Describe el motivo del ingreso o gasto..."
                      value={txForm.description}
                      onChange={(e) => setTxForm({ ...txForm, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Guardar
                    </button>
                  </div>
                </form>
              </section>
            ) : (
              <div className="no-print bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3 text-xs text-amber-800">
                <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                <span>Estás en modo <strong>{currentRole.name}</strong> (solo lectura). Cambia a Administrador o Cajero en la barra superior para registrar nuevos movimientos.</span>
              </div>
            )}

            {/* FILTROS Y TABLA DE MOVIMIENTOS */}
            <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs print-shadow-none">
              <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Libro Auxiliar de Ingresos y Egresos</h3>
                  <p className="text-xs text-slate-500">Mostrando {filteredTransactions.length} de {transactions.length} registros</p>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Buscar descripción o comprobante..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white font-medium"
                  >
                    <option value="todos">Todos los tipos</option>
                    <option value="ingreso">Solo Ingresos</option>
                    <option value="egreso">Solo Egresos</option>
                  </select>

                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white font-medium"
                  >
                    <option value="todas">Todas las categorías</option>
                    {[...CATEGORIES.ingreso, ...CATEGORIES.egreso].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>

                  <select
                    value={filterMethod}
                    onChange={(e) => setFilterMethod(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white font-medium"
                  >
                    <option value="todos">Todos los métodos</option>
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>

                  <input
                    type="month"
                    value={filterMonth === 'todos' ? '' : filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value || 'todos')}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white"
                    title="Filtrar por mes específico"
                  />

                  <button
                    onClick={handleExportTransactionsCSV}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Excel / CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Fecha</th>
                      <th className="py-3 px-4">Tipo</th>
                      <th className="py-3 px-4">Categoría</th>
                      <th className="py-3 px-4">Descripción</th>
                      <th className="py-3 px-4">Método</th>
                      <th className="py-3 px-4">Comprobante</th>
                      <th className="py-3 px-4">Registró</th>
                      <th className="py-3 px-4 text-right">Monto</th>
                      {currentRole.canDeleteTx && <th className="no-print py-3 px-4 text-center">Acción</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-slate-500">
                          No se encontraron movimientos con los filtros seleccionados.
                        </td>
                      </tr>
                    ) : (
                      filteredTransactions.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4 whitespace-nowrap font-medium text-slate-600">{t.date}</td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                              t.type === 'ingreso'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}>
                              {t.type === 'ingreso' ? 'Ingreso' : 'Egreso'}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold text-slate-700">{t.category}</td>
                          <td className="py-3 px-4 text-slate-800">{t.description}</td>
                          <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              {t.method === 'Efectivo' ? <Banknote className="w-3.5 h-3.5 text-emerald-600" /> : <CreditCard className="w-3.5 h-3.5 text-indigo-600" />}
                              {t.method}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-xs font-mono text-slate-500">{t.reference}</td>
                          <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-500">{t.createdBy}</td>
                          <td className={`py-3 px-4 whitespace-nowrap text-right font-bold ${
                            t.type === 'ingreso' ? 'text-emerald-600' : 'text-rose-600'
                          }`}>
                            {t.type === 'ingreso' ? '+' : '-'}{formatUSD(t.amount)}
                          </td>
                          {currentRole.canDeleteTx && (
                            <td className="no-print py-3 px-4 text-center">
                              <button
                                onClick={() => handleDeleteTransaction(t.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                title="Eliminar registro"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ===================================================================== */}
        {/* PESTAÑA 3: ARQUEOS PERIÓDICOS DE CAJA                                 */}
        {/* ===================================================================== */}
        {activeTab === 'audits' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* CALCULADORA DE DENOMINACIONES */}
              {currentRole.canCreateAudit && (
                <section className="no-print lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Arqueo Físico de Efectivo (USD $)</h3>
                      <p className="text-xs text-slate-500">Ingresa la cantidad de billetes y monedas contados en caja</p>
                    </div>
                  </div>

                  <form onSubmit={handleSaveAudit} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha del Arqueo</label>
                        <input
                          type="date"
                          required
                          value={auditDate}
                          onChange={(e) => setAuditDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Turno / Período</label>
                        <select
                          value={auditShift}
                          onChange={(e) => setAuditShift(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                        >
                          <option value="Cierre Matutino">Cierre Matutino</option>
                          <option value="Cierre Vespertino">Cierre Vespertino</option>
                          <option value="Cierre Diario">Cierre Diario</option>
                          <option value="Arqueo Semanal">Arqueo Semanal</option>
                          <option value="Arqueo Sorpresa / Auditoría">Arqueo Sorpresa / Auditoría</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      {DENOMINATIONS.map((denom, idx) => {
                        const qty = parseInt(counts[idx], 10) || 0;
                        const subtotal = qty * denom.value;
                        return (
                          <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200">
                            <span className="text-xs font-semibold text-slate-700">{denom.label}</span>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="0"
                                placeholder="0"
                                value={counts[idx]}
                                onChange={(e) => setCounts({ ...counts, [idx]: e.target.value })}
                                className="w-16 px-2 py-1 text-right text-xs font-bold border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                              />
                              <span className="w-16 text-right text-xs font-mono text-slate-600">
                                {formatUSD(subtotal)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* RESUMEN EN VIVO DEL ARQUEO */}
                    <div className="grid grid-cols-3 gap-3 bg-slate-900 text-white p-4 rounded-xl">
                      <div>
                        <span className="text-[11px] text-slate-400 block">Saldo Esperado Sistema</span>
                        <span className="text-base font-bold">{formatUSD(financialSummary.expectedCash)}</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-400 block">Efectivo Contado Físico</span>
                        <span className="text-base font-bold text-emerald-400">{formatUSD(countedCashTotal)}</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-400 block">Diferencia</span>
                        <span className={`text-base font-bold ${
                          auditDifference === 0
                            ? 'text-emerald-400'
                            : auditDifference > 0
                            ? 'text-indigo-300'
                            : 'text-rose-400'
                        }`}>
                          {auditDifference > 0 ? '+' : ''}{formatUSD(auditDifference)}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Observaciones del Cierre</label>
                      <input
                        type="text"
                        placeholder="Anota cualquier novedad, billetes deteriorados o justificación..."
                        value={auditNotes}
                        onChange={(e) => setAuditNotes(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                    >
                      Registrar Acta de Arqueo
                    </button>
                  </form>
                </section>
              )}

              {/* HISTORIAL DE ARQUEOS */}
              <section className={`${currentRole.canCreateAudit ? 'lg:col-span-5' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200 p-6 shadow-xs print-shadow-none`}>
                <h3 className="text-base font-bold text-slate-900">Historial de Arqueos Periódicos</h3>
                <p className="text-xs text-slate-500 mb-4">Bitácora de verificación física de efectivo</p>

                <div className="space-y-3">
                  {audits.length === 0 ? (
                    <p className="text-sm text-slate-500">No hay arqueos registrados.</p>
                  ) : (
                    audits.map((a) => (
                      <div key={a.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 print-break-inside">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-slate-900">{a.date}</span>
                            <span className="text-xs text-slate-500 ml-2">• {a.shift}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              a.status === 'Cuadrado'
                                ? 'bg-emerald-100 text-emerald-700'
                                : a.status === 'Sobrante'
                                ? 'bg-indigo-100 text-indigo-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}>
                              {a.status}
                            </span>
                            {currentRole.canDeleteAudit && (
                              <button
                                onClick={() => handleDeleteAudit(a.id)}
                                className="no-print text-slate-400 hover:text-rose-600"
                                title="Eliminar arqueo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                          <div>
                            <span className="text-slate-500 block">Esperado</span>
                            <strong className="text-slate-800">{formatUSD(a.expectedCash)}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Contado</span>
                            <strong className="text-slate-800">{formatUSD(a.countedCash)}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Diferencia</span>
                            <strong className={a.difference === 0 ? 'text-emerald-600' : 'text-rose-600'}>
                              {a.difference > 0 ? '+' : ''}{formatUSD(a.difference)}
                            </strong>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 italic pt-1 border-t border-slate-200/70">
                          "{a.notes}" — <span className="not-italic font-medium">{a.auditor}</span>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* PESTAÑA 4: REPORTE ANUAL Y RESUMEN MENSUAL POR AÑO                    */}
        {/* ===================================================================== */}
        {activeTab === 'annual' && (
          <div className="space-y-6">
            {/* CONTROLES DE AÑO Y EXPORTACIÓN */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs print-shadow-none flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Estado de Resultados y Flujo Anual — Ejercicio {selectedYear}</h3>
                <p className="text-xs text-slate-500">Consolidado mensual de ingresos, egresos y saldo acumulado progresivo</p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                  <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-semibold text-slate-600">Año fiscal:</span>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="bg-transparent text-sm font-bold text-slate-900 focus:outline-none"
                  >
                    {[2024, 2025, 2026, 2027].map((yr) => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleExportAnnualCSV}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar Excel / CSV
                </button>
              </div>
            </section>

            {/* RESUMEN EJECUTIVO DEL AÑO SELECCIONADO */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs print-shadow-none">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Ingresos {selectedYear}</span>
                <p className="text-2xl font-extrabold text-emerald-600 mt-2">{formatUSD(annualReport.yearIngresos)}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs print-shadow-none">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Egresos {selectedYear}</span>
                <p className="text-2xl font-extrabold text-rose-600 mt-2">{formatUSD(annualReport.yearEgresos)}</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs print-shadow-none">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Resultado Neto Anual {selectedYear}</span>
                <p className={`text-2xl font-extrabold mt-2 ${annualReport.yearNet >= 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
                  {formatUSD(annualReport.yearNet)}
                </p>
              </div>
            </div>

            {/* TABLA MATRIZ MENSUAL (ENERO - DICIEMBRE) */}
            <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs print-shadow-none">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-xs uppercase tracking-wider">
                      <th className="py-3.5 px-4">Mes</th>
                      <th className="py-3.5 px-4 text-center">Operaciones</th>
                      <th className="py-3.5 px-4 text-right">Ingresos Mensuales</th>
                      <th className="py-3.5 px-4 text-right">Egresos Mensuales</th>
                      <th className="py-3.5 px-4 text-right">Saldo Neto del Mes</th>
                      <th className="py-3.5 px-4 text-right">Saldo Acumulado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {annualReport.monthly.map((m) => (
                      <tr key={m.monthName} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-bold text-slate-800">{m.monthName}</td>
                        <td className="py-3 px-4 text-center text-xs text-slate-500">{m.txCount}</td>
                        <td className="py-3 px-4 text-right font-semibold text-emerald-600">{formatUSD(m.ingresos)}</td>
                        <td className="py-3 px-4 text-right font-semibold text-rose-600">{formatUSD(m.egresos)}</td>
                        <td className={`py-3 px-4 text-right font-bold ${m.neto >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
                          {formatUSD(m.neto)}
                        </td>
                        <td className={`py-3 px-4 text-right font-bold ${m.acumulado >= 0 ? 'text-indigo-700' : 'text-rose-600'}`}>
                          {formatUSD(m.acumulado)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 border-t-2 border-slate-300 font-extrabold text-sm">
                      <td className="py-3.5 px-4 text-slate-900">TOTAL ANUAL {selectedYear}</td>
                      <td className="py-3.5 px-4 text-center text-slate-700">
                        {annualReport.monthly.reduce((s, m) => s + m.txCount, 0)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-emerald-700">{formatUSD(annualReport.yearIngresos)}</td>
                      <td className="py-3.5 px-4 text-right text-rose-700">{formatUSD(annualReport.yearEgresos)}</td>
                      <td className="py-3.5 px-4 text-right text-slate-900">{formatUSD(annualReport.yearNet)}</td>
                      <td className="py-3.5 px-4 text-right text-indigo-800">{formatUSD(annualReport.yearNet)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* PIE DE FIRMAS PARA ENTREGA IMPRESA DE REPORTES */}
        <footer className="hidden print-only pt-14 mt-10">
          <div className="grid grid-cols-3 gap-8 text-center text-xs text-slate-700">
            <div>
              <div className="border-t border-slate-400 pt-2 font-bold">Elaborado por</div>
              <p className="text-slate-500 mt-0.5">Operación / Caja</p>
            </div>
            <div>
              <div className="border-t border-slate-400 pt-2 font-bold">Revisado por</div>
              <p className="text-slate-500 mt-0.5">Auditoría / Contabilidad</p>
            </div>
            <div>
              <div className="border-t border-slate-400 pt-2 font-bold">Autorizado por</div>
              <p className="text-slate-500 mt-0.5">{companyInfo.manager}</p>
            </div>
          </div>
        </footer>
      </main>

      {/* MODAL DE EDICIÓN DE ENCABEZADO */}
      {showHeaderModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Personalizar Plantilla de Reportes</h3>
              <button onClick={() => setShowHeaderModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCompanyInfo} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre de la Empresa o Negocio</label>
                <input
                  type="text"
                  required
                  value={companyInfo.name}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">NIT</label>
                  <input
                    type="text"
                    value={companyInfo.nit}
                    onChange={(e) => setCompanyInfo({ ...companyInfo, nit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">NRC</label>
                  <input
                    type="text"
                    value={companyInfo.nrc}
                    onChange={(e) => setCompanyInfo({ ...companyInfo, nrc: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sucursal / Ubicación</label>
                <input
                  type="text"
                  value={companyInfo.branch}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, branch: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Responsable de Firma Autorizada</label>
                <input
                  type="text"
                  value={companyInfo.manager}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, manager: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowHeaderModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE GUÍA DE INSTALACIÓN EN PC */}
      {showDesktopGuide && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Laptop className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Uso Híbrido: PC de Escritorio + Web</h3>
              </div>
              <button onClick={() => setShowDesktopGuide(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <p>
                Esta aplicación está diseñada con <strong>sincronización bidireccional en tiempo real</strong>: todo movimiento o arqueo registrado en la computadora se refleja al instante en la web y viceversa.
              </p>
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <p className="font-bold text-slate-800">1. Instalar como App Nativa en Windows / Mac (PWA):</p>
                <p>Abre esta URL en <strong>Google Chrome</strong> o <strong>Microsoft Edge</strong>, haz clic en el icono de <strong>Instalar aplicación</strong> en la barra de direcciones (esquina superior derecha) y se creará un acceso directo en tu escritorio sin barras de navegador.</p>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <p className="font-bold text-slate-800">2. Empaquetar como ejecutable .EXE con Tauri / Electron:</p>
                <p>Si deseas distribuir un instalador <code className="bg-white px-1 py-0.5 rounded border">.exe</code> o <code className="bg-white px-1 py-0.5 rounded border">.msi</code>, ejecuta <code className="bg-white px-1 py-0.5 rounded border">npm run tauri build</code> sobre este proyecto React manteniendo exactamente la misma base de datos en la nube.</p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setShowDesktopGuide(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}