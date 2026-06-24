import { useState } from 'react';

import Dashboard from './components/Dashboard';
import InventoryTable from './components/InventoryTable';
import TransferForm from './components/TransferForm';
import OrderForm from './components/OrderForm';

import ManagerDashboard from './components/ManagerDashboard';
import StaffDashboard from './components/StaffDashboard';
import CustomerDashboard from './components/CustomerDashboard';

import SettingsPage from './components/SettingsPage';
import ReportsPage from './components/ReportsPage';
import NotificationsPage from './components/NotificationsPage';
import LoginPage from './components/LoginPage';
import UsersPage from './components/UsersPage';

import { useAuth } from './context/AuthContext';

type Tab =
  | 'dashboard'
  | 'inventory'
  | 'transfer'
  | 'orders'
  | 'reports'
  | 'notifications'
  | 'users'
  | 'settings';

export default function App() {
  const [tab, setTab] =
    useState<Tab>('dashboard');

  const { user, logout } = useAuth();

  if (!user) {
    return <LoginPage />;
  }

  const tabs = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'inventory', label: 'Inventory' },
    { key: 'transfer', label: 'Transfer' },
    { key: 'orders', label: 'Orders' },
    { key: 'reports', label: 'Reports' },
    { key: 'notifications', label: 'Alerts' },
    ...(user.role === 'OWNER'
      ? [{ key: 'users', label: 'Users' }]
      : []),
    { key: 'settings', label: 'Settings' },
  ] as const;

  return (
    <div className="min-h-screen bg-paper">
      <div className="hazard-stripe h-2 w-full" />

      <header className="bg-ink text-white px-6 py-5 flex justify-between items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide">
            Smart Warehouse Management System
          </h1>

          <p className="text-xs text-white/60 font-mono mt-1">
            Welcome {user.name} ({user.role})
          </p>
        </div>

        <button
          onClick={logout}
          className="bg-red-500 px-4 py-2 rounded text-white font-semibold"
        >
          Logout
        </button>
      </header>

      <nav className="bg-slate text-white px-4 flex flex-wrap gap-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() =>
              setTab(t.key as Tab)
            }
            className={`font-display text-xs uppercase tracking-wide px-4 py-3 border-b-2 transition ${
              tab === t.key
                ? 'border-amber text-amber'
                : 'border-transparent text-white/70 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="p-6 max-w-7xl mx-auto">

        {user.role === 'OWNER' && (
          <ManagerDashboard />
        )}

        {user.role === 'MANAGER' && (
          <ManagerDashboard />
        )}

        {user.role === 'STAFF' && (
          <StaffDashboard />
        )}

        {user.role === 'CUSTOMER' && (
          <CustomerDashboard />
        )}

        {tab === 'dashboard' && (
          <Dashboard />
        )}

        {tab === 'inventory' && (
          <InventoryTable />
        )}

        {tab === 'transfer' && (
          <TransferForm />
        )}

        {tab === 'orders' && (
          <OrderForm />
        )}

        {tab === 'reports' && (
          <ReportsPage />
        )}

        {tab === 'notifications' && (
          <NotificationsPage />
        )}

        {tab === 'users' &&
          user.role === 'OWNER' && (
            <UsersPage />
          )}

        {tab === 'settings' && (
          <SettingsPage />
        )}

      </main>
    </div>
  );
}
