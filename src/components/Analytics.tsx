import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ChartBarIcon, CurrencyDollarIcon, UserGroupIcon, DocumentChartBarIcon } from '@heroicons/react/24/outline';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

interface PropertyAnalytics {
    type: string;
    total_count: number;
    available_count: number;
    sold_count: number;
    rented_count: number;
    avg_price: number;
    min_price: number;
    max_price: number;
    avg_area: number;
    avg_price_per_sqm: number;
}

interface AgentStats {
    id: number;
    name: string;
    total_properties: number;
    total_clients: number;
    total_deals: number;
    completed_deals: number;
    total_sales: number;
    total_commission: number;
    avg_deal_value: number;
}

interface MonthlySales {
    month: string;
    total_deals: number;
    completed_deals: number;
    pending_deals: number;
    active_deals: number;
    total_revenue: number;
    total_commission: number;
    avg_deal_value: number;
}

interface VATReport {
    category: string;
    transaction_count: number;
    base_amount: number;
    vat_amount: number;
    total_amount: number;
}

const Analytics: React.FC = () => {
    const [propertyAnalytics, setPropertyAnalytics] = useState<PropertyAnalytics[]>([]);
    const [agentStats, setAgentStats] = useState<AgentStats[]>([]);
    const [monthlySales, setMonthlySales] = useState<MonthlySales[]>([]);
    const [vatReport, setVATReport] = useState<VATReport[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeSection, setActiveSection] = useState<'property' | 'agent' | 'monthly' | 'vat'>('property');

    useEffect(() => {
        fetchAllData();
    }, []);

    const fetchAllData = async () => {
        try {
            const [propAnalytics, agents, monthly, vat] = await Promise.all([
                axios.get(`${API_URL}/properties/analytics`),
                axios.get(`${API_URL}/agents/statistics`),
                axios.get(`${API_URL}/reports/monthly-sales`),
                axios.get(`${API_URL}/financial/vat-report`)
            ]);

            setPropertyAnalytics(propAnalytics.data);
            setAgentStats(agents.data);
            setMonthlySales(monthly.data);
            setVATReport(vat.data);
        } catch (error) {
            console.error('Error fetching analytics:', error);
        } finally {
            setLoading(false);
        }
    };

    const getTypeText = (type: string) => {
        const types: { [key: string]: string } = {
            'apartment': 'Квартири',
            'house': 'Будинки',
            'commercial': 'Комерційна',
            'land': 'Земля'
        };
        return types[type] || type;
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
            <div className="page-header">
                <div>
                    <h2 className="page-title">Звіти та Аналітика</h2>
                    <p className="page-subtitle">
                        Детальна інформація про продуктивність та фінанси
                    </p>
                </div>
            </div>

            {/* Section Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                {[
                    { id: 'property' as const, name: 'Аналітика Нерухомості', icon: ChartBarIcon },
                    { id: 'agent' as const, name: 'Статистика Агентів', icon: UserGroupIcon },
                    { id: 'monthly' as const, name: 'Помісячні Звіти', icon: DocumentChartBarIcon },
                    { id: 'vat' as const, name: 'Звіт по ПДВ', icon: CurrencyDollarIcon }
                ].map(section => (
                    <button
                        key={section.id}
                        onClick={() => setActiveSection(section.id)}
                        className={`btn ${activeSection === section.id ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                        <section.icon style={{ width: '1.25rem', height: '1.25rem' }} />
                        {section.name}
                    </button>
                ))}
            </div>

            {/* Property Analytics */}
            {activeSection === 'property' && (
                <div className="card">
                    <div className="card-header">
                        <h3>Аналітика по Типах Нерухомості</h3>
                    </div>
                    <div className="card-content">
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Тип</th>
                                        <th>Всього</th>
                                        <th>Доступно</th>
                                        <th>Продано</th>
                                        <th>Орендовано</th>
                                        <th>Середня ціна</th>
                                        <th>Мін ціна</th>
                                        <th>Макс ціна</th>
                                        <th>Середня площа</th>
                                        <th>Ціна/м²</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {propertyAnalytics.map((item) => (
                                        <tr key={item.type}>
                                            <td style={{ fontWeight: '500' }}>{getTypeText(item.type)}</td>
                                            <td>{item.total_count}</td>
                                            <td><span className="badge badge-green">{item.available_count}</span></td>
                                            <td><span className="badge badge-red">{item.sold_count}</span></td>
                                            <td><span className="badge badge-blue">{item.rented_count}</span></td>
                                            <td>₴{item.avg_price.toLocaleString()}</td>
                                            <td>₴{item.min_price.toLocaleString()}</td>
                                            <td>₴{item.max_price.toLocaleString()}</td>
                                            <td>{item.avg_area.toFixed(1)} м²</td>
                                            <td>₴{item.avg_price_per_sqm.toLocaleString()}/м²</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Agent Statistics */}
            {activeSection === 'agent' && (
                <div className="card">
                    <div className="card-header">
                        <h3>Статистика Продуктивності Агентів</h3>
                    </div>
                    <div className="card-content">
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Агент</th>
                                        <th>Об'єкти</th>
                                        <th>Клієнти</th>
                                        <th>Угоди</th>
                                        <th>Завершені</th>
                                        <th>Загальні продажі</th>
                                        <th>Комісія</th>
                                        <th>Середня угода</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {agentStats.map((agent) => (
                                        <tr key={agent.id}>
                                            <td style={{ fontWeight: '500' }}>{agent.name}</td>
                                            <td>{agent.total_properties}</td>
                                            <td>{agent.total_clients}</td>
                                            <td>{agent.total_deals}</td>
                                            <td><span className="badge badge-green">{agent.completed_deals}</span></td>
                                            <td style={{ fontWeight: '600', color: '#059669' }}>₴{agent.total_sales.toLocaleString()}</td>
                                            <td style={{ fontWeight: '600', color: '#2563eb' }}>₴{agent.total_commission.toLocaleString()}</td>
                                            <td>₴{agent.avg_deal_value.toLocaleString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Monthly Sales Report */}
            {activeSection === 'monthly' && (
                <div className="card">
                    <div className="card-header">
                        <h3>Помісячний Звіт по Продажам</h3>
                    </div>
                    <div className="card-content">
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Місяць</th>
                                        <th>Всього угод</th>
                                        <th>Завершені</th>
                                        <th>Активні</th>
                                        <th>Очікують</th>
                                        <th>Дохід</th>
                                        <th>Комісія</th>
                                        <th>Середня угода</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {monthlySales.map((month) => (
                                        <tr key={month.month}>
                                            <td style={{ fontWeight: '500' }}>{month.month}</td>
                                            <td>{month.total_deals}</td>
                                            <td><span className="badge badge-green">{month.completed_deals}</span></td>
                                            <td><span className="badge badge-blue">{month.active_deals}</span></td>
                                            <td><span className="badge badge-yellow">{month.pending_deals}</span></td>
                                            <td style={{ fontWeight: '600', color: '#059669' }}>₴{month.total_revenue.toLocaleString()}</td>
                                            <td style={{ fontWeight: '600', color: '#2563eb' }}>₴{month.total_commission.toLocaleString()}</td>
                                            <td>₴{month.avg_deal_value.toLocaleString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* VAT Report */}
            {activeSection === 'vat' && (
                <div className="card">
                    <div className="card-header">
                        <h3>Звіт по ПДВ (20%)</h3>
                    </div>
                    <div className="card-content">
                        <div className="table-container">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Категорія</th>
                                        <th>Кількість</th>
                                        <th>Базова сума</th>
                                        <th>ПДВ (20%)</th>
                                        <th>Всього з ПДВ</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {vatReport.map((item, index) => (
                                        <tr key={index}>
                                            <td style={{ fontWeight: '500' }}>{item.category}</td>
                                            <td>{item.transaction_count}</td>
                                            <td>₴{item.base_amount.toLocaleString()}</td>
                                            <td style={{ fontWeight: '600', color: '#dc2626' }}>₴{item.vat_amount.toLocaleString()}</td>
                                            <td style={{ fontWeight: '600', color: '#059669' }}>₴{item.total_amount.toLocaleString()}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: '#f0fdf4', borderRadius: '0.5rem', border: '1px solid #86efac' }}>
                            <p style={{ fontSize: '0.875rem', color: '#166534', margin: 0 }}>
                                💡 <strong>Примітка:</strong> ПДВ (Податок на додану вартість) в Україні становить 20%.
                                Всі суми автоматично розраховуються з урахуванням ПДВ.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Analytics;
