'use client';
import React, { useEffect, useState } from 'react';
import { useTransport } from '../store/TransportContext';
import { PackageCheck, Truck, MapPin } from 'lucide-react';

export default function DispatchPage() {
  const { trips, fetchTrips, dispatchTrip } = useTransport();
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  // Show approved trips with vehicle assigned + in-progress trips
  const dispatchableTrips = trips.filter(t => t.status === 'APPROVED' && t.vehicleId);
  const inProgressTrips = trips.filter(t => t.status === 'IN_PROGRESS');

  const handleDispatch = async (tripId: string) => {
    setLoading(tripId);
    try {
      await dispatchTrip(tripId);
      await fetchTrips();
    } catch (err) { alert(err instanceof Error ? err.message : 'Error'); }
    setLoading(null);
  };

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Dispatch</h1>
          <p>Send vehicles out for pickup and delivery</p>
        </div>
      </div>

      {/* Ready to Dispatch */}
      <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
        Ready to Dispatch ({dispatchableTrips.length})
      </h3>

      {dispatchableTrips.length === 0 ? (
        <div className="card empty-state" style={{ marginBottom: '32px' }}>
          <div className="empty-state-icon"><PackageCheck size={28} /></div>
          <h3>No Trips Ready for Dispatch</h3>
          <p>Assign vehicles to approved trips first</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px', marginBottom: '32px' }}>
          {dispatchableTrips.map(trip => (
            <div key={trip.id} className="card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '18px', fontWeight: 800, marginBottom: '12px' }}>{trip.tripNumber}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Route</span>{trip.route?.name}</div>
                    <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Vehicle</span>{trip.vehicle?.number || '-'}</div>
                    <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Type</span>{trip.vehicleType?.label}</div>
                    <div><span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Stops</span>{trip.stops?.length}</div>
                  </div>
                </div>
                <button className="btn btn-success" onClick={() => handleDispatch(trip.id)} disabled={loading === trip.id}>
                  <Truck size={16} /> {loading === trip.id ? 'Dispatching...' : 'Dispatch Now'}
                </button>
              </div>

              {/* Route Timeline */}
              <div className="route-timeline" style={{ marginTop: '16px' }}>
                {trip.stops?.map((stop, i) => (
                  <div key={stop.id} className="route-stop">
                    <div className="route-stop-dot" style={{ background: 'var(--accent-blue)', borderColor: 'var(--accent-blue)', color: 'white' }}>
                      {i + 1}
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{stop.request?.vendor?.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {stop.request?.requestType} • {stop.request?.weight}T
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* In Progress */}
      {inProgressTrips.length > 0 && (
        <>
          <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>
            <MapPin size={14} style={{ display: 'inline', marginRight: '6px' }} />
            In Progress ({inProgressTrips.length})
          </h3>
          <div style={{ display: 'grid', gap: '16px' }}>
            {inProgressTrips.map(trip => (
              <div key={trip.id} className="card" style={{ padding: '20px', borderLeft: '3px solid var(--accent-green)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '15px', fontWeight: 700 }}>{trip.tripNumber}</span>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '12px' }}>
                      {trip.route?.name} • {trip.vehicle?.number} • {trip.stops?.length} stops
                    </span>
                  </div>
                  <span className="badge badge-in-progress">IN PROGRESS</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
