'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useTransport } from '../../store/TransportContext';
import { useToast } from '../../components/Toast';
import ConfirmDialog from '../../components/ConfirmDialog';
import { Plus, Pencil, Trash2, X, Save, Route as RouteIcon, Search, MapPin, ArrowUpDown, ArrowUp, ArrowDown, AlertCircle, IndianRupee, Truck } from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

type SortField = 'name' | 'source' | 'destination';
type SortDirection = 'asc' | 'desc';

interface FormErrors {
  name?: string;
  source?: string;
  destination?: string;
}

export default function RoutesPage() {
  const { routes, vehicleTypes, fetchRoutes, fetchVehicleTypes } = useTransport();
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pageLoading, setPageLoading] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', source: '', destination: '', prices: {} as Record<string, number> });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  // Sorting state
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  
  // Delete confirmation dialog
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; routeId: string; routeName: string }>({
    isOpen: false,
    routeId: '',
    routeName: '',
  });

  const parsePrices = (route: (typeof routes)[number]) => {
    if (route.prices && typeof route.prices === 'object') return route.prices as Record<string, number>;
    try {
      return JSON.parse(route.priceJson || '{}') as Record<string, number>;
    } catch {
      return {};
    }
  };

  const loadPage = async () => {
    setPageLoading(true);
    setPageError(null);
    try {
      await Promise.all([fetchRoutes(), fetchVehicleTypes()]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load routes';
      setPageError(message);
      toast.error(message);
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchRoutes, fetchVehicleTypes]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search), 200);
    return () => window.clearTimeout(t);
  }, [search]);

  // Stats calculation
  const stats = useMemo(() => {
    const sources = new Set(routes.map(r => r.source));
    const destinations = new Set(routes.map(r => r.destination));
    const routesWithPricing = routes.filter(r => {
      const prices = parsePrices(r);
      return Object.keys(prices).length > 0;
    });
    const allPrices = routes.flatMap(r => {
      const prices = parsePrices(r);
      return Object.values(prices);
    });
    const avgPrice = allPrices.length > 0 ? allPrices.reduce((a, b) => a + b, 0) / allPrices.length : 0;
    
    return {
      total: routes.length,
      sources: sources.size,
      destinations: destinations.size,
      withPricing: routesWithPricing.length,
      avgPrice: Math.round(avgPrice),
    };
  }, [routes]);

  const validateField = (field: string, value: string): string | undefined => {
    switch (field) {
      case 'name':
        if (!value.trim()) return 'Route name is required';
        if (value.length < 2) return 'Name must be at least 2 characters';
        break;
      case 'source':
        if (!value.trim()) return 'Source city is required';
        break;
      case 'destination':
        if (!value.trim()) return 'Destination city is required';
        break;
    }
    return undefined;
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {
      name: validateField('name', form.name),
      source: validateField('source', form.source),
      destination: validateField('destination', form.destination),
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some(Boolean);
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(prev => ({ ...prev, [field]: validateField(field, form[field as keyof typeof form] as string) }));
  };

  const resetForm = () => {
    setForm({ name: '', source: '', destination: '', prices: {} });
    setEditing(null);
    setShowForm(false);
    setErrors({});
    setTouched({});
  };

  const startEdit = (r: typeof routes[0]) => {
    const prices = parsePrices(r);
    setForm({ name: r.name, source: r.source, destination: r.destination, prices });
    setEditing(r.id);
    setShowForm(true);
    setErrors({});
    setTouched({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the form errors');
      return;
    }
    setLoading(true);
    try {
      const url = editing ? `${API}/routes/${editing}` : `${API}/routes`;
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
      await fetchRoutes();
      resetForm();
      toast.success(editing ? 'Route updated successfully' : 'Route created successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save route');
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    const { routeId } = deleteDialog;
    setDeleteLoading(routeId);
    try {
      const res = await fetch(`${API}/routes/${routeId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      await fetchRoutes();
      toast.success('Route deactivated successfully');
    } catch (err) {
      toast.error('Failed to deactivate route');
    }
    setDeleteLoading(null);
    setDeleteDialog({ isOpen: false, routeId: '', routeName: '' });
  };

  const confirmDelete = (r: typeof routes[0]) => {
    setDeleteDialog({ isOpen: true, routeId: r.id, routeName: r.name });
  };

  const setPrice = (label: string, value: string) => {
    setForm(p => ({
      ...p,
      prices: { ...p.prices, [label]: value ? parseFloat(value) : 0 },
    }));
  };

  // Sorting logic
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown size={12} style={{ opacity: 0.4, marginLeft: '4px' }} />;
    return sortDirection === 'asc' 
      ? <ArrowUp size={12} style={{ marginLeft: '4px', color: 'var(--accent-blue)' }} />
      : <ArrowDown size={12} style={{ marginLeft: '4px', color: 'var(--accent-blue)' }} />;
  };

  const filteredAndSorted = useMemo(() => {
    const filtered = routes.filter(r =>
      r.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      r.source.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      r.destination.toLowerCase().includes(debouncedSearch.toLowerCase())
    );
    
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField] || '';
      const bVal = b[sortField] || '';
      const cmp = aVal.toLowerCase().localeCompare(bVal.toLowerCase());
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [routes, debouncedSearch, sortField, sortDirection]);

  const getInputClass = (field: string) => {
    const hasError = touched[field] && errors[field as keyof FormErrors];
    return `form-input ${hasError ? 'error' : ''}`;
  };

  return (
    <div className="slide-up">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1>Routes</h1>
          <p>Manage transport routes and pricing · <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{routes.length}</span> total</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }} disabled={pageLoading}>
          <Plus size={16} /> Add Route
        </button>
      </div>

      {pageError && (
        <div className="card" style={{ marginBottom: '16px', border: '1px solid rgba(239, 68, 68, 0.25)', background: 'rgba(239, 68, 68, 0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertCircle size={16} style={{ color: '#ef4444' }} />
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>{pageError}</div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={loadPage} disabled={pageLoading}>
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="stat-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-green)' }}>
            <RouteIcon size={20} />
          </div>
          <div className="stat-card-value">{stats.total}</div>
          <div className="stat-card-label">Total Routes</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)' }}>
            <MapPin size={20} />
          </div>
          <div className="stat-card-value">{stats.sources}</div>
          <div className="stat-card-label">Source Cities</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(168, 85, 247, 0.1)', color: 'var(--accent-purple)' }}>
            <MapPin size={20} />
          </div>
          <div className="stat-card-value">{stats.destinations}</div>
          <div className="stat-card-label">Destinations</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-amber)' }}>
            <IndianRupee size={20} />
          </div>
          <div className="stat-card-value">Rs {stats.avgPrice.toLocaleString()}</div>
          <div className="stat-card-label">Avg. Price</div>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div style={{ marginBottom: '24px', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
          <div style={{ padding: '14px 20px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <RouteIcon size={15} /> {editing ? 'Edit Route' : 'New Route'}
            </h3>
            <button onClick={resetForm} aria-label="Close form" style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'rgba(255,255,255,0.9)', cursor: 'pointer', padding: '6px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}><X size={16} /></button>
          </div>
          <div style={{ padding: '24px', background: '#fff' }}>
            <form onSubmit={handleSubmit} noValidate>
              <div className="grid-3" style={{ gap: '20px' }}>
                {/* Route Name */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Route Name *</label>
                  <input 
                    className={getInputClass('name')} 
                    value={form.name} 
                    onChange={e => { setForm(p => ({ ...p, name: e.target.value })); if (touched.name) setErrors(prev => ({ ...prev, name: validateField('name', e.target.value) })); }}
                    onBlur={() => handleBlur('name')}
                    placeholder="e.g. Mumbai-Pune Express" 
                    aria-label="Route name"
                  />
                  {touched.name && errors.name && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.name}</div>}
                </div>
                
                {/* Source */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Source *</label>
                  <input 
                    className={getInputClass('source')} 
                    value={form.source} 
                    onChange={e => { setForm(p => ({ ...p, source: e.target.value })); if (touched.source) setErrors(prev => ({ ...prev, source: validateField('source', e.target.value) })); }}
                    onBlur={() => handleBlur('source')}
                    placeholder="Origin city" 
                    aria-label="Source"
                  />
                  {touched.source && errors.source && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.source}</div>}
                </div>
                
                {/* Destination */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Destination *</label>
                  <input 
                    className={getInputClass('destination')} 
                    value={form.destination} 
                    onChange={e => { setForm(p => ({ ...p, destination: e.target.value })); if (touched.destination) setErrors(prev => ({ ...prev, destination: validateField('destination', e.target.value) })); }}
                    onBlur={() => handleBlur('destination')}
                    placeholder="Destination city" 
                    aria-label="Destination"
                  />
                  {touched.destination && errors.destination && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.destination}</div>}
                </div>
              </div>

              {/* Price per vehicle type - Enhanced UI */}
              {vehicleTypes.length > 0 && (
                <div style={{ marginTop: '24px', padding: '20px', background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <IndianRupee size={16} style={{ color: 'var(--accent-green)' }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', display: 'block' }}>Vehicle Pricing</label>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Set prices per vehicle type</span>
                      </div>
                    </div>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--bg-tertiary)', padding: '4px 10px', borderRadius: '6px' }}>
                      {Object.values(form.prices).filter(v => v > 0).length} of {vehicleTypes.length} set
                    </span>
                  </div>
                  <div className="grid-4" style={{ gap: '16px' }}>
                    {vehicleTypes.map(vt => {
                      const price = form.prices[vt.label] || 0;
                      const hasPrice = price > 0;
                      return (
                        <div key={vt.id} style={{ position: 'relative' }}>
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'space-between',
                            marginBottom: '6px',
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Truck size={14} style={{ color: hasPrice ? 'var(--accent-green)' : 'var(--text-muted)' }} />
                              <span style={{ fontSize: '12px', fontWeight: 600, color: hasPrice ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{vt.label}</span>
                            </div>
                            <span style={{ fontSize: '10px', color: 'var(--text-muted)', background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '4px' }}>{vt.capacity}T</span>
                          </div>
                          <div style={{ position: 'relative' }}>
                            <IndianRupee size={12} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                            <input
                              type="number"
                              className="form-input"
                              placeholder="0"
                              value={form.prices[vt.label] || ''}
                              onChange={e => setPrice(vt.label, e.target.value)}
                              aria-label={`Price for ${vt.label}`}
                              style={{ 
                                paddingLeft: '32px',
                                background: hasPrice ? '#fff' : 'var(--bg-tertiary)',
                                borderColor: hasPrice ? 'var(--accent-green)' : 'var(--border)',
                                fontWeight: hasPrice ? 600 : 400,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
                <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel</button>
                <button type="submit" className="btn btn-success" disabled={loading}>
                  {loading ? (
                    <>
                      <span style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={14} /> {editing ? 'Update Route' : 'Create Route'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div style={{ marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1', maxWidth: '400px' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="form-input" placeholder="Search routes by name, source, destination..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '36px' }} aria-label="Search routes" />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-tertiary)', fontSize: '12px' }}>
          <span>{filteredAndSorted.length} of {routes.length} routes</span>
          {pageLoading && (
            <span style={{ width: '12px', height: '12px', border: '2px solid rgba(255,255,255,0.25)', borderTopColor: 'var(--text-muted)', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' }} aria-label="Loading" />
          )}
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('name')}>
                Route Name <SortIcon field="name" />
              </th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('source')}>
                Source <SortIcon field="source" />
              </th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('destination')}>
                Destination <SortIcon field="destination" />
              </th>
              <th>Vehicle Pricing</th>
              <th style={{ width: '100px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
                <RouteIcon size={28} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.3 }} />
                {debouncedSearch ? 'No matching routes found' : 'No routes yet. Click "Add Route" to get started.'}
              </td></tr>
            ) : (
              filteredAndSorted.map(r => {
                const prices = parsePrices(r);
                const priceCount = Object.keys(prices).length;
                return (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <RouteIcon size={14} style={{ color: 'var(--accent-green)' }} />
                        </div>
                        {r.name}
                      </div>
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} style={{ color: 'var(--accent-green)' }} />
                        <span style={{ fontWeight: 500 }}>{r.source}</span>
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} style={{ color: 'var(--accent-red)' }} />
                        <span style={{ fontWeight: 500 }}>{r.destination}</span>
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {Object.entries(prices).map(([k, v]) => (
                          <span key={k} style={{ 
                            fontSize: '11px', 
                            padding: '4px 10px', 
                            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(16, 185, 129, 0.04) 100%)', 
                            border: '1px solid rgba(16, 185, 129, 0.15)', 
                            borderRadius: '6px', 
                            color: '#059669', 
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}>
                            <Truck size={10} />
                            {k}: Rs{Number(v).toLocaleString()}
                          </span>
                        ))}
                        {priceCount === 0 && (
                          <span style={{ 
                            color: 'var(--text-muted)', 
                            fontSize: '12px', 
                            fontStyle: 'italic',
                            background: 'var(--bg-tertiary)',
                            padding: '4px 10px',
                            borderRadius: '6px',
                          }}>
                            No pricing set
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => startEdit(r)} title="Edit route" aria-label="Edit route">
                          <Pencil size={13} />
                        </button>
                        <button 
                          className="btn btn-ghost btn-sm" 
                          style={{ color: deleteLoading === r.id ? 'var(--text-muted)' : '#ef4444' }} 
                          onClick={() => confirmDelete(r)} 
                          disabled={deleteLoading === r.id}
                          title="Deactivate route"
                          aria-label="Deactivate route"
                        >
                          {deleteLoading === r.id ? (
                            <span style={{ width: '13px', height: '13px', border: '2px solid var(--border)', borderTopColor: '#ef4444', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' }} />
                          ) : (
                            <Trash2 size={13} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Deactivate Route"
        message={`Are you sure you want to deactivate "${deleteDialog.routeName}"? This action cannot be undone.`}
        confirmLabel="Deactivate"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ isOpen: false, routeId: '', routeName: '' })}
        loading={deleteLoading === deleteDialog.routeId}
      />
    </div>
  );
}
