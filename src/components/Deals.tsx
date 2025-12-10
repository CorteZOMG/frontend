import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { PlusIcon, PencilIcon, TrashIcon, BriefcaseIcon, XMarkIcon, ChevronUpIcon, ChevronDownIcon, DocumentTextIcon, CheckCircleIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { SearchHighlighter, parseRangeFilter, isInRange, createMultiSelectFilter, isSelected, toggleSelection, matchesMultiSelect, RangeFilter, MultiSelectFilter } from '../utils/searchUtils';

interface Deal {
  id: number;
  client_id: number;
  client_name: string;
  property_id: number;
  property_address: string;
  agent_id: number;
  agent_name: string;
  amount: number;
  date: string;
  status: string;
  commission: number;
  notes: string;
  created_at: string;
}

interface Client {
  id: number;
  name: string;
}

interface Property {
  id: number;
  address: string;
}

interface Agent {
  id: number;
  name: string;
}

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const Deals: React.FC = () => {
  const { isAdmin } = useAuth();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [filteredDeals, setFilteredDeals] = useState<Deal[]>([]);
  const [baseFilteredDeals, setBaseFilteredDeals] = useState<Deal[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [formData, setFormData] = useState({
    client_id: '',
    property_id: '',
    agent_id: '',
    amount: '',
    date: '',
    status: 'pending',
    commission: '',
    notes: ''
  });

  // Enhanced SQL Features
  const [useEnhancedView, setUseEnhancedView] = useState(false);
  const [showQuickDealModal, setShowQuickDealModal] = useState(false);
  const [quickDealData, setQuickDealData] = useState({
    client_id: '',
    property_id: '',
    agent_id: '',
    commission_rate: '5.0'
  });

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [agentFilter, setAgentFilter] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Advanced filters
  const [amountRange, setAmountRange] = useState<RangeFilter>({});
  const [commissionRange, setCommissionRange] = useState<RangeFilter>({});
  const [statusMultiSelect, setStatusMultiSelect] = useState<MultiSelectFilter>(createMultiSelectFilter(['pending', 'completed', 'cancelled']));
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Search navigation
  const searchHighlighter = useRef(new SearchHighlighter());
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchDeals();
    fetchClients();
    fetchProperties();
    fetchAgents();
  }, []);

  // Filter and sort deals whenever dependencies change
  useEffect(() => {
    let filtered = [...deals];

    // Note: Search is now handled by ranking/sorting, not filtering

    // Apply status filter
    if (statusFilter) {
      filtered = filtered.filter(deal => deal.status === statusFilter);
    }

    // Apply agent filter
    if (agentFilter) {
      filtered = filtered.filter(deal => deal.agent_id?.toString() === agentFilter);
    }

    // Apply advanced filters
    // Amount range filter
    if (amountRange.min !== undefined || amountRange.max !== undefined) {
      filtered = filtered.filter(deal => isInRange(deal.amount, amountRange));
    }

    // Commission range filter
    if (commissionRange.min !== undefined || commissionRange.max !== undefined) {
      filtered = filtered.filter(deal => isInRange(deal.commission, commissionRange));
    }

    // Multi-select status filter
    if (statusMultiSelect.selected.length > 0) {
      filtered = filtered.filter(deal => matchesMultiSelect(deal.status, statusMultiSelect));
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy as keyof Deal];
      let bValue: any = b[sortBy as keyof Deal];

      // Handle special cases
      if (sortBy === 'date') {
        aValue = new Date(a.date);
        bValue = new Date(b.date);
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setBaseFilteredDeals(filtered);
    setFilteredDeals(filtered);
  }, [deals, statusFilter, agentFilter, sortBy, sortOrder, amountRange, commissionRange, statusMultiSelect]);

  // Handle search-based ranking
  useEffect(() => {
    if (searchTerm) {
      // Create a similarity score for each deal
      const dealsWithScores = baseFilteredDeals.map(deal => {
        let maxScore = 0;

        // Calculate similarity for each searchable field
        const fields = [
          deal.client_name,
          deal.property_address,
          deal.agent_name,
          deal.notes || ''
        ];

        fields.forEach(field => {
          const score = searchHighlighter.current.calculateSimilarity(searchTerm, field);
          maxScore = Math.max(maxScore, score);
        });

        return { deal, score: maxScore };
      });

      // Sort by similarity score (highest first)
      dealsWithScores.sort((a, b) => b.score - a.score);

      // Update the filtered deals with ranking
      setFilteredDeals(dealsWithScores.map(item => item.deal));
    } else {
      // No search term, use base filtered results
      setFilteredDeals(baseFilteredDeals);
    }
  }, [searchTerm, baseFilteredDeals]);

  // Clear highlights when search term is empty
  useEffect(() => {
    if (!searchTerm) {
      searchHighlighter.current.clearHighlights();
    }
  }, [searchTerm]);

  const fetchDeals = async () => {
    try {
      const endpoint = useEnhancedView
        ? `${API_URL}/functions/deals-with-calculations`
        : `${API_URL}/deals`;
      const response = await axios.get(endpoint);
      setDeals(response.data);
    } catch (error) {
      console.error('Error fetching deals:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const response = await axios.get(`${API_URL}/clients`);
      setClients(response.data);
    } catch (error) {
      console.error('Error fetching clients:', error);
    }
  };

  const fetchProperties = async () => {
    try {
      const response = await axios.get(`${API_URL}/properties`);
      setProperties(response.data);
    } catch (error) {
      console.error('Error fetching properties:', error);
    }
  };

  const fetchAgents = async () => {
    try {
      const response = await axios.get(`${API_URL}/agents`);
      setAgents(response.data);
    } catch (error) {
      console.error('Error fetching agents:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const dealData = {
        ...formData,
        client_id: parseInt(formData.client_id),
        property_id: parseInt(formData.property_id),
        agent_id: parseInt(formData.agent_id),
        amount: parseFloat(formData.amount),
        commission: parseFloat(formData.commission) || 0
      };

      if (editingDeal) {
        await axios.put(`${API_URL}/deals/${editingDeal.id}`, dealData);
      } else {
        await axios.post(`${API_URL}/deals`, dealData);
      }

      setShowModal(false);
      setEditingDeal(null);
      resetForm();
      fetchDeals();
    } catch (error) {
      console.error('Error saving deal:', error);
      alert('Помилка при збереженні угоди');
    }
  };

  const handleEdit = (deal: Deal) => {
    setEditingDeal(deal);
    setFormData({
      client_id: deal.client_id.toString(),
      property_id: deal.property_id.toString(),
      agent_id: deal.agent_id.toString(),
      amount: deal.amount.toString(),
      date: deal.date,
      status: deal.status,
      commission: deal.commission?.toString() || '',
      notes: deal.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Ви впевнені, що хочете видалити цю угоду?')) {
      try {
        await axios.delete(`${API_URL}/deals/${id}`);
        fetchDeals();
      } catch (error) {
        console.error('Error deleting deal:', error);
        alert('Помилка при видаленні угоди');
      }
    }
  };

  const handleExportContract = async (dealId: number) => {
    try {
      const response = await axios.get(`${API_URL}/deals/${dealId}/export-contract`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `contract-${dealId}-${new Date().toISOString().split('T')[0]}.docx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting contract:', error);
      alert('Помилка при експорті договору');
    }
  };

  // Complete Deal using stored procedure
  const handleCompleteDeal = async (dealId: number) => {
    if (!window.confirm('Завершити цю угоду? Статус об\'єкта буде оновлено автоматично.')) {
      return;
    }

    try {
      const response = await axios.post(`${API_URL}/procedures/complete-deal/${dealId}`);
      alert(response.data.message || 'Угоду успішно завершено!');
      fetchDeals();
    } catch (error: any) {
      console.error('Error completing deal:', error);
      alert(`Помилка: ${error.response?.data?.error || error.message}`);
    }
  };

  // Quick Deal with Auto-Commission
  const handleQuickDealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_URL}/deals/create-with-auto-commission`, {
        client_id: parseInt(quickDealData.client_id),
        property_id: parseInt(quickDealData.property_id),
        agent_id: parseInt(quickDealData.agent_id),
        commission_rate: parseFloat(quickDealData.commission_rate),
        date: new Date().toISOString().split('T')[0]
      });

      alert(`Угоду створено! Комісія: ₴${response.data.commission.toLocaleString()}`);
      setShowQuickDealModal(false);
      setQuickDealData({
        client_id: '',
        property_id: '',
        agent_id: '',
        commission_rate: '5.0'
      });
      fetchDeals();
    } catch (error: any) {
      console.error('Error creating quick deal:', error);
      alert(`Помилка: ${error.response?.data?.error || error.message}`);
    }
  };

  const resetForm = () => {
    setFormData({
      client_id: '',
      property_id: '',
      agent_id: '',
      amount: '',
      date: '',
      status: 'pending',
      commission: '',
      notes: ''
    });
  };

  const openAddModal = () => {
    setEditingDeal(null);
    resetForm();
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingDeal(null);
    resetForm();
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setAgentFilter('');
    setSortBy('date');
    setSortOrder('desc');
    setAmountRange({});
    setCommissionRange({});
    setStatusMultiSelect(createMultiSelectFilter(['pending', 'completed', 'cancelled']));
    searchHighlighter.current.clearHighlights();
  };

  // Search navigation functions
  const handleSearchChange = (value: string) => {
    // Clear old highlights first
    searchHighlighter.current.clearHighlights();

    setSearchTerm(value);
    searchHighlighter.current.setSearchTerm(value);

    // Only auto-focus if there are actual search results (not just ranking)
    if (value && tableRef.current) {
      const results = searchHighlighter.current.findResults(
        tableRef.current,
        ['client_name', 'property_address', 'amount', 'date', 'agent_name', 'status']
      );

      // Auto-focus first result only if there are meaningful matches (score > 0)
      const meaningfulResults = results.filter(result => (result.score || 0) > 0);
      if (meaningfulResults.length > 0) {
        searchHighlighter.current.navigateToResult('next');
      }
    }
  };

  const navigateSearch = (direction: 'next' | 'prev') => {
    const result = searchHighlighter.current.navigateToResult(direction);
    return result;
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'f' && searchTerm) {
          e.preventDefault();
          navigateSearch('next');
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [searchTerm]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'badge-yellow';
      case 'completed':
        return 'badge-green';
      case 'cancelled':
        return 'badge-red';
      case 'in_progress':
        return 'badge-blue';
      default:
        return 'badge-purple';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'В очікуванні';
      case 'completed':
        return 'Завершено';
      case 'cancelled':
        return 'Скасовано';
      case 'in_progress':
        return 'В процесі';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="page-title">Угоди</h2>
          <p className="page-subtitle">
            Управління угодами
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {isAdmin && (
            <>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={useEnhancedView}
                  onChange={(e) => {
                    setUseEnhancedView(e.target.checked);
                    // Refetch with new endpoint
                    fetchDeals();
                  }}
                  style={{ cursor: 'pointer' }}
                />
                <span style={{ color: '#6b7280' }}>Розширений вигляд (з SQL функц іями)</span>
              </label>
              <button
                onClick={() => setShowQuickDealModal(true)}
                className="btn"
                style={{ backgroundColor: '#10b981', color: 'white' }}
              >
                <SparklesIcon className="btn-icon" />
                Швидка угода
              </button>
              <button
                onClick={openAddModal}
                className="btn btn-primary"
              >
                <PlusIcon className="btn-icon" />
                Нова угода
              </button>
            </>
          )}
        </div>
      </div>

      {/* Advanced Search and Filter Bar */}
      <div className="search-filter-bar">
        {/* Search Section */}
        <div className="search-section">
          <div className="search-input-container">
            <input
              type="text"
              placeholder="Пошук за клієнтом, об'єктом, агентом або нотатками..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="search-input"
            />
          </div>

          {searchTerm && (
            <div className="search-navigation">
              <span className="search-result-info">
                {searchHighlighter.current.getCurrentIndex()} з {searchHighlighter.current.getResultsCount()} результатів
              </span>
              <button
                onClick={() => navigateSearch('prev')}
                disabled={searchHighlighter.current.getResultsCount() === 0}
                className="search-nav-btn"
                title="Попередній результат (Ctrl+↑)"
              >
                <ChevronUpIcon style={{ width: '0.75rem', height: '0.75rem' }} />
              </button>
              <button
                onClick={() => navigateSearch('next')}
                disabled={searchHighlighter.current.getResultsCount() === 0}
                className="search-nav-btn"
                title="Наступний результат (Ctrl+↓)"
              >
                <ChevronDownIcon style={{ width: '0.75rem', height: '0.75rem' }} />
              </button>
            </div>
          )}
        </div>

        {/* Basic Filters */}
        <div className="filter-section">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="filter-label">Агент:</span>
            <select
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
              className="filter-select"
            >
              <option value="">Всі агенти</option>
              {agents.map(agent => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="filter-label">Сортування:</span>
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('-');
                setSortBy(field);
                setSortOrder(order as 'asc' | 'desc');
              }}
              className="sort-select"
            >
              <option value="date-desc">Дата (новіші)</option>
              <option value="date-asc">Дата (старіші)</option>
              <option value="amount-desc">Сума (більші)</option>
              <option value="amount-asc">Сума (менші)</option>
              <option value="client_name-asc">Клієнт (А-Я)</option>
              <option value="client_name-desc">Клієнт (Я-А)</option>
              <option value="property_address-asc">Об'єкт (А-Я)</option>
              <option value="property_address-desc">Об'єкт (Я-А)</option>
              <option value="agent_name-asc">Агент (А-Я)</option>
              <option value="agent_name-desc">Агент (Я-А)</option>
            </select>
          </div>
        </div>

        {/* Advanced Filters Toggle */}
        <button
          onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
          className={`advanced-filters-toggle ${showAdvancedFilters ? 'active' : ''}`}
        >
          Розширені фільтри
        </button>

        <button
          onClick={clearFilters}
          className="clear-filters-btn"
        >
          Очистити
        </button>
      </div>

      {/* Advanced Filters Panel */}
      {showAdvancedFilters && (
        <div className="advanced-filters-panel open">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            {/* Amount Range Filter */}
            <div className="range-filter">
              <label className="filter-label">Сума угоди (₴):</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Мін"
                  value={amountRange.min || ''}
                  onChange={(e) => setAmountRange(prev => ({ ...prev, min: e.target.value ? parseFloat(e.target.value) : undefined }))}
                  className="range-input"
                />
                <span className="range-separator">-</span>
                <input
                  type="number"
                  placeholder="Макс"
                  value={amountRange.max || ''}
                  onChange={(e) => setAmountRange(prev => ({ ...prev, max: e.target.value ? parseFloat(e.target.value) : undefined }))}
                  className="range-input"
                />
              </div>
            </div>

            {/* Commission Range Filter */}
            <div className="range-filter">
              <label className="filter-label">Комісія (₴):</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Мін"
                  value={commissionRange.min || ''}
                  onChange={(e) => setCommissionRange(prev => ({ ...prev, min: e.target.value ? parseFloat(e.target.value) : undefined }))}
                  className="range-input"
                />
                <span className="range-separator">-</span>
                <input
                  type="number"
                  placeholder="Макс"
                  value={commissionRange.max || ''}
                  onChange={(e) => setCommissionRange(prev => ({ ...prev, max: e.target.value ? parseFloat(e.target.value) : undefined }))}
                  className="range-input"
                />
              </div>
            </div>

            {/* Multi-select Status Filter */}
            <div className="multi-select-filter">
              <label className="filter-label">Статус угоди:</label>
              <div className="multi-select-options">
                {statusMultiSelect.options.map(option => (
                  <label key={option} className={`multi-select-option ${isSelected(statusMultiSelect, option) ? 'selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={isSelected(statusMultiSelect, option)}
                      onChange={() => setStatusMultiSelect(prev => toggleSelection(prev, option))}
                    />
                    {getStatusText(option)}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="results-info">
        Показано {filteredDeals.length} з {deals.length} угод
      </div>

      <div className="card">
        <div className="card-content" ref={tableRef}>
          {filteredDeals.length === 0 ? (
            <div className="empty-state">
              <BriefcaseIcon className="empty-icon" />
              <h3 className="empty-title">
                {deals.length === 0 ? 'Немає угод' : 'Нічого не знайдено'}
              </h3>
              <p className="empty-description">
                {deals.length === 0
                  ? 'Почніть з створення нової угоди.'
                  : 'Спробуйте змінити параметри пошуку або фільтри.'
                }
              </p>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th
                      className={`sortable-header ${sortBy === 'client_name' ? sortOrder : ''}`}
                      onClick={() => handleSort('client_name')}
                    >
                      Клієнт
                    </th>
                    <th
                      className={`sortable-header ${sortBy === 'property_address' ? sortOrder : ''}`}
                      onClick={() => handleSort('property_address')}
                    >
                      Об'єкт
                    </th>
                    <th
                      className={`sortable-header ${sortBy === 'amount' ? sortOrder : ''}`}
                      onClick={() => handleSort('amount')}
                    >
                      Сума
                    </th>
                    <th
                      className={`sortable-header ${sortBy === 'date' ? sortOrder : ''}`}
                      onClick={() => handleSort('date')}
                    >
                      Дата
                    </th>
                    <th
                      className={`sortable-header ${sortBy === 'agent_name' ? sortOrder : ''}`}
                      onClick={() => handleSort('agent_name')}
                    >
                      Агент
                    </th>
                    <th
                      className={`sortable-header ${sortBy === 'status' ? sortOrder : ''}`}
                      onClick={() => handleSort('status')}
                    >
                      Статус
                    </th>
                    <th>Дії</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDeals.map((deal) => (
                    <tr key={deal.id}>
                      <td style={{ fontWeight: '500' }}>
                        {deal.client_name}
                      </td>
                      <td>
                        {deal.property_address}
                      </td>
                      <td style={{ fontWeight: '500' }}>
                        ₴{deal.amount.toLocaleString()}
                      </td>
                      <td>
                        {new Date(deal.date).toLocaleDateString('uk-UA')}
                      </td>
                      <td>
                        {deal.agent_name}
                      </td>
                      <td>
                        <span className={`badge ${getStatusColor(deal.status)}`}>
                          {getStatusText(deal.status)}
                        </span>
                      </td>
                      <td>
                        {isAdmin ? (
                          <div className="actions">
                            {(deal.status === 'pending' || deal.status === 'active') && (
                              <button
                                onClick={() => handleCompleteDeal(deal.id)}
                                className="action-btn"
                                style={{ backgroundColor: '#10b981', color: 'white' }}
                                title="Завершити угоду (процедура)"
                              >
                                <CheckCircleIcon className="action-icon" />
                              </button>
                            )}
                            <button
                              onClick={() => handleExportContract(deal.id)}
                              className="action-btn"
                              title="Експорт договору"
                            >
                              <DocumentTextIcon className="action-icon" />
                            </button>
                            <button
                              onClick={() => handleEdit(deal)}
                              className="action-btn"
                              title="Редагувати"
                            >
                              <PencilIcon className="action-icon" />
                            </button>
                            <button
                              onClick={() => handleDelete(deal.id)}
                              className="action-btn action-btn-danger"
                              title="Видалити"
                            >
                              <TrashIcon className="action-icon" />
                            </button>
                          </div>
                        ) : (
                          <span style={{ color: '#6b7280', fontSize: '0.875rem' }}>Тільки перегляд</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && isAdmin && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '0.5rem',
            padding: '2rem',
            width: '90%',
            maxWidth: '500px',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600' }}>
                {editingDeal ? 'Редагувати угоду' : 'Нова угода'}
              </h3>
              <button
                onClick={closeModal}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem'
                }}
              >
                <XMarkIcon style={{ width: '1.5rem', height: '1.5rem' }} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Клієнт *
                </label>
                <select
                  value={formData.client_id}
                  onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="">Оберіть клієнта</option>
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>{client.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Об'єкт *
                </label>
                <select
                  value={formData.property_id}
                  onChange={(e) => setFormData({ ...formData, property_id: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="">Оберіть об'єкт</option>
                  {properties.map(property => (
                    <option key={property.id} value={property.id}>{property.address}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Агент *
                </label>
                <select
                  value={formData.agent_id}
                  onChange={(e) => setFormData({ ...formData, agent_id: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="">Оберіть агента</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Сума (₴) *
                  </label>
                  <input
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                    min="0"
                    step="0.01"
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Комісія (₴)
                  </label>
                  <input
                    type="number"
                    value={formData.commission}
                    onChange={(e) => setFormData({ ...formData, commission: e.target.value })}
                    min="0"
                    step="0.01"
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Дата *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                    Статус *
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem'
                    }}
                  >
                    <option value="pending">В очікуванні</option>
                    <option value="in_progress">В процесі</option>
                    <option value="completed">Завершено</option>
                    <option value="cancelled">Скасовано</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Примітки
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  placeholder="Додаткові примітки про угоду..."
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={closeModal}
                  style={{
                    padding: '0.5rem 1rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    backgroundColor: 'white',
                    cursor: 'pointer'
                  }}
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.5rem 1rem',
                    border: 'none',
                    borderRadius: '0.375rem',
                    backgroundColor: '#2563eb',
                    color: 'white',
                    cursor: 'pointer'
                  }}
                >
                  {editingDeal ? 'Оновити' : 'Створити'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Deal Modal */}
      {showQuickDealModal && isAdmin && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '0.5rem',
            padding: '2rem',
            width: '90%',
            maxWidth: '500px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600' }}>
                Швидка угода (з авто-комісією)
              </h3>
              <button
                onClick={() => setShowQuickDealModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0.25rem'
                }}
              >
                <XMarkIcon style={{ width: '1.5rem', height: '1.5rem' }} />
              </button>
            </div>

            <p style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '1rem' }}>
              Використовує функцію <code style={{ background: '#f3f4f6', padding: '0.125rem 0.375rem', borderRadius: '0.25rem' }}>fn_calculate_commission</code> для розрахунку комісії
            </p>

            <form onSubmit={handleQuickDealSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                  Клієнт *
                </label>
                <select
                  value={quickDealData.client_id}
                  onChange={(e) => setQuickDealData({ ...quickDealData, client_id: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="">Оберіть клієнта</option>
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>{client.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                  Об'єкт *
                </label>
                <select
                  value={quickDealData.property_id}
                  onChange={(e) => setQuickDealData({ ...quickDealData, property_id: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="">Оберіть об'єкт</option>
                  {properties.map(property => (
                    <option key={property.id} value={property.id}>{property.address}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                  Агент *
                </label>
                <select
                  value={quickDealData.agent_id}
                  onChange={(e) => setQuickDealData({ ...quickDealData, agent_id: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="">Оберіть агента</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: ' 0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                  Ставка комісії (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={quickDealData.commission_rate}
                  onChange={(e) => setQuickDealData({ ...quickDealData, commission_rate: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                />
                <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                  Комісія розрахується автоматично на основі ціни об'єкта
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowQuickDealModal(false)}
                  style={{
                    padding: '0.5rem 1rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    backgroundColor: 'white',
                    cursor: 'pointer'
                  }}
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '0.5rem 1rem',
                    border: 'none',
                    borderRadius: '0.375rem',
                    backgroundColor: '#10b981',
                    color: 'white',
                    cursor: 'pointer'
                  }}
                >
                  Створити
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Deals;