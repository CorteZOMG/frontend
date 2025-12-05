import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { PlusIcon, PencilIcon, TrashIcon, EyeIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';

interface Viewing {
  id: number;
  client_id: number;
  client_name: string;
  property_id: number;
  property_address: string;
  agent_id: number;
  agent_name: string;
  date: string;
  time: string;
  status: string;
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

const Viewings: React.FC = () => {
  const { isAdmin } = useAuth();
  const [viewings, setViewings] = useState<Viewing[]>([]);
  const [filteredViewings, setFilteredViewings] = useState<Viewing[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingViewing, setEditingViewing] = useState<Viewing | null>(null);
  const [formData, setFormData] = useState({
    client_id: '',
    property_id: '',
    agent_id: '',
    date: '',
    time: '',
    status: 'scheduled',
    notes: ''
  });

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [agentFilter, setAgentFilter] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    fetchViewings();
    fetchClients();
    fetchProperties();
    fetchAgents();
  }, []);

  // Filter and sort viewings whenever dependencies change
  useEffect(() => {
    let filtered = [...viewings];

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(viewing =>
        viewing.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        viewing.property_address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        viewing.agent_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        viewing.notes?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply status filter
    if (statusFilter) {
      filtered = filtered.filter(viewing => viewing.status === statusFilter);
    }

    // Apply agent filter
    if (agentFilter) {
      filtered = filtered.filter(viewing => viewing.agent_id?.toString() === agentFilter);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy as keyof Viewing];
      let bValue: any = b[sortBy as keyof Viewing];

      // Handle special cases
      if (sortBy === 'date') {
        aValue = new Date(a.date + ' ' + a.time);
        bValue = new Date(b.date + ' ' + b.time);
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredViewings(filtered);
  }, [viewings, searchTerm, statusFilter, agentFilter, sortBy, sortOrder]);

  const fetchViewings = async () => {
    try {
      const response = await axios.get(`${API_URL}/viewings`);
      setViewings(response.data);
    } catch (error) {
      console.error('Error fetching viewings:', error);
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
      const viewingData = {
        ...formData,
        client_id: parseInt(formData.client_id),
        property_id: parseInt(formData.property_id),
        agent_id: parseInt(formData.agent_id)
      };

      if (editingViewing) {
        await axios.put(`${API_URL}/viewings/${editingViewing.id}`, viewingData);
      } else {
        await axios.post(`${API_URL}/viewings`, viewingData);
      }

      setShowModal(false);
      setEditingViewing(null);
      resetForm();
      fetchViewings();
    } catch (error) {
      console.error('Error saving viewing:', error);
      alert('Помилка при збереженні перегляду');
    }
  };

  const handleEdit = (viewing: Viewing) => {
    setEditingViewing(viewing);
    setFormData({
      client_id: viewing.client_id.toString(),
      property_id: viewing.property_id.toString(),
      agent_id: viewing.agent_id.toString(),
      date: viewing.date,
      time: viewing.time,
      status: viewing.status,
      notes: viewing.notes || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Ви впевнені, що хочете видалити цей перегляд?')) {
      try {
        await axios.delete(`${API_URL}/viewings/${id}`);
        fetchViewings();
      } catch (error) {
        console.error('Error deleting viewing:', error);
        alert('Помилка при видаленні перегляду');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      client_id: '',
      property_id: '',
      agent_id: '',
      date: '',
      time: '',
      status: 'scheduled',
      notes: ''
    });
  };

  const openAddModal = () => {
    setEditingViewing(null);
    resetForm();
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingViewing(null);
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
    setSortOrder('asc');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'badge-blue';
      case 'completed':
        return 'badge-green';
      case 'cancelled':
        return 'badge-red';
      case 'rescheduled':
        return 'badge-yellow';
      default:
        return 'badge-purple';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'Заплановано';
      case 'completed':
        return 'Завершено';
      case 'cancelled':
        return 'Скасовано';
      case 'rescheduled':
        return 'Перенесено';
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
      <div className="page-header" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <div>
          <h2 className="page-title">Перегляди</h2>
          <p className="page-subtitle">
            Управління переглядами об'єктів
          </p>
        </div>
        {isAdmin && (
          <button 
            onClick={openAddModal}
            className="btn btn-primary"
          >
            <PlusIcon className="btn-icon" />
            Запланувати перегляд
          </button>
        )}
      </div>

      {/* Search and Filter Bar */}
      <div className="search-filter-bar">
        <input
          type="text"
          placeholder="Пошук за клієнтом, об'єктом, агентом або нотатками..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="filter-label">Статус:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="">Всі статуси</option>
            <option value="scheduled">Заплановано</option>
            <option value="completed">Завершено</option>
            <option value="cancelled">Скасовано</option>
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
            <option value="date-asc">Дата (зростання)</option>
            <option value="date-desc">Дата (спадання)</option>
            <option value="client_name-asc">Клієнт (А-Я)</option>
            <option value="client_name-desc">Клієнт (Я-А)</option>
            <option value="property_address-asc">Об'єкт (А-Я)</option>
            <option value="property_address-desc">Об'єкт (Я-А)</option>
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
        Показано {filteredViewings.length} з {viewings.length} переглядів
      </div>

      <div className="card">
        <div className="card-content">
          {filteredViewings.length === 0 ? (
            <div className="empty-state">
              <EyeIcon className="empty-icon" />
              <h3 className="empty-title">
                {viewings.length === 0 ? 'Немає переглядів' : 'Нічого не знайдено'}
              </h3>
              <p className="empty-description">
                {viewings.length === 0 
                  ? 'Почніть з планування нового перегляду.'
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
                      className={`sortable-header ${sortBy === 'date' ? sortOrder : ''}`}
                      onClick={() => handleSort('date')}
                    >
                      Дата
                    </th>
                    <th>Час</th>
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
                  {filteredViewings.map((viewing) => (
                    <tr key={viewing.id}>
                      <td style={{fontWeight: '500'}}>
                        {viewing.client_name}
                      </td>
                      <td>
                        {viewing.property_address}
                      </td>
                      <td>
                        {new Date(viewing.date).toLocaleDateString('uk-UA')}
                      </td>
                      <td>
                        {viewing.time}
                      </td>
                      <td>
                        {viewing.agent_name}
                      </td>
                      <td>
                        <span className={`badge ${getStatusColor(viewing.status)}`}>
                          {getStatusText(viewing.status)}
                        </span>
                      </td>
                      <td>
                        {isAdmin ? (
                          <div className="actions">
                            <button 
                              onClick={() => handleEdit(viewing)}
                              className="action-btn"
                              title="Редагувати"
                            >
                              <PencilIcon className="action-icon" />
                            </button>
                            <button 
                              onClick={() => handleDelete(viewing.id)}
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
                {editingViewing ? 'Редагувати перегляд' : 'Запланувати перегляд'}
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
                  Клієнт *
                </label>
                <select
                  value={formData.client_id}
                  onChange={(e) => setFormData({...formData, client_id: e.target.value})}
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

              <div style={{marginBottom: '1rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Об'єкт *
                </label>
                <select
                  value={formData.property_id}
                  onChange={(e) => setFormData({...formData, property_id: e.target.value})}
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

              <div style={{marginBottom: '1rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Агент *
                </label>
                <select
                  value={formData.agent_id}
                  onChange={(e) => setFormData({...formData, agent_id: e.target.value})}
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

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem'}}>
                <div>
                  <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                    Дата *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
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
                  <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                    Час *
                  </label>
                  <input
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData({...formData, time: e.target.value})}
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
              </div>

              <div style={{marginBottom: '1rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Статус *
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({...formData, status: e.target.value})}
                  required
                  style={{
                    width: '100%',
                    padding: '0.5rem',
                    border: '1px solid #d1d5db',
                    borderRadius: '0.375rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <option value="scheduled">Заплановано</option>
                  <option value="completed">Завершено</option>
                  <option value="cancelled">Скасовано</option>
                  <option value="rescheduled">Перенесено</option>
                </select>
              </div>

              <div style={{marginBottom: '1.5rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Примітки
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  rows={3}
                  placeholder="Додаткові примітки про перегляд..."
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
                  {editingViewing ? 'Оновити' : 'Запланувати'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Viewings;