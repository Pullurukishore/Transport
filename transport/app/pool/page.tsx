'use client';
import React, { useEffect, useState } from 'react';
import { useTransport } from '../store/TransportContext';
import Link from 'next/link';
import { Layers, Check, X, ArrowRight } from 'lucide-react';

export default function PoolPage() {
  const { requests, fetchRequests, acceptRequest, rejectRequest } = useTransport();
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchRequests({ status: 'REQUESTED' });
  }, [fetchRequests]);

  const handleAccept = async (id: string) => {
    setLoading(id);
    try {
      await acceptRequest(id);
      await fetchRequests({ status: 'REQUESTED' });
    } catch (err) { alert(err instanceof Error ? err.message : 'Error'); }
    setLoading(null);
  };

  const handleReject = async () => {
    if (!rejectingId || !rejectReason) return;
    setLoading(rejectingId);
    try {
      await rejectRequest(rejectingId, rejectReason);
      await fetchRequests({ status: 'REQUESTED' });
      setRejectingId(null);
      setRejectReason('');
    } catch (err) { alert(err instanceof Error ? err.message : 'Error'); }
    setLoading(null);
  };

  const requestedList = requests.filter(r => r.status === 'REQUESTED');

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Transport Inbox</h1>
          <p>New requests waiting for transport team to accept or reject</p>
        </div>
        <Link href="/planning" className="btn btn-primary">
          Go to Consolidation <ArrowRight size={16} />
        </Link>
      </div>

      {/* Stats */}
      <div className="stat-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card" style={{ '--stat-color': '#f59e0b' } as React.CSSProperties}>
          <div className="stat-card-value">{requestedList.length}</div>
          <div className="stat-card-label">Pending Requests</div>
        </div>
      </div>

      {requestedList.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon"><Layers size={28} /></div>
          <h3>All Clear!</h3>
          <p>No pending requests in the inbox</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {requestedList.map(req => (
            <div key={req.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '15px', fontWeight: 700 }}>{req.requestNumber}</span>
                  <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '12px', background: req.requestType === 'PICKUP' ? 'rgba(79,143,255,0.1)' : 'rgba(249,115,22,0.1)', color: req.requestType === 'PICKUP' ? '#4f8fff' : '#f97316' }}>
                    {req.requestType}
                  </span>
                  <span className="badge badge-requested">REQUESTED</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                  <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Vendor</span>{req.vendor?.name}</div>
                  <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Route</span>{req.route?.name}</div>
                  <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Vehicle</span>{req.vehicleType?.label}</div>
                  <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Weight</span><strong>{req.weight}T</strong></div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', marginLeft: '24px' }}>
                <button className="btn btn-success" onClick={() => handleAccept(req.id)} disabled={loading === req.id}>
                  <Check size={16} /> Accept
                </button>
                <button className="btn btn-danger" onClick={() => setRejectingId(req.id)}>
                  <X size={16} /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectingId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '400px', padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Reject Request</h3>
            <div className="form-group">
              <label className="form-label">Reason *</label>
              <textarea className="form-textarea" placeholder="Why is this request being rejected?" value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => { setRejectingId(null); setRejectReason(''); }}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={!rejectReason}>Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
