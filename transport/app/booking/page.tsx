'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useTransport, Trip, Vehicle } from '../store/TransportContext';
import { useToast } from '../components/Toast';
import { 
  Truck, Check, Search, Filter, ArrowRight, MapPin, 
  ChevronRight, Calendar, Weight, BarChart3, Clock,
  MoreVertical, ShieldCheck, Zap
} from 'lucide-react';

export default function BookingPage() {
  const { 
    trips, vehicles, fetchTrips, fetchVehicles, 
    assignVehicle, dispatchTrip, currentUser 
  } = useTransport();
  
  const toast = useToast();
  const [loading, setLoading] = useState<string | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PENDING' | 'ASSIGNED'>('ALL');

  useEffect(() => {
    // If transport admin, only fetch their trips
    const filters: any = { status: 'APPROVED,IN_PROGRESS' };
    if (currentUser?.role === 'TRANSPORT' && currentUser.transporterId) {
      filters.transporterId = currentUser.transporterId;
    }
    fetchTrips(filters);
    
    // Fetch vehicles (filtered by transporter if role is TRANSPORT)
    fetchVehicles(currentUser?.role === 'TRANSPORT' ? currentUser.transporterId : undefined);
  }, [fetchTrips, fetchVehicles, currentUser]);

  const filteredTrips = useMemo(() => {
    return trips.filter(trip => {
      const matchesSearch = trip.tripNumber.toLowerCase().includes(search.toLowerCase()) ||
                          trip.route?.name.toLowerCase().includes(search.toLowerCase()) ||
                          trip.transporter?.name.toLowerCase().includes(search.toLowerCase());
      
      const isAssigned = !!trip.vehicleId;
      const matchesFilter = filterStatus === 'ALL' || 
                           (filterStatus === 'PENDING' && !isAssigned) ||
                           (filterStatus === 'ASSIGNED' && isAssigned);
      
      return matchesSearch && matchesFilter;
    });
  }, [trips, search, filterStatus]);

  const stats = useMemo(() => {
    const pending = trips.filter(t => !t.vehicleId).length;
    const assigned = trips.filter(t => t.vehicleId && t.status === 'APPROVED').length;
    const inProgress = trips.filter(t => t.status === 'IN_PROGRESS').length;
    return { pending, assigned, inProgress };
  }, [trips]);

  const handleAssign = async (tripId: string) => {
    const vehicleId = selectedVehicle[tripId];
    if (!vehicleId) {
      toast.error('Please select a vehicle');
      return;
    }
    setLoading(tripId);
    try {
      await assignVehicle(tripId, vehicleId);
      toast.success('Vehicle assigned successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Assignment failed');
    }
    setLoading(null);
  };

  const handleDispatch = async (tripId: string) => {
    setLoading(tripId);
    try {
      await dispatchTrip(tripId);
      toast.success('Trip dispatched! Tracking active.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Dispatch failed');
    }
    setLoading(null);
  };

  return (
    <div className="slide-up" style={{ paddingBottom: '40px' }}>
      {/* Premium Header */}
      <div className="page-header" style={{ marginBottom: '32px' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Zap size={28} style={{ color: 'var(--accent-blue)' }} /> 
            Fleet Dispatch Control
          </h1>
          <p>Assign assets and monitor execution milestones for approved shipments.</p>
        </div>
        
        {currentUser?.role === 'TRANSPORT' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', background: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent-purple)', borderRadius: '12px', fontSize: '14px', fontWeight: 600 }}>
            <ShieldCheck size={18} />
            Transport Admin: {currentUser.name}
          </div>
        )}
      </div>

      {/* Stats Overview */}
      <div className="stat-grid" style={{ marginBottom: '32px' }}>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444' }}>
            <Clock size={20} />
          </div>
          <div className="stat-card-value">{stats.pending}</div>
          <div className="stat-card-label">Pending Assignment</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)' }}>
            <Truck size={20} />
          </div>
          <div className="stat-card-value">{stats.assigned}</div>
          <div className="stat-card-label">Ready for Dispatch</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--accent-green)' }}>
            <Zap size={20} />
          </div>
          <div className="stat-card-value">{stats.inProgress}</div>
          <div className="stat-card-label">In Execution</div>
        </div>
      </div>

      {/* Modern Control Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            className="form-input" 
            placeholder="Search Trip ID, Route, or Transporter..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            style={{ paddingLeft: '48px', height: '48px', borderRadius: '14px', background: '#fff', border: '1px solid var(--border-light)' }} 
          />
        </div>
        <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-tertiary)', padding: '4px', borderRadius: '12px' }}>
          {(['ALL', 'PENDING', 'ASSIGNED'] as const).map(s => (
            <button 
              key={s}
              onClick={() => setFilterStatus(s)}
              style={{ 
                padding: '8px 20px', fontSize: '13px', fontWeight: 600, border: 'none', borderRadius: '10px', cursor: 'pointer',
                background: filterStatus === s ? '#fff' : 'transparent',
                color: filterStatus === s ? 'var(--text-primary)' : 'var(--text-secondary)',
                boxShadow: filterStatus === s ? 'var(--shadow-sm)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* High-Density Trip Cards */}
      {filteredTrips.length === 0 ? (
        <div className="card empty-state" style={{ padding: '80px 40px', background: '#fff' }}>
          <div className="empty-state-icon" style={{ width: '80px', height: '80px', background: 'var(--bg-tertiary)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '24px', marginBottom: '24px' }}>
            <Truck size={40} />
          </div>
          <h3 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>Operational Horizon Clear</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '320px' }}>No trips matching your criteria were found. Once trips are consolidated and approved, they appear here for asset scheduling.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '24px' }}>
          {filteredTrips.map(trip => (
            <div key={trip.id} className="card transition-all" style={{ overflow: 'hidden', border: '1px solid var(--border-light)', boxShadow: 'vvar(--shadow-sm)', background: '#fff' }}>
              {/* Card Header: Identifiers & Status */}
              <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(to right, #ffffff, var(--bg-tertiary))' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-blue)', fontWeight: 800, border: '1px solid var(--border-light)' }}>
                    {trip.tripNumber.split('-')[1]}
                  </div>
                  <div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>{trip.tripNumber}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={12} /> Dispatched on 11 Apr 2026
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span className={`badge badge-${trip.status.toLowerCase()}`} style={{ fontSize: '11px', padding: '4px 12px' }}>
                    {trip.status}
                  </span>
                  {trip.utilization >= 90 ? (
                    <span style={{ fontSize: '10px', fontWeight: 700, background: 'rgba(34, 197, 94, 0.1)', color: 'var(--accent-green)', padding: '4px 8px', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <BarChart3 size={10} /> OPTIMIZED
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Card Body: Route & Load Details */}
              <div style={{ padding: '24px', display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr', gap: '32px' }}>
                {/* Route Visualization */}
                <div>
                  <h4 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '16px', letterSpacing: '0.05em' }}>Route Blueprint</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-blue)' }}></div>
                      <div style={{ width: '2px', height: '40px', background: 'repeating-linear-gradient(to bottom, var(--accent-blue), var(--accent-blue) 4px, transparent 4px, transparent 8px)' }}></div>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', border: '2px solid var(--accent-blue)', background: '#fff' }}></div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ marginBottom: '20px' }}>
                        <div style={{ fontSize: '14px', fontWeight: 700 }}>Origin Terminal</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Central Loading Hub</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: 700 }}>{trip.route?.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{trip.stops?.length} Scheduled Drops</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Load & Logistics Info */}
                <div>
                  <h4 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '16px', letterSpacing: '0.05em' }}>Logistics Payload</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Gross Weight</div>
                      <div style={{ fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Weight size={16} className="text-blue" /> {trip.totalWeight} Tons
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Asset Match</div>
                      <div style={{ fontSize: '15px', fontWeight: 700 }}>{trip.vehicleType?.label}</div>
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Volume Utilization</div>
                      <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden', marginBottom: '4px' }}>
                        <div style={{ width: `${trip.utilization}%`, height: '100%', background: trip.utilization > 90 ? 'var(--accent-green)' : 'var(--accent-blue)' }}></div>
                      </div>
                      <div style={{ fontSize: '12px', fontWeight: 600, textAlign: 'right' }}>{trip.utilization}% Capacity</div>
                    </div>
                  </div>
                </div>

                {/* Transporter Info */}
                <div style={{ borderLeft: '1px solid var(--border-light)', paddingLeft: '32px' }}>
                  <h4 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '16px', letterSpacing: '0.05em' }}>Partner Entity</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-blue)', fontWeight: 800, fontSize: '12px' }}>
                      {trip.transporter?.name.substring(0, 1)}
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: 700 }}>{trip.transporter?.name}</div>
                  </div>
                   <div style={{ padding: '10px', background: 'var(--bg-tertiary)', borderRadius: '8px', fontSize: '12px' }}>
                    <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Fleet Assignment Policy</div>
                    <div style={{ fontWeight: 600 }}>Exclusive Route Holder</div>
                  </div>
                </div>
              </div>

              {/* Assignment Footer */}
              <div style={{ padding: '20px 24px', background: 'var(--bg-tertiary)', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {trip.vehicleId ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#fff', border: '1px solid var(--accent-green)', color: 'var(--accent-green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Truck size={20} />
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Assigned Vehicle</div>
                        <div style={{ fontSize: '15px', fontWeight: 700 }}>{trip.vehicle?.number} — {trip.vehicle?.make} {trip.vehicle?.model}</div>
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>On-board Driver</div>
                      <div style={{ fontSize: '14px', fontWeight: 600 }}>{trip.vehicle?.driverName || 'Not Appointed'}</div>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, maxWidth: '600px' }}>
                    <div style={{ flex: 1, position: 'relative' }}>
                       <Truck size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                       <select 
                        className="form-input" 
                        style={{ paddingLeft: '36px', height: '40px', fontSize: '13px', background: '#fff' }}
                        value={selectedVehicle[trip.id] || ''}
                        onChange={e => setSelectedVehicle(prev => ({ ...prev, [trip.id]: e.target.value }))}
                       >
                        <option value="">Select compatible vehicle from fleet...</option>
                        {vehicles
                          .filter(v => v.transporterId === trip.transporterId)
                          .map(v => (
                            <option key={v.id} value={v.id}>{v.number} ({v.vehicleType?.capacity}T - {v.make})</option>
                          ))}
                       </select>
                    </div>
                    {vehicles.filter(v => v.transporterId === trip.transporterId).length === 0 && (
                      <span style={{ fontSize: '12px', color: '#ef4444' }}>No vehicles registered for this partner.</span>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '12px' }}>
                   {!trip.vehicleId ? (
                    <button 
                      className="btn btn-primary" 
                      style={{ padding: '0 24px', height: '40px' }}
                      onClick={() => handleAssign(trip.id)}
                      disabled={loading === trip.id || !selectedVehicle[trip.id]}
                    >
                      {loading === trip.id ? 'Securing...' : 'Secure Asset'}
                    </button>
                   ) : trip.status === 'APPROVED' ? (
                    <button 
                      className="btn btn-primary" 
                      style={{ padding: '0 24px', height: '40px', background: 'var(--accent-blue)' }}
                      onClick={() => handleDispatch(trip.id)}
                      disabled={loading === trip.id}
                    >
                       <Zap size={14} /> {loading === trip.id ? 'Dispatching...' : 'Dispatch Now'}
                    </button>
                   ) : (
                    <button className="btn btn-outline" style={{ height: '40px', borderColor: 'var(--accent-green)', color: 'var(--accent-green)', cursor: 'default' }}>
                      <Check size={14} /> LIVE EXECUTION
                    </button>
                   )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
