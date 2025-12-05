import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BuildingOfficeIcon,
  UserGroupIcon,
  UserIcon,
  BriefcaseIcon,
  CurrencyDollarIcon,
  EyeIcon,
  DocumentArrowDownIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import DashboardCharts from './DashboardCharts';

type Tab = 'dashboard' | 'properties' | 'clients' | 'agents' | 'viewings' | 'deals';

interface DashboardProps {
  onNavigate: (tab: Tab) => void;
}

interface DashboardStats {
  properties: number;
  clients: number;
  agents: number;
  deals: number;
  viewings: number;
  revenue: number;
  properties_by_type: { name: string; value: number }[];
  deals_by_status: { name: string; value: number }[];
  revenue_trend: { name: string; value: number }[];
}

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { isAdmin } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    properties: 0,
    clients: 0,
    agents: 0,
    deals: 0,
    viewings: 0,
    revenue: 0,
    properties_by_type: [],
    deals_by_status: [],
    revenue_trend: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get('/stats');
      setStats(response.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch dashboard statistics');
      setLoading(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const response = await axios.get(`${API_URL}/reports/export-excel`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `crm-statistics-${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      alert('Помилка при експорті в Excel');
    }
  };

  if (loading) return <div className="p-8 text-center">Завантаження статистики...</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;

  const statCards = [
    { name: 'Об\'єкти', value: stats.properties, icon: BuildingOfficeIcon, color: 'bg-blue-500', tab: 'properties' },
    { name: 'Клієнти', value: stats.clients, icon: UserGroupIcon, color: 'bg-green-500', tab: 'clients' },
    { name: 'Агенти', value: stats.agents, icon: UserIcon, color: 'bg-purple-500', tab: 'agents' },
    { name: 'Угоди', value: stats.deals, icon: BriefcaseIcon, color: 'bg-yellow-500', tab: 'deals' },
    { name: 'Перегляди', value: stats.viewings, icon: EyeIcon, color: 'bg-indigo-500', tab: 'viewings' },
    { name: 'Дохід', value: `₴${stats.revenue.toLocaleString()}`, icon: CurrencyDollarIcon, color: 'bg-emerald-600', tab: 'deals' },
  ];

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: '#1f2937' }}>Панель управління</h2>
        <button
          onClick={handleExportExcel}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <DocumentArrowDownIcon style={{ width: '1.25rem', height: '1.25rem' }} />
          Експорт в Excel
        </button>
      </div>

      <div className="stats-grid">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.name}
              className="stat-card"
              onClick={() => onNavigate(card.tab as Tab)}
              style={{ cursor: 'pointer' }}
            >
              <div className={`stat-icon ${card.color}`}>
                <Icon className="h-6 w-6 text-white" />
              </div>
              <div className="stat-content">
                <p className="stat-label">{card.name}</p>
                <p className="stat-value">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      <DashboardCharts stats={stats} />

      {/* Quick Actions */}
      {isAdmin && (
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h3 className="card-title">Швидкі дії</h3>
          </div>
          <div className="card-content">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
              <button
                onClick={() => onNavigate('properties')}
                className="btn btn-primary"
              >
                Додати об'єкт
              </button>
              <button
                onClick={() => onNavigate('clients')}
                className="btn"
                style={{ backgroundColor: '#10b981', color: 'white' }}
              >
                Додати клієнта
              </button>
              <button
                onClick={() => onNavigate('agents')}
                className="btn"
                style={{ backgroundColor: '#8b5cf6', color: 'white' }}
              >
                Додати агента
              </button>
              <button
                onClick={() => onNavigate('deals')}
                className="btn"
                style={{ backgroundColor: '#f59e0b', color: 'white' }}
              >
                Нова угода
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
