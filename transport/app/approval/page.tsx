'use client';
import React, { useEffect, useState } from 'react';
import { useTransport } from '../store/TransportContext';
import { ShieldCheck, Check, X, AlertTriangle } from 'lucide-react';

export default function ApprovalPage() {
  const { trips, exceptions, fetchTrips, fetchExceptions, approveTrip, rejectTrip, approveException, rejectException } = useTransport();
  const [tab, setTab] = useState<'trips' | 'exceptions'>('trips');
  const [loading, setLoading] = useState<string | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectType, setRejectType] = useState<'trip' | 'exception'>('trip');

  useEffect(() => {
    fetchTrips({ status: 'CONSOLIDATED,VALIDATED,EXCEPTION' });
    fetchExceptions('PENDING');
  }, [fetchTrips, fetchExceptions]);

  const pendingTrips = trips.filter(t => ['CONSOLIDATED', 'VALIDATED', 'EXCEPTION'].includes(t.status));
  const pendingExceptions = exceptions.filter(e => e.status === 'PENDING');

  const handleApproveTrip = async (id: string) => {
    setLoading(id);
    try { await approveTrip(id); await fetchTrips({ status: 'CONSOLIDATED,VALIDATED,EXCEPTION' }); } catch (err) { alert(err instanceof Error ? err.message : 'Error'); }
    setLoading(null);
  };

  const handleApproveException = async (id: string) => {
    setLoading(id);
    try { await approveException(id); await fetchExceptions('PENDING'); await fetchTrips({ status: 'CONSOLIDATED,VALIDATED,EXCEPTION' }); } catch (err) { alert(err instanceof Error ? err.message : 'Error'); }
    setLoading(null);
  };

  const handleReject = async () => {
    if (!rejectingId) return;
    setLoading(rejectingId);
    try {
      if (rejectType === 'trip') {
        await rejectTrip(rejectingId, rejectNotes);
        await fetchTrips({ status: 'CONSOLIDATED,VALIDATED,EXCEPTION' });
      } else {
        await rejectException(rejectingId, rejectNotes);
        await fetchExceptions('PENDING');
        await fetchTrips({ status: 'CONSOLIDATED,VALIDATED,EXCEPTION' });
      }
      setRejectingId(null);
      setRejectNotes('');
    } catch (err) { alert(err instanceof Error ? err.message : 'Error'); }
    setLoading(null);
  };

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Approvals</h1>
          <p>Review and approve trips & exceptions (Warehouse Manager)</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: 'var(--bg-card)', padding: '4px', borderRadius: 'var(--radius-md)', width: 'fit-content' }}>
        <button onClick={() => setTab('trips')} className={tab === 'trips' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}>
          Trips ({pendingTrips.length})
        </button>
        <button onClick={() => setTab('exceptions')} className={tab === 'exceptions' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}>
          Exceptions ({pendingExceptions.length})
        </button>
      </div>

      {/* Trips Tab */}
      {tab === 'trips' && (
        <>
          {pendingTrips.length === 0 ? (
            <div className="card empty-state">
              <div className="empty-state-icon"><ShieldCheck size={28} /></div>
              <h3>No Pending Approvals</h3>
              <p>All trips have been reviewed</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {pendingTrips.map(trip => (
                <div key={trip.id} className="card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '18px', fontWeight: 800 }}>{trip.tripNumber}</span>
                        <span className={`badge badge-${trip.status.toLowerCase().replace('_', '-')}`}>{trip.status.replace('_', ' ')}</span>
                        {trip.exceptions?.some(e => e.status === 'PENDING') && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#fbbf24' }}>
                            <AlertTriangle size={14} /> Has Exceptions
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-success" onClick={() => handleApproveTrip(trip.id)} disabled={loading === trip.id}>
                        <Check size={16} /> Approve
                      </button>
                      <button className="btn btn-danger" onClick={() => { setRejectingId(trip.id); setRejectType('trip'); }}>
                        <X size={16} /> Reject
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Route</span>{trip.route?.name}</div>
                    <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Transporter</span>{trip.transporter?.name}</div>
                    <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Vehicle Type</span>{trip.vehicleType?.label}</div>
                    <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Utilization</span>
                      <span style={{ color: (trip.utilization || 0) >= 80 ? '#34d399' : '#fbbf24', fontWeight: 700 }}>{trip.utilization}%</span>
                    </div>
                    <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Est. Cost</span>₹{(trip.estimatedCost || 0).toLocaleString()}</div>
                  </div>

                  {/* Stops */}
                  <div style={{ marginTop: '16px', padding: '12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Stops ({trip.stops?.length})</div>
                    {trip.stops?.map((stop, i) => (
                      <div key={stop.id} style={{ display: 'flex', gap: '12px', fontSize: '12px', padding: '4px 0', color: 'var(--text-secondary)' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-muted)' }}>{i + 1}.</span>
                        <span>{stop.request?.vendor?.name}</span>
                        <span style={{ color: 'var(--text-muted)' }}>•</span>
                        <span>{stop.request?.weight}T</span>
                        <span style={{ color: 'var(--text-muted)' }}>•</span>
                        <span>{stop.request?.requestType}</span>
                      </div>
                    ))}
                  </div>

                  {/* Exceptions */}
                  {trip.exceptions?.filter(e => e.status === 'PENDING').map(ex => (
                    <div key={ex.id} style={{ marginTop: '12px', padding: '12px', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 'var(--radius-md)' }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#fbbf24', marginBottom: '4px' }}>
                        ⚠️ {ex.type === 'PRIORITY' ? 'Priority Exception' : 'Underutilization Exception'}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{ex.reason}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Exceptions Tab */}
      {tab === 'exceptions' && (
        <>
          {pendingExceptions.length === 0 ? (
            <div className="card empty-state">
              <div className="empty-state-icon"><AlertTriangle size={28} /></div>
              <h3>No Pending Exceptions</h3>
              <p>All exceptions have been resolved</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {pendingExceptions.map(ex => (
                <div key={ex.id} className="card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 700 }}>{ex.trip?.tripNumber || 'Trip'}</span>
                        <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '12px', background: ex.type === 'PRIORITY' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)', color: ex.type === 'PRIORITY' ? '#f87171' : '#fbbf24' }}>
                          {ex.type}
                        </span>
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{ex.reason}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-success btn-sm" onClick={() => handleApproveException(ex.id)} disabled={loading === ex.id}>
                        <Check size={14} /> Approve
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => { setRejectingId(ex.id); setRejectType('exception'); }}>
                        <X size={14} /> Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Reject Modal */}
      {rejectingId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="card" style={{ width: '400px', padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Reject {rejectType === 'trip' ? 'Trip' : 'Exception'}</h3>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" placeholder="Reason for rejection..." value={rejectNotes} onChange={e => setRejectNotes(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => { setRejectingId(null); setRejectNotes(''); }}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject}>Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
