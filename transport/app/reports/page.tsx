'use client';
import React, { useEffect, useState } from 'react';
import { BarChart3, Users, Truck, Layers, DollarSign } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface VendorReport {
  vendor: { id: string; name: string; code: string; city: string };
  totalRequests: number;
  completedRequests: number;
  totalDeliveries: number;
  totalDeliveredQty: number;
}

interface TransporterReport {
  transporter: { id: string; name: string; contact: string; phone: string };
  totalRequests: number;
  acceptedRequests: number;
  rejectedRequests: number;
  totalTrips: number;
  completedTrips: number;
  totalRevenue: number;
  totalPenalties: number;
  avgUtilization: number;
}

interface ConsolidationReport {
  totalRequests: number;
  totalTrips: number;
  consolidationRatio: number;
  avgRequestsPerTrip: number;
  avgUtilization: number;
  totalExceptions: number;
}

interface CostReport {
  summary: {
    totalTrips: number;
    totalEstimatedCost: number;
    totalActualCost: number;
    totalPenalties: number;
  };
  trips: Array<{
    tripNumber: string;
    route: string;
    vehicleType: string;
    requestCount: number;
    estimatedCost: number;
    actualCost: number;
    penalties: number;
    utilization: number;
  }>;
}

async function fetchReport(path: string) {
  const res = await fetch(`${API_BASE}/reports/${path}`);
  if (!res.ok) throw new Error('Failed to fetch report');
  return res.json();
}

