import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  ShieldCheck,
  Users,
  MapPin,
  Search,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  UserCheck,
  X
} from 'lucide-react';
import PaginationBar from '../components/PaginationBar';

export default function DepartmentMaster({ token, user, selectedBranch }) {
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [departments, setDepartments] = useState([]);
  const [branches, setBranches] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [authFilter, setAuthFilter] = useState('all'); // 'all' | 'with_auth' | 'without_auth'
  const [statusFilter, setStatusFilter] = useState('all');

  // Pagination (10 / 25 / 50 / 100)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [empSearchTerm, setEmpSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    id: null,
    name: '',
    code: '',
    branch: '',
    description: '',
    has_authority_approval: false,
    authority_approver_code: '',
    authority_approver_name: '',
    is_active: true
  });
  const [saving, setSaving] = useState(false);

  const triggerToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://${window.location.hostname}:8000/api/departments/`, {
        headers: { Authorization: `Token ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDepartments(Array.isArray(data) ? data : []);
      } else {
        triggerToast('Failed to load departments', 'error');
      }
    } catch (err) {
      triggerToast('Error connecting to server', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchMetadata = async () => {
    try {
      const [brRes, empRes] = await Promise.all([
        fetch(`http://${window.location.hostname}:8000/api/branches/`, {
          headers: { Authorization: `Token ${token}` }
        }),
        fetch(`http://${window.location.hostname}:8000/api/employees/?period=all&status=Active`, {
          headers: { Authorization: `Token ${token}` }
        })
      ]);
      if (brRes.ok) {
        setBranches(await brRes.json());
      }
      if (empRes.ok) {
        const empData = await empRes.json();
        // Deduplicate employees by employee_code for clean tagging dropdown
        const seen = new Map();
        (Array.isArray(empData) ? empData : []).forEach((e) => {
          if (e.employee_code && !seen.has(e.employee_code)) {
            seen.set(e.employee_code, e);
          }
        });
        setEmployees(Array.from(seen.values()).sort((a, b) => String(a.employee_code).localeCompare(String(b.employee_code))));
      }
    } catch (err) {
      console.error('Error loading department metadata', err);
    }
  };

  useEffect(() => {
    fetchDepartments();
    fetchMetadata();
  }, [token, selectedBranch]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch(`http://${window.location.hostname}:8000/api/departments/sync_from_employees/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(data.message || 'Departments synced successfully!');
        fetchDepartments();
      } else {
        triggerToast(data.error || 'Failed to sync departments', 'error');
      }
    } catch (err) {
      triggerToast('Error syncing departments', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleOpenAdd = () => {
    const matchedBranch = branches.find((b) => b.name === selectedBranch);
    setModalMode('add');
    setEmpSearchTerm('');
    setFormData({
      id: null,
      name: '',
      code: '',
      branch: matchedBranch ? matchedBranch.id : '',
      description: '',
      has_authority_approval: false,
      authority_approver_code: '',
      authority_approver_name: '',
      is_active: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (dept) => {
    setModalMode('edit');
    setEmpSearchTerm('');
    setFormData({
      id: dept.id,
      name: dept.name || '',
      code: dept.code || '',
      branch: dept.branch || '',
      description: dept.description || '',
      has_authority_approval: Boolean(dept.has_authority_approval),
      authority_approver_code: dept.authority_approver_code || '',
      authority_approver_name: dept.authority_approver_name || '',
      is_active: dept.is_active !== false
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      triggerToast('Department name is required', 'error');
      return;
    }
    if (formData.has_authority_approval && !formData.authority_approver_code.trim()) {
      triggerToast('Please select an employee to tag as Authority Approver (or uncheck Authority Approval).', 'error');
      return;
    }

    setSaving(true);
    try {
      const url = modalMode === 'edit'
        ? `http://${window.location.hostname}:8000/api/departments/${formData.id}/`
        : `http://${window.location.hostname}:8000/api/departments/`;
      const method = modalMode === 'edit' ? 'PUT' : 'POST';

      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim(),
        branch: formData.branch ? Number(formData.branch) : null,
        description: formData.description.trim(),
        has_authority_approval: Boolean(formData.has_authority_approval),
        authority_approver_code: formData.has_authority_approval ? formData.authority_approver_code.trim() : '',
        authority_approver_name: formData.has_authority_approval ? formData.authority_approver_name.trim() : '',
        is_active: Boolean(formData.is_active)
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        triggerToast(modalMode === 'edit' ? 'Department updated successfully!' : 'Department created successfully!');
        setIsModalOpen(false);
        fetchDepartments();
      } else {
        const errMsg = data.name?.[0] || data.detail || data.error || 'Failed to save department';
        triggerToast(errMsg, 'error');
      }
    } catch (err) {
      triggerToast('Error saving department', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"?`)) return;
    try {
      const res = await fetch(`http://${window.location.hostname}:8000/api/departments/${dept.id}/`, {
        method: 'DELETE',
        headers: { Authorization: `Token ${token}` }
      });
      if (res.ok || res.status === 204) {
        triggerToast(`Department "${dept.name}" deleted.`);
        fetchDepartments();
      } else {
        triggerToast('Failed to delete department', 'error');
      }
    } catch (err) {
      triggerToast('Error deleting department', 'error');
    }
  };

  const filteredDepartments = useMemo(() => {
    return departments.filter((d) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          (d.name || '').toLowerCase().includes(q) ||
          (d.code || '').toLowerCase().includes(q) ||
          (d.authority_approver_code || '').toLowerCase().includes(q) ||
          (d.authority_approver_name || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (authFilter === 'with_auth' && !d.has_authority_approval) return false;
      if (authFilter === 'without_auth' && d.has_authority_approval) return false;
      if (statusFilter === 'active' && !d.is_active) return false;
      if (statusFilter === 'inactive' && d.is_active) return false;
      return true;
    });
  }, [departments, searchQuery, authFilter, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, authFilter, statusFilter, pageSize]);

  const paginatedDepartments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDepartments.slice(start, start + pageSize);
  }, [filteredDepartments, currentPage, pageSize]);

  const filteredEmployeesForTagging = useMemo(() => {
    if (!empSearchTerm.trim()) return employees.slice(0, 150);
    const q = empSearchTerm.toLowerCase();
    return employees.filter(
      (e) =>
        String(e.employee_code || '').toLowerCase().includes(q) ||
        String(e.name || '').toLowerCase().includes(q) ||
        String(e.department || '').toLowerCase().includes(q) ||
        String(e.designation || '').toLowerCase().includes(q)
    ).slice(0, 150);
  }, [employees, empSearchTerm]);

  const authCount = departments.filter((d) => d.has_authority_approval && d.authority_approver_code).length;

  return (
    <div style={{ paddingBottom: '60px' }}>
      {toast && (
        <div className={`alert-toast alert-${toast.type}`} style={{ zIndex: 9999 }}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="dashboard-title" style={{ marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'inline-flex', padding: '8px', borderRadius: '10px', backgroundColor: 'rgba(0, 102, 255, 0.1)', color: 'var(--primary)' }}>
              <Building2 size={24} />
            </div>
            <span>Department Master &amp; Authority Approval</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', margin: 0 }}>
            Create hospital departments and optionally tag an Authority Approver to approve appraisals across all locations belonging to that department.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={fetchDepartments} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spinner' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleSync}
            disabled={syncing}
            style={{ color: '#0369a1', borderColor: '#bae6fd', backgroundColor: '#f0f9ff' }}
          >
            <Sparkles size={14} />
            <span>{syncing ? 'Syncing...' : 'Sync from Staff Records'}</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} />
            <span>Create Department</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '20px' }}>
        <div className="card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Departments</div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{departments.length}</div>
        </div>
        <div className="card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>With Authority Approval</div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{authCount}</div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>Centralized approval across all dept locations</div>
        </div>
        <div className="card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase' }}>Standard Approval</div>
          <div style={{ fontSize: '26px', fontWeight: 800, color: '#0284c7', marginTop: '4px' }}>{departments.length - authCount}</div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>Approved directly by location admins</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar" style={{ marginBottom: '16px' }}>
        <div className="filter-item filter-search">
          <label className="form-label">Search Department / Authority Staff</label>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="form-control"
              placeholder="Search department name, code, or approver..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          </div>
        </div>

        <div className="filter-item">
          <label className="form-label">Authority Approval</label>
          <select className="form-control" value={authFilter} onChange={(e) => setAuthFilter(e.target.value)}>
            <option value="all">All Departments</option>
            <option value="with_auth">Authority Approval Enabled</option>
            <option value="without_auth">Standard (No Authority Tagged)</option>
          </select>
        </div>

        <div className="filter-item">
          <label className="form-label">Status</label>
          <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Department Name</th>
              <th>Code</th>
              <th>Locations</th>
              <th>Active Staff</th>
              <th>Authority Approval</th>
              <th>Tagged Approver</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '40px' }}>
                  <span className="spinner"></span>
                </td>
              </tr>
            ) : paginatedDepartments.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  No departments found. Click "Create Department" or "Sync from Staff Records".
                </td>
              </tr>
            ) : (
              paginatedDepartments.map((dept, idx) => (
                <tr key={dept.id}>
                  <td>{(currentPage - 1) * pageSize + idx + 1}</td>
                  <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{dept.name}</td>
                  <td>{dept.code || '-'}</td>
                  <td>
                    <span
                      title={(dept.locations_list || []).join(', ')}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 600, color: '#0369a1' }}
                    >
                      <MapPin size={13} />
                      {dept.location_count || 0} location(s)
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
                      <Users size={13} />
                      {dept.staff_count || 0}
                    </span>
                  </td>
                  <td>
                    {dept.has_authority_approval && dept.authority_approver_code ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: 700, backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' }}>
                        <ShieldCheck size={12} />
                        Authority Enabled
                      </span>
                    ) : (
                      <span style={{ fontSize: '11.5px', color: '#64748b' }}>Standard</span>
                    )}
                  </td>
                  <td>
                    {dept.has_authority_approval && dept.authority_approver_code ? (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 600, color: '#1e3a8a', fontSize: '12.5px' }}>
                        <UserCheck size={13} />
                        <span>{dept.authority_approver_code} — {dept.authority_approver_name || dept.authority_approver_code}</span>
                      </div>
                    ) : (
                      <span style={{ color: '#94a3b8', fontSize: '12px' }}>—</span>
                    )}
                  </td>
                  <td>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      fontWeight: 600,
                      backgroundColor: dept.is_active ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      color: dept.is_active ? '#059669' : '#dc2626'
                    }}>
                      {dept.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenEdit(dept)}
                        style={{ padding: '4px 8px' }}
                        title="Edit Department & Authority Approval"
                      >
                        <Edit size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleDelete(dept)}
                        style={{ padding: '4px 8px', color: '#ef4444' }}
                        title="Delete Department"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        totalItems={filteredDepartments.length}
        currentPage={currentPage}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        label="departments"
      />

      {/* Create / Edit Department Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '580px', width: '92%' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Building2 size={18} color="var(--primary)" />
                <span>{modalMode === 'edit' ? 'Edit Department' : 'Create New Department'}</span>
              </h2>
              <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="grid-cols-2" style={{ gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Department Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. NURSING, PHARMACY"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Short Code (Optional)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. NUR, PHM"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Branch (Optional)</label>
                <select
                  className="form-control"
                  value={formData.branch}
                  onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                >
                  <option value="">All Branches / Common</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* Set Authority Approval (Optional) */}
              <div style={{
                backgroundColor: formData.has_authority_approval ? '#f0fdf4' : '#f8fafc',
                border: `1.5px solid ${formData.has_authority_approval ? '#86efac' : '#e2e8f0'}`,
                borderRadius: '10px',
                padding: '14px 16px',
                marginBottom: '16px'
              }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', margin: 0 }}>
                  <input
                    type="checkbox"
                    checked={formData.has_authority_approval}
                    onChange={(e) => setFormData({
                      ...formData,
                      has_authority_approval: e.target.checked,
                      ...(e.target.checked ? {} : { authority_approver_code: '', authority_approver_name: '' })
                    })}
                    style={{ width: '17px', height: '17px', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13.5px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <ShieldCheck size={15} color="#059669" />
                      <span>Set Authority Approval (Optional)</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#475569', marginTop: '2px' }}>
                      When enabled, the tagged staff member will handle final approval for ALL locations belonging to this department.
                    </div>
                  </div>
                </label>

                {formData.has_authority_approval && (
                  <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #bbf7d0' }}>
                    <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, color: '#065f46' }}>
                      Tag Authority Approver Employee *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Filter employees by code, name, or department..."
                      value={empSearchTerm}
                      onChange={(e) => setEmpSearchTerm(e.target.value)}
                      style={{ marginBottom: '8px', fontSize: '12px', backgroundColor: '#ffffff' }}
                    />
                    <select
                      className="form-control"
                      value={formData.authority_approver_code}
                      onChange={(e) => {
                        const code = e.target.value;
                        const matched = employees.find((emp) => emp.employee_code === code);
                        setFormData({
                          ...formData,
                          authority_approver_code: code,
                          authority_approver_name: matched ? matched.name : ''
                        });
                      }}
                      required
                      style={{ backgroundColor: '#ffffff', color: '#0f172a', fontWeight: 600 }}
                    >
                      <option value="">-- Select Employee to Tag as Authority Approver --</option>
                      {formData.authority_approver_code && !filteredEmployeesForTagging.some((e) => e.employee_code === formData.authority_approver_code) && (
                        <option value={formData.authority_approver_code}>
                          {formData.authority_approver_code} - {formData.authority_approver_name || formData.authority_approver_code}
                        </option>
                      )}
                      {filteredEmployeesForTagging.map((emp) => (
                        <option key={emp.employee_code} value={emp.employee_code}>
                          {emp.employee_code} - {emp.name} ({emp.department}{emp.designation ? ` / ${emp.designation}` : ''})
                        </option>
                      ))}
                    </select>
                    <div style={{ fontSize: '11px', color: '#047857', marginTop: '6px' }}>
                      The tagged staff member can log in using their Employee Code (default password: <code>Iqraa@123</code> if new) and approve all appraisals across every location in <strong>{formData.name || 'this department'}</strong>.
                    </div>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Optional notes..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : (modalMode === 'edit' ? 'Save Department' : 'Create Department')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
