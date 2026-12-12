import React, { useState } from 'react';
import { KumizProvider, useKumiz } from './context/KumizContext.jsx';
import PinLogin from './components/PinLogin.jsx';
import Layout from './components/Layout.jsx';
import QuickTransactionModal from './components/QuickTransactionModal.jsx';

import Dashboard from './pages/Dashboard.jsx';
import Transactions from './pages/Transactions.jsx';
import Categories from './pages/Categories.jsx';
import MonthlyRecapPdf from './pages/MonthlyRecapPdf.jsx';
import GoalsAndInvestments from './pages/GoalsAndInvestments.jsx';
import BranchReports from './pages/BranchReports.jsx';
import HppAndProcurement from './pages/HppAndProcurement.jsx';
import DailyShopping from './pages/DailyShopping.jsx';
import BusinessAnalytics from './pages/BusinessAnalytics.jsx';
import Settings from './pages/Settings.jsx';

function KumizShell() {
  const { isUnlocked, loading } = useKumiz();
  const [activePage, setActivePage] = useState('dashboard');
  const [quickTxOpen, setQuickTxOpen] = useState(false);
  const [quickTxType, setQuickTxType] = useState('expense');

  const openQuickTx = (defaultType = 'expense') => {
    setQuickTxType(defaultType);
    setQuickTxOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-slate-950 font-black text-xl flex items-center justify-center animate-pulse">
          K
        </div>
        <p className="text-sm text-slate-400 font-medium">Memuat brankas keuangan KUMIZ...</p>
      </div>
    );
  }

  if (!isUnlocked) {
    return <PinLogin />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard onNavigate={setActivePage} onOpenQuickTx={openQuickTx} />;
      case 'transactions':
        return <Transactions />;
      case 'categories':
        return <Categories />;
      case 'pdf-recap':
        return <MonthlyRecapPdf />;
      case 'goals-invest':
        return <GoalsAndInvestments />;
      case 'branches':
        return <BranchReports />;
      case 'hpp-timeline':
        return <HppAndProcurement />;
      case 'daily-shopping':
        return <DailyShopping />;
      case 'analytics':
        return <BusinessAnalytics />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard onNavigate={setActivePage} onOpenQuickTx={openQuickTx} />;
    }
  };

  return (
    <Layout activePage={activePage} setActivePage={setActivePage} onOpenQuickTx={openQuickTx}>
      {renderPage()}
      <QuickTransactionModal
        open={quickTxOpen}
        onClose={() => setQuickTxOpen(false)}
        defaultType={quickTxType}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <KumizProvider>
      <KumizShell />
    </KumizProvider>
  );
}
