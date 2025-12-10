import React, { useState } from 'react';
import axios from 'axios';
import { ChartBarIcon, BuildingOfficeIcon, UserGroupIcon, UserIcon, EyeIcon, BriefcaseIcon, ChartPieIcon, CurrencyDollarIcon } from '@heroicons/react/24/outline';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Properties from './components/Properties';
import Clients from './components/Clients';
import Agents from './components/Agents';
import Viewings from './components/Viewings';
import Deals from './components/Deals';
import Analytics from './components/Analytics';
import BatchOperations from './components/BatchOperations';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

axios.defaults.baseURL = API_URL;

type Tab = 'dashboard' | 'properties' | 'clients' | 'agents' | 'viewings' | 'deals' | 'analytics' | 'batch';

const AppContent: React.FC = () => {
  const { user, isAuthenticated, isAdmin, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8fafc'
      }}>
        <div style={{
          textAlign: 'center',
          padding: '2rem'
        }}>
          <div style={{
            width: '2rem',
            height: '2rem',
            border: '3px solid #e5e7eb',
            borderTop: '3px solid #2563eb',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1rem'
          }}></div>
          <p style={{ color: '#6b7280' }}>Завантаження...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const allTabs = [
    { id: 'dashboard' as Tab, name: 'Панель управління', icon: ChartBarIcon, adminOnly: false },
    { id: 'properties' as Tab, name: 'Об\'єкти', icon: BuildingOfficeIcon, adminOnly: false },
    { id: 'clients' as Tab, name: 'Клієнти', icon: UserGroupIcon, adminOnly: true },
    { id: 'agents' as Tab, name: 'Агенти', icon: UserIcon, adminOnly: false },
    { id: 'viewings' as Tab, name: 'Перегляди', icon: EyeIcon, adminOnly: true },
    { id: 'deals' as Tab, name: 'Угоди', icon: BriefcaseIcon, adminOnly: true },
    { id: 'analytics' as Tab, name: 'Звіти та Аналітика', icon: ChartPieIcon, adminOnly: false },
    { id: 'batch' as Tab, name: 'Пакетні операції', icon: CurrencyDollarIcon, adminOnly: true },
  ];

  const tabs = allTabs.filter(tab => !tab.adminOnly || isAdmin);

  return (
    <div>
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div className="logo">
            <BuildingOfficeIcon className="logo-icon" />
            <h1>Real Estate CRM</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Система для агенції нерухомості</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: '#374151' }}>
                {user?.username} ({isAdmin ? 'Адміністратор' : 'Користувач'})
              </span>
              <button
                onClick={logout}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: '#dc2626',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.375rem',
                  fontSize: '0.875rem',
                  cursor: 'pointer'
                }}
              >
                Вийти
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="nav">
        <div className="nav-content">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Navigation clicked:', tab.id);
                  setActiveTab(tab.id);
                }}
                className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                style={{
                  pointerEvents: 'auto',
                  zIndex: 10,
                  position: 'relative'
                }}
              >
                <Icon className="nav-icon" />
                {tab.name}
              </button>
            );
          })}
        </div>
      </nav>


      {/* Main Content */}
      <main className="main">
        {activeTab === 'dashboard' && <Dashboard onNavigate={setActiveTab} />}
        {activeTab === 'properties' && <Properties />}
        {activeTab === 'clients' && <Clients />}
        {activeTab === 'agents' && <Agents />}
        {activeTab === 'viewings' && <Viewings />}
        {activeTab === 'deals' && <Deals />}
        {activeTab === 'analytics' && <Analytics />}
        {activeTab === 'batch' && <BatchOperations />}
      </main>
    </div>
  );
}

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