export default function ReportsPage() {
  const [tab, setTab] = useState<'vendor' | 'transporter' | 'consolidation' | 'cost'>('vendor');
  const [vendorData, setVendorData] = useState<VendorReport[]>([]);
  const [transporterData, setTransporterData] = useState<TransporterReport[]>([]);
  const [consolidationData, setConsolidationData] = useState<ConsolidationReport | null>(null);
  const [costData, setCostData] = useState<CostReport | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const load = async () => {
      try {
        if (tab === 'vendor') setVendorData(await fetchReport('vendor'));
        if (tab === 'transporter') setTransporterData(await fetchReport('transporter'));
        if (tab === 'consolidation') setConsolidationData(await fetchReport('consolidation'));
        if (tab === 'cost') setCostData(await fetchReport('cost'));
      } catch (err) { console.error(err); }
      setLoading(false);
    };
    load();
  }, [tab]);

  const tabs = [
    { key: 'vendor', label: 'Vendor', icon: Users },
    { key: 'transporter', label: 'Transporter', icon: Truck },
    { key: 'consolidation', label: 'Consolidation', icon: Layers },
    { key: 'cost', label: 'Cost', icon: DollarSign },
  ];

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p>Analytics and performance tracking</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: 'var(--bg-card)', padding: '4px', borderRadius: 'var(--radius-md)', width: 'fit-content' }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key as typeof tab)} className={tab === t.key ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {loading && <p style={{ color: 'var(--text-muted)' }}>Loading...</p>}

      {/* Vendor Report */}
      {tab === 'vendor' && !loading && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Code</th>
                <th>City</th>
                <th>Total Requests</th>
                <th>Completed</th>
                <th>Deliveries</th>
                <th>Total Qty (T)</th>
              </tr>
            </thead>
            <tbody>
              {vendorData.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No data available</td></tr>
              ) : (
                vendorData.map(v => (
                  <tr key={v.vendor.id}>
                    <td>{v.vendor.name}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{v.vendor.code || '-'}</td>
                    <td>{v.vendor.city}</td>
                    <td>{v.totalRequests}</td>
                    <td style={{ color: 'var(--accent-green)' }}>{v.completedRequests}</td>
                    <td>{v.totalDeliveries}</td>
                    <td style={{ fontWeight: 700 }}>{v.totalDeliveredQty.toFixed(1)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Transporter Report */}
      {tab === 'transporter' && !loading && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Transporter</th>
                <th>Requests</th>
                <th>Accepted</th>
                <th>Rejected</th>
                <th>Trips</th>
                <th>Completed</th>
                <th>Revenue</th>
                <th>Penalties</th>
                <th>Avg Util %</th>
              </tr>
            </thead>
            <tbody>
              {transporterData.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No data available</td></tr>
              ) : (
                transporterData.map(t => (
                  <tr key={t.transporter.id}>
                    <td>{t.transporter.name}</td>
                    <td>{t.totalRequests}</td>
                    <td style={{ color: 'var(--accent-green)' }}>{t.acceptedRequests}</td>
                    <td style={{ color: t.rejectedRequests > 0 ? '#f87171' : 'var(--text-muted)' }}>{t.rejectedRequests}</td>
                    <td>{t.totalTrips}</td>
                    <td>{t.completedTrips}</td>
                    <td style={{ color: 'var(--accent-green)' }}>₹{t.totalRevenue.toLocaleString()}</td>
                    <td style={{ color: t.totalPenalties > 0 ? '#f87171' : 'var(--text-muted)' }}>₹{t.totalPenalties.toLocaleString()}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div className="progress-bar" style={{ width: '60px', height: '6px' }}>
                          <div className="progress-bar-fill" style={{ width: `${t.avgUtilization}%`, background: t.avgUtilization >= 80 ? 'var(--gradient-green)' : 'var(--gradient-amber)' }} />
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 700 }}>{t.avgUtilization}%</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Consolidation Report */}
      {tab === 'consolidation' && !loading && consolidationData && (
        <div>
          <div className="stat-grid" style={{ marginBottom: '24px' }}>
            <div className="stat-card" style={{ '--stat-color': '#4f8fff' } as React.CSSProperties}>
              <div className="stat-card-value">{consolidationData.totalRequests}</div>
              <div className="stat-card-label">Total Requests</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': '#8b5cf6' } as React.CSSProperties}>
              <div className="stat-card-value">{consolidationData.totalTrips}</div>
              <div className="stat-card-label">Total Trips</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': '#10b981' } as React.CSSProperties}>
              <div className="stat-card-value">{consolidationData.consolidationRatio}:1</div>
              <div className="stat-card-label">Consolidation Ratio</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': '#f59e0b' } as React.CSSProperties}>
              <div className="stat-card-value">{consolidationData.avgRequestsPerTrip}</div>
              <div className="stat-card-label">Avg Requests/Trip</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': '#06b6d4' } as React.CSSProperties}>
              <div className="stat-card-value">{consolidationData.avgUtilization}%</div>
              <div className="stat-card-label">Avg Utilization</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': '#ef4444' } as React.CSSProperties}>
              <div className="stat-card-value">{consolidationData.totalExceptions}</div>
              <div className="stat-card-label">Total Exceptions</div>
            </div>
          </div>
        </div>
      )}

      {/* Cost Report */}
      {tab === 'cost' && !loading && costData && (
        <div>
          <div className="stat-grid" style={{ marginBottom: '24px' }}>
            <div className="stat-card" style={{ '--stat-color': '#4f8fff' } as React.CSSProperties}>
              <div className="stat-card-value">{costData.summary.totalTrips}</div>
              <div className="stat-card-label">Completed Trips</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': '#8b5cf6' } as React.CSSProperties}>
              <div className="stat-card-value">₹{costData.summary.totalEstimatedCost.toLocaleString()}</div>
              <div className="stat-card-label">Total Estimated</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': '#10b981' } as React.CSSProperties}>
              <div className="stat-card-value">₹{costData.summary.totalActualCost.toLocaleString()}</div>
              <div className="stat-card-label">Total Actual</div>
            </div>
            <div className="stat-card" style={{ '--stat-color': '#ef4444' } as React.CSSProperties}>
              <div className="stat-card-value">₹{costData.summary.totalPenalties.toLocaleString()}</div>
              <div className="stat-card-label">Total Penalties</div>
            </div>
          </div>

          {costData.trips.length > 0 && (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Trip #</th>
                    <th>Route</th>
                    <th>Vehicle</th>
                    <th>Requests</th>
                    <th>Estimated</th>
                    <th>Actual</th>
                    <th>Penalties</th>
                    <th>Utilization</th>
                  </tr>
                </thead>
                <tbody>
                  {costData.trips.map(t => (
                    <tr key={t.tripNumber}>
                      <td>{t.tripNumber}</td>
                      <td>{t.route}</td>
                      <td>{t.vehicleType}</td>
                      <td>{t.requestCount}</td>
                      <td>₹{(t.estimatedCost || 0).toLocaleString()}</td>
                      <td style={{ color: 'var(--accent-green)' }}>₹{(t.actualCost || 0).toLocaleString()}</td>
                      <td style={{ color: t.penalties > 0 ? '#f87171' : 'var(--text-muted)' }}>₹{(t.penalties || 0).toLocaleString()}</td>
                      <td>{t.utilization}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
