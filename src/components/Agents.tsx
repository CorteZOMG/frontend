import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { PlusIcon, PencilIcon, TrashIcon, UserIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';

interface Agent {
  id: number;
  name: string;
  phone: string;
  email: string;
  specialization: string;
  created_at: string;
}

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const Agents: React.FC = () => {
  const { isAdmin } = useAuth();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [filteredAgents, setFilteredAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    specialization: ''
  });

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    fetchAgents();
  }, []);

  // Filter and sort agents whenever dependencies change
  useEffect(() => {
    let filtered = [...agents];

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(agent =>
        agent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.specialization?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy as keyof Agent];
      let bValue: any = b[sortBy as keyof Agent];

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredAgents(filtered);
  }, [agents, searchTerm, sortBy, sortOrder]);

  const fetchAgents = async () => {
    try {
      const response = await axios.get(`${API_URL}/agents`);
      setAgents(response.data);
    } catch (error) {
      console.error('Error fetching agents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAgent) {
        await axios.put(`${API_URL}/agents/${editingAgent.id}`, formData);
      } else {
        await axios.post(`${API_URL}/agents`, formData);
      }

      setShowModal(false);
      setEditingAgent(null);
      resetForm();
      fetchAgents();
    } catch (error) {
      console.error('Error saving agent:', error);
      alert('Помилка при збереженні агента');
    }
  };

  const handleEdit = (agent: Agent) => {
    setEditingAgent(agent);
    setFormData({
      name: agent.name,
      phone: agent.phone,
      email: agent.email,
      specialization: agent.specialization || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Ви впевнені, що хочете видалити цього агента?')) {
      try {
        await axios.delete(`${API_URL}/agents/${id}`);
        fetchAgents();
      } catch (error) {
        console.error('Error deleting agent:', error);
        alert('Помилка при видаленні агента');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      specialization: ''
    });
  };

  const openAddModal = () => {
    setEditingAgent(null);
    resetForm();
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingAgent(null);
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
          <h2 className="page-title">Агенти</h2>
          <p className="page-subtitle">
            Управління агентами
          </p>
        </div>
        {isAdmin && (
          <button 
            onClick={openAddModal}
            className="btn btn-primary"
          >
            <PlusIcon className="btn-icon" />
            Додати агента
          </button>
        )}
      </div>

      {/* Search and Filter Bar */}
      <div className="search-filter-bar">
        <input
          type="text"
          placeholder="Пошук за ім'ям, email, телефону або спеціалізації..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        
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
            <option value="email-asc">Email (А-Я)</option>
            <option value="email-desc">Email (Я-А)</option>
            <option value="specialization-asc">Спеціалізація (А-Я)</option>
            <option value="specialization-desc">Спеціалізація (Я-А)</option>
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
        Показано {filteredAgents.length} з {agents.length} агентів
      </div>

      <div className="card">
        <div className="card-content">
          {filteredAgents.length === 0 ? (
            <div className="empty-state">
              <UserIcon className="empty-icon" />
              <h3 className="empty-title">
                {agents.length === 0 ? 'Немає агентів' : 'Нічого не знайдено'}
              </h3>
              <p className="empty-description">
                {agents.length === 0 
                  ? 'Почніть з додавання нового агента.'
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
                      className={`sortable-header ${sortBy === 'specialization' ? sortOrder : ''}`}
                      onClick={() => handleSort('specialization')}
                    >
                      Спеціалізація
                    </th>
                    <th>Дії</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAgents.map((agent) => (
                    <tr key={agent.id}>
                      <td style={{fontWeight: '500'}}>
                        {agent.name}
                      </td>
                      <td>
                        {agent.phone}
                      </td>
                      <td>
                        {agent.email}
                      </td>
                      <td>
                        {agent.specialization || 'Не вказано'}
                      </td>
                      <td>
                        {isAdmin ? (
                          <div className="actions">
                            <button 
                              onClick={() => handleEdit(agent)}
                              className="action-btn"
                              title="Редагувати"
                            >
                              <PencilIcon className="action-icon" />
                            </button>
                            <button 
                              onClick={() => handleDelete(agent.id)}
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
                {editingAgent ? 'Редагувати агента' : 'Додати агента'}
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

              <div style={{marginBottom: '1.5rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Спеціалізація
                </label>
                <input
                  type="text"
                  value={formData.specialization}
                  onChange={(e) => setFormData({...formData, specialization: e.target.value})}
                  placeholder="Наприклад: Квартири, Будинки, Комерційна нерухомість"
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                />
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
                  {editingAgent ? 'Оновити' : 'Додати'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Agents;