import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { PlusIcon, PencilIcon, TrashIcon, UserGroupIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';

interface Client {
  id: number;
  name: string;
  phone: string;
  email: string;
  type: string;
  agent_id: number;
  agent_name?: string;
  created_at: string;
}

interface Agent {
  id: number;
  name: string;
}

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const Clients: React.FC = () => {
  const { isAdmin } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    type: 'buyer',
    agent_id: ''
  });

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [agentFilter, setAgentFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    fetchClients();
    fetchAgents();
  }, []);

  // Filter and sort clients whenever dependencies change
  useEffect(() => {
    let filtered = [...clients];

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(client =>
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.agent_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply type filter
    if (typeFilter) {
      filtered = filtered.filter(client => client.type === typeFilter);
    }

    // Apply agent filter
    if (agentFilter) {
      filtered = filtered.filter(client => client.agent_id?.toString() === agentFilter);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy as keyof Client];
      let bValue: any = b[sortBy as keyof Client];

      // Handle special cases
      if (sortBy === 'agent_name') {
        aValue = a.agent_name || '';
        bValue = b.agent_name || '';
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredClients(filtered);
  }, [clients, searchTerm, typeFilter, agentFilter, sortBy, sortOrder]);

  const fetchClients = async () => {
    try {
      const response = await axios.get(`${API_URL}/clients`);
      setClients(response.data);
    } catch (error) {
      console.error('Error fetching clients:', error);
    } finally {
      setLoading(false);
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
      const clientData = {
        ...formData,
        agent_id: formData.agent_id ? parseInt(formData.agent_id) : null
      };

      if (editingClient) {
        await axios.put(`${API_URL}/clients/${editingClient.id}`, clientData);
      } else {
        await axios.post(`${API_URL}/clients`, clientData);
      }

      setShowModal(false);
      setEditingClient(null);
      resetForm();
      fetchClients();
    } catch (error) {
      console.error('Error saving client:', error);
      alert('Помилка при збереженні клієнта');
    }
  };

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setFormData({
      name: client.name,
      phone: client.phone,
      email: client.email,
      type: client.type,
      agent_id: client.agent_id?.toString() || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Ви впевнені, що хочете видалити цього клієнта?')) {
      try {
        await axios.delete(`${API_URL}/clients/${id}`);
        fetchClients();
      } catch (error) {
        console.error('Error deleting client:', error);
        alert('Помилка при видаленні клієнта');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      type: 'buyer',
      agent_id: ''
    });
  };

  const openAddModal = () => {
    setEditingClient(null);
    resetForm();
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingClient(null);
    resetForm();
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'buyer':
        return 'badge-blue';
      case 'seller':
        return 'badge-green';
      default:
        return 'badge-yellow';
    }
  };

  const getTypeText = (type: string) => {
    switch (type) {
      case 'buyer':
        return 'Покупець';
      case 'seller':
        return 'Продавець';
      default:
        return type;
    }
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
    setTypeFilter('');
    setAgentFilter('');
    setSortBy('name');
    setSortOrder('asc');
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
      <div className="page-header" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <div>
          <h2 className="page-title">Клієнти</h2>
          <p className="page-subtitle">
            Управління клієнтами
          </p>
        </div>
        {isAdmin && (
          <button 
            onClick={openAddModal}
            className="btn btn-primary"
          >
            <PlusIcon className="btn-icon" />
            Додати клієнта
          </button>
        )}
      </div>

      {/* Search and Filter Bar */}
      <div className="search-filter-bar">
        <input
          type="text"
          placeholder="Пошук за ім'ям, email, телефону або агенту..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="filter-label">Тип:</span>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="filter-select"
          >
            <option value="">Всі типи</option>
            <option value="buyer">Покупець</option>
            <option value="seller">Продавець</option>
          </select>
        </div>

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
            <option value="name-asc">Ім'я (А-Я)</option>
            <option value="name-desc">Ім'я (Я-А)</option>
            <option value="type-asc">Тип (А-Я)</option>
            <option value="type-desc">Тип (Я-А)</option>
            <option value="agent_name-asc">Агент (А-Я)</option>
            <option value="agent_name-desc">Агент (Я-А)</option>
          </select>
        </div>

        <button
          onClick={clearFilters}
          className="clear-filters-btn"
        >
          Очистити
        </button>
      </div>

      <div className="results-info">
        Показано {filteredClients.length} з {clients.length} клієнтів
      </div>

      <div className="card">
        <div className="card-content">
          {filteredClients.length === 0 ? (
            <div className="empty-state">
              <UserGroupIcon className="empty-icon" />
              <h3 className="empty-title">
                {clients.length === 0 ? 'Немає клієнтів' : 'Нічого не знайдено'}
              </h3>
              <p className="empty-description">
                {clients.length === 0 
                  ? 'Почніть з додавання нового клієнта.'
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
                      className={`sortable-header ${sortBy === 'name' ? sortOrder : ''}`}
                      onClick={() => handleSort('name')}
                    >
                      Ім'я
                    </th>
                    <th 
                      className={`sortable-header ${sortBy === 'phone' ? sortOrder : ''}`}
                      onClick={() => handleSort('phone')}
                    >
                      Телефон
                    </th>
                    <th 
                      className={`sortable-header ${sortBy === 'email' ? sortOrder : ''}`}
                      onClick={() => handleSort('email')}
                    >
                      Email
                    </th>
                    <th 
                      className={`sortable-header ${sortBy === 'type' ? sortOrder : ''}`}
                      onClick={() => handleSort('type')}
                    >
                      Тип
                    </th>
                    <th 
                      className={`sortable-header ${sortBy === 'agent_name' ? sortOrder : ''}`}
                      onClick={() => handleSort('agent_name')}
                    >
                      Агент
                    </th>
                    <th>Дії</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClients.map((client) => (
                    <tr key={client.id}>
                      <td style={{fontWeight: '500'}}>
                        {client.name}
                      </td>
                      <td>
                        {client.phone}
                      </td>
                      <td>
                        {client.email}
                      </td>
                      <td>
                        <span className={`badge ${getTypeColor(client.type)}`}>
                          {getTypeText(client.type)}
                        </span>
                      </td>
                      <td>
                        {client.agent_name || 'Не призначено'}
                      </td>
                      <td>
                        {isAdmin ? (
                          <div className="actions">
                            <button 
                              onClick={() => handleEdit(client)}
                              className="action-btn"
                              title="Редагувати"
                            >
                              <PencilIcon className="action-icon" />
                            </button>
                            <button 
                              onClick={() => handleDelete(client.id)}
                              className="action-btn action-btn-danger"
                              title="Видалити"
                            >
                              <TrashIcon className="action-icon" />
                            </button>
                          </div>
                        ) : (
                          <span style={{color: '#6b7280', fontSize: '0.875rem'}}>Тільки перегляд</span>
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
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
              <h3 style={{margin: 0, fontSize: '1.25rem', fontWeight: '600'}}>
                {editingClient ? 'Редагувати клієнта' : 'Додати клієнта'}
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
                <XMarkIcon style={{width: '1.5rem', height: '1.5rem'}} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{marginBottom: '1rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Ім'я *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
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

              <div style={{marginBottom: '1rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Телефон *
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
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

              <div style={{marginBottom: '1rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Email *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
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

              <div style={{marginBottom: '1rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Тип *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                  required
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="buyer">Покупець</option>
                  <option value="seller">Продавець</option>
                </select>
              </div>

              <div style={{marginBottom: '1.5rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Агент
                </label>
                <select
                  value={formData.agent_id}
                  onChange={(e) => setFormData({...formData, agent_id: e.target.value})}
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="">Не призначено</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
              </div>

              <div style={{display: 'flex', gap: '0.75rem', justifyContent: 'flex-end'}}>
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
                  {editingClient ? 'Оновити' : 'Додати'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Clients;