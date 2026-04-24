'use client';
import React, { useEffect, useState } from 'react';
import { useTransport } from '../store/TransportContext';
import { MapPin, Camera, Check, DollarSign } from 'lucide-react';

export default function DeliveryPage() {
  const { trips, fetchTrips, recordDelivery, completeTrip, addPenalty } = useTransport();
  const [loading, setLoading] = useState<string | null>(null);
  const [deliveryForm, setDeliveryForm] = useState<Record<string, { deliveredQty: string; receivedBy: string; notes: string }>>({});
  const [penaltyForm, setPenaltyForm] = useState<Record<string, { amount: string; reason: string }>>({});
  const [showPenalty, setShowPenalty] = useState<string | null>(null);

  useEffect(() => {
    fetchTrips({ status: 'IN_PROGRESS,COMPLETED' });
  }, [fetchTrips]);

  const inProgressTrips = trips.filter(t => t.status === 'IN_PROGRESS');
  const completedTrips = trips.filter(t => t.status === 'COMPLETED');

  const handleDelivery = async (tripId: string, stopId: string, vendorId: string) => {
    const form = deliveryForm[stopId];
    if (!form?.deliveredQty) { alert('Enter delivered quantity'); return; }
    setLoading(stopId);
    try {
      await recordDelivery({
        tripStopId: stopId,
        vendorId,
        deliveredQty: parseFloat(form.deliveredQty),
        receivedBy: form.receivedBy,
        notes: form.notes,
      });
      await fetchTrips({ status: 'IN_PROGRESS,COMPLETED' });
    } catch (err) { alert(err instanceof Error ? err.message : 'Error'); }
    setLoading(null);
  };

  const handleComplete = async (tripId: string) => {
    setLoading(tripId);
    try {
      await completeTrip(tripId);
      await fetchTrips({ status: 'IN_PROGRESS,COMPLETED' });
    } catch (err) { alert(err instanceof Error ? err.message : 'Error'); }
    setLoading(null);
  };

  const handlePenalty = async (tripId: string) => {
    const form = penaltyForm[tripId];
    if (!form?.amount || !form?.reason) { alert('Amount and reason required'); return; }
    setLoading(`penalty-${tripId}`);
    try {
      await addPenalty({ tripId, amount: parseFloat(form.amount), reason: form.reason });
      await fetchTrips({ status: 'IN_PROGRESS,COMPLETED' });
      setShowPenalty(null);
    } catch (err) { alert(err instanceof Error ? err.message : 'Error'); }
    setLoading(null);
  };

  const updateDeliveryForm = (stopId: string, field: string, value: string) => {
    setDeliveryForm(prev => ({
      ...prev,
      [stopId]: { ...prev[stopId], [field]: value } as { deliveredQty: string; receivedBy: string; notes: string },
    }));
  };

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Delivery & Trip Closure</h1>
          <p>Record deliveries, upload proof, and close completed trips</p>
        </div>
      </div>

      {/* In Progress Trips */}
      <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
        Trips In Progress ({inProgressTrips.length})
      </h3>

      {inProgressTrips.length === 0 ? (
        <div className="card empty-state" style={{ marginBottom: '32px' }}>
          <div className="empty-state-icon"><MapPin size={28} /></div>
          <h3>No Active Trips</h3>
          <p>Dispatch trips first to start recording deliveries</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '20px', marginBottom: '32px' }}>
          {inProgressTrips.map(trip => {
            const allDelivered = trip.stops?.every(s => s.delivery);
            return (
              <div key={trip.id} className="card" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                  <div>
                    <span style={{ fontSize: '18px', fontWeight: 800 }}>{trip.tripNumber}</span>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {trip.route?.name} • {trip.vehicle?.number} • {trip.transporter?.name}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setShowPenalty(showPenalty === trip.id ? null : trip.id)}>
                      <DollarSign size={14} /> Penalty
                    </button>
                    <button className="btn btn-success" onClick={() => handleComplete(trip.id)} disabled={!allDelivered || loading === trip.id}>
                      <Check size={16} /> {allDelivered ? 'Complete Trip' : `${trip.stops?.filter(s => !s.delivery).length} stops remaining`}
                    </button>
                  </div>
                </div>

                {/* Penalty Form */}
                {showPenalty === trip.id && (
                  <div style={{ padding: '16px', background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-md)', marginBottom: '16px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#f87171', marginBottom: '12px' }}>Add Penalty</div>
                    <div className="grid-2" style={{ gap: '12px' }}>
                      <input
                        type="number"
                        className="form-input"
                        placeholder="Amount (₹)"
                        value={penaltyForm[trip.id]?.amount || ''}
                        onChange={e => setPenaltyForm(prev => ({ ...prev, [trip.id]: { ...prev[trip.id], amount: e.target.value } as { amount: string; reason: string } }))}
                      />
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Reason"
                        value={penaltyForm[trip.id]?.reason || ''}
                        onChange={e => setPenaltyForm(prev => ({ ...prev, [trip.id]: { ...prev[trip.id], reason: e.target.value } as { amount: string; reason: string } }))}
                      />
                    </div>
                    <button className="btn btn-danger btn-sm" style={{ marginTop: '12px' }} onClick={() => handlePenalty(trip.id)} disabled={loading === `penalty-${trip.id}`}>
                      Add Penalty
                    </button>
                  </div>
                )}

                {/* Existing Penalties */}
                {trip.penalties?.length > 0 && (
                  <div style={{ marginBottom: '16px' }}>
                    {trip.penalties.map(p => (
                      <div key={p.id} style={{ fontSize: '12px', color: '#f87171', padding: '4px 0' }}>
                        ⚠️ Penalty: ₹{p.amount.toLocaleString()} — {p.reason}
                      </div>
                    ))}
                  </div>
                )}

                {/* Stops with Delivery Form */}
                <div style={{ display: 'grid', gap: '12px' }}>
                  {trip.stops?.map((stop, i) => (
                    <div key={stop.id} style={{ padding: '16px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', borderLeft: `3px solid ${stop.delivery ? 'var(--accent-green)' : 'var(--accent-amber)'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: stop.delivery ? '0' : '12px' }}>
                        <div>
                          <span style={{ fontSize: '13px', fontWeight: 700 }}>Stop {i + 1}: {stop.request?.vendor?.name}</span>
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '8px' }}>
                            {stop.request?.requestType} • {stop.request?.weight}T
                          </span>
                        </div>
                        {stop.delivery && (
                          <span style={{ fontSize: '12px', color: 'var(--accent-green)', fontWeight: 600 }}>
                            ✅ Delivered {stop.delivery.deliveredQty}T
                          </span>
                        )}
                      </div>
                      {!stop.delivery && (
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                          <div style={{ flex: 1 }}>
                            <input
                              type="number"
                              className="form-input"
                              placeholder={`Qty (${stop.request?.weight}T)`}
                              step="0.1"
                              value={deliveryForm[stop.id]?.deliveredQty || ''}
                              onChange={e => updateDeliveryForm(stop.id, 'deliveredQty', e.target.value)}
                              style={{ fontSize: '12px', padding: '8px 10px' }}
                            />
                          </div>
                          <div style={{ flex: 1 }}>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Received By"
                              value={deliveryForm[stop.id]?.receivedBy || ''}
                              onChange={e => updateDeliveryForm(stop.id, 'receivedBy', e.target.value)}
                              style={{ fontSize: '12px', padding: '8px 10px' }}
                            />
                          </div>
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleDelivery(trip.id, stop.id, stop.request?.vendorId)}
                            disabled={loading === stop.id}
                          >
                            <Camera size={14} /> Record
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Completed Trips */}
      {completedTrips.length > 0 && (
        <>
          <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
            Completed Trips ({completedTrips.length})
          </h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Trip #</th>
                  <th>Route</th>
                  <th>Vehicle</th>
                  <th>Stops</th>
                  <th>Est. Cost</th>
                  <th>Actual Cost</th>
                  <th>Completed</th>
                </tr>
              </thead>
              <tbody>
                {completedTrips.map(trip => (
                  <tr key={trip.id}>
                    <td>{trip.tripNumber}</td>
                    <td>{trip.route?.name}</td>
                    <td>{trip.vehicle?.number || trip.vehicleType?.label}</td>
                    <td>{trip.stops?.length}</td>
                    <td>₹{(trip.estimatedCost || 0).toLocaleString()}</td>
                    <td>₹{(trip.actualCost || 0).toLocaleString()}</td>
                    <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{trip.completedAt ? new Date(trip.completedAt).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
