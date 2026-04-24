'use client';
import React, { useEffect, useState } from 'react';
import { useTransport } from '../store/TransportContext';
import { Brain, CheckSquare, AlertTriangle, Truck } from 'lucide-react';

export default function PlanningPage() {
  const { requests, trips, fetchRequests, fetchTrips, consolidateRequests } = useTransport();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ trip: unknown; validation: Record<string, unknown> } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRequests({ status: 'ACCEPTED' });
    fetchTrips();
  }, [fetchRequests, fetchTrips]);

  const acceptedRequests = requests.filter(r => r.status === 'ACCEPTED');

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const selectAll = () => {
    if (selectedIds.length === acceptedRequests.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(acceptedRequests.map(r => r.id));
    }
  };

  // Calculate selected totals
  const selectedRequests = acceptedRequests.filter(r => selectedIds.includes(r.id));
  const totalWeight = selectedRequests.reduce((s, r) => s + r.weight, 0);

  const handleConsolidate = async () => {
    if (selectedIds.length === 0) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await consolidateRequests(selectedIds);
      setResult(res);
      setSelectedIds([]);
      await fetchRequests({ status: 'ACCEPTED' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Consolidation failed');
    }
    setLoading(false);
  };

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Trip Consolidation</h1>
          <p>Select accepted requests and group them into optimized trips</p>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card" style={{ '--stat-color': '#4f8fff' } as React.CSSProperties}>
          <div className="stat-card-value">{acceptedRequests.length}</div>
          <div className="stat-card-label">Ready for Consolidation</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': '#8b5cf6' } as React.CSSProperties}>
          <div className="stat-card-value">{selectedIds.length}</div>
          <div className="stat-card-label">Selected</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': '#f59e0b' } as React.CSSProperties}>
          <div className="stat-card-value">{totalWeight.toFixed(1)}T</div>
          <div className="stat-card-label">Total Weight</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': '#10b981' } as React.CSSProperties}>
          <div className="stat-card-value">{trips.length}</div>
          <div className="stat-card-label">Total Trips Created</div>
        </div>
      </div>

      {/* Warning if < 4 */}
      {selectedIds.length > 0 && selectedIds.length < 4 && (
        <div style={{ padding: '12px 16px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 'var(--radius-md)', color: '#fbbf24', fontSize: '13px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={16} /> Minimum 4 requests required per trip. Current selection ({selectedIds.length}) will raise a <strong>Priority Exception</strong> requiring Warehouse Manager approval.
        </div>
      )}

      {error && (
        <div style={{ padding: '12px 16px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-md)', color: '#f87171', fontSize: '13px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {result && (
        <div style={{ padding: '16px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--radius-md)', marginBottom: '16px' }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-green)', marginBottom: '8px' }}>✅ Trip Created Successfully!</div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
            <div>Vehicle: <strong>{(result.validation as Record<string, string>).vehicleType}</strong></div>
            <div>Utilization: <strong>{(result.validation as Record<string, number>).utilization}%</strong></div>
            <div>Cost: <strong>₹{((result.validation as Record<string, number>).estimatedCost || 0).toLocaleString()}</strong></div>
            <div>Requests: <strong>{(result.validation as Record<string, number>).requestCount}</strong></div>
          </div>
          {(result.validation as Record<string, boolean>).needsPriority && (
            <div style={{ marginTop: '8px', color: '#fbbf24', fontSize: '12px' }}>⚠️ Priority exception raised (less than 4 requests)</div>
          )}
          {(result.validation as Record<string, boolean>).isUnderutilized && (
            <div style={{ marginTop: '4px', color: '#fbbf24', fontSize: '12px' }}>⚠️ Underutilization exception raised (below 80%)</div>
          )}
        </div>
      )}

      {/* Consolidate Button */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <button className="btn btn-outline" onClick={selectAll}>
          <CheckSquare size={16} /> {selectedIds.length === acceptedRequests.length ? 'Deselect All' : 'Select All'}
        </button>
        <button className="btn btn-primary" onClick={handleConsolidate} disabled={selectedIds.length === 0 || loading}>
          <Brain size={16} /> {loading ? 'Consolidating...' : `Consolidate ${selectedIds.length} Request${selectedIds.length !== 1 ? 's' : ''}`}
        </button>
      </div>

      {/* Request Selection List */}
      {acceptedRequests.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon"><Truck size={28} /></div>
          <h3>No Requests Ready</h3>
          <p>Accept requests from the Transport Inbox first</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>Select</th>
                <th>Request #</th>
                <th>Type</th>
                <th>Vendor</th>
                <th>Route</th>
                <th>Transporter</th>
                <th>Vehicle</th>
                <th>Weight</th>
              </tr>
            </thead>
            <tbody>
              {acceptedRequests.map(req => (
                <tr key={req.id} onClick={() => toggleSelect(req.id)} style={{ cursor: 'pointer', background: selectedIds.includes(req.id) ? 'rgba(79,143,255,0.06)' : undefined }}>
                  <td>
                    <input type="checkbox" checked={selectedIds.includes(req.id)} onChange={() => toggleSelect(req.id)} style={{ width: '16px', height: '16px', accentColor: 'var(--accent-blue)' }} />
                  </td>
                  <td>{req.requestNumber}</td>
                  <td>
                    <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '12px', background: req.requestType === 'PICKUP' ? 'rgba(79,143,255,0.1)' : 'rgba(249,115,22,0.1)', color: req.requestType === 'PICKUP' ? '#4f8fff' : '#f97316' }}>
                      {req.requestType}
                    </span>
                  </td>
                  <td>{req.vendor?.name}</td>
                  <td>{req.route?.name}</td>
                  <td>{req.transporter?.name}</td>
                  <td>{req.vehicleType?.label}</td>
                  <td style={{ fontWeight: 700 }}>{req.weight}T</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
