'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useTransport } from '../../store/TransportContext';
import { useToast } from '../../components/Toast';
import ConfirmDialog from '../../components/ConfirmDialog';
import { Plus, Pencil, X, Save, Search, ArrowUpDown, ArrowUp, ArrowDown, AlertCircle, Weight, Truck, Trash2 } from 'lucide-react';

type SortField = 'label' | 'capacity';
type SortDirection = 'asc' | 'desc';

interface FormErrors {
  label?: string;
  capacity?: string;
}

export default function VehicleTypesPage() {
  const { 
    vehicleTypes, fetchVehicleTypes, createVehicleType, 
    updateVehicleType, deleteVehicleType 
  } = useTransport();
  
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ label: '', capacity: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  // Delete confirmation dialog
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; id: string; label: string }>({
    isOpen: false,
    id: '',
    label: '',
  });

  // Sorting state
  const [sortField, setSortField] = useState<SortField>('capacity');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  useEffect(() => { fetchVehicleTypes(); }, [fetchVehicleTypes]);

  // Color mapping based on capacity
  const getCapacityColor = (capacity: number) => {
    if (capacity <= 1) return { bg: 'rgba(34, 197, 94, 0.1)', text: '#16a34a', border: 'rgba(34, 197, 94, 0.2)' }; // Green
    if (capacity <= 3) return { bg: 'rgba(59, 130, 246, 0.1)', text: '#2563eb', border: 'rgba(59, 130, 246, 0.2)' }; // Blue
    if (capacity <= 5) return { bg: 'rgba(168, 85, 247, 0.1)', text: '#9333ea', border: 'rgba(168, 85, 247, 0.2)' }; // Purple
    if (capacity <= 10) return { bg: 'rgba(245, 158, 11, 0.1)', text: '#d97706', border: 'rgba(245, 158, 11, 0.2)' }; // Amber
    if (capacity <= 20) return { bg: 'rgba(249, 115, 22, 0.1)', text: '#ea580c', border: 'rgba(249, 115, 22, 0.2)' }; // Orange
    return { bg: 'rgba(239, 68, 68, 0.1)', text: '#dc2626', border: 'rgba(239, 68, 68, 0.2)' }; // Red for heavy
  };

  // Stats calculation
  const stats = useMemo(() => {
    const capacities = vehicleTypes.map(vt => vt.capacity);
    const totalCapacity = capacities.reduce((sum, c) => sum + c, 0);
    const avgCapacity = vehicleTypes.length > 0 ? totalCapacity / vehicleTypes.length : 0;
    const maxCapacity = Math.max(...capacities, 0);
    const minCapacity = capacities.length > 0 ? Math.min(...capacities) : 0;
    
    return {
      total: vehicleTypes.length,
      totalCapacity,
      avgCapacity: Math.round(avgCapacity * 10) / 10,
      maxCapacity,
      minCapacity,
    };
  }, [vehicleTypes]);

  const validateField = (field: string, value: string): string | undefined => {
    switch (field) {
      case 'label':
        if (!value.trim()) return 'Label is required';
        break;
      case 'capacity':
        if (!value.trim()) return 'Capacity is required';
        const num = parseFloat(value);
        if (isNaN(num)) return 'Capacity must be a number';
        if (num <= 0) return 'Capacity must be greater than 0';
        break;
    }
    return undefined;
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {
      label: validateField('label', form.label),
      capacity: validateField('capacity', form.capacity),
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some(Boolean);
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(prev => ({ ...prev, [field]: validateField(field, form[field as keyof typeof form]) }));
  };

  const resetForm = () => {
    setForm({ label: '', capacity: '' });
    setEditing(null);
    setShowForm(false);
    setErrors({});
    setTouched({});
  };

  const startEdit = (vt: typeof vehicleTypes[0]) => {
    setForm({ label: vt.label, capacity: String(vt.capacity) });
    setEditing(vt.id);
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
      if (editing) {
        await updateVehicleType(editing, { ...form, capacity: parseFloat(form.capacity) });
        toast.success('Vehicle type updated');
      } else {
        await createVehicleType({ ...form, capacity: parseFloat(form.capacity) });
        toast.success('Vehicle type created');
      }
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      await deleteVehicleType(deleteDialog.id);
      toast.success('Vehicle type deleted');
      setDeleteDialog({ isOpen: false, id: '', label: '' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    }
    setLoading(false);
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
    const filtered = vehicleTypes.filter(vt =>
      vt.label.toLowerCase().includes(search.toLowerCase())
    );
    
    return [...filtered].sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      if (sortField === 'capacity') {
        return sortDirection === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
      }
      return sortDirection === 'asc' ? String(aVal).localeCompare(String(bVal)) : String(bVal).localeCompare(String(aVal));
    });
  }, [vehicleTypes, search, sortField, sortDirection]);

  const getInputClass = (field: string) => {
    const hasError = touched[field] && errors[field as keyof FormErrors];
    return `form-input ${hasError ? 'error' : ''}`;
  };

  return (
    <div className="slide-up" style={{ width: '100%', maxWidth: '100%' }}>
      {/* Page Header */}
      <div className="page-header" style={{ marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 800, letterSpacing: '-0.5px' }}>Vehicle Master</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '16px' }}>Define global vehicle categories, payload limits, and operational capacity mapping.</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }} style={{ background: 'var(--accent-amber)', padding: '12px 24px', borderRadius: '12px', fontSize: '15px' }}>
          <Plus size={20} /> Add Vehicle Category
        </button>
      </div>

      {/* Stats Cards - FULL WIDTH */}
      <div className="stat-grid" style={{ marginBottom: '32px', gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.05) 0%, transparent 100%)' }}>
          <div className="stat-card-icon" style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--accent-amber)' }}><Truck size={24} /></div>
          <div className="stat-card-value" style={{ fontSize: '36px' }}>{stats.total}</div>
          <div className="stat-card-label" style={{ fontWeight: 600 }}>Total Categories</div>
        </div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, transparent 100%)' }}>
          <div className="stat-card-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)' }}><Weight size={24} /></div>
          <div className="stat-card-value" style={{ fontSize: '36px' }}>{stats.avgCapacity}<span style={{ fontSize: '18px', marginLeft: '2px' }}>T</span></div>
          <div className="stat-card-label" style={{ fontWeight: 600 }}>Avg. Load Limit</div>
        </div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.05) 0%, transparent 100%)' }}>
          <div className="stat-card-icon" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--accent-green)' }}><Truck size={24} /></div>
          <div className="stat-card-value" style={{ fontSize: '36px' }}>{stats.maxCapacity}<span style={{ fontSize: '18px', marginLeft: '2px' }}>T</span></div>
          <div className="stat-card-label" style={{ fontWeight: 600 }}>Heaviest Asset</div>
        </div>
        <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.05) 0%, transparent 100%)' }}>
           <div className="stat-card-icon" style={{ background: 'rgba(168, 85, 247, 0.1)', color: 'var(--accent-purple)' }}><Weight size={24} /></div>
          <div className="stat-card-value" style={{ fontSize: '36px' }}>{stats.totalCapacity}<span style={{ fontSize: '18px', marginLeft: '2px' }}>T</span></div>
          <div className="stat-card-label" style={{ fontWeight: 600 }}>Cumulative Fleet Pot.</div>
        </div>
      </div>

      {/* Form Section */}
      {showForm && (
        <div className="card shadow-lg slide-down" style={{ marginBottom: '32px', border: '1px solid var(--border)', maxWidth: '100%', background: 'linear-gradient(to right, #ffffff, #fafafa)' }}>
          <div style={{ padding: '20px 32px', background: 'var(--accent-amber)', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ padding: '8px', background: 'rgba(255,255,255,0.2)', borderRadius: '8px' }}><Truck size={20} /></div>
              <h3 style={{ fontSize: '18px', fontWeight: 700 }}>{editing ? 'Edit Fleet Specification' : 'Onboard New Vehicle Specification'}</h3>
            </div>
            <button onClick={resetForm} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', cursor: 'pointer', padding: '10px', borderRadius: '50%', display: 'flex', alignItems: 'center' }}><X size={20} /></button>
          </div>
          <div style={{ padding: '32px' }}>
            <form onSubmit={handleSubmit}>
              <div className="grid-2" style={{ gap: '32px' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Visual Label / Identifier *</label>
                  <input 
                    className={getInputClass('label')} 
                    value={form.label} 
                    onChange={e => setForm(p => ({ ...p, label: e.target.value }))} 
                    onBlur={() => handleBlur('label')} 
                    placeholder="e.g. 10T Open Truck" 
                    style={{ padding: '14px 16px', fontSize: '15px' }}
                  />
                  {touched.label && errors.label && <div className="form-error"><AlertCircle size={14} /> {errors.label}</div>}
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>This label will be used in Dispatch Requests and Route Pricing.</p>
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Weight Limitation (Metric Tons) *</label>
                  <div style={{ position: 'relative' }}>
                    <Weight size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input 
                      type="number" 
                      step="0.1" 
                      className={getInputClass('capacity')} 
                      value={form.capacity} 
                      onChange={e => setForm(p => ({ ...p, capacity: e.target.value }))} 
                      onBlur={() => handleBlur('capacity')} 
                      placeholder="e.g. 10.5" 
                      style={{ padding: '14px 16px 14px 48px', fontSize: '15px' }}
                    />
                  </div>
                  {touched.capacity && errors.capacity && <div className="form-error"><AlertCircle size={14} /> {errors.capacity}</div>}
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>Defined payload capacity for operational threshold calculation.</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '16px', justifyContent: 'flex-end', marginTop: '32px', borderTop: '1px solid var(--border-light)', paddingTop: '32px' }}>
                <button type="button" className="btn btn-outline" onClick={resetForm} style={{ padding: '12px 28px' }}>Discard Changes</button>
                <button type="submit" className="btn btn-primary" style={{ background: 'var(--accent-amber)', padding: '12px 32px' }}>
                  <Save size={18} /> {editing ? 'Update' : 'Confirm'} Specification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search Bar - FULL WIDTH */}
      <div style={{ marginBottom: '24px', background: 'var(--bg-secondary)', padding: '16px', borderRadius: '16px', border: '1px solid var(--border)' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={20} style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            className="form-input" 
            placeholder="Interactively search specifications by label name..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            style={{ paddingLeft: '56px', background: '#fff', border: '1px solid var(--border)', height: '56px', borderRadius: '14px', fontSize: '16px' }} 
          />
        </div>
      </div>

      {/* Table Section - FULL WIDTH */}
      <div className="table-container shadow-sm" style={{ width: '100%', maxWidth: '100%', borderRadius: '16px', border: '1px solid var(--border)' }}>
        <table className="table" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
          <thead>
            <tr style={{ background: 'var(--bg-secondary)' }}>
              <th onClick={() => handleSort('label')} style={{ cursor: 'pointer', padding: '20px 32px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Category Label <SortIcon field="label" />
              </th>
              <th onClick={() => handleSort('capacity')} style={{ cursor: 'pointer', padding: '20px 32px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Operational Capacity <SortIcon field="capacity" />
              </th>
              <th style={{ width: '160px', padding: '20px 32px', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Controls</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.map(vt => {
              const color = getCapacityColor(vt.capacity);
              return (
                <tr key={vt.id} style={{ transition: 'all 0.2s ease' }}>
                  <td style={{ padding: '20px 32px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                       <div style={{ 
                        width: '44px', 
                        height: '44px', 
                        borderRadius: '12px', 
                        background: color.bg, 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        border: `1px solid ${color.border}`,
                      }}>
                        <Truck size={20} style={{ color: color.text }} />
                      </div>
                      <span style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-primary)' }}>{vt.label}</span>
                    </div>
                  </td>
                  <td style={{ padding: '20px 32px' }}>
                    <div style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '8px', 
                      padding: '8px 16px', 
                      background: color.bg, 
                      color: color.text, 
                      borderRadius: '10px', 
                      fontWeight: 800, 
                      fontSize: '14px',
                      border: `1px solid ${color.border}`,
                    }}>
                      <Weight size={14} />
                      {vt.capacity.toFixed(1)} Metric Tons
                    </div>
                  </td>
                  <td style={{ padding: '20px 32px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button className="btn btn-ghost" style={{ padding: '10px' }} onClick={() => startEdit(vt)} title="Modify Specification"><Pencil size={18} /></button>
                      <button className="btn btn-ghost" style={{ padding: '10px', color: '#ef4444' }} onClick={() => setDeleteDialog({ isOpen: true, id: vt.id, label: vt.label })} title="Archive Specification"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredAndSorted.length === 0 && (
              <tr>
                <td colSpan={3} style={{ padding: '80px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', opacity: 0.5 }}>
                    <Search size={48} />
                    <p style={{ fontSize: '18px', fontWeight: 600 }}>No specifications matching your criteria.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Archive Specification"
        message={`Are you sure you want to archive the "${deleteDialog.label}" specification? Active vehicles linked to this category may require re-classification.`}
        confirmLabel="Confirm Archive"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ isOpen: false, id: '', label: '' })}
      />
    </div>
  );
}
