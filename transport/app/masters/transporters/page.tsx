'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useTransport, Transporter, Vehicle, TransporterPerson } from '../../store/TransportContext';
import { useToast } from '../../components/Toast';
import ConfirmDialog from '../../components/ConfirmDialog';
import { 
  Plus, Pencil, Trash2, X, Save, Truck, Search, ArrowUpDown, 
  ArrowUp, ArrowDown, Phone, Mail, MapPin, AlertCircle, Users, 
  Settings, UserPlus, ShieldCheck, Briefcase, ChevronRight
} from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

type SortField = 'name' | 'contact' | 'phone' | 'vehicles';
type SortDirection = 'asc' | 'desc';

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
}

export default function TransportersPage() {
  const { 
    transporters, fetchTransporters, vehicleTypes,
    createVehicle, updateVehicle, deleteVehicle,
    createPerson, updatePerson, deletePerson,
    createUser, updateUser, deleteUser
  } = useTransport();
  
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [manageId, setManageId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'vehicles' | 'personnel' | 'admin'>('vehicles');
  
  const [editingAdminId, setEditingAdminId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', contact: '', phone: '', email: '', address: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  // Child forms
  const [vehicleForm, setVehicleForm] = useState({ number: '', vehicleTypeId: '', make: '', model: '', driverName: '', driverPhone: '' });
  const [personForm, setPersonForm] = useState({ name: '', role: 'Driver', phone: '', email: '' });
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '' });

  // Sorting state
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  
  // Delete confirmation dialog
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; transporterId: string; transporterName: string }>({
    isOpen: false,
    transporterId: '',
    transporterName: '',
  });

  useEffect(() => { fetchTransporters(); }, [fetchTransporters]);

  const stats = useMemo(() => {
    const totalVehicles = transporters.reduce((sum, t) => sum + (t.vehicles?.length || 0), 0);
    const totalPersons = transporters.reduce((sum, t) => sum + (t.persons?.length || 0), 0);
    const totalAdmins = transporters.reduce((sum, t) => sum + (t.users?.length || 0), 0);
    return {
      total: transporters.length,
      totalVehicles,
      totalPersons,
      totalAdmins,
      withEmail: transporters.filter(t => t.email).length,
    };
  }, [transporters]);

  const manageTransporter = useMemo(() => transporters.find(t => t.id === manageId), [transporters, manageId]);

  const validateField = (field: string, value: string): string | undefined => {
    switch (field) {
      case 'name':
        if (!value.trim()) return 'Transporter name is required';
        if (value.length < 2) return 'Name must be at least 2 characters';
        break;
      case 'email':
        if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
        break;
      case 'phone':
        if (value && !/^[\d\s\-+()]{8,}$/.test(value)) return 'Invalid phone format';
        break;
    }
    return undefined;
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {
      name: validateField('name', form.name),
      email: validateField('email', form.email),
      phone: validateField('phone', form.phone),
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some(Boolean);
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(prev => ({ ...prev, [field]: validateField(field, form[field as keyof typeof form]) }));
  };

  const resetForm = () => {
    setForm({ name: '', contact: '', phone: '', email: '', address: '' });
    setEditing(null);
    setShowForm(false);
    setErrors({});
    setTouched({});
  };

  const startEdit = (t: Transporter) => {
    setForm({ name: t.name, contact: t.contact || '', phone: t.phone || '', email: t.email || '', address: '' });
    setEditing(t.id);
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
      const url = editing ? `${API}/transporters/${editing}` : `${API}/transporters`;
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
      await fetchTransporters();
      resetForm();
      toast.success(editing ? 'Transporter updated successfully' : 'Transporter created successfully');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save transporter');
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    const { transporterId } = deleteDialog;
    setDeleteLoading(transporterId);
    try {
      const res = await fetch(`${API}/transporters/${transporterId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      await fetchTransporters();
      toast.success('Transporter deactivated successfully');
    } catch (err) {
      toast.error('Failed to deactivate transporter');
    }
    setDeleteLoading(null);
    setDeleteDialog({ isOpen: false, transporterId: '', transporterName: '' });
  };

  const confirmDelete = (t: Transporter) => {
    setDeleteDialog({ isOpen: true, transporterId: t.id, transporterName: t.name });
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleForm.number || !vehicleForm.vehicleTypeId || !manageId) {
      toast.error('Filling registration and type is required');
      return;
    }
    setLoading(true);
    try {
      await createVehicle({ ...vehicleForm, transporterId: manageId });
      setVehicleForm({ number: '', vehicleTypeId: '', make: '', model: '', driverName: '', driverPhone: '' });
      toast.success('Vehicle registered');
    } catch (err) {
      toast.error('Registration failed');
    }
    setLoading(false);
  };

  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personForm.name || !manageId) {
      toast.error('Person name is required');
      return;
    }
    setLoading(true);
    try {
      await createPerson({ ...personForm, transporterId: manageId });
      setPersonForm({ name: '', role: 'Driver', phone: '', email: '' });
      toast.success('Personnel added');
    } catch (err) {
      toast.error('Failed to add personnel');
    }
    setLoading(false);
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminForm.name || !adminForm.email || (!editingAdminId && !adminForm.password) || !manageId) {
      toast.error('Required fields are missing');
      return;
    }
    setLoading(true);
    try {
      if (editingAdminId) {
        const updateData: any = { name: adminForm.name, email: adminForm.email };
        if (adminForm.password) updateData.password = adminForm.password;
        await updateUser(editingAdminId, updateData);
        toast.success('Admin account updated');
      } else {
        await createUser({ ...adminForm, role: 'TRANSPORT', transporterId: manageId });
        toast.success('Transport Admin account created');
      }
      setAdminForm({ name: '', email: '', password: '' });
      setEditingAdminId(null);
      await fetchTransporters();
    } catch (err) {
      toast.error('Failed to save account');
    }
    setLoading(false);
  };

  const startEditAdmin = (u: any) => {
    setAdminForm({ name: u.name, email: u.email, password: '' });
    setEditingAdminId(u.id);
  };

  const handleDeleteAdmin = async (id: string) => {
    if (!confirm('Are you sure you want to delete this admin account?')) return;
    setLoading(true);
    try {
      await deleteUser(id);
      await fetchTransporters();
      toast.success('Admin deleted');
    } catch (err) {
      toast.error('Deletion failed');
    }
    setLoading(false);
  };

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
    const filtered = transporters.filter(t =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      (t.contact || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.phone || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.email || '').toLowerCase().includes(search.toLowerCase())
    );
    
    return [...filtered].sort((a, b) => {
      let aVal: string | number = '';
      let bVal: string | number = '';
      
      if (sortField === 'vehicles') {
        aVal = a.vehicles?.length || 0;
        bVal = b.vehicles?.length || 0;
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      aVal = a[sortField] || '';
      bVal = b[sortField] || '';
      const cmp = String(aVal).toLowerCase().localeCompare(String(bVal).toLowerCase());
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [transporters, search, sortField, sortDirection]);

  return (
    <div className="slide-up">
      <div className="page-header">
        <div>
          <h1>Transporters</h1>
          <p>Optimize your logistics partners and fleet tracking.</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus size={16} /> Add Transporter
        </button>
      </div>

      <div className="stat-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)' }}>
            <Truck size={20} />
          </div>
          <div className="stat-card-value">{stats.total}</div>
          <div className="stat-card-label">Active Partners</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent-purple)' }}>
            <Truck size={20} />
          </div>
          <div className="stat-card-value">{stats.totalVehicles}</div>
          <div className="stat-card-label">Total Fleet Size</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--accent-green)' }}>
            <Users size={20} />
          </div>
          <div className="stat-card-value">{stats.totalPersons}</div>
          <div className="stat-card-label">Verified Personnel</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent-purple)' }}>
            <ShieldCheck size={20} />
          </div>
          <div className="stat-card-value">{stats.totalAdmins}</div>
          <div className="stat-card-label">Portal Admins</div>
        </div>
      </div>

      {showForm && (
        <div style={{ marginBottom: '24px', border: '1px solid var(--border)', borderRadius: '16px', overflow: 'hidden', boxShadow: 'var(--shadow-lg)', background: '#fff' }}>
          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              {editing ? <Pencil size={18} /> : <Plus size={18} />} {editing ? 'Edit Partner' : 'Onboard New Partner'}
            </h3>
            <button onClick={resetForm} className="btn-close"><X size={20} /></button>
          </div>
          <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
            <div className="grid-3">
              <div className="form-group">
                <label className="form-label">Full Name / Company *</label>
                <input className={`form-input ${touched.name && errors.name ? 'error' : ''}`} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} onBlur={() => handleBlur('name')} placeholder="Logistics Agency Ltd" />
              </div>
              <div className="form-group">
                <label className="form-label">Primary Contact</label>
                <input className="form-input" value={form.contact} onChange={e => setForm(p => ({ ...p, contact: e.target.value }))} placeholder="Operations Manager" />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+1 234 567 890" />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="ops@transporter.com" />
              </div>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Headquarters Address</label>
                <input className="form-input" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} placeholder="Street, Building, City" />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
              <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                <Save size={16} /> Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main Table */}
      <div className="table-container shadow-sm" style={{ background: '#fff' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input className="form-input" placeholder="Search by name, contact, or email..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '40px', background: 'var(--bg-tertiary)' }} />
          </div>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>NAME <SortIcon field="name" /></th>
              <th>COMMUNICATION</th>
              <th onClick={() => handleSort('vehicles')} style={{ cursor: 'pointer', textAlign: 'center' }}>ASSETS <SortIcon field="vehicles" /></th>
              <th style={{ textAlign: 'center' }}>PERSONNEL</th>
              <th style={{ textAlign: 'center' }}>PORTAL</th>
              <th style={{ width: '140px', textAlign: 'right' }}>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSorted.map(t => (
              <tr key={t.id} style={{ transition: 'background 0.2s' }}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-blue)', fontWeight: 700 }}>
                      {t.name.substring(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{t.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={10} /> Registered Partner
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {t.contact && <div style={{ fontSize: '13px', fontWeight: 500 }}><Users size={12} style={{ display: 'inline', marginRight: '4px', opacity: 0.6 }} /> {t.contact}</div>}
                    {t.phone && <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}><Phone size={11} style={{ display: 'inline', marginRight: '4px', opacity: 0.6 }} /> {t.phone}</div>}
                  </div>
                </td>
                <td style={{ textAlign: 'center' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(59, 130, 246, 0.08)', color: 'var(--accent-blue)', padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: 600 }}>
                     <Truck size={14} /> {t.vehicles?.length || 0}
                  </span>
                </td>
                <td style={{ textAlign: 'center' }}>
                   <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(34, 197, 94, 0.08)', color: 'var(--accent-green)', padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: 600 }}>
                     <Users size={14} /> {t.persons?.length || 0}
                  </span>
                </td>
                <td style={{ textAlign: 'center' }}>
                   <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(139, 92, 246, 0.08)', color: 'var(--accent-purple)', padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: 600 }}>
                     <ShieldCheck size={14} /> {t.users?.length || 0}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-blue)' }} onClick={() => setManageId(t.id)} title="Manage details">
                      <Settings size={16} />
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(t)}>
                      <Pencil size={16} />
                    </button>
                    <button className="btn btn-ghost btn-sm" style={{ color: '#ef4444' }} onClick={() => confirmDelete(t)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Slide-over Asset Management Panel */}
      {manageId && manageTransporter && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', justifyContent: 'flex-end', transition: 'all 0.3s' }}>
          {/* Backdrop */}
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.3)', backdropFilter: 'blur(4px)' }} onClick={() => setManageId(null)} />
          
          {/* Panel */}
          <div className="slide-right" style={{ width: '100%', maxWidth: '560px', height: '100%', background: '#fff', position: 'relative', boxShadow: '-10px 0 40px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column' }}>
            
            {/* Panel Header */}
            <div style={{ padding: '32px', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                  <Briefcase size={24} />
                </div>
                <button onClick={() => setManageId(null)} style={{ padding: '8px', borderRadius: '10px', background: 'rgba(0,0,0,0.05)', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
              </div>
              <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>{manageTransporter.name}</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Manage vehicles and certified personnel linked to this account.</p>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', padding: '0 32px', borderBottom: '1px solid var(--border-light)' }}>
              <button onClick={() => setActiveTab('vehicles')} style={{ padding: '16px 24px', fontSize: '14px', fontWeight: 600, border: 'none', background: 'none', cursor: 'pointer', borderBottom: '2px solid', borderColor: activeTab === 'vehicles' ? 'var(--accent-blue)' : 'transparent', color: activeTab === 'vehicles' ? 'var(--accent-blue)' : 'var(--text-muted)', transition: 'all 0.2s' }}>
                Fleet Management ({manageTransporter.vehicles?.length || 0})
              </button>
              <button onClick={() => setActiveTab('personnel')} style={{ padding: '16px 24px', fontSize: '14px', fontWeight: 600, border: 'none', background: 'none', cursor: 'pointer', borderBottom: '2px solid', borderColor: activeTab === 'personnel' ? 'var(--accent-green)' : 'transparent', color: activeTab === 'personnel' ? 'var(--accent-green)' : 'var(--text-muted)', transition: 'all 0.2s' }}>
                Verified Personnel ({manageTransporter.persons?.length || 0})
              </button>
              <button onClick={() => setActiveTab('admin')} style={{ padding: '16px 24px', fontSize: '14px', fontWeight: 600, border: 'none', background: 'none', cursor: 'pointer', borderBottom: '2px solid', borderColor: activeTab === 'admin' ? 'var(--accent-purple)' : 'transparent', color: activeTab === 'admin' ? 'var(--accent-purple)' : 'var(--text-muted)', transition: 'all 0.2s' }}>
                Portal Admin ({manageTransporter.users?.length || 0})
              </button>
            </div>

            {/* Tab Search & Content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
              
              {activeTab === 'vehicles' ? (
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Plus size={14} /> Register New Asset (Vehicle)
                  </h4>
                  <form onSubmit={handleAddVehicle} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '32px', padding: '16px', borderRadius: '12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Reg Number *</label>
                      <input className="form-input" style={{ background: '#fff' }} placeholder="DL-01-AB-1234" value={vehicleForm.number} onChange={e => setVehicleForm(p => ({ ...p, number: e.target.value }))} required />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Load Type & Capacity *</label>
                      <select className="form-input" style={{ background: '#fff' }} value={vehicleForm.vehicleTypeId} onChange={e => setVehicleForm(p => ({ ...p, vehicleTypeId: e.target.value }))} required>
                        <option value="">Select Type</option>
                        {vehicleTypes.map(vt => <option key={vt.id} value={vt.id}>{vt.label} ({vt.capacity} Tons)</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Make / Manufacturer</label>
                      <input className="form-input" style={{ background: '#fff' }} placeholder="e.g. Tata" value={vehicleForm.make} onChange={e => setVehicleForm(p => ({ ...p, make: e.target.value }))} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Driver Name</label>
                      <input className="form-input" style={{ background: '#fff' }} placeholder="Driver on board" value={vehicleForm.driverName} onChange={e => setVehicleForm(p => ({ ...p, driverName: e.target.value }))} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Driver Phone</label>
                      <input className="form-input" style={{ background: '#fff' }} placeholder="Driver contact" value={vehicleForm.driverPhone} onChange={e => setVehicleForm(p => ({ ...p, driverPhone: e.target.value }))} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>Add Vehicle</button>
                    </div>
                  </form>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h4 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current Fleet Details</h4>
                    {manageTransporter.vehicles?.length === 0 ? (
                      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-tertiary)', borderRadius: '12px' }}>No vehicles registered.</div>
                    ) : (
                      manageTransporter.vehicles?.map(v => (
                        <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderRadius: '14px', border: '1px solid var(--border-light)', background: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                              <Truck size={18} />
                              <div style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'var(--accent-blue)', color: 'white', fontSize: '9px', padding: '2px 4px', borderRadius: '4px', fontWeight: 800 }}>{v.vehicleType?.capacity}T</div>
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)' }}>{v.number}</div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', gap: '8px' }}>
                                <span>{v.vehicleType?.label}</span>
                                {v.driverName && <span>· Driver: {v.driverName}</span>}
                                {v.driverPhone && <span>· {v.driverPhone}</span>}
                              </div>
                            </div>
                          </div>
                          <button onClick={() => deleteVehicle(v.id)} style={{ padding: '8px', color: '#ef4444', border: 'none', background: 'none', cursor: 'pointer', opacity: 0.6 }}><Trash2 size={16} /></button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : activeTab === 'personnel' ? (
                <div>
                   <h4 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <UserPlus size={14} /> Add Transport Personnel
                  </h4>
                  <form onSubmit={handleAddPerson} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '32px', padding: '16px', borderRadius: '12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Full Name</label>
                      <input className="form-input" style={{ background: '#fff' }} value={personForm.name} onChange={e => setPersonForm(p => ({ ...p, name: e.target.value }))} />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Role</label>
                      <select className="form-input" style={{ background: '#fff' }} value={personForm.role} onChange={e => setPersonForm(p => ({ ...p, role: e.target.value }))}>
                        <option value="Driver">Driver</option>
                        <option value="Dispatcher">Dispatcher</option>
                        <option value="Fleet Manager">Fleet Manager</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Phone Number</label>
                      <input className="form-input" style={{ background: '#fff' }} value={personForm.phone} onChange={e => setPersonForm(p => ({ ...p, phone: e.target.value }))} />
                    </div>
                    <div style={{ gridColumn: 'span 2', textAlign: 'right', marginTop: '8px' }}>
                       <button type="submit" className="btn btn-primary" disabled={loading}>Register Person</button>
                    </div>
                  </form>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h4 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Personnel Directory</h4>
                    {manageTransporter.persons?.length === 0 ? (
                      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-tertiary)', borderRadius: '12px' }}>No personnel registered.</div>
                    ) : (
                      manageTransporter.persons?.map(p => (
                        <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderRadius: '14px', border: '1px solid var(--border-light)', background: '#fff' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                             <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: 'rgba(34, 197, 94, 0.08)', color: 'var(--accent-green)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                              {p.name.substring(0, 1).toUpperCase()}
                            </div>
                            <div>
                               <div style={{ fontWeight: 700 }}>{p.name}</div>
                               <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{p.role} {p.phone ? `· ${p.phone}` : ''}</div>
                            </div>
                          </div>
                          <button onClick={() => deletePerson(p.id)} style={{ padding: '8px', color: '#ef4444', border: 'none', background: 'none', cursor: 'pointer', opacity: 0.6 }}><Trash2 size={16} /></button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ShieldCheck size={14} /> {editingAdminId ? 'Update Admin Account' : 'Provision Admin Account'}
                  </h4>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    {editingAdminId ? 'Update account details or reset password.' : 'Create a portal user for this transporter to manage their own fleet.'}
                  </p>

                  <form onSubmit={handleCreateAdmin} style={{ display: 'grid', gap: '12px', marginBottom: '32px', padding: '20px', borderRadius: '12px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Full Name</label>
                      <input className="form-input" style={{ background: '#fff' }} value={adminForm.name} onChange={e => setAdminForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. John Doe" />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>Email Address</label>
                      <input className="form-input" style={{ background: '#fff' }} value={adminForm.email} onChange={e => setAdminForm(p => ({ ...p, email: e.target.value }))} placeholder="admin@transporter.com" />
                    </div>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: 700, display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>{editingAdminId ? 'New Password (Leave blank to keep current)' : 'Login Password'}</label>
                      <input type="password" className="form-input" style={{ background: '#fff' }} value={adminForm.password} onChange={e => setAdminForm(p => ({ ...p, password: e.target.value }))} placeholder={editingAdminId ? '••••••••' : 'Set secure password'} />
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                        {editingAdminId ? 'Update Account' : 'Create Account'}
                      </button>
                      {editingAdminId && (
                        <button type="button" className="btn btn-outline" onClick={() => { setEditingAdminId(null); setAdminForm({ name: '', email: '', password: '' }); }}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h4 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current Authorized Users</h4>
                    {manageTransporter.users?.length === 0 ? (
                      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-tertiary)', borderRadius: '12px' }}>No portal users assigned.</div>
                    ) : (
                      manageTransporter.users?.map(u => (
                        <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderRadius: '14px', border: '1px solid var(--border-light)', background: '#fff' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                             <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--accent-purple)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                              {u.name.substring(0, 1).toUpperCase()}
                            </div>
                            <div>
                               <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                 {u.name} 
                                 <span style={{ fontSize: '10px', background: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent-purple)', padding: '2px 6px', borderRadius: '4px' }}>TRANSPORT ADMIN</span>
                               </div>
                               <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{u.email}</div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '4px' }}>
                             <button onClick={() => startEditAdmin(u)} className="btn btn-ghost btn-sm" title="Edit admin"><Pencil size={14} /></button>
                             <button onClick={() => handleDeleteAdmin(u.id)} className="btn btn-ghost btn-sm" style={{ color: '#ef4444' }} title="Remove admin"><Trash2 size={14} /></button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Panel Footer */}
            <div style={{ padding: '24px 32px', borderTop: '1px solid var(--border-light)', background: 'var(--bg-secondary)', textAlign: 'right' }}>
              <button className="btn btn-outline" onClick={() => setManageId(null)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Archive Partner"
        message={`Are you sure you want to archive "${deleteDialog.transporterName}"? All linked data will be hidden.`}
        confirmLabel="Archive"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ isOpen: false, transporterId: '', transporterName: '' })}
        loading={deleteLoading === deleteDialog.transporterId}
      />

      <style>{`
        .slide-right { animation: slideRight 0.3s ease-out; }
        @keyframes slideRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
        .btn-close { padding: 8px; border: none; background: transparent; cursor: pointer; color: var(--text-muted); transition: color 0.2s; }
        .btn-close:hover { color: var(--text-primary); }
      `}</style>
    </div>
  );
}
