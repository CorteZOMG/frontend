import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { PlusIcon, PencilIcon, TrashIcon, BuildingOfficeIcon, XMarkIcon, ChevronUpIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { SearchHighlighter, parseRangeFilter, isInRange, createMultiSelectFilter, isSelected, toggleSelection, matchesMultiSelect, RangeFilter, MultiSelectFilter } from '../utils/searchUtils';

interface Property {
  id: number;
  address: string;
  type: string;
  price: number;
  area: number;
  status: string;
  agent_id: number;
  agent_name?: string;
  description: string;
  created_at: string;
}

interface Agent {
  id: number;
  name: string;
}

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const Properties: React.FC = () => {
  const { isAdmin } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [filteredProperties, setFilteredProperties] = useState<Property[]>([]);
  const [baseFilteredProperties, setBaseFilteredProperties] = useState<Property[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [formData, setFormData] = useState({
    address: '',
    type: 'apartment',
    price: '',
    area: '',
    status: 'available',
    agent_id: '',
    description: ''
  });

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [agentFilter, setAgentFilter] = useState('');
  const [sortBy, setSortBy] = useState('address');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // Advanced filters
  const [priceRange, setPriceRange] = useState<RangeFilter>({});
  const [areaRange, setAreaRange] = useState<RangeFilter>({});
  const [typeMultiSelect, setTypeMultiSelect] = useState<MultiSelectFilter>(createMultiSelectFilter(['apartment', 'house', 'commercial', 'land']));
  const [statusMultiSelect, setStatusMultiSelect] = useState<MultiSelectFilter>(createMultiSelectFilter(['available', 'sold', 'rented']));
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  // Search navigation
  const searchHighlighter = useRef(new SearchHighlighter());
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchProperties();
    fetchAgents();
  }, []);

  // Filter and sort properties whenever dependencies change
  useEffect(() => {
    let filtered = [...properties];

    // Note: Search is now handled by ranking/sorting, not filtering

    // Apply basic type filter (for backward compatibility)
    if (typeFilter) {
      filtered = filtered.filter(property => property.type === typeFilter);
    }

    // Apply basic status filter (for backward compatibility)
    if (statusFilter) {
      filtered = filtered.filter(property => property.status === statusFilter);
    }

    // Apply agent filter
    if (agentFilter) {
      filtered = filtered.filter(property => property.agent_id?.toString() === agentFilter);
    }

    // Apply advanced filters
    // Price range filter
    if (priceRange.min !== undefined || priceRange.max !== undefined) {
      filtered = filtered.filter(property => isInRange(property.price, priceRange));
    }

    // Area range filter
    if (areaRange.min !== undefined || areaRange.max !== undefined) {
      filtered = filtered.filter(property => isInRange(property.area, areaRange));
    }

    // Multi-select type filter
    if (typeMultiSelect.selected.length > 0) {
      filtered = filtered.filter(property => matchesMultiSelect(property.type, typeMultiSelect));
    }

    // Multi-select status filter
    if (statusMultiSelect.selected.length > 0) {
      filtered = filtered.filter(property => matchesMultiSelect(property.status, statusMultiSelect));
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy as keyof Property];
      let bValue: any = b[sortBy as keyof Property];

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

    setBaseFilteredProperties(filtered);
    setFilteredProperties(filtered);
  }, [properties, typeFilter, statusFilter, agentFilter, sortBy, sortOrder, priceRange, areaRange, typeMultiSelect, statusMultiSelect]);

  // Handle search-based ranking
  useEffect(() => {
    if (searchTerm) {
      // Create a similarity score for each property
      const propertiesWithScores = baseFilteredProperties.map(property => {
        let maxScore = 0;
        
        // Calculate similarity for each searchable field
        const fields = [
          property.address,
          property.type,
          property.description || '',
          property.agent_name || ''
        ];
        
        fields.forEach(field => {
          const score = searchHighlighter.current.calculateSimilarity(searchTerm, field);
          maxScore = Math.max(maxScore, score);
        });
        
        return { property, score: maxScore };
      });
      
      // Sort by similarity score (highest first)
      propertiesWithScores.sort((a, b) => b.score - a.score);
      
      // Update the filtered properties with ranking
      setFilteredProperties(propertiesWithScores.map(item => item.property));
    } else {
      // No search term, use base filtered results
      setFilteredProperties(baseFilteredProperties);
    }
  }, [searchTerm, baseFilteredProperties]);

  // Clear highlights when search term is empty
  useEffect(() => {
    if (!searchTerm) {
      searchHighlighter.current.clearHighlights();
    }
  }, [searchTerm]);

  const fetchProperties = async () => {
    try {
      const response = await axios.get(`${API_URL}/properties`);
      setProperties(response.data);
    } catch (error) {
      console.error('Error fetching properties:', error);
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
      const propertyData = {
        ...formData,
        price: parseFloat(formData.price),
        area: parseFloat(formData.area),
        agent_id: formData.agent_id ? parseInt(formData.agent_id) : null
      };

      if (editingProperty) {
        await axios.put(`${API_URL}/properties/${editingProperty.id}`, propertyData);
      } else {
        await axios.post(`${API_URL}/properties`, propertyData);
      }

      setShowModal(false);
      setEditingProperty(null);
      resetForm();
      fetchProperties();
    } catch (error) {
      console.error('Error saving property:', error);
      alert('Помилка при збереженні об\'єкта');
    }
  };

  const handleEdit = (property: Property) => {
    setEditingProperty(property);
    setFormData({
      address: property.address,
      type: property.type,
      price: property.price.toString(),
      area: property.area.toString(),
      status: property.status,
      agent_id: property.agent_id?.toString() || '',
      description: property.description || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Ви впевнені, що хочете видалити цей об\'єкт?')) {
      try {
        await axios.delete(`${API_URL}/properties/${id}`);
        fetchProperties();
      } catch (error) {
        console.error('Error deleting property:', error);
        alert('Помилка при видаленні об\'єкта');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      address: '',
      type: 'apartment',
      price: '',
      area: '',
      status: 'available',
      agent_id: '',
      description: ''
    });
  };

  const openAddModal = () => {
    setEditingProperty(null);
    resetForm();
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingProperty(null);
    resetForm();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'badge-green';
      case 'sold':
        return 'badge-red';
      case 'rented':
        return 'badge-blue';
      default:
        return 'badge-yellow';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'available':
        return 'Доступний';
      case 'sold':
        return 'Продано';
      case 'rented':
        return 'Орендовано';
      default:
        return status;
    }
  };

  const getTypeText = (type: string) => {
    switch (type) {
      case 'apartment':
        return 'Квартира';
      case 'house':
        return 'Будинок';
      case 'commercial':
        return 'Комерційна';
      case 'land':
        return 'Земля';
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
    setStatusFilter('');
    setAgentFilter('');
    setSortBy('address');
    setSortOrder('asc');
    setPriceRange({});
    setAreaRange({});
    setTypeMultiSelect(createMultiSelectFilter(['apartment', 'house', 'commercial', 'land']));
    setStatusMultiSelect(createMultiSelectFilter(['available', 'sold', 'rented']));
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
        ['address', 'type', 'price', 'area', 'status', 'agent_name']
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
          <h2 className="page-title">Об'єкти нерухомості</h2>
          <p className="page-subtitle">
            Управління об'єктами нерухомості
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={openAddModal}
            className="btn btn-primary"
          >
            <PlusIcon className="btn-icon" />
            Додати об'єкт
          </button>
        )}
      </div>

      {/* Advanced Search and Filter Bar */}
      <div className="search-filter-bar">
        {/* Search Section */}
        <div className="search-section">
          <div className="search-input-container">
            <input
              type="text"
              placeholder="Пошук за адресою, описом або агентом..."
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
                <ChevronUpIcon style={{width: '0.75rem', height: '0.75rem'}} />
              </button>
              <button
                onClick={() => navigateSearch('next')}
                disabled={searchHighlighter.current.getResultsCount() === 0}
                className="search-nav-btn"
                title="Наступний результат (Ctrl+↓)"
              >
                <ChevronDownIcon style={{width: '0.75rem', height: '0.75rem'}} />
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
              <option value="address-asc">Адреса (А-Я)</option>
              <option value="address-desc">Адреса (Я-А)</option>
              <option value="price-asc">Ціна (зростання)</option>
              <option value="price-desc">Ціна (спадання)</option>
              <option value="area-asc">Площа (зростання)</option>
              <option value="area-desc">Площа (спадання)</option>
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
            {/* Price Range Filter */}
            <div className="range-filter">
              <label className="filter-label">Ціна (₴):</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Мін"
                  value={priceRange.min || ''}
                  onChange={(e) => setPriceRange(prev => ({...prev, min: e.target.value ? parseFloat(e.target.value) : undefined}))}
                  className="range-input"
                />
                <span className="range-separator">-</span>
                <input
                  type="number"
                  placeholder="Макс"
                  value={priceRange.max || ''}
                  onChange={(e) => setPriceRange(prev => ({...prev, max: e.target.value ? parseFloat(e.target.value) : undefined}))}
                  className="range-input"
                />
              </div>
            </div>

            {/* Area Range Filter */}
            <div className="range-filter">
              <label className="filter-label">Площа (м²):</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Мін"
                  value={areaRange.min || ''}
                  onChange={(e) => setAreaRange(prev => ({...prev, min: e.target.value ? parseFloat(e.target.value) : undefined}))}
                  className="range-input"
                />
                <span className="range-separator">-</span>
                <input
                  type="number"
                  placeholder="Макс"
                  value={areaRange.max || ''}
                  onChange={(e) => setAreaRange(prev => ({...prev, max: e.target.value ? parseFloat(e.target.value) : undefined}))}
                  className="range-input"
                />
              </div>
            </div>

            {/* Multi-select Type Filter */}
            <div className="multi-select-filter">
              <label className="filter-label">Тип об'єкта:</label>
              <div className="multi-select-options">
                {typeMultiSelect.options.map(option => (
                  <label key={option} className={`multi-select-option ${isSelected(typeMultiSelect, option) ? 'selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={isSelected(typeMultiSelect, option)}
                      onChange={() => setTypeMultiSelect(prev => toggleSelection(prev, option))}
                    />
                    {getTypeText(option)}
                  </label>
                ))}
              </div>
            </div>

            {/* Multi-select Status Filter */}
            <div className="multi-select-filter">
              <label className="filter-label">Статус:</label>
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
        Показано {filteredProperties.length} з {properties.length} об'єктів
      </div>

      {/* Properties Table */}
      <div className="card">
        <div className="card-content" ref={tableRef}>
          {filteredProperties.length === 0 ? (
            <div className="empty-state">
              <BuildingOfficeIcon className="empty-icon" />
              <h3 className="empty-title">
                {properties.length === 0 ? 'Немає об\'єктів' : 'Нічого не знайдено'}
              </h3>
              <p className="empty-description">
                {properties.length === 0 
                  ? 'Почніть з додавання нового об\'єкта нерухомості.'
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
                      className={`sortable-header ${sortBy === 'address' ? sortOrder : ''}`}
                      onClick={() => handleSort('address')}
                    >
                      Адреса
                    </th>
                    <th 
                      className={`sortable-header ${sortBy === 'type' ? sortOrder : ''}`}
                      onClick={() => handleSort('type')}
                    >
                      Тип
                    </th>
                    <th 
                      className={`sortable-header ${sortBy === 'price' ? sortOrder : ''}`}
                      onClick={() => handleSort('price')}
                    >
                      Ціна
                    </th>
                    <th 
                      className={`sortable-header ${sortBy === 'area' ? sortOrder : ''}`}
                      onClick={() => handleSort('area')}
                    >
                      Площа
                    </th>
                    <th 
                      className={`sortable-header ${sortBy === 'status' ? sortOrder : ''}`}
                      onClick={() => handleSort('status')}
                    >
                      Статус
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
                  {filteredProperties.map((property) => (
                    <tr key={property.id}>
                      <td style={{fontWeight: '500'}}>
                        {property.address}
                      </td>
                      <td>
                        {getTypeText(property.type)}
                      </td>
                      <td style={{fontWeight: '500'}}>
                        ₴{property.price.toLocaleString()}
                      </td>
                      <td>
                        {property.area} м²
                      </td>
                      <td>
                        <span className={`badge ${getStatusColor(property.status)}`}>
                          {getStatusText(property.status)}
                        </span>
                      </td>
                      <td>
                        {property.agent_name || 'Не призначено'}
                      </td>
                      <td>
                        {isAdmin ? (
                          <div className="actions">
                            <button 
                              onClick={() => handleEdit(property)}
                              className="action-btn"
                              title="Редагувати"
                            >
                              <PencilIcon className="action-icon" />
                            </button>
                            <button 
                              onClick={() => handleDelete(property.id)}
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
                {editingProperty ? 'Редагувати об\'єкт' : 'Додати об\'єкт'}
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
                  Адреса *
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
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
                  <option value="apartment">Квартира</option>
                  <option value="house">Будинок</option>
                  <option value="commercial">Комерційна</option>
                  <option value="land">Земля</option>
                </select>
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem'}}>
                <div>
                  <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                    Ціна (₴) *
                  </label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({...formData, price: e.target.value})}
                    required
                    min="0"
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
                    Площа (м²) *
                  </label>
                  <input
                    type="number"
                    value={formData.area}
                    onChange={(e) => setFormData({...formData, area: e.target.value})}
                    required
                    min="0"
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
                  <option value="available">Доступний</option>
                  <option value="sold">Продано</option>
                  <option value="rented">Орендовано</option>
                </select>
              </div>

              <div style={{marginBottom: '1rem'}}>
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

              <div style={{marginBottom: '1.5rem'}}>
                <label style={{display: 'block', marginBottom: '0.5rem', fontWeight: '500'}}>
                  Опис
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  rows={3}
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
                  {editingProperty ? 'Оновити' : 'Додати'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Properties;