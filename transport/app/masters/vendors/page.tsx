'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useTransport } from '../../store/TransportContext';
import { useToast } from '../../components/Toast';
import ConfirmDialog from '../../components/ConfirmDialog';
import { Plus, Pencil, Trash2, X, Save, Building2, Search, ArrowUpDown, ArrowUp, ArrowDown, MapPin, Phone, Mail, AlertCircle } from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

type SortField = 'name' | 'city' | 'code' | 'location';
type SortDirection = 'asc' | 'desc';

interface FormErrors {
  name?: string;
  address?: string;
  city?: string;
  email?: string;
}

export default function VendorsPage() {
  const { vendors, fetchVendors } = useTransport();
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', address: '', city: '', location: '', contact: '', email: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  // Sorting state
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  
  // Delete confirmation dialog
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; vendorId: string; vendorName: string }>({
    isOpen: false,
    vendorId: '',
    vendorName: '',
  });

  useEffect(() => { fetchVendors(); }, [fetchVendors]);

  // Stats calculation
  const stats = useMemo(() => {
    const cities = new Set(vendors.map(v => v.city));
    const locations = new Set(vendors.map(v => v.location).filter(Boolean));
    return {
      total: vendors.length,
      cities: cities.size,
      locations: locations.size,
      withContact: vendors.filter(v => v.contact).length,
    };
  }, [vendors]);

  const validateField = (field: string, value: string): string | undefined => {
    switch (field) {
      case 'name':
        if (!value.trim()) return 'Vendor name is required';
        if (value.length < 2) return 'Name must be at least 2 characters';
        break;
      case 'address':
        if (!value.trim()) return 'Address is required';
        break;
      case 'city':
        if (!value.trim()) return 'City is required';
        break;
      case 'email':
        if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
        break;
    }
    return undefined;
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {
      name: validateField('name', form.name),
      address: validateField('address', form.address),
      city: validateField('city', form.city),
      email: validateField('email', form.email),
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some(Boolean);
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(prev => ({ ...prev, [field]: validateField(field, form[field as keyof typeof form]) }));
  };

  const resetForm = () => {
    setForm({ name: '', address: '', city: '', location: '', contact: '', email: '' });
    setEditing(null);
    setShowForm(false);
    setErrors({});
    setTouched({});
  };

  const startEdit = (v: typeof vendors[0]) => {
    setForm({ name: v.name, address: v.address, city: v.city, location: v.location || '', contact: v.contact || '', email: '' });
    setEditing(v.id);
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
      const url = editing ? `${API}/vendors/${editing}` : `${API}/vendors`;
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
      await fetchVendors();
      resetForm();
      toast.success(editing ? 'Vendor updated successfully' : 'Vendor created successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save vendor');
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    const { vendorId } = deleteDialog;
    setDeleteLoading(vendorId);
    try {
      const res = await fetch(`${API}/vendors/${vendorId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      await fetchVendors();
      toast.success('Vendor deactivated successfully');
    } catch (err) {
      toast.error('Failed to deactivate vendor');
    }
    setDeleteLoading(null);
    setDeleteDialog({ isOpen: false, vendorId: '', vendorName: '' });
  };

  const confirmDelete = (v: typeof vendors[0]) => {
    setDeleteDialog({ isOpen: true, vendorId: v.id, vendorName: v.name });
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
    const filtered = vendors.filter(v =>
      v.name.toLowerCase().includes(search.toLowerCase()) ||
      v.city.toLowerCase().includes(search.toLowerCase()) ||
      (v.code || '').toLowerCase().includes(search.toLowerCase()) ||
      (v.location || '').toLowerCase().includes(search.toLowerCase())
    );
    
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField] || '';
      const bVal = b[sortField] || '';
      const cmp = aVal.toLowerCase().localeCompare(bVal.toLowerCase());
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [vendors, search, sortField, sortDirection]);

  const getInputClass = (field: string) => {
    const hasError = touched[field] && errors[field as keyof FormErrors];
    return `form-input ${hasError ? 'error' : ''}`;
  };

  return (
    <div className="slide-up">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1>Vendors</h1>
          <p>Manage vendor master data · <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{vendors.length}</span> total</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus size={16} /> Add Vendor
        </button>
      </div>

      {/* Stats Cards */}
      <div className="stat-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)' }}>
            <Building2 size={20} />
          </div>
          <div className="stat-card-value">{stats.total}</div>
          <div className="stat-card-label">Total Vendors</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--accent-green)' }}>
            <MapPin size={20} />
          </div>
          <div className="stat-card-value">{stats.cities}</div>
          <div className="stat-card-label">Cities Covered</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(168, 85, 247, 0.1)', color: 'var(--accent-purple)' }}>
            <MapPin size={20} />
          </div>
          <div className="stat-card-value">{stats.locations}</div>
          <div className="stat-card-label">Zones / Locations</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-amber)' }}>
            <Phone size={20} />
          </div>
          <div className="stat-card-value">{stats.withContact}</div>
          <div className="stat-card-label">With Contact Info</div>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div style={{ marginBottom: '24px', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', boxShadow: 'var(--shadow-md)' }}>
          <div style={{ padding: '14px 20px', background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Building2 size={15} /> {editing ? 'Edit Vendor' : 'New Vendor'}
            </h3>
            <button onClick={resetForm} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'rgba(255,255,255,0.9)', cursor: 'pointer', padding: '6px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}><X size={16} /></button>
          </div>
          <div style={{ padding: '24px', background: '#fff' }}>
            <form onSubmit={handleSubmit} noValidate>
              <div className="grid-3" style={{ gap: '20px' }}>
                {/* Name */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Name *</label>
                  <input 
                    className={getInputClass('name')} 
                    value={form.name} 
                    onChange={e => { setForm(p => ({ ...p, name: e.target.value })); if (touched.name) setErrors(prev => ({ ...prev, name: validateField('name', e.target.value) })); }}
                    onBlur={() => handleBlur('name')}
                    placeholder="Vendor name" 
                  />
                  {touched.name && errors.name && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.name}</div>}
                </div>
                
                {/* City */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">City *</label>
                  <input 
                    className={getInputClass('city')} 
                    value={form.city} 
                    onChange={e => { setForm(p => ({ ...p, city: e.target.value })); if (touched.city) setErrors(prev => ({ ...prev, city: validateField('city', e.target.value) })); }}
                    onBlur={() => handleBlur('city')}
                    placeholder="City" 
                  />
                  {touched.city && errors.city && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.city}</div>}
                </div>
                
                {/* Address */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Address *</label>
                  <input 
                    className={getInputClass('address')} 
                    value={form.address} 
                    onChange={e => { setForm(p => ({ ...p, address: e.target.value })); if (touched.address) setErrors(prev => ({ ...prev, address: validateField('address', e.target.value) })); }}
                    onBlur={() => handleBlur('address')}
                    placeholder="Full address" 
                  />
                  {touched.address && errors.address && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.address}</div>}
                </div>
                
                {/* Location */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Location / Zone</label>
                  <input className="form-input" value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} placeholder="Zone or area" />
                  <div className="form-hint">Optional zone or area classification</div>
                </div>
                
                {/* Contact */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Contact</label>
                  <input className="form-input" value={form.contact} onChange={e => setForm(p => ({ ...p, contact: e.target.value }))} placeholder="Phone number" />
                </div>
                
                {/* Email */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Email</label>
                  <input 
                    type="email"
                    className={getInputClass('email')} 
                    value={form.email} 
                    onChange={e => { setForm(p => ({ ...p, email: e.target.value })); if (touched.email) setErrors(prev => ({ ...prev, email: validateField('email', e.target.value) })); }}
                    onBlur={() => handleBlur('email')}
                    placeholder="Email address" 
                  />
                  {touched.email && errors.email && <div className="form-error" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}><AlertCircle size={12} /> {errors.email}</div>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
                <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? (
                    <>
                      <span style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={14} /> {editing ? 'Update Vendor' : 'Create Vendor'}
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
          <input className="form-input" placeholder="Search vendors by name, city, code..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '36px' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-tertiary)', fontSize: '12px' }}>
          <span>{filteredAndSorted.length} of {vendors.length} vendors</span>
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('code')}>
                Code <SortIcon field="code" />
              </th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('name')}>
                Name <SortIcon field="name" />
              </th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('city')}>
                City <SortIcon field="city" />
              </th>
              <th>Address</th>
              <th style={{ cursor: 'pointer' }} onClick={() => handleSort('location')}>
                Location <SortIcon field="location" />
              </th>
              <th>Contact</th>
              <th style={{ width: '100px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
                <Building2 size={28} style={{ display: 'block', margin: '0 auto 8px', opacity: 0.3 }} />
                {search ? 'No matching vendors found' : 'No vendors yet. Click "Add Vendor" to get started.'}
              </td></tr>
            ) : (
              filteredAndSorted.map(v => (
                <tr key={v.id}>
                  <td>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--accent-blue)', background: 'rgba(59,130,246,0.08)', padding: '3px 10px', borderRadius: '6px' }}>
                      {v.code || '-'}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600 }}>{v.name}</td>
                  <td>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={12} style={{ color: 'var(--text-muted)' }} />
                      {v.city}
                    </span>
                  </td>
                  <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={v.address}>{v.address}</td>
                  <td>{v.location || '-'}</td>
                  <td>
                    {v.contact ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Phone size={12} style={{ color: 'var(--text-muted)' }} />
                        {v.contact}
                      </span>
                    ) : '-'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => startEdit(v)} title="Edit vendor">
                        <Pencil size={13} />
                      </button>
                      <button 
                        className="btn btn-ghost btn-sm" 
                        style={{ color: deleteLoading === v.id ? 'var(--text-muted)' : '#ef4444' }} 
                        onClick={() => confirmDelete(v)} 
                        disabled={deleteLoading === v.id}
                        title="Deactivate vendor"
                      >
                        {deleteLoading === v.id ? (
                          <span style={{ width: '13px', height: '13px', border: '2px solid var(--border)', borderTopColor: '#ef4444', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' }} />
                        ) : (
                          <Trash2 size={13} />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Deactivate Vendor"
        message={`Are you sure you want to deactivate "${deleteDialog.vendorName}"? This action cannot be undone.`}
        confirmLabel="Deactivate"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ isOpen: false, vendorId: '', vendorName: '' })}
        loading={deleteLoading === deleteDialog.vendorId}
      />
    </div>
  );
}
