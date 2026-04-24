'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useTransport, User as UserType } from '../../store/TransportContext';
import { useToast } from '../../components/Toast';
import ConfirmDialog from '../../components/ConfirmDialog';
import { Plus, Users, Search, ShieldAlert, BadgeCheck, X, Save, AlertCircle, Mail, Briefcase, Lock, Pencil, Trash2, Key } from 'lucide-react';

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
}

export default function UsersPage() {
  const { users, fetchUsers, createUser, updateUser, deleteUser } = useTransport();
  const toast = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'PURCHASE' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; id: string; name: string }>({
    isOpen: false,
    id: '',
    name: '',
  });

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const stats = useMemo(() => {
    return {
      total: users.length,
      warehouse: users.filter(u => u.role === 'WAREHOUSE').length,
      purchase: users.filter(u => u.role === 'PURCHASE').length,
      admins: users.filter(u => u.role === 'ADMIN').length,
    };
  }, [users]);

  const validateField = (field: string, value: string): string | undefined => {
    switch (field) {
      case 'name':
        if (!value.trim()) return 'User name is required';
        break;
      case 'email':
        if (!value.trim()) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
        break;
      case 'password':
        if (!editing && !value) return 'Password is required for new users';
        if (value && value.length < 6) return 'Password must be at least 6 characters';
        break;
    }
    return undefined;
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {
      name: validateField('name', form.name),
      email: validateField('email', form.email),
      password: validateField('password', form.password),
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some(Boolean);
  };

  const handleBlur = (field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    setErrors(prev => ({ ...prev, [field]: validateField(field, form[field as keyof typeof form]) }));
  };

  const resetForm = () => {
    setForm({ name: '', email: '', password: '', role: 'PURCHASE' });
    setEditing(null);
    setShowForm(false);
    setErrors({});
    setTouched({});
  };

  const startEdit = (user: UserType) => {
    setForm({ name: user.name, email: user.email, password: '', role: user.role });
    setEditing(user.id);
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
        // Only send password if it's filled
        const updateData: any = { ...form };
        if (!form.password) delete updateData.password;
        await updateUser(editing, updateData);
        toast.success('User updated successfully');
      } else {
        await createUser(form);
        toast.success('User created successfully');
      }
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save user');
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      await deleteUser(deleteDialog.id);
      toast.success('User access revoked');
      setDeleteDialog({ isOpen: false, id: '', name: '' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete');
    }
    setLoading(false);
  };

  const filteredUsers = useMemo(() => {
    return users.filter(u =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
    ).sort((a, b) => a.name.localeCompare(b.name));
  }, [users, search]);

  const getInputClass = (field: string) => {
    const hasError = touched[field] && errors[field as keyof FormErrors];
    return `form-input ${hasError ? 'error' : ''}`;
  };

  return (
    <div className="slide-up">
      {/* Page Header */}
      <div className="page-header premium-header">
        <div>
          <h1>User & Role Management</h1>
          <p>Provision and manage platform access for internal personnel.</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }} style={{ background: 'var(--accent-purple)' }}>
          <Plus size={16} /> New User Access
        </button>
      </div>

       {/* Stats Grid */}
       <div className="stat-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(34, 197, 94, 0.1)', color: 'var(--accent-green)' }}><Users size={20} /></div>
          <div className="stat-card-value">{stats.total}</div>
          <div className="stat-card-label">Total Personnel</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(168, 85, 247, 0.1)', color: 'var(--accent-purple)' }}><ShieldAlert size={20} /></div>
          <div className="stat-card-value">{stats.warehouse}</div>
          <div className="stat-card-label">Warehouse Managers</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon" style={{ background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)' }}><BadgeCheck size={20} /></div>
          <div className="stat-card-value">{stats.purchase}</div>
          <div className="stat-card-label">Purchase Ops</div>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div className="card shadow-lg slide-down" style={{ marginBottom: '32px', border: '1px solid var(--border)', maxWidth: '700px' }}>
          <div style={{ padding: '16px 24px', background: 'var(--accent-purple)', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700 }}>{editing ? 'Edit User Credentials' : 'Provision New User'}</h3>
            <button onClick={resetForm} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}><X size={20} /></button>
          </div>
          <div style={{ padding: '24px' }}>
            <form onSubmit={handleSubmit}>
              <div className="grid-2" style={{ gap: '20px' }}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className={getInputClass('name')} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} onBlur={() => handleBlur('name')} placeholder="e.g. John Doe" />
                  {touched.name && errors.name && <div className="form-error"><AlertCircle size={12} /> {errors.name}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address *</label>
                  <input className={getInputClass('email')} value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} onBlur={() => handleBlur('email')} placeholder="john@company.com" />
                  {touched.email && errors.email && <div className="form-error"><AlertCircle size={12} /> {errors.email}</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select className="form-select" value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                    <option value="PURCHASE">Purchase Person</option>
                    <option value="WAREHOUSE">Warehouse Manager</option>
                    <option value="ADMIN">System Admin</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">{editing ? 'Change Password (optional)' : 'Security Password *'}</label>
                  <div style={{ position: 'relative' }}>
                    <Key size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input type="password" className={getInputClass('password')} style={{ paddingLeft: '36px' }} value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} onBlur={() => handleBlur('password')} placeholder={editing ? 'Leave blank to keep current' : 'Min 6 chars'} />
                  </div>
                  {touched.password && errors.password && <div className="form-error"><AlertCircle size={12} /> {errors.password}</div>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '24px', borderTop: '1px solid var(--border-light)', paddingTop: '20px' }}>
                <button type="button" className="btn btn-outline" onClick={resetForm}>Discard</button>
                <button type="submit" className="btn btn-primary" style={{ background: 'var(--accent-purple)' }}>
                  <Save size={16} /> {editing ? 'Update Access' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ position: 'relative', width: '380px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input className="form-input" placeholder="Search accounts..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '40px' }} />
        </div>
      </div>

       {/* Directory Table */}
       <div className="table-container shadow-sm">
        <table className="table">
          <thead>
            <tr>
              <th>Personnel</th>
              <th>System Role</th>
              <th style={{ width: '120px' }}>Control</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(u => (
              <tr key={u.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--accent-purple)' }}>
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{u.email}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`badge badge-${u.role.toLowerCase()}`} style={{ fontSize: '10px', padding: '2px 8px' }}>{u.role}</span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(u)}><Pencil size={14} /></button>
                    <button className="btn btn-ghost btn-sm text-red" onClick={() => setDeleteDialog({ isOpen: true, id: u.id, name: u.name })}><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        title="Revoke Access"
        message={`Are you sure you want to permanently revoke access for "${deleteDialog.name}"? This user will no longer be able to log in.`}
        confirmLabel="Revoke Access"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ isOpen: false, id: '', name: '' })}
      />
    </div>
  );
}
