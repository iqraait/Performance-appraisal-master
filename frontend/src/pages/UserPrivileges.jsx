import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Search,
  UserPlus,
  CheckSquare,
  Square,
  Save,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  X,
  Lock,
  Users
} from 'lucide-react';

export default function UserPrivileges({ token, user }) {
  const [catalog, setCatalog] = useState([]);
  const [allPages, setAllPages] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAllUsers, setShowAllUsers] = useState(false);

  const [selectedUser, setSelectedUser] = useState(null);
  const [isCustomMode, setIsCustomMode] = useState(true);
  const [selectedPages, setSelectedPages] = useState(new Set());
  const [saving, setSaving] = useState(false);

  // Create New User Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    username: '',
    password: '',
    full_name: '',
    email: ''
  });
  const [creating, setCreating] = useState(false);

  const [toast, setToast] = useState(null);
  const triggerToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const apiBase = `http://${window.location.hostname}:8000/api`;

  const fetchPrivilegesData = async (keepSelectedId = null) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (showAllUsers) params.append('all_users', 'true');
      const res = await fetch(`${apiBase}/user-privileges/?${params.toString()}`, {
        headers: { Authorization: `Token ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCatalog(data.catalog || []);
        setAllPages(data.all_pages || []);
        setUsersList(data.users || []);
        const targetId = keepSelectedId || selectedUser?.user_id;
        if (targetId) {
          const fresh = (data.users || []).find((u) => u.user_id === targetId);
          if (fresh) {
            setSelectedUser(fresh);
            setIsCustomMode(Boolean(fresh.is_custom_privilege));
            setSelectedPages(new Set(fresh.allowed_pages || []));
          }
        }
      } else {
        const err = await res.json().catch(() => ({}));
        triggerToast(err.error || 'Failed to load user privileges.', 'error');
      }
    } catch (e) {
      triggerToast('Network error loading privileges.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchPrivilegesData();
  }, [token, search, showAllUsers]);

  const handleSelectUser = (u) => {
    setSelectedUser(u);
    setIsCustomMode(Boolean(u.is_custom_privilege));
    setSelectedPages(new Set(u.allowed_pages || []));
  };

  const togglePage = (pageKey) => {
    if (selectedUser?.is_superuser) return;
    setIsCustomMode(true);
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageKey)) next.delete(pageKey);
      else next.add(pageKey);
      return next;
    });
  };

  const toggleModuleAll = (mod) => {
    if (selectedUser?.is_superuser) return;
    setIsCustomMode(true);
    const modKeys = mod.pages.map((p) => p.key);
    const allChecked = modKeys.every((k) => selectedPages.has(k));
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (allChecked) {
        modKeys.forEach((k) => next.delete(k));
      } else {
        modKeys.forEach((k) => next.add(k));
      }
      return next;
    });
  };

  const handleSavePrivileges = async (resetToDefault = false) => {
    if (!selectedUser || selectedUser.is_superuser) return;
    setSaving(true);
    try {
      const res = await fetch(`${apiBase}/user-privileges/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`
        },
        body: JSON.stringify({
          action: 'update',
          user_id: selectedUser.user_id,
          is_custom_privilege: resetToDefault ? false : isCustomMode,
          allowed_pages: resetToDefault ? [] : Array.from(selectedPages)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(data.message || 'User privileges updated successfully!');
        await fetchPrivilegesData(selectedUser.user_id);
      } else {
        triggerToast(data.error || 'Failed to save privileges.', 'error');
      }
    } catch (e) {
      triggerToast('Network error saving privileges.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUserForm.username.trim()) return;
    setCreating(true);
    try {
      const res = await fetch(`${apiBase}/user-privileges/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`
        },
        body: JSON.stringify({
          action: 'create',
          username: newUserForm.username.trim(),
          password: newUserForm.password,
          full_name: newUserForm.full_name.trim(),
          email: newUserForm.email.trim(),
          is_custom_privilege: true,
          allowed_pages: ['dashboard']
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(`User "${data.username}" created! Now select their permitted modules & pages.`);
        setIsCreateOpen(false);
        setNewUserForm({ username: '', password: '', full_name: '', email: '' });
        await fetchPrivilegesData(data.user_id);
      } else {
        triggerToast(data.error || 'Failed to create user.', 'error');
      }
    } catch (e) {
      triggerToast('Network error creating user.', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      {toast && (
        <div className={`alert-toast alert-${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 className="dashboard-title" style={{ marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={24} color="var(--primary)" />
            <span>User Privileges &amp; Module Access Control</span>
          </h1>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>
            Grant module-level and inside-page access (Employee Master, Department Master, Internship Management, Reports, etc.) per user.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setIsCreateOpen(true)}>
          <UserPlus size={15} />
          <span>Create User</span>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(290px, 350px) 1fr', gap: '20px', alignItems: 'start' }}>
        {/* Left Panel: User List */}
        <div className="card" style={{ padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '14.5px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Users size={15} color="var(--primary)" /> <span>Users ({usersList.length})</span>
            </h3>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: '#475569', cursor: 'pointer' }}>
              <input type="checkbox" checked={showAllUsers} onChange={(e) => setShowAllUsers(e.target.checked)} />
              <span>Include All Staff</span>
            </label>
          </div>

          <div style={{ position: 'relative', marginBottom: '12px' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search username / name / email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '34px', fontSize: '13px' }}
            />
            <Search size={14} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          </div>

          <div style={{ maxHeight: '560px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '24px' }}><span className="spinner"></span></div>
            ) : usersList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '12.5px' }}>No users found.</div>
            ) : (
              usersList.map((u) => {
                const isSel = selectedUser?.user_id === u.user_id;
                return (
                  <div
                    key={u.user_id}
                    onClick={() => handleSelectUser(u)}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: isSel ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                      backgroundColor: isSel ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ fontSize: '13px', color: '#0f172a' }}>{u.username}</strong>
                      <span style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        padding: '2px 7px',
                        borderRadius: '10px',
                        backgroundColor: u.is_superuser ? '#ede9fe' : (u.is_custom_privilege ? '#ecfdf5' : '#f1f5f9'),
                        color: u.is_superuser ? '#6d28d9' : (u.is_custom_privilege ? '#047857' : '#475569')
                      }}>
                        {u.is_superuser ? 'Superuser' : (u.is_custom_privilege ? `Custom (${u.allowed_pages.length})` : u.role_label)}
                      </span>
                    </div>
                    {u.full_name && <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>{u.full_name}</div>}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Panel: Module & Sub-Page Privilege Matrix */}
        <div className="card" style={{ padding: '22px' }}>
          {!selectedUser ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
              <ShieldCheck size={42} style={{ opacity: 0.35, marginBottom: '12px' }} />
              <h3 style={{ margin: '0 0 6px', color: '#334155' }}>Select a User to Configure Privileges</h3>
              <p style={{ margin: 0, fontSize: '13px' }}>
                Choose any user on the left (or click <strong>Create User</strong>) to control exactly which modules and inside pages they can access.
              </p>
            </div>
          ) : (
            <div>
              {/* Selected User Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '14px', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h2 style={{ margin: 0, fontSize: '19px', fontWeight: '800', color: '#0f172a' }}>{selectedUser.username}</h2>
                    <span style={{ fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '10px', backgroundColor: '#eff6ff', color: 'var(--primary)' }}>
                      {selectedUser.role_label}
                    </span>
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '3px' }}>
                    {selectedUser.full_name || 'No full name set'} {selectedUser.email ? `• ${selectedUser.email}` : ''}
                  </div>
                </div>

                {!selectedUser.is_superuser && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => { setIsCustomMode(true); setSelectedPages(new Set(allPages)); }}
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => { setIsCustomMode(true); setSelectedPages(new Set()); }}
                    >
                      Clear All
                    </button>
                    {selectedUser.is_custom_privilege && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={saving}
                        onClick={() => handleSavePrivileges(true)}
                        style={{ color: '#b45309' }}
                        title="Remove custom privilege restriction and restore default role access"
                      >
                        <RotateCcw size={13} /> Reset to Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={saving}
                      onClick={() => handleSavePrivileges(false)}
                    >
                      <Save size={14} /> <span>{saving ? 'Saving...' : 'Save Privileges'}</span>
                    </button>
                  </div>
                )}
              </div>

              {selectedUser.is_superuser ? (
                <div style={{ padding: '16px', backgroundColor: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '8px', color: '#5b21b6', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Lock size={18} />
                  <span><strong>Superuser Account:</strong> Superusers always have unrestricted access to all modules and inside pages.</span>
                </div>
              ) : (
                <>
                  {/* Mode Switch */}
                  <div style={{ padding: '12px 14px', borderRadius: '8px', backgroundColor: isCustomMode ? '#f0fdf4' : '#f8fafc', border: `1px solid ${isCustomMode ? '#bbf7d0' : '#e2e8f0'}`, marginBottom: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', margin: 0 }}>
                      <input
                        type="checkbox"
                        checked={isCustomMode}
                        onChange={(e) => setIsCustomMode(e.target.checked)}
                        style={{ width: '17px', height: '17px', accentColor: 'var(--primary)' }}
                      />
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '13.5px', color: '#0f172a' }}>
                          Enable Custom Privilege Access for this User
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                          {isCustomMode
                            ? `Active: User will ONLY see the ${selectedPages.size} checked page(s) below.`
                            : 'Off: User follows standard role permissions until custom privileges are checked & saved.'}
                        </div>
                      </div>
                    </label>
                  </div>

                  {/* Module & Sub-Page Checkboxes */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '14px' }}>
                    {catalog.map((mod) => {
                      const modKeys = mod.pages.map((p) => p.key);
                      const checkedCount = modKeys.filter((k) => selectedPages.has(k)).length;
                      const allChecked = checkedCount === modKeys.length && modKeys.length > 0;
                      return (
                        <div key={mod.module_key} style={{ border: `1px solid ${checkedCount > 0 ? '#93c5fd' : '#e2e8f0'}`, borderRadius: '10px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
                          <div
                            onClick={() => toggleModuleAll(mod)}
                            style={{
                              padding: '10px 14px',
                              backgroundColor: checkedCount > 0 ? '#eff6ff' : '#f8fafc',
                              borderBottom: '1px solid #e2e8f0',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', fontSize: '13.5px', color: '#0f172a' }}>
                              {allChecked ? <CheckSquare size={16} color="var(--primary)" /> : <Square size={16} color="#94a3b8" />}
                              <span>{mod.module_name}</span>
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: '700', color: checkedCount > 0 ? 'var(--primary)' : '#94a3b8' }}>
                              {checkedCount}/{modKeys.length}
                            </span>
                          </div>
                          <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {mod.pages.map((pg) => {
                              const isChecked = selectedPages.has(pg.key);
                              return (
                                <label
                                  key={pg.key}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '9px',
                                    fontSize: '13px',
                                    color: isChecked ? '#0f172a' : '#475569',
                                    fontWeight: isChecked ? '600' : '400',
                                    cursor: 'pointer',
                                    padding: '4px 6px',
                                    borderRadius: '6px',
                                    backgroundColor: isChecked ? '#f0f9ff' : 'transparent'
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => togglePage(pg.key)}
                                    style={{ width: '15px', height: '15px', accentColor: 'var(--primary)', cursor: 'pointer' }}
                                  />
                                  <span>{pg.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create New User Modal */}
      {isCreateOpen && (
        <div className="modal-overlay" onClick={() => setIsCreateOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="modal-title" style={{ margin: 0 }}>Create New Privileged User</h2>
              <button type="button" onClick={() => setIsCreateOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateUser}>
              <div className="form-group">
                <label className="form-label">Username *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. internship_admin"
                  value={newUserForm.username}
                  onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                  required
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password (Default: Iqraa@123)</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Leave blank for Iqraa@123"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Internship Coordinator"
                  value={newUserForm.full_name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, full_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="e.g. coordinator@iqraahospital.in"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreateOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? 'Creating...' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
