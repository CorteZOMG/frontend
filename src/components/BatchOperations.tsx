import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CurrencyDollarIcon, CalculatorIcon, CheckCircleIcon, ArrowPathIcon, ArchiveBoxIcon, ArrowsRightLeftIcon } from '@heroicons/react/24/outline';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const BatchOperations: React.FC = () => {
    // Batch Price Update State
    const [propertyType, setPropertyType] = useState('apartment');
    const [percentageChange, setPercentageChange] = useState('');
    const [priceUpdateLoading, setpriceUpdateLoading] = useState(false);
    const [priceUpdateResult, setPriceUpdateResult] = useState<{ updated_count: number; message: string } | null>(null);

    // Commission Calculator State
    const [calculatorAmount, setCalculatorAmount] = useState('');
    const [commissionRate, setCommissionRate] = useState('5.0');
    const [discountPercent, setDiscountPercent] = useState('0');
    const [calculatorLoading, setCalculatorLoading] = useState(false);
    const [calculatorResult, setCalculatorResult] = useState<any>(null);

    // Batch Price Update Handler
    const handleBatchPriceUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setpriceUpdateLoading(true);
        setPriceUpdateResult(null);

        try {
            const response = await axios.post(`${API_URL}/procedures/bulk-price-update`, {
                property_type: propertyType,
                percentage_change: parseFloat(percentageChange)
            });

            setPriceUpdateResult(response.data);
        } catch (error: any) {
            alert(`Помилка: ${error.response?.data?.error || error.message}`);
        } finally {
            setpriceUpdateLoading(false);
        }
    };

    // Commission Calculator Handler
    const handleCalculateCommission = async (e: React.FormEvent) => {
        e.preventDefault();
        setCalculatorLoading(true);
        setCalculatorResult(null);

        try {
            const response = await axios.post(`${API_URL}/functions/calculate`, {
                amount: parseFloat(calculatorAmount),
                commission_rate: parseFloat(commissionRate),
                discount_percent: parseFloat(discountPercent)
            });

            setCalculatorResult(response.data);
        } catch (error: any) {
            alert(`Помилка: ${error.response?.data?.error || error.message}`);
        } finally {
            setCalculatorLoading(false);
        }
    };

    // Recalculate Stats Handler
    const handleRecalculateStats = async () => {
        if (!window.confirm('Перерахувати статистику для всіх агентів?')) {
            return;
        }

        try {
            const response = await axios.post(`${API_URL}/procedures/recalculate-stats`);
            alert(response.data.message || `Статистику оновлено для ${response.data.agents_updated} агентів`);
        } catch (error: any) {
            alert(`Помилка: ${error.response?.data?.error || error.message}`);
        }
    };

    // Archive Old Deals Handler
    const [archiveDays, setArchiveDays] = useState('365');
    const handleArchiveDeals = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!window.confirm(`Архівувати угоди старіше ${archiveDays} днів?`)) {
            return;
        }

        try {
            const response = await axios.post(`${API_URL}/procedures/archive-deals`, {
                days_old: parseInt(archiveDays)
            });
            alert(`Архівовано: ${response.data.archived_count} угод`);
        } catch (error: any) {
            alert(`Помилка: ${error.response?.data?.error || error.message}`);
        }
    };

    // Bulk Transfer State  
    const [properties, setProperties] = useState<any[]>([]);
    const [agents, setAgents] = useState<any[]>([]);
    const [selectedPropertyIds, setSelectedPropertyIds] = useState<number[]>([]);
    const [targetAgentId, setTargetAgentId] = useState('');
    const [transferLoading, setTransferLoading] = useState(false);
    const [transferResult, setTransferResult] = useState<any>(null);

    // Fetch properties and agents on mount
    useEffect(() => {
        fetchProperties();
        fetchAgents();
    }, []);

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

    const handleBulkTransfer = async (e: React.FormEvent) => {
        e.preventDefault();
        setTransferLoading(true);
        setTransferResult(null);

        try {
            const response = await axios.post(`${API_URL}/transactions/properties/bulk-transfer`, {
                property_ids: selectedPropertyIds,
                new_agent_id: parseInt(targetAgentId)
            });

            setTransferResult({ success: true, ...response.data });
            setSelectedPropertyIds([]);
            fetchProperties(); // Refresh list
        } catch (error: any) {
            setTransferResult({
                success: false,
                error: error.response?.data?.error || error.message,
                rollback: error.response?.data?.rollback || false
            });
        } finally {
            setTransferLoading(false);
        }
    };

    const togglePropertySelection = (id: number) => {
        setSelectedPropertyIds(prev =>
            prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id]
        );
    };

    const getPropertyTypeText = (type: string) => {
        switch (type) {
            case 'apartment': return 'Квартири';
            case 'house': return 'Будинки';
            case 'commercial': return 'Комерційна нерухомість';
            case 'land': return 'Земельні ділянки';
            default: return type;
        }
    };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h2 className="page-title">Пакетні операції</h2>
                    <p className="page-subtitle">
                        Масове оновлення цін та калькулятор комісій
                    </p>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem' }}>
                {/* Batch Price Update Card */}
                <div className="card">
                    <div className="card-content">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <CurrencyDollarIcon style={{ width: '1.5rem', height: '1.5rem', color: '#2563eb' }} />
                            <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>
                                Масове оновлення цін
                            </h3>
                        </div>

                        <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                            Оновіть ціни для всіх доступних об'єктів певного типу одночасно. Використовує процедуру <code style={{ background: '#f3f4f6', padding: '0.125rem 0.375rem', borderRadius: '0.25rem' }}>sp_bulk_update_prices</code>.
                        </p>

                        <form onSubmit={handleBatchPriceUpdate}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                                    Тип нерухомості
                                </label>
                                <select
                                    value={propertyType}
                                    onChange={(e) => setPropertyType(e.target.value)}
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '0.5rem',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '0.375rem',
                                        fontSize: '0.875rem'
                                    }}
                                >
                                    <option value="apartment">Квартири</option>
                                    <option value="house">Будинки</option>
                                    <option value="commercial">Комерційна нерухомість</option>
                                    <option value="land">Земельні ділянки</option>
                                </select>
                            </div>

                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                                    Зміна ціни (%)
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={percentageChange}
                                    onChange={(e) => setPercentageChange(e.target.value)}
                                    placeholder="Наприклад: 10 для +10%, -5 для -5%"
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
                                    Введіть додатне число для підвищення або від'ємне для зниження цін
                                </p>
                            </div>

                            <button
                                type="submit"
                                disabled={priceUpdateLoading}
                                className="btn btn-primary"
                                style={{ width: '100%' }}
                            >
                                {priceUpdateLoading ? 'Оновлення...' : 'Оновити ціни'}
                            </button>
                        </form>

                        {priceUpdateResult && (
                            <div style={{
                                marginTop: '1rem',
                                padding: '1rem',
                                backgroundColor: '#dbeafe',
                                borderLeft: '4px solid #2563eb',
                                borderRadius: '0.375rem'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'start', gap: '0.5rem' }}>
                                    <CheckCircleIcon style={{ width: '1.25rem', height: '1.25rem', color: '#2563eb', flexShrink: 0 }} />
                                    <div style={{ fontSize: '0.875rem' }}>
                                        <p style={{ fontWeight: '600', margin: 0, marginBottom: '0.25rem' }}>
                                            Успішно оновлено
                                        </p>
                                        <p style={{ margin: 0, color: '#1e40af' }}>
                                            Оновлено {priceUpdateResult.updated_count} об'єктів
                                        </p>
                                        <p style={{ margin: 0, marginTop: '0.25rem', color: '#1e40af', fontSize: '0.75rem' }}>
                                            {priceUpdateResult.message}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Commission Calculator Card */}
                <div className="card">
                    <div className="card-content">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <CalculatorIcon style={{ width: '1.5rem', height: '1.5rem', color: '#059669' }} />
                            <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>
                                Калькулятор комісій
                            </h3>
                        </div>

                        <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                            Розрахуйте комісію, ПДВ та знижки. Використовує функції: <code style={{ background: '#f3f4f6', padding: '0.125rem 0.375rem', borderRadius: '0.25rem' }}>fn_calculate_commission</code>, <code style={{ background: '#f3f4f6', padding: '0.125rem 0.375rem', borderRadius: '0.25rem' }}>fn_calculate_vat</code>, <code style={{ background: '#f3f4f6', padding: '0.125rem 0.375rem', borderRadius: '0.25rem' }}>fn_apply_discount</code>.
                        </p>

                        <form onSubmit={handleCalculateCommission}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                                    Сума угоди (₴)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={calculatorAmount}
                                    onChange={(e) => setCalculatorAmount(e.target.value)}
                                    placeholder="Наприклад: 1000000"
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

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                                        Комісія (%)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={commissionRate}
                                        onChange={(e) => setCommissionRate(e.target.value)}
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
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                                        Знижка (%)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={discountPercent}
                                        onChange={(e) => setDiscountPercent(e.target.value)}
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

                            <button
                                type="submit"
                                disabled={calculatorLoading}
                                className="btn btn-primary"
                                style={{ width: '100%', backgroundColor: '#059669' }}
                            >
                                {calculatorLoading ? 'Розрахунок...' : 'Розрахувати'}
                            </button>
                        </form>

                        {calculatorResult && (
                            <div style={{
                                marginTop: '1rem',
                                padding: '1rem',
                                backgroundColor: '#f0fdf4',
                                border: '1px solid #86efac',
                                borderRadius: '0.375rem'
                            }}>
                                <h4 style={{ margin: 0, marginBottom: '0.75rem', fontSize: '0.875rem', fontWeight: '600', color: '#15803d' }}>
                                    Результати розрахунку
                                </h4>
                                <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.875rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#6b7280' }}>Початкова сума:</span>
                                        <strong>{calculatorResult.formatted_original}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#6b7280' }}>Комісія ({commissionRate}%):</span>
                                        <strong style={{ color: '#059669' }}>₴{calculatorResult.commission.toLocaleString()}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#6b7280' }}>ПДВ (20%):</span>
                                        <strong>₴{calculatorResult.vat.toLocaleString()}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ color: '#6b7280' }}>Всього з ПДВ:</span>
                                        <strong>₴{calculatorResult.total_with_vat.toLocaleString()}</strong>
                                    </div>
                                    {parseFloat(discountPercent) > 0 && (
                                        <>
                                            <div style={{ borderTop: '1px solid #86efac', paddingTop: '0.5rem', marginTop: '0.25rem' }} />
                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ color: '#6b7280' }}>Після знижки ({discountPercent}%):</span>
                                                <strong style={{ color: '#dc2626' }}>{calculatorResult.formatted_discounted}</strong>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Admin Tools Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem', marginTop: '1. 5rem' }}>
                {/* Recalculate Stats Card */}
                <div className="card">
                    <div className="card-content">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <ArrowPathIcon style={{ width: '1.5rem', height: '1.5rem', color: '#8b5cf6' }} />
                            <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>
                                Перерахунок статистики
                            </h3>
                        </div>

                        <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                            Перерахувати статистику для всіх агентів на основі фактичних даних угод. Використовує <code style={{ background: '#f3f4f6', padding: '0.125rem 0.375rem', borderRadius: '0.25rem' }}>sp_recalculate_agent_stats</code>.
                        </p>

                        <button
                            onClick={handleRecalculateStats}
                            className="btn btn-primary"
                            style={{ width: '100%', backgroundColor: '#8b5cf6' }}
                        >
                            <ArrowPathIcon className="btn-icon" />
                            Перерахувати статистику
                        </button>

                        <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.75rem', padding: '0.5rem', backgroundColor: '#fef3c7', borderRadius: '0.375rem' }}>
                            <strong>Увага!</strong> Це оновить total_deals, completed_deals та total_commission для всіх агентів.
                        </p>
                    </div>
                </div>

                {/* Archive Deals Card */}
                <div className="card">
                    <div className="card-content">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <ArchiveBoxIcon style={{ width: '1.5rem', height: '1.5rem', color: '#dc2626' }} />
                            <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>
                                Архівування угод
                            </h3>
                        </div>

                        <p style={{ color: '#6b7280', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                            Архівувати завершені/скасовані угоди. Використовує <code style={{ background: '#f3f4f6', padding: '0.125rem 0.375rem', borderRadius: '0.25rem' }}>sp_archive_old_deals</code>.
                        </p>

                        <form onSubmit={handleArchiveDeals}>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                                    Вік угод (днів)
                                </label>
                                <input
                                    type="number"
                                    value={archiveDays}
                                    onChange={(e) => setArchiveDays(e.target.value)}
                                    placeholder="365"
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
                                    Архівувати угоди старіше цієї кількості днів
                                </p>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                style={{ width: '100%', backgroundColor: '#dc2626' }}
                            >
                                <ArchiveBoxIcon className="btn-icon" />
                                Архівувати угоди
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Rollback Demo: Bulk Transfer */}
            <div className="card" style={{ marginTop: '1.5rem', border: '2px solid #f59e0b' }}>
                <div className="card-content">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                        <ArrowsRightLeftIcon style={{ width: '1.5rem', height: '1.5rem', color: '#f59e0b' }} />
                        <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '600' }}>
                            Масове передавання об'єктів
                        </h3>
                    </div>

                    <p style={{ fontSize: '0.75rem', color: '#92400e', marginBottom: '1.5rem', padding: '0.5rem', backgroundColor: '#fef3c7', borderRadius: '0.375rem' }}>
                        ⚠️ <strong>Увага:</strong> Операція виконується атомарно - якщо хоча б один об'єкт не може бути переданий, всі зміни скасуються.
                    </p>

                    <form onSubmit={handleBulkTransfer}>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                                Оберіть об'єкти:
                            </label>
                            <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid #d1d5db', borderRadius: '0.375rem', padding: '0.5rem' }}>
                                {properties.slice(0, 15).map(prop => (
                                    <label key={prop.id} style={{ display: 'flex', alignItems: 'center', padding: '0.25rem', cursor: 'pointer' }}>
                                        <input
                                            type="checkbox"
                                            checked={selectedPropertyIds.includes(prop.id)}
                                            onChange={() => togglePropertySelection(prop.id)}
                                            style={{ marginRight: '0.5rem' }}
                                        />
                                        <span style={{ fontSize: '0.8rem' }}>#{prop.id} - {prop.address} <span style={{
                                            color: prop.status === 'available' ? '#10b981' : prop.status === 'sold' ? '#ef4444' : '#f59e0b',
                                            fontWeight: '600',
                                            marginLeft: '0.5rem'
                                        }}>({prop.status})</span></span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                                Новий агент:
                            </label>
                            <select value={targetAgentId} onChange={(e) => setTargetAgentId(e.target.value)} required style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '0.375rem', fontSize: '0.875rem' }}>
                                <option value="">Оберіть</option>
                                {agents.map(agent => (
                                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                                ))}
                            </select>
                        </div>

                        <button type="submit" disabled={transferLoading || selectedPropertyIds.length === 0} className="btn btn-primary" style={{ width: '100%', backgroundColor: '#f59e0b' }}>
                            {transferLoading ? 'Передача...' : `Передати ${selectedPropertyIds.length} об'єктів`}
                        </button>
                    </form>

                    {transferResult && (
                        <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: transferResult.success ? '#d1fae5' : '#fee2e2', border: `2px solid ${transferResult.success ? '#10b981' : '#ef4444'}`, borderRadius: '0.375rem' }}>
                            {transferResult.success ? (
                                <p style={{ color: '#065f46', margin: 0 }}>✅ {transferResult.message}</p>
                            ) : (
                                <div>
                                    <p style={{ fontWeight: '600', color: '#991b1b', margin: 0 }}>
                                        {transferResult.rollback ? '🔄 ROLLBACK!' : '❌ Помилка'}
                                    </p>
                                    <p style={{ fontSize: '0.875rem', color: '#991b1b', margin: '0.25rem 0 0 0' }}>
                                        {transferResult.error}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Info Section */}
            <div className="card" style={{ marginTop: '1.5rem' }}>
                <div className="card-content">
                    <h3 style={{ margin: 0, marginBottom: '1rem', fontSize: '1rem', fontWeight: '600' }}>
                        ℹ️ Про пакетні операції
                    </h3>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280', lineHeight: '1.6' }}>
                        <p style={{ marginBottom: '0.75rem' }}>
                            Ці операції використовують <strong>збережені процедури</strong> та <strong>функції MySQL</strong> для ефективного виконання складних операцій на стороні бази даних:
                        </p>
                        <ul style={{ marginLeft: '1.5rem', marginBottom: '0.75rem' }}>
                            <li>
                                <strong>Масове оновлення цін</strong>: Викликає процедуру <code>sp_bulk_update_prices</code>, яка оновлює ціни всіх доступних об'єктів певного типу в одній транзакції
                            </li>
                            <li>
                                <strong>Калькулятор комісій</strong>: Використовує функції <code>fn_calculate_commission</code>, <code>fn_calculate_vat</code>, <code>fn_total_with_vat</code> та <code>fn_apply_discount</code> для точних розрахунків
                            </li>
                        </ul>
                        <p style={{ margin: 0, padding: '0.75rem', backgroundColor: '#fef3c7', borderRadius: '0.375rem', fontSize: '0.8125rem' }}>
                            <strong>Примітка:</strong> Масове оновлення цін вплине лише на об'єкти зі статусом "Доступний". Продані або орендовані об'єкти не будуть змінені.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BatchOperations;
