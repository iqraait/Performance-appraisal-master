import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Users,
  Plus,
  Edit,
  Trash2,
  Search,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Receipt,
  FileSpreadsheet,
  BarChart3,
  Printer,
  X,
  Eye,
  Calendar,
  Phone,
  Building2,
  Clock,
  Camera,
  CreditCard,
  IndianRupee,
  RefreshCw,
  Bell,
  ShieldCheck,
  XCircle,
  RotateCcw,
  Upload
} from 'lucide-react';
import PaginationBar from '../components/PaginationBar';
import { hasPageAccess } from '../utils/privileges';

const formatINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const resolveMediaUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const isDev = window.location.port === '5173' || window.location.port === '5174';
  return isDev ? `http://${window.location.hostname}:8000${url}` : url;
};

const formatFeeStructureOption = (fs) => {
  if (!fs) return '';
  const dur = fs.duration ? ` (${fs.duration})` : '';
  const instCount = (fs.installments || []).length || 1;
  return `${fs.name}${dur} — ${formatINR(fs.total_fee)} (${instCount} inst.)`;
};

export default function InternshipManagement({ token, user, selectedBranch }) {
  const location = useLocation();
  const navigate = useNavigate();

  const canStudents = hasPageAccess(user, 'internship_students');
  const canFeeStructures = hasPageAccess(user, 'internship_fee_structures');
  const canFeeCollection = hasPageAccess(user, 'internship_fee_collection');
  const canReports = hasPageAccess(user, 'internship_reports');
  const canCancelApprove = hasPageAccess(user, 'internship_cancel_approve');
  const canRefundApprove = hasPageAccess(user, 'internship_refund_approve');
  const canAnyApproval = canCancelApprove || canRefundApprove;

  const availableTabs = useMemo(() => {
    const t = [];
    if (canStudents) t.push({ key: 'students', label: 'Registered Students & Profiles', icon: Users });
    if (canFeeStructures) t.push({ key: 'fee-structures', label: 'Fee Structures', icon: CreditCard });
    if (canFeeCollection) t.push({ key: 'fee-collection', label: 'Fee Collection', icon: Wallet });
    if (canReports) t.push({ key: 'reports', label: 'Reports & Revenue', icon: BarChart3 });
    if (canAnyApproval) t.push({ key: 'approvals', label: 'Cancel / Refund Approvals', icon: ShieldCheck });
    return t;
  }, [canStudents, canFeeStructures, canFeeCollection, canReports, canAnyApproval]);

  const queryParams = new URLSearchParams(location.search);
  const urlTab = queryParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    urlTab && availableTabs.some((t) => t.key === urlTab)
      ? urlTab
      : (availableTabs[0]?.key || 'students')
  );

  useEffect(() => {
    const qp = new URLSearchParams(location.search);
    const reqTab = qp.get('tab');
    if (reqTab && availableTabs.some((t) => t.key === reqTab)) {
      setActiveTab(reqTab);
    } else if (availableTabs.length > 0 && !availableTabs.some((t) => t.key === activeTab)) {
      setActiveTab(availableTabs[0].key);
    }
  }, [location.search, availableTabs]);

  const handleTabSwitch = (tabKey) => {
    setActiveTab(tabKey);
    navigate(`/internship?tab=${tabKey}`, { replace: true });
  };

  // Toast notifications
  const [toast, setToast] = useState(null);
  const triggerToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Shared Metadata
  const [courses, setCourses] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [durations, setDurations] = useState(['15 Days', '1 Month', '2 Months', '3 Months', '6 Months', '1 Year']);
  const [feeStructures, setFeeStructures] = useState([]);

  // Students List & Filters
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [stuSearch, setStuSearch] = useState('');
  const [stuCourse, setStuCourse] = useState('');
  const [stuCollege, setStuCollege] = useState('');
  const [stuDojFrom, setStuDojFrom] = useState('');
  const [stuDojTo, setStuDojTo] = useState('');
  const [stuFeeStructure, setStuFeeStructure] = useState('');
  const [stuDuration, setStuDuration] = useState('');
  const [stuPhoto, setStuPhoto] = useState('');
  const [stuFeeStatus, setStuFeeStatus] = useState('all');
  const [stuPage, setStuPage] = useState(1);
  const [stuPageSize, setStuPageSize] = useState(10);

  // Register / Edit Student Modal
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [studentForm, setStudentForm] = useState({
    student_name: '',
    mobile: '',
    course_name: '',
    college_name: '',
    date_of_joining: new Date().toISOString().split('T')[0],
    fee_structure: '',
    duration: '1 Month',
    has_photo: false,
    status: 'Active',
    remarks: ''
  });
  const [savingStudent, setSavingStudent] = useState(false);
  const [studentPhotoFile, setStudentPhotoFile] = useState(null);
  const [studentPhotoPreview, setStudentPhotoPreview] = useState('');
  const [uploadingProfilePhoto, setUploadingProfilePhoto] = useState(false);

  // Bell Dues Reminder Modal State
  const [isDuesReminderOpen, setIsDuesReminderOpen] = useState(false);
  const [dueReminderStudents, setDueReminderStudents] = useState([]);
  const [loadingDuesReminder, setLoadingDuesReminder] = useState(false);

  // Cancel Payment Request Modal State
  const [cancelTargetReceipt, setCancelTargetReceipt] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);

  // Refund Request Modal State
  const [refundTargetReceipt, setRefundTargetReceipt] = useState(null);
  const [refundForm, setRefundForm] = useState({
    refund_amount: '',
    refund_mode: 'Cash',
    refund_date: new Date().toISOString().split('T')[0],
    reason: ''
  });
  const [submittingRefund, setSubmittingRefund] = useState(false);

  // Cancel / Refund Approvals Tab State
  const [cancelRequests, setCancelRequests] = useState([]);
  const [refundRequests, setRefundRequests] = useState([]);
  const [loadingApprovals, setLoadingApprovals] = useState(false);
  const [approvalFilter, setApprovalFilter] = useState('Pending'); // 'Pending' | 'all'
  const [reviewModal, setReviewModal] = useState(null); // { type: 'cancel' | 'refund', action: 'approve' | 'reject', item }
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Quick Add Course Modal
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [newCourseName, setNewCourseName] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);

  // Student Profile Modal + Automatic Fee Pending Popup
  const [profileStudent, setProfileStudent] = useState(null);
  const [showPendingFeePopup, setShowPendingFeePopup] = useState(false);
  const [assigningFeeId, setAssigningFeeId] = useState('');
  const [savingAssignFee, setSavingAssignFee] = useState(false);

  // Fee Structure Modal
  const [isFsModalOpen, setIsFsModalOpen] = useState(false);
  const [creatingFsForStudentModal, setCreatingFsForStudentModal] = useState(false);
  const [editingFsId, setEditingFsId] = useState(null);
  const [fsForm, setFsForm] = useState({
    name: '',
    course_name: '',
    duration: '3 Months',
    total_fee: '',
    description: '',
    installments: [
      { title: '1st Installment (At Joining)', amount: '', due_days: 0 }
    ]
  });
  const [savingFs, setSavingFs] = useState(false);

  // Fee Collection Tab State
  const [collectSearch, setCollectSearch] = useState('');
  const [collectFilterStatus, setCollectFilterStatus] = useState('pending'); // 'pending' | 'overdue' | 'all'
  const [selectedCollectStudent, setSelectedCollectStudent] = useState(null);
  const [payForm, setPayForm] = useState({
    amount_paid: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_mode: 'Cash',
    installment_label: '',
    reference_number: '',
    remarks: ''
  });
  const [collectingFee, setCollectingFee] = useState(false);

  // Printable Receipt Modal
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [activeReceiptStudent, setActiveReceiptStudent] = useState(null);

  // Reports Tab State
  const [reportSubTab, setReportSubTab] = useState('students'); // 'students' | 'fees' | 'revenue'
  const [reportData, setReportData] = useState({ summary: {}, students: [], revenue: { receipts: [], by_payment_mode: [], by_course: [], by_fee_structure: [] } });
  const [loadingReports, setLoadingReports] = useState(false);
  const [repSearch, setRepSearch] = useState('');
  const [repCourse, setRepCourse] = useState('');
  const [repCollege, setRepCollege] = useState('');
  const [repDojFrom, setRepDojFrom] = useState('');
  const [repDojTo, setRepDojTo] = useState('');
  const [repFeeStructure, setRepFeeStructure] = useState('');
  const [repDuration, setRepDuration] = useState('');
  const [repFeeStatus, setRepFeeStatus] = useState('all');
  const [repDateFrom, setRepDateFrom] = useState('');
  const [repDateTo, setRepDateTo] = useState('');
  const [repPayMode, setRepPayMode] = useState('all');
  const [repPage, setRepPage] = useState(1);
  const [repPageSize, setRepPageSize] = useState(10);

  const apiBase = `http://${window.location.hostname}:8000/api`;

  // Fetch Metadata & Fee Structures
  const fetchMetaAndStructures = async () => {
    try {
      const [metaRes, fsRes] = await Promise.all([
        fetch(`${apiBase}/internship/students/meta/`, { headers: { Authorization: `Token ${token}` } }),
        fetch(`${apiBase}/internship/fee-structures/`, { headers: { Authorization: `Token ${token}` } })
      ]);
      if (metaRes.ok) {
        const m = await metaRes.json();
        setCourses(m.courses || []);
        setColleges(m.colleges || []);
        if (m.durations?.length) setDurations(m.durations);
      }
      if (fsRes.ok) {
        const fData = await fsRes.json();
        setFeeStructures(Array.isArray(fData) ? fData : []);
      }
    } catch (e) {
      console.error('Failed loading internship metadata', e);
    }
  };

  // Fetch Students
  const fetchStudents = async (customParams = null) => {
    setLoadingStudents(true);
    try {
      const params = new URLSearchParams();
      if (customParams) {
        Object.entries(customParams).forEach(([k, v]) => {
          if (v) params.append(k, v);
        });
      } else {
        if (stuSearch.trim()) params.append('search', stuSearch.trim());
        if (stuCourse) params.append('course_name', stuCourse);
        if (stuCollege) params.append('college_name', stuCollege);
        if (stuDojFrom) params.append('doj_from', stuDojFrom);
        if (stuDojTo) params.append('doj_to', stuDojTo);
        if (stuFeeStructure) params.append('fee_structure', stuFeeStructure);
        if (stuDuration) params.append('duration', stuDuration);
        if (stuPhoto) params.append('has_photo', stuPhoto);
        if (stuFeeStatus && stuFeeStatus !== 'all') params.append('fee_status', stuFeeStatus);
      }
      if (selectedBranch) params.append('branch', selectedBranch);

      const res = await fetch(`${apiBase}/internship/students/?${params.toString()}`, {
        headers: { Authorization: `Token ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setStudents(list);
        // Refresh open profile / selected student if present
        if (profileStudent) {
          const fresh = list.find((s) => s.id === profileStudent.id);
          if (fresh) setProfileStudent(fresh);
        }
        if (selectedCollectStudent) {
          const freshC = list.find((s) => s.id === selectedCollectStudent.id);
          if (freshC) setSelectedCollectStudent(freshC);
        }
      }
    } catch (e) {
      triggerToast('Failed to load internship students.', 'error');
    } finally {
      setLoadingStudents(false);
    }
  };

  // Fetch Reports
  const fetchReports = async () => {
    setLoadingReports(true);
    try {
      const params = new URLSearchParams();
      if (repSearch.trim()) params.append('search', repSearch.trim());
      if (repCourse) params.append('course_name', repCourse);
      if (repCollege) params.append('college_name', repCollege);
      if (repDojFrom) params.append('doj_from', repDojFrom);
      if (repDojTo) params.append('doj_to', repDojTo);
      if (repFeeStructure) params.append('fee_structure', repFeeStructure);
      if (repDuration) params.append('duration', repDuration);
      if (repFeeStatus && repFeeStatus !== 'all') params.append('fee_status', repFeeStatus);
      if (repDateFrom) params.append('date_from', repDateFrom);
      if (repDateTo) params.append('date_to', repDateTo);
      if (repPayMode && repPayMode !== 'all') params.append('payment_mode', repPayMode);
      if (selectedBranch) params.append('branch', selectedBranch);

      const res = await fetch(`${apiBase}/internship/reports/?${params.toString()}`, {
        headers: { Authorization: `Token ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setReportData(data);
      } else {
        triggerToast('Failed to load internship reports.', 'error');
      }
    } catch (e) {
      triggerToast('Connection error loading reports.', 'error');
    } finally {
      setLoadingReports(false);
    }
  };

  // Fetch Due Reminder Students (ONLY overdue or upcoming due within 10 days)
  const fetchDueReminders = async () => {
    setLoadingDuesReminder(true);
    try {
      const params = new URLSearchParams({ fee_status: 'due_soon' });
      if (selectedBranch) params.append('branch', selectedBranch);
      const res = await fetch(`${apiBase}/internship/students/?${params.toString()}`, {
        headers: { Authorization: `Token ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        // Sort overdue first, then earliest next_due_date
        list.sort((a, b) => {
          const ao = a.fee_summary?.is_overdue ? 1 : 0;
          const bo = b.fee_summary?.is_overdue ? 1 : 0;
          if (ao !== bo) return bo - ao;
          const ad = a.fee_summary?.next_due_date || '9999-12-31';
          const bd = b.fee_summary?.next_due_date || '9999-12-31';
          return ad.localeCompare(bd);
        });
        setDueReminderStudents(list);
      }
    } catch (e) {
      console.error('Failed loading due reminders', e);
    } finally {
      setLoadingDuesReminder(false);
    }
  };

  // Fetch Pending / All Cancel & Refund Requests
  const fetchApprovals = async () => {
    if (!canAnyApproval) return;
    setLoadingApprovals(true);
    try {
      const cancelUrl = `${apiBase}/internship/payments/?cancellation_status=any_request`;
      const refundUrl = `${apiBase}/internship/refunds/`;
      const [cRes, rRes] = await Promise.all([
        canCancelApprove ? fetch(cancelUrl, { headers: { Authorization: `Token ${token}` } }) : Promise.resolve(null),
        canRefundApprove ? fetch(refundUrl, { headers: { Authorization: `Token ${token}` } }) : Promise.resolve(null)
      ]);
      if (cRes && cRes.ok) {
        const cData = await cRes.json();
        setCancelRequests(Array.isArray(cData) ? cData : []);
      }
      if (rRes && rRes.ok) {
        const rData = await rRes.json();
        setRefundRequests(Array.isArray(rData) ? rData : []);
      }
    } catch (e) {
      console.error('Failed loading approval requests', e);
    } finally {
      setLoadingApprovals(false);
    }
  };

  const pendingApprovalsTotal = useMemo(() => {
    const pc = canCancelApprove ? cancelRequests.filter((c) => c.cancellation_status === 'Pending').length : 0;
    const pr = canRefundApprove ? refundRequests.filter((r) => r.status === 'Pending').length : 0;
    return pc + pr;
  }, [cancelRequests, refundRequests, canCancelApprove, canRefundApprove]);

  useEffect(() => {
    if (token) {
      fetchMetaAndStructures();
      fetchDueReminders();
      if (canAnyApproval) fetchApprovals();
    }
  }, [token, selectedBranch, canAnyApproval]);

  useEffect(() => {
    if (!token) return;
    if (activeTab === 'students') {
      setStuPage(1);
      fetchStudents();
    } else if (activeTab === 'fee-collection') {
      fetchStudents({ fee_status: collectFilterStatus === 'all' ? '' : collectFilterStatus, search: collectSearch.trim() });
    } else if (activeTab === 'approvals' && canAnyApproval) {
      fetchApprovals();
    }
  }, [token, activeTab, stuSearch, stuCourse, stuCollege, stuDojFrom, stuDojTo, stuFeeStructure, stuDuration, stuPhoto, stuFeeStatus, collectFilterStatus, collectSearch, selectedBranch]);

  useEffect(() => {
    if (token && activeTab === 'reports') {
      setRepPage(1);
      fetchReports();
    }
  }, [token, activeTab, repSearch, repCourse, repCollege, repDojFrom, repDojTo, repFeeStructure, repDuration, repFeeStatus, repDateFrom, repDateTo, repPayMode, selectedBranch]);

  // Open Register / Edit Student Modal
  const openRegisterModal = (stu = null) => {
    setStudentPhotoFile(null);
    if (stu) {
      setEditingStudentId(stu.id);
      setStudentPhotoPreview(stu.photo_url ? resolveMediaUrl(stu.photo_url) : '');
      setStudentForm({
        student_name: stu.student_name || '',
        mobile: stu.mobile || '',
        course_name: stu.course_name || '',
        college_name: stu.college_name || '',
        date_of_joining: stu.date_of_joining || new Date().toISOString().split('T')[0],
        fee_structure: stu.fee_structure ? String(stu.fee_structure) : '',
        duration: stu.duration || '1 Month',
        has_photo: Boolean(stu.has_photo),
        status: stu.status || 'Active',
        remarks: stu.remarks || ''
      });
    } else {
      setEditingStudentId(null);
      setStudentPhotoPreview('');
      setStudentForm({
        student_name: '',
        mobile: '',
        course_name: courses[0] || '',
        college_name: '',
        date_of_joining: new Date().toISOString().split('T')[0],
        fee_structure: feeStructures[0] ? String(feeStructures[0].id) : '',
        duration: feeStructures[0]?.duration || '1 Month',
        has_photo: false,
        status: 'Active',
        remarks: ''
      });
    }
    setIsStudentModalOpen(true);
  };

  const handleStudentPhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStudentPhotoFile(file);
    setStudentPhotoPreview(URL.createObjectURL(file));
    setStudentForm((prev) => ({ ...prev, has_photo: true }));
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    setSavingStudent(true);
    try {
      const url = editingStudentId
        ? `${apiBase}/internship/students/${editingStudentId}/`
        : `${apiBase}/internship/students/`;
      const method = editingStudentId ? 'PATCH' : 'POST';

      let res;
      if (studentPhotoFile) {
        const fd = new FormData();
        fd.append('student_name', studentForm.student_name);
        fd.append('mobile', studentForm.mobile);
        fd.append('course_name', studentForm.course_name);
        fd.append('college_name', studentForm.college_name);
        fd.append('date_of_joining', studentForm.date_of_joining);
        fd.append('duration', studentForm.duration);
        fd.append('has_photo', 'true');
        fd.append('status', studentForm.status || 'Active');
        fd.append('remarks', studentForm.remarks || '');
        if (studentForm.fee_structure) {
          fd.append('fee_structure', String(studentForm.fee_structure));
        } else if (editingStudentId) {
          fd.append('fee_structure', '');
        }
        if (selectedBranch) {
          fd.append('branch', selectedBranch);
        }
        fd.append('photo', studentPhotoFile);

        res = await fetch(url, {
          method,
          headers: { Authorization: `Token ${token}` },
          body: fd
        });
      } else {
        const payload = {
          ...studentForm,
          fee_structure: studentForm.fee_structure ? Number(studentForm.fee_structure) : null,
          branch: selectedBranch || null
        };
        res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
          body: JSON.stringify(payload)
        });
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(editingStudentId ? 'Student profile updated!' : `Student registered (${data.registration_no || ''})!`);
        setIsStudentModalOpen(false);
        setStudentPhotoFile(null);
        fetchStudents();
        fetchMetaAndStructures();
        fetchDueReminders();
      } else {
        const msg = Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | ');
        triggerToast(msg || 'Failed to save student.', 'error');
      }
    } catch (e) {
      triggerToast('Network error saving student.', 'error');
    } finally {
      setSavingStudent(false);
    }
  };

  // Upload/Replace student photo directly from Student Profile Modal
  const handleProfilePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !profileStudent) return;
    setUploadingProfilePhoto(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      fd.append('has_photo', 'true');
      const res = await fetch(`${apiBase}/internship/students/${profileStudent.id}/`, {
        method: 'PATCH',
        headers: { Authorization: `Token ${token}` },
        body: fd
      });
      if (res.ok) {
        const updated = await res.json();
        setProfileStudent(updated);
        triggerToast('Student photo saved to profile!');
        fetchStudents();
      } else {
        triggerToast('Failed to upload student photo.', 'error');
      }
    } catch (err) {
      triggerToast('Network error uploading photo.', 'error');
    } finally {
      setUploadingProfilePhoto(false);
      e.target.value = '';
    }
  };

  const handleDeleteStudent = async (stu) => {
    if (!window.confirm(`Delete registered student "${stu.student_name}" (${stu.registration_no}) and their payment records?`)) return;
    try {
      const res = await fetch(`${apiBase}/internship/students/${stu.id}/`, {
        method: 'DELETE',
        headers: { Authorization: `Token ${token}` }
      });
      if (res.ok || res.status === 204) {
        triggerToast('Student removed successfully.');
        if (profileStudent?.id === stu.id) setProfileStudent(null);
        fetchStudents();
        fetchDueReminders();
      }
    } catch (e) {
      triggerToast('Failed to delete student.', 'error');
    }
  };

  const handleAddCourse = async (e) => {
    e.preventDefault();
    if (!newCourseName.trim()) return;
    setSavingCourse(true);
    try {
      const res = await fetch(`${apiBase}/internship/courses/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
        body: JSON.stringify({ name: newCourseName.trim() })
      });
      if (res.ok) {
        const created = await res.json();
        triggerToast(`Course "${created.name}" added!`);
        setNewCourseName('');
        setIsCourseModalOpen(false);
        await fetchMetaAndStructures();
        setStudentForm((prev) => ({ ...prev, course_name: created.name }));
      } else {
        const err = await res.json().catch(() => ({}));
        triggerToast(err.name?.[0] || 'Course already exists or invalid.', 'error');
      }
    } catch (e) {
      triggerToast('Network error adding course.', 'error');
    } finally {
      setSavingCourse(false);
    }
  };

  // Open Student Profile (automatically pops up Pending Fee Alert if student has pending/overdue fees!)
  const handleOpenProfile = (stu) => {
    setProfileStudent(stu);
    setAssigningFeeId(stu.fee_structure ? String(stu.fee_structure) : '');
    if (stu.fee_summary && stu.fee_summary.has_pending_fee) {
      setShowPendingFeePopup(true);
    } else {
      setShowPendingFeePopup(false);
    }
  };

  const handleQuickAssignFeeStructure = async () => {
    if (!profileStudent) return;
    setSavingAssignFee(true);
    try {
      const res = await fetch(`${apiBase}/internship/students/${profileStudent.id}/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
        body: JSON.stringify({ fee_structure: assigningFeeId ? Number(assigningFeeId) : null })
      });
      if (res.ok) {
        const updated = await res.json();
        setProfileStudent(updated);
        triggerToast('Fee structure assigned to student!');
        fetchStudents();
        fetchDueReminders();
        if (updated.fee_summary?.has_pending_fee) {
          setShowPendingFeePopup(true);
        }
      } else {
        triggerToast('Failed to assign fee structure.', 'error');
      }
    } catch (e) {
      triggerToast('Network error updating fee structure.', 'error');
    } finally {
      setSavingAssignFee(false);
    }
  };

  // Fee Structure Modal Handlers
  const openFsModal = (fs = null, fromStudentModal = false) => {
    setCreatingFsForStudentModal(Boolean(fromStudentModal));
    if (fs) {
      setEditingFsId(fs.id);
      setFsForm({
        name: fs.name || '',
        course_name: fs.course_name || '',
        duration: fs.duration || '3 Months',
        total_fee: String(fs.total_fee || ''),
        description: fs.description || '',
        installments: Array.isArray(fs.installments) && fs.installments.length > 0
          ? fs.installments.map((i) => ({ title: i.title || '', amount: String(i.amount || ''), due_days: i.due_days ?? 0 }))
          : [{ title: '1st Installment (At Joining)', amount: String(fs.total_fee || ''), due_days: 0 }]
      });
    } else {
      setEditingFsId(null);
      setFsForm({
        name: '',
        course_name: fromStudentModal ? (studentForm.course_name || '') : '',
        duration: fromStudentModal ? (studentForm.duration || '3 Months') : '3 Months',
        total_fee: '',
        description: '',
        installments: [
          { title: '1st Installment (At Joining)', amount: '', due_days: 0 },
          { title: '2nd Installment (After 30 Days)', amount: '', due_days: 30 }
        ]
      });
    }
    setIsFsModalOpen(true);
  };

  const handleInstallmentChange = (idx, field, val) => {
    setFsForm((prev) => {
      const updated = prev.installments.map((item, i) => (i === idx ? { ...item, [field]: val } : item));
      const sum = updated.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
      return { ...prev, installments: updated, total_fee: sum > 0 ? String(sum) : prev.total_fee };
    });
  };

  const handleSaveFeeStructure = async (e) => {
    e.preventDefault();
    setSavingFs(true);
    try {
      const cleanedInstallments = fsForm.installments
        .filter((i) => (i.title || '').trim() || Number(i.amount) > 0)
        .map((i, idx) => ({
          title: (i.title || `Installment ${idx + 1}`).trim(),
          amount: Number(i.amount || 0),
          due_days: Number(i.due_days || 0)
        }));
      const computedTotal = Number(fsForm.total_fee) || cleanedInstallments.reduce((s, x) => s + x.amount, 0);

      const payload = {
        name: fsForm.name.trim(),
        course_name: fsForm.course_name,
        duration: fsForm.duration,
        total_fee: computedTotal,
        installments: cleanedInstallments,
        description: fsForm.description,
        is_active: true
      };
      const url = editingFsId ? `${apiBase}/internship/fee-structures/${editingFsId}/` : `${apiBase}/internship/fee-structures/`;
      const method = editingFsId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const savedFs = await res.json().catch(() => null);
        triggerToast(editingFsId ? 'Fee Structure updated!' : 'Fee Structure created!');
        setIsFsModalOpen(false);
        await fetchMetaAndStructures();
        if (creatingFsForStudentModal && savedFs && savedFs.id) {
          setStudentForm((prev) => ({
            ...prev,
            fee_structure: String(savedFs.id),
            duration: savedFs.duration || prev.duration
          }));
        }
        setCreatingFsForStudentModal(false);
      } else {
        const err = await res.json().catch(() => ({}));
        triggerToast(JSON.stringify(err) || 'Failed to save fee structure.', 'error');
      }
    } catch (e) {
      triggerToast('Network error saving fee structure.', 'error');
    } finally {
      setSavingFs(false);
    }
  };

  const handleDeleteFeeStructure = async (fs) => {
    if (!window.confirm(`Delete Fee Structure "${fs.name}"?`)) return;
    try {
      const res = await fetch(`${apiBase}/internship/fee-structures/${fs.id}/`, {
        method: 'DELETE',
        headers: { Authorization: `Token ${token}` }
      });
      if (res.ok || res.status === 204) {
        triggerToast('Fee structure deleted.');
        fetchMetaAndStructures();
      }
    } catch (e) {
      triggerToast('Error deleting fee structure.', 'error');
    }
  };

  // Select student for Fee Collection (auto-select next remaining unpaid installment & remaining amount)
  const handleSelectForCollection = (stu) => {
    setSelectedCollectStudent(stu);
    const remainingInsts = (stu.fee_summary?.installment_schedule || []).filter((i) => Number(i.pending_amount || 0) > 0.01);
    const nextPending = remainingInsts[0] || null;
    const remBal = Number(stu.fee_summary?.balance_fee || 0);
    setPayForm({
      amount_paid: remBal > 0.01 ? String(nextPending ? nextPending.pending_amount : remBal) : '',
      payment_date: new Date().toISOString().split('T')[0],
      payment_mode: 'Cash',
      installment_label: nextPending ? nextPending.title : (remBal > 0.01 ? 'Remaining Balance Fee' : ''),
      reference_number: '',
      remarks: ''
    });
  };

  // Submit Fee Collection & Open Unique Receipt Popup
  const handleCollectFeeSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCollectStudent) return;
    const amt = Number(payForm.amount_paid || 0);
    const remBalance = Number(selectedCollectStudent.fee_summary?.balance_fee || 0);
    if (remBalance <= 0.01) {
      triggerToast('Payment blocked: Full fee is already paid for this student.', 'error');
      return;
    }
    if (amt <= 0) {
      triggerToast('Enter a valid amount greater than 0.', 'error');
      return;
    }
    if (amt > remBalance + 0.01) {
      triggerToast(`Payment blocked: Amount ${formatINR(amt)} exceeds remaining balance ${formatINR(remBalance)}. You can only collect ${formatINR(remBalance)} or less.`, 'error');
      return;
    }

    setCollectingFee(true);
    try {
      const res = await fetch(`${apiBase}/internship/payments/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
        body: JSON.stringify({
          student: selectedCollectStudent.id,
          amount_paid: amt,
          payment_date: payForm.payment_date,
          payment_mode: payForm.payment_mode,
          installment_label: payForm.installment_label,
          reference_number: payForm.reference_number,
          remarks: payForm.remarks
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(data.message || 'Fee collected & receipt generated!');
        if (data.student) {
          setSelectedCollectStudent(data.student);
          const remInsts = (data.student.fee_summary?.installment_schedule || []).filter((i) => Number(i.pending_amount || 0) > 0.01);
          const nextP = remInsts[0] || null;
          const nextBal = Number(data.student.fee_summary?.balance_fee || 0);
          setPayForm((prev) => ({
            ...prev,
            amount_paid: nextBal > 0.01 ? String(nextP ? nextP.pending_amount : nextBal) : '',
            installment_label: nextP ? nextP.title : (nextBal > 0.01 ? 'Remaining Balance Fee' : ''),
            reference_number: '',
            remarks: ''
          }));
        }
        setActiveReceipt(data.receipt);
        setActiveReceiptStudent(data.student || selectedCollectStudent);
        fetchStudents({ fee_status: collectFilterStatus === 'all' ? '' : collectFilterStatus, search: collectSearch.trim() });
        fetchDueReminders();
      } else {
        triggerToast(data.error || 'Failed to collect fee.', 'error');
      }
    } catch (e) {
      triggerToast('Network error collecting fee.', 'error');
    } finally {
      setCollectingFee(false);
    }
  };

  // Open Cancel Payment Modal
  const openCancelPaymentModal = (receipt) => {
    setCancelTargetReceipt(receipt);
    setCancelReason('');
  };

  const handleRequestCancelPayment = async (e) => {
    e.preventDefault();
    if (!cancelTargetReceipt || !cancelReason.trim()) return;
    setSubmittingCancel(true);
    try {
      const res = await fetch(`${apiBase}/internship/payments/${cancelTargetReceipt.id}/request-cancel/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
        body: JSON.stringify({ reason: cancelReason.trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(data.message || 'Cancellation request submitted for approval.');
        setCancelTargetReceipt(null);
        setCancelReason('');
        if (data.student) {
          if (profileStudent?.id === data.student.id) setProfileStudent(data.student);
          if (selectedCollectStudent?.id === data.student.id) setSelectedCollectStudent(data.student);
        }
        if (activeTab === 'reports') fetchReports();
        if (activeTab === 'students') fetchStudents();
        if (activeTab === 'fee-collection') fetchStudents({ fee_status: collectFilterStatus === 'all' ? '' : collectFilterStatus, search: collectSearch.trim() });
        if (canAnyApproval) fetchApprovals();
      } else {
        triggerToast(data.error || 'Failed to request payment cancellation.', 'error');
      }
    } catch (err) {
      triggerToast('Network error submitting cancellation request.', 'error');
    } finally {
      setSubmittingCancel(false);
    }
  };

  // Open Refund Request Modal
  const openRefundModal = (receipt) => {
    const maxRefund = Number(receipt.refundable_amount ?? receipt.amount_paid ?? 0);
    setRefundTargetReceipt(receipt);
    setRefundForm({
      refund_amount: maxRefund > 0 ? String(maxRefund) : '',
      refund_mode: receipt.payment_mode || 'Cash',
      refund_date: new Date().toISOString().split('T')[0],
      reason: ''
    });
  };

  const handleRequestRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundTargetReceipt) return;
    const amt = Number(refundForm.refund_amount || 0);
    if (amt <= 0) {
      triggerToast('Enter a valid refund amount greater than 0.', 'error');
      return;
    }
    if (!refundForm.reason.trim()) {
      triggerToast('Please enter a refund reason.', 'error');
      return;
    }
    setSubmittingRefund(true);
    try {
      const res = await fetch(`${apiBase}/internship/refunds/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
        body: JSON.stringify({
          payment: refundTargetReceipt.id,
          refund_amount: amt,
          refund_mode: refundForm.refund_mode,
          refund_date: refundForm.refund_date,
          reason: refundForm.reason.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(data.message || 'Refund request submitted for approval.');
        setRefundTargetReceipt(null);
        if (data.student) {
          if (profileStudent?.id === data.student.id) setProfileStudent(data.student);
          if (selectedCollectStudent?.id === data.student.id) setSelectedCollectStudent(data.student);
        }
        if (activeTab === 'reports') fetchReports();
        if (activeTab === 'students') fetchStudents();
        if (activeTab === 'fee-collection') fetchStudents({ fee_status: collectFilterStatus === 'all' ? '' : collectFilterStatus, search: collectSearch.trim() });
        if (canAnyApproval) fetchApprovals();
      } else {
        triggerToast(data.error || 'Failed to submit refund request.', 'error');
      }
    } catch (err) {
      triggerToast('Network error submitting refund request.', 'error');
    } finally {
      setSubmittingRefund(false);
    }
  };

  // Submit Cancel or Refund Approval / Rejection
  const handleConfirmReviewAction = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    setSubmittingReview(true);
    try {
      const url = reviewModal.type === 'cancel'
        ? `${apiBase}/internship/payments/${reviewModal.item.id}/review-cancel/`
        : `${apiBase}/internship/refunds/${reviewModal.item.id}/review/`;

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Token ${token}` },
        body: JSON.stringify({ action: reviewModal.action, remarks: reviewRemarks.trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        triggerToast(data.message || 'Decision saved successfully.');
        setReviewModal(null);
        setReviewRemarks('');
        fetchApprovals();
        fetchDueReminders();
        if (activeTab === 'reports') fetchReports();
        if (data.student) {
          if (profileStudent?.id === data.student.id) setProfileStudent(data.student);
          if (selectedCollectStudent?.id === data.student.id) setSelectedCollectStudent(data.student);
        }
      } else {
        triggerToast(data.error || 'Failed to process approval.', 'error');
      }
    } catch (err) {
      triggerToast('Network error processing approval.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Print Official Fee Receipt in a Clean Printable Window
  const handlePrintReceipt = (receipt, stuObj = null) => {
    const summary = stuObj?.fee_summary || null;
    const win = window.open('', '_blank', 'width=820,height=720');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`
      <html>
        <head>
          <title>Fee Receipt - ${receipt.receipt_number}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 32px; color: #0f172a; background: #fff; }
            .box { border: 2px solid #0e3d8f; border-radius: 10px; padding: 28px 32px; max-width: 720px; margin: 0 auto; }
            .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px double #0e3d8f; padding-bottom: 14px; margin-bottom: 18px; }
            .title { font-size: 20px; font-weight: 800; color: #0e3d8f; }
            .rcpt-no { font-size: 14px; font-weight: 800; color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; padding: 6px 12px; border-radius: 6px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 20px; margin-bottom: 18px; font-size: 13px; background: #f8fafc; padding: 14px; border-radius: 8px; border: 1px solid #e2e8f0; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 13px; }
            th, td { border: 1px solid #cbd5e1; padding: 9px 12px; text-align: left; }
            th { background: #eff6ff; color: #1e3a8a; }
            .amt { text-align: right; font-weight: 700; }
            .totals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 24px; }
            .tot-card { padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; text-align: center; }
            .sigs { display: flex; justify-content: space-between; margin-top: 44px; font-size: 12px; color: #475569; }
            .sig-line { border-top: 1px solid #475569; width: 190px; text-align: center; padding-top: 6px; }
          </style>
        </head>
        <body onload="window.print()">
          <div class="box">
            <div class="hdr">
              <div>
                <img src="/iqraa-logo.png" alt="IQRAA" style="height:40px;margin-bottom:4px;object-fit:contain;" />
                <div class="title">INTERNSHIP FEE RECEIPT</div>
                <div style="font-size:12px;color:#475569;">IQRAA International Hospital &amp; Research Centre</div>
              </div>
              <div style="text-align:right;">
                <div class="rcpt-no">Receipt No: ${receipt.receipt_number}</div>
                <div style="font-size:12px;color:#475569;margin-top:6px;">Date: <strong>${receipt.payment_date}</strong></div>
              </div>
            </div>
            <div class="grid">
              <div><strong>Reg. No:</strong> ${receipt.registration_no || stuObj?.registration_no || '-'}</div>
              <div><strong>Student Name:</strong> ${receipt.student_name || stuObj?.student_name || '-'}</div>
              <div><strong>Mobile:</strong> ${receipt.mobile || stuObj?.mobile || '-'}</div>
              <div><strong>Course:</strong> ${receipt.course_name || stuObj?.course_name || '-'}</div>
              <div><strong>College:</strong> ${receipt.college_name || stuObj?.college_name || '-'}</div>
              <div><strong>Duration:</strong> ${receipt.duration || stuObj?.duration || '-'}</div>
              <div><strong>Fee Structure:</strong> ${receipt.fee_structure_name || stuObj?.fee_structure_name || '-'}</div>
              <div><strong>Payment Mode:</strong> ${receipt.payment_mode}${receipt.reference_number ? ` (Ref: ${receipt.reference_number})` : ''}</div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Particulars / Installment</th>
                  <th class="amt">Amount Paid (INR)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>${receipt.installment_label || 'Internship Training Fee'}${receipt.remarks ? ` — ${receipt.remarks}` : ''}</td>
                  <td class="amt" style="font-size:16px;color:#166534;">₹${Number(receipt.amount_paid || 0).toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>
            ${summary ? `
              <div class="totals">
                <div class="tot-card"><div style="font-size:11px;color:#64748b;">TOTAL FEE</div><div style="font-size:15px;font-weight:800;">₹${Number(summary.total_fee || 0).toLocaleString('en-IN')}</div></div>
                <div class="tot-card"><div style="font-size:11px;color:#64748b;">TOTAL PAID TO DATE</div><div style="font-size:15px;font-weight:800;color:#166534;">₹${Number(summary.total_paid || 0).toLocaleString('en-IN')}</div></div>
                <div class="tot-card"><div style="font-size:11px;color:#64748b;">BALANCE PENDING</div><div style="font-size:15px;font-weight:800;color:${summary.balance_fee > 0 ? '#dc2626' : '#166534'};">₹${Number(summary.balance_fee || 0).toLocaleString('en-IN')}</div></div>
              </div>
            ` : ''}
            <div class="sigs">
              <div class="sig-line">Student / Payee Signature</div>
              <div class="sig-line">Authorized Signatory (${receipt.collected_by_username || 'Admin'})</div>
            </div>
          </div>
        </body>
      </html>
    `);
    win.document.close();
  };

  // Export Internship Report Excel
  const handleExportInternshipReport = (type) => {
    const params = new URLSearchParams({ report_type: type });
    if (repSearch.trim()) params.append('search', repSearch.trim());
    if (repCourse) params.append('course_name', repCourse);
    if (repCollege) params.append('college_name', repCollege);
    if (repDojFrom) params.append('doj_from', repDojFrom);
    if (repDojTo) params.append('doj_to', repDojTo);
    if (repFeeStructure) params.append('fee_structure', repFeeStructure);
    if (repDuration) params.append('duration', repDuration);
    if (repFeeStatus && repFeeStatus !== 'all') params.append('fee_status', repFeeStatus);
    if (repDateFrom) params.append('date_from', repDateFrom);
    if (repDateTo) params.append('date_to', repDateTo);
    if (repPayMode && repPayMode !== 'all') params.append('payment_mode', repPayMode);
    if (selectedBranch) params.append('branch', selectedBranch);

    triggerToast('Preparing Excel export...');
    fetch(`${apiBase}/internship/reports/export-excel/?${params.toString()}`, {
      headers: { Authorization: `Token ${token}` }
    })
      .then((res) => res.blob())
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `internship_${type}_report_${new Date().toISOString().split('T')[0]}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        triggerToast('Excel report downloaded!');
      })
      .catch(() => triggerToast('Failed to export report.', 'error'));
  };

  const renderFeeBadge = (summary) => {
    if (!summary) return null;
    if (summary.fee_status === 'Paid') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '700', backgroundColor: '#065f46', color: '#ffffff', border: '1px solid #064e3b' }}>
          <CheckCircle2 size={12} /> Paid
        </span>
      );
    }
    if (summary.fee_status === 'Overdue') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', backgroundColor: '#991b1b', color: '#ffffff', border: '1px solid #7f1d1d', boxShadow: '0 1px 2px rgba(153,27,27,0.25)' }}>
          <AlertTriangle size={12} /> Fee Overdue
        </span>
      );
    }
    if (summary.fee_status === 'Pending' || summary.fee_status === 'Partial') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '800', backgroundColor: '#92400e', color: '#ffffff', border: '1px solid #78350f', boxShadow: '0 1px 2px rgba(146,64,14,0.25)' }}>
          <Bell size={12} /> Fee Due
        </span>
      );
    }
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '12px', fontSize: '11px', fontWeight: '600', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1' }}>
        Not Assigned
      </span>
    );
  };

  const renderReceiptStatusBadge = (p) => {
    const cs = p.cancellation_status || 'None';
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
        {cs === 'Approved' ? (
          <span style={{ padding: '2px 7px', borderRadius: '10px', fontSize: '10.5px', fontWeight: '800', backgroundColor: '#991b1b', color: '#ffffff' }} title={p.cancellation_reason || ''}>
            Cancelled
          </span>
        ) : cs === 'Pending' ? (
          <span style={{ padding: '2px 7px', borderRadius: '10px', fontSize: '10.5px', fontWeight: '700', backgroundColor: '#92400e', color: '#ffffff' }} title={`Reason: ${p.cancellation_reason || ''}`}>
            Cancel Pending
          </span>
        ) : (
          <span style={{ padding: '2px 7px', borderRadius: '10px', fontSize: '10.5px', fontWeight: '700', backgroundColor: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0' }}>
            Active
          </span>
        )}
        {Number(p.approved_refunded_amount || 0) > 0 && (
          <span style={{ padding: '1px 6px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', backgroundColor: '#581c87', color: '#ffffff' }}>
            Refunded {formatINR(p.approved_refunded_amount)}
          </span>
        )}
        {Number(p.pending_refund_amount || 0) > 0 && (
          <span style={{ padding: '1px 6px', borderRadius: '8px', fontSize: '10px', fontWeight: '700', backgroundColor: '#b45309', color: '#ffffff' }}>
            Refund Pending {formatINR(p.pending_refund_amount)}
          </span>
        )}
      </div>
    );
  };

  // Pagination slices for Students
  const totalStuPages = Math.max(1, Math.ceil(students.length / stuPageSize));
  const safeStuPage = Math.min(stuPage, totalStuPages);
  const pagedStudents = students.slice((safeStuPage - 1) * stuPageSize, safeStuPage * stuPageSize);

  return (
    <div>
      {toast && (
        <div className={`alert-toast alert-${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <GraduationCap size={26} color="var(--primary)" />
          <h1 className="dashboard-title" style={{ marginBottom: 0 }}>Internship Training Management</h1>
          {selectedBranch && (
            <span style={{ backgroundColor: 'rgba(234, 88, 12, 0.08)', color: 'var(--accent)', padding: '4px 12px', borderRadius: '16px', fontSize: '12px', fontWeight: '600', border: '1px solid rgba(234, 88, 12, 0.2)' }}>
              Branch: {selectedBranch}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => { fetchDueReminders(); setIsDuesReminderOpen(true); }}
            style={{
              backgroundColor: dueReminderStudents.length > 0 ? '#991b1b' : '#334155',
              color: '#ffffff',
              border: 'none',
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: '700',
              boxShadow: dueReminderStudents.length > 0 ? '0 2px 8px rgba(153, 27, 27, 0.35)' : 'none'
            }}
            title="View Fee Dues Reminder (Only Due Students)"
          >
            <Bell size={15} />
            <span>Dues Reminder</span>
            <span style={{
              backgroundColor: '#ffffff',
              color: dueReminderStudents.length > 0 ? '#991b1b' : '#334155',
              padding: '1px 7px',
              borderRadius: '10px',
              fontSize: '11px',
              fontWeight: '800'
            }}>
              {dueReminderStudents.length}
            </span>
          </button>
          {canStudents && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => setIsCourseModalOpen(true)}>
                <Plus size={14} />
                <span>Add Course</span>
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => openRegisterModal(null)}>
                <Plus size={15} />
                <span>Register Student</span>
              </button>
            </>
          )}
          {canFeeStructures && activeTab === 'fee-structures' && (
            <button className="btn btn-primary btn-sm" onClick={() => openFsModal(null)}>
              <Plus size={15} />
              <span>Create Fee Structure</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '6px', borderBottom: '2px solid var(--border-color)', marginBottom: '20px', flexWrap: 'wrap' }}>
        {availableTabs.map((t) => {
          const IconComp = t.icon;
          const isAct = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => handleTabSwitch(t.key)}
              style={{
                background: isAct ? '#ffffff' : 'transparent',
                color: isAct ? 'var(--primary)' : 'var(--text-muted)',
                border: 'none',
                borderBottom: isAct ? '3px solid var(--primary)' : '3px solid transparent',
                padding: '10px 18px',
                fontSize: '13.5px',
                fontWeight: isAct ? '700' : '500',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px'
              }}
            >
              <IconComp size={16} />
              <span>{t.label}</span>
              {t.key === 'approvals' && pendingApprovalsTotal > 0 && (
                <span style={{
                  backgroundColor: '#991b1b',
                  color: '#ffffff',
                  padding: '1px 7px',
                  borderRadius: '10px',
                  fontSize: '11px',
                  fontWeight: '800'
                }}>
                  {pendingApprovalsTotal}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: REGISTERED STUDENTS & PROFILES                             */}
      {/* ================================================================= */}
      {activeTab === 'students' && canStudents && (
        <div>
          {/* Common Student Filters */}
          <div className="filter-bar" style={{ marginBottom: '16px' }}>
            <div className="filter-item filter-search">
              <label className="form-label">Search</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Name, Reg No, Mobile, College..."
                  value={stuSearch}
                  onChange={(e) => setStuSearch(e.target.value)}
                  style={{ paddingLeft: '36px' }}
                />
                <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            <div className="filter-item">
              <label className="form-label">Course</label>
              <select className="form-control" value={stuCourse} onChange={(e) => setStuCourse(e.target.value)}>
                <option value="">All Courses</option>
                {courses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="filter-item">
              <label className="form-label">College</label>
              <select className="form-control" value={stuCollege} onChange={(e) => setStuCollege(e.target.value)}>
                <option value="">All Colleges</option>
                {colleges.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div className="filter-item">
              <label className="form-label">Fee Structure</label>
              <select className="form-control" value={stuFeeStructure} onChange={(e) => setStuFeeStructure(e.target.value)}>
                <option value="">All Structures</option>
                <option value="unassigned">Not Assigned</option>
                {feeStructures.map((fs) => <option key={fs.id} value={fs.id}>{formatFeeStructureOption(fs)}</option>)}
              </select>
            </div>

            <div className="filter-item">
              <label className="form-label">Duration</label>
              <select className="form-control" value={stuDuration} onChange={(e) => setStuDuration(e.target.value)}>
                <option value="">All Durations</option>
                {durations.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            <div className="filter-item">
              <label className="form-label">DOJ From</label>
              <input type="date" className="form-control" value={stuDojFrom} onChange={(e) => setStuDojFrom(e.target.value)} />
            </div>

            <div className="filter-item">
              <label className="form-label">DOJ To</label>
              <input type="date" className="form-control" value={stuDojTo} onChange={(e) => setStuDojTo(e.target.value)} />
            </div>

            <div className="filter-item">
              <label className="form-label">Fee Status</label>
              <select className="form-control" value={stuFeeStatus} onChange={(e) => setStuFeeStatus(e.target.value)}>
                <option value="all">All</option>
                <option value="due_soon">Due Within 10 Days / Overdue</option>
                <option value="pending">All Pending Fee</option>
                <option value="overdue">Overdue Installment</option>
                <option value="paid">Fully Paid</option>
                <option value="no_fee">No Fee Assigned</option>
              </select>
            </div>

            <div className="filter-item">
              <label className="form-label">Photo</label>
              <select className="form-control" value={stuPhoto} onChange={(e) => setStuPhoto(e.target.value)}>
                <option value="">All</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>

          {loadingStudents ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '50px' }}><span className="spinner"></span></div>
          ) : students.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '44px', color: 'var(--text-muted)' }}>
              <GraduationCap size={36} style={{ opacity: 0.4, marginBottom: '10px' }} />
              <p style={{ margin: '0 0 12px' }}>No registered internship students found matching your filters.</p>
              <button className="btn btn-primary btn-sm" onClick={() => openRegisterModal(null)}>
                <Plus size={14} /> <span>Register First Student</span>
              </button>
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Reg No</th>
                      <th>Student Profile</th>
                      <th>Course</th>
                      <th>College</th>
                      <th>DOJ</th>
                      <th>Duration</th>
                      <th style={{ textAlign: 'center' }}>Photo</th>
                      <th>Fee Structure</th>
                      <th style={{ textAlign: 'right' }}>Paid / Bal</th>
                      <th>Fee Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedStudents.map((stu) => {
                      const fs = stu.fee_summary || {};
                      const rowBg = fs.is_overdue ? '#fee2e2' : (fs.has_pending_fee ? '#fef3c7' : undefined);
                      const rowLeftBorder = fs.is_overdue ? '4px solid #991b1b' : (fs.has_pending_fee ? '4px solid #b45309' : undefined);
                      return (
                        <tr key={stu.id} style={{ backgroundColor: rowBg, borderLeft: rowLeftBorder }}>
                          <td style={{ fontWeight: '700', color: 'var(--primary)', whiteSpace: 'nowrap' }}>{stu.registration_no}</td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              {stu.photo_url ? (
                                <img
                                  src={resolveMediaUrl(stu.photo_url)}
                                  alt={stu.student_name}
                                  onClick={() => handleOpenProfile(stu)}
                                  style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #cbd5e1', cursor: 'pointer', flexShrink: 0 }}
                                />
                              ) : null}
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenProfile(stu)}
                                    style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', color: '#0f172a', fontWeight: '700', fontSize: '13.5px' }}
                                    title="Click to open Student Profile"
                                  >
                                    {stu.student_name}
                                  </button>
                                  {fs.has_pending_fee && (
                                    <span
                                      onClick={() => handleOpenProfile(stu)}
                                      title={fs.is_overdue ? `Overdue fee: ${formatINR(fs.overdue_amount)}` : `Pending balance: ${formatINR(fs.balance_fee)}`}
                                      style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', color: fs.is_overdue ? '#991b1b' : '#92400e' }}
                                    >
                                      <AlertTriangle size={15} />
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                                  <Phone size={11} /> {stu.mobile}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ fontWeight: '600', color: '#0369a1' }}>{stu.course_name}</td>
                          <td>{stu.college_name}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{stu.date_of_joining}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{stu.duration}</td>
                          <td style={{ textAlign: 'center' }}>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '10px',
                              fontSize: '11px',
                              fontWeight: '700',
                              backgroundColor: stu.has_photo ? '#ecfdf5' : '#f1f5f9',
                              color: stu.has_photo ? '#047857' : '#64748b',
                              border: `1px solid ${stu.has_photo ? '#a7f3d0' : '#cbd5e1'}`
                            }}>
                              {stu.has_photo ? 'Yes' : 'No'}
                            </span>
                          </td>
                          <td>
                            {stu.fee_structure_name ? (
                              <div>
                                <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '12.5px' }}>
                                  {stu.fee_structure_name}
                                  {stu.fee_structure_duration ? <span style={{ color: '#475569', fontWeight: '600' }}> ({stu.fee_structure_duration})</span> : null}
                                </div>
                                <div style={{ fontSize: '12px', color: '#1e3a8a', fontWeight: '700', marginTop: '2px' }}>
                                  Total: {formatINR(fs.total_fee)}
                                </div>
                              </div>
                            ) : (
                              <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Not Assigned</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap', fontSize: '12px' }}>
                            <div style={{ color: '#065f46' }}>Paid: <strong>{formatINR(fs.total_paid)}</strong></div>
                            <div style={{ color: fs.balance_fee > 0 ? '#991b1b' : '#065f46', fontWeight: fs.balance_fee > 0 ? '800' : '600' }}>
                              Bal: <strong>{formatINR(fs.balance_fee)}</strong>
                            </div>
                            {fs.total_refunded > 0 && (
                              <div style={{ color: '#581c87', fontSize: '11px' }}>Ref: {formatINR(fs.total_refunded)}</div>
                            )}
                          </td>
                          <td>{renderFeeBadge(fs)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                              <button
                                onClick={() => handleOpenProfile(stu)}
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '5px 8px', fontSize: '11.5px', color: 'var(--primary)' }}
                                title="Open Student Profile"
                              >
                                <Eye size={13} /> <span>Profile</span>
                              </button>
                              {canFeeCollection && fs.has_pending_fee && (
                                <button
                                  onClick={() => {
                                    handleSelectForCollection(stu);
                                    handleTabSwitch('fee-collection');
                                  }}
                                  className="btn btn-primary btn-sm"
                                  style={{ padding: '5px 8px', fontSize: '11.5px', backgroundColor: '#166534', borderColor: '#166534' }}
                                  title="Collect Fee"
                                >
                                  <Wallet size={13} />
                                </button>
                              )}
                              <button onClick={() => openRegisterModal(stu)} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: '4px' }} title="Edit Student">
                                <Edit size={15} />
                              </button>
                              <button onClick={() => handleDeleteStudent(stu)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }} title="Delete Student">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                currentPage={safeStuPage}
                pageSize={stuPageSize}
                totalItems={students.length}
                onPageChange={setStuPage}
                onPageSizeChange={(sz) => { setStuPageSize(sz); setStuPage(1); }}
              />
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: FEE STRUCTURES                                             */}
      {/* ================================================================= */}
      {activeTab === 'fee-structures' && canFeeStructures && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>Internship Fee Structures &amp; Installment Periods</h2>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Define reusable fee structures with installment due periods (days from Date of Joining).
              </p>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => openFsModal(null)}>
              <Plus size={15} /> <span>New Fee Structure</span>
            </button>
          </div>

          {feeStructures.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '44px', color: 'var(--text-muted)' }}>
              No fee structures created yet. Click <strong>New Fee Structure</strong> to add one with installment periods.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '16px' }}>
              {feeStructures.map((fs) => (
                <div key={fs.id} className="card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '10px' }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800', color: '#0f172a' }}>{fs.name}</h3>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px' }}>
                          {fs.course_name ? `Course: ${fs.course_name}` : 'All Courses'} • Duration: <strong>{fs.duration || '-'}</strong>
                        </div>
                      </div>
                      <span style={{ fontSize: '18px', fontWeight: '800', color: '#166534', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', padding: '4px 10px', borderRadius: '8px', whiteSpace: 'nowrap' }}>
                        {formatINR(fs.total_fee)}
                      </span>
                    </div>

                    {fs.description && (
                      <p style={{ fontSize: '12px', color: '#475569', margin: '0 0 10px' }}>{fs.description}</p>
                    )}

                    <div style={{ backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', padding: '10px 12px', marginBottom: '12px' }}>
                      <div style={{ fontSize: '11px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Installment Schedule ({(fs.installments || []).length})
                      </div>
                      {(fs.installments || []).length === 0 ? (
                        <div style={{ fontSize: '12px', color: '#64748b' }}>Single full payment at joining</div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          {fs.installments.map((inst, idx) => (
                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', borderBottom: idx === fs.installments.length - 1 ? 'none' : '1px dashed #e2e8f0', paddingBottom: '4px' }}>
                              <span>
                                <strong>{inst.title}</strong>{' '}
                                <span style={{ color: '#64748b' }}>({inst.due_days === 0 ? 'At DOJ' : `DOJ + ${inst.due_days}d`})</span>
                              </span>
                              <strong style={{ color: '#0f172a' }}>{formatINR(inst.amount)}</strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>
                      Assigned Students: <strong>{fs.student_count || 0}</strong>
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openFsModal(fs)} style={{ padding: '4px 10px', fontSize: '11.5px' }}>
                        <Edit size={13} /> Edit
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleDeleteFeeStructure(fs)} style={{ padding: '4px 10px', fontSize: '11.5px', color: '#dc2626', borderColor: '#fca5a5' }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: FEE COLLECTION & UNIQUE RECEIPT GENERATION                 */}
      {/* ================================================================= */}
      {activeTab === 'fee-collection' && canFeeCollection && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 380px) 1fr', gap: '20px', alignItems: 'start' }}>
          {/* Left Panel: Select Student */}
          <div className="card" style={{ padding: '16px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Users size={16} color="var(--primary)" /> <span>Select Student for Fee Collection</span>
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search student name / reg no / mobile..."
                  value={collectSearch}
                  onChange={(e) => setCollectSearch(e.target.value)}
                  style={{ paddingLeft: '34px', fontSize: '13px' }}
                />
                <Search size={14} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
              <select className="form-control" value={collectFilterStatus} onChange={(e) => setCollectFilterStatus(e.target.value)} style={{ fontSize: '12.5px' }}>
                <option value="pending">Pending Fee Students Only</option>
                <option value="overdue">Overdue Installments Only</option>
                <option value="all">All Registered Students</option>
              </select>
            </div>

            <div style={{ maxHeight: '540px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {loadingStudents ? (
                <div style={{ textAlign: 'center', padding: '24px' }}><span className="spinner"></span></div>
              ) : students.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)', fontSize: '12.5px' }}>No matching students found.</div>
              ) : (
                students.map((stu) => {
                  const fs = stu.fee_summary || {};
                  const isSel = selectedCollectStudent?.id === stu.id;
                  return (
                    <div
                      key={stu.id}
                      onClick={() => handleSelectForCollection(stu)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: isSel ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                        backgroundColor: isSel ? '#eff6ff' : '#ffffff',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <strong style={{ fontSize: '13px', color: '#0f172a' }}>{stu.student_name}</strong>
                        {fs.has_pending_fee && <AlertTriangle size={14} color={fs.is_overdue ? '#dc2626' : '#d97706'} />}
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>
                        {stu.registration_no} • {stu.course_name}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '11.5px' }}>
                        <span>Bal: <strong style={{ color: fs.balance_fee > 0 ? '#dc2626' : '#166534' }}>{formatINR(fs.balance_fee)}</strong></span>
                        {renderFeeBadge(fs)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel: Fee Details & Collection Form */}
          <div className="card" style={{ padding: '22px' }}>
            {!selectedCollectStudent ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                <Wallet size={40} style={{ opacity: 0.35, marginBottom: '12px' }} />
                <h3 style={{ margin: '0 0 6px', color: '#334155' }}>Select a Student</h3>
                <p style={{ margin: 0, fontSize: '13px' }}>
                  Click a student on the left to view their assigned fee structure, installment dues, collect payment, and generate a unique receipt.
                </p>
              </div>
            ) : (() => {
              const stu = selectedCollectStudent;
              const fs = stu.fee_summary || {};
              return (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '14px', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: '700' }}>{stu.registration_no}</div>
                      <h2 style={{ margin: '2px 0', fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>{stu.student_name}</h2>
                      <div style={{ fontSize: '12.5px', color: '#64748b' }}>
                        {stu.course_name} • {stu.college_name} • DOJ: <strong>{stu.date_of_joining}</strong> • Duration: <strong>{stu.duration}</strong>
                      </div>
                    </div>
                    {renderFeeBadge(fs)}
                  </div>

                  {/* Fee Summary Boxes */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '18px' }}>
                    <div style={{ padding: '12px 14px', borderRadius: '8px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: '11px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Total Assigned Fee</div>
                      <div style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', marginTop: '3px' }}>{formatINR(fs.total_fee)}</div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>{stu.fee_structure_name || 'No Structure Assigned'}</div>
                    </div>
                    <div style={{ padding: '12px 14px', borderRadius: '8px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                      <div style={{ fontSize: '11px', color: '#166534', fontWeight: '700', textTransform: 'uppercase' }}>Total Paid</div>
                      <div style={{ fontSize: '20px', fontWeight: '800', color: '#166534', marginTop: '3px' }}>{formatINR(fs.total_paid)}</div>
                      <div style={{ fontSize: '11px', color: '#15803d' }}>{fs.payments_count || 0} receipt(s)</div>
                    </div>
                    <div style={{ padding: '12px 14px', borderRadius: '8px', backgroundColor: fs.balance_fee > 0 ? '#fef2f2' : '#f0fdf4', border: `1px solid ${fs.balance_fee > 0 ? '#fecaca' : '#bbf7d0'}` }}>
                      <div style={{ fontSize: '11px', color: fs.balance_fee > 0 ? '#b91c1c' : '#166534', fontWeight: '700', textTransform: 'uppercase' }}>Balance Pending</div>
                      <div style={{ fontSize: '20px', fontWeight: '800', color: fs.balance_fee > 0 ? '#dc2626' : '#166534', marginTop: '3px' }}>{formatINR(fs.balance_fee)}</div>
                      <div style={{ fontSize: '11px', color: fs.balance_fee > 0 ? '#b91c1c' : '#15803d' }}>
                        {fs.is_overdue ? `${fs.overdue_installments_count} overdue installment(s)` : (fs.balance_fee > 0 ? 'Amount due' : 'Fully Settled')}
                      </div>
                    </div>
                  </div>

                  {/* Remaining Installments Breakdown (Shows ONLY unpaid / partially paid installments) */}
                  {(() => {
                    const allSchedule = fs.installment_schedule || [];
                    const remainingSchedule = allSchedule.filter((i) => Number(i.pending_amount || 0) > 0.01);
                    const paidCount = allSchedule.length - remainingSchedule.length;
                    if (allSchedule.length === 0) return null;
                    return (
                      <div style={{ marginBottom: '18px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#334155' }}>
                            Remaining Installments Due ({remainingSchedule.length})
                            {remainingSchedule.length > 0 && <span style={{ fontWeight: '500', color: '#64748b' }}> — Click a row to auto-fill</span>}
                          </div>
                          {paidCount > 0 && (
                            <span style={{ fontSize: '11px', fontWeight: '700', color: '#065f46', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', padding: '2px 8px', borderRadius: '10px' }}>
                              ✓ {paidCount} Installment{paidCount > 1 ? 's' : ''} Already Paid
                            </span>
                          )}
                        </div>
                        {remainingSchedule.length === 0 ? (
                          <div style={{ padding: '12px 14px', borderRadius: '8px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: '12.5px', fontWeight: '700' }}>
                            ✓ All installments have been paid in full.
                          </div>
                        ) : (
                          <div className="table-container">
                            <table className="data-table" style={{ fontSize: '12.5px' }}>
                              <thead>
                                <tr>
                                  <th>Remaining Installment</th>
                                  <th>Due Date</th>
                                  <th style={{ textAlign: 'right' }}>Installment Amt</th>
                                  <th style={{ textAlign: 'right' }}>Paid</th>
                                  <th style={{ textAlign: 'right' }}>Remaining Due</th>
                                  <th>Status</th>
                                </tr>
                              </thead>
                              <tbody>
                                {remainingSchedule.map((inst) => (
                                  <tr
                                    key={inst.index}
                                    onClick={() => {
                                      setPayForm((p) => ({ ...p, amount_paid: String(inst.pending_amount), installment_label: inst.title }));
                                    }}
                                    style={{
                                      cursor: 'pointer',
                                      backgroundColor: inst.status === 'Overdue' ? '#fee2e2' : (payForm.installment_label === inst.title ? '#eff6ff' : undefined)
                                    }}
                                  >
                                    <td style={{ fontWeight: '700' }}>{inst.title}</td>
                                    <td style={{ whiteSpace: 'nowrap' }}>{inst.due_date}</td>
                                    <td style={{ textAlign: 'right' }}>{formatINR(inst.amount)}</td>
                                    <td style={{ textAlign: 'right', color: '#166534' }}>{formatINR(inst.paid_amount)}</td>
                                    <td style={{ textAlign: 'right', fontWeight: '800', color: '#991b1b' }}>{formatINR(inst.pending_amount)}</td>
                                    <td>
                                      <span style={{
                                        padding: '2px 8px',
                                        borderRadius: '10px',
                                        fontSize: '10.5px',
                                        fontWeight: '700',
                                        backgroundColor: inst.status === 'Overdue' ? '#991b1b' : '#92400e',
                                        color: '#ffffff'
                                      }}>
                                        {inst.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Collect Fee Form */}
                  {!stu.fee_structure ? (
                    <div style={{ padding: '14px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', color: '#92400e', fontSize: '13px' }}>
                      No Fee Structure is assigned to this student yet. Open the student profile or edit the student to assign a fee structure first.
                    </div>
                  ) : Number(fs.balance_fee || 0) <= 0.01 ? (
                    <div style={{ padding: '16px', backgroundColor: '#ecfdf5', border: '2px solid #065f46', borderRadius: '10px', color: '#065f46', fontSize: '13.5px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                      <CheckCircle2 size={20} />
                      <span>Full Fee Paid (Remaining Balance: ₹0). No additional payment can be collected for this student.</span>
                    </div>
                  ) : (() => {
                    const remainingInsts = (fs.installment_schedule || []).filter((i) => Number(i.pending_amount || 0) > 0.01);
                    const enteredAmt = Number(payForm.amount_paid || 0);
                    const remBalance = Number(fs.balance_fee || 0);
                    const isOverpaying = enteredAmt > remBalance + 0.01;
                    return (
                      <form onSubmit={handleCollectFeeSubmit} style={{ backgroundColor: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                          <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Receipt size={15} color="#166534" /> <span>Collect Payment &amp; Generate Receipt</span>
                          </h4>
                          <span style={{ fontSize: '12px', fontWeight: '700', color: '#991b1b', backgroundColor: '#fee2e2', padding: '3px 10px', borderRadius: '8px', border: '1px solid #fca5a5' }}>
                            Max Collectible Balance: {formatINR(remBalance)}
                          </span>
                        </div>
                        <div className="grid-cols-2" style={{ gap: '12px' }}>
                          <div className="form-group" style={{ marginBottom: '10px' }}>
                            <label className="form-label">Amount to Collect (₹) * <span style={{ fontWeight: '500', color: '#64748b' }}>(Max {formatINR(remBalance)})</span></label>
                            <input
                              type="number"
                              step="0.01"
                              min="1"
                              max={remBalance}
                              className="form-control"
                              style={isOverpaying ? { borderColor: '#991b1b', backgroundColor: '#fef2f2', color: '#991b1b', fontWeight: '700' } : undefined}
                              value={payForm.amount_paid}
                              onChange={(e) => setPayForm({ ...payForm, amount_paid: e.target.value })}
                              required
                            />
                            {isOverpaying && (
                              <div style={{ marginTop: '6px', padding: '7px 10px', borderRadius: '6px', backgroundColor: '#fee2e2', border: '1.5px solid #991b1b', color: '#7f1d1d', fontSize: '12px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                                <span>Payment blocked: Entered amount exceeds remaining balance ({formatINR(remBalance)}). You can collect {formatINR(remBalance)} or less.</span>
                              </div>
                            )}
                          </div>
                          <div className="form-group" style={{ marginBottom: '10px' }}>
                            <label className="form-label">Payment Mode *</label>
                            <select className="form-control" value={payForm.payment_mode} onChange={(e) => setPayForm({ ...payForm, payment_mode: e.target.value })}>
                              <option value="Cash">Cash</option>
                              <option value="UPI">UPI</option>
                              <option value="Card">Card</option>
                              <option value="Bank Transfer">Bank Transfer</option>
                              <option value="Cheque">Cheque</option>
                            </select>
                          </div>
                          <div className="form-group" style={{ marginBottom: '10px' }}>
                            <label className="form-label">Remaining Installment / Particulars</label>
                            {remainingInsts.length > 0 ? (
                              <select
                                className="form-control"
                                value={payForm.installment_label}
                                onChange={(e) => {
                                  const sel = e.target.value;
                                  const matched = remainingInsts.find((i) => i.title === sel);
                                  setPayForm({
                                    ...payForm,
                                    installment_label: sel,
                                    amount_paid: matched ? String(matched.pending_amount) : String(remBalance)
                                  });
                                }}
                              >
                                {remainingInsts.map((inst) => (
                                  <option key={inst.index} value={inst.title}>
                                    {inst.title} — Remaining {formatINR(inst.pending_amount)} (Due {inst.due_date})
                                  </option>
                                ))}
                                {remainingInsts.length > 1 && (
                                  <option value="Full Remaining Balance">
                                    Full Remaining Balance — {formatINR(remBalance)}
                                  </option>
                                )}
                              </select>
                            ) : (
                              <input
                                type="text"
                                className="form-control"
                                placeholder="e.g. Remaining Fee"
                                value={payForm.installment_label}
                                onChange={(e) => setPayForm({ ...payForm, installment_label: e.target.value })}
                              />
                            )}
                          </div>
                          <div className="form-group" style={{ marginBottom: '10px' }}>
                            <label className="form-label">Payment Date</label>
                            <input
                              type="date"
                              className="form-control"
                              value={payForm.payment_date}
                              onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })}
                              required
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: '10px' }}>
                            <label className="form-label">Reference / Transaction No (Optional)</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="UPI / UTR / Cheque No."
                              value={payForm.reference_number}
                              onChange={(e) => setPayForm({ ...payForm, reference_number: e.target.value })}
                            />
                          </div>
                          <div className="form-group" style={{ marginBottom: '10px' }}>
                            <label className="form-label">Remarks</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="Optional notes"
                              value={payForm.remarks}
                              onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })}
                            />
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                          <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={collectingFee || isOverpaying || enteredAmt <= 0}
                            style={{
                              backgroundColor: isOverpaying ? '#991b1b' : '#166534',
                              borderColor: isOverpaying ? '#991b1b' : '#166534',
                              opacity: (collectingFee || isOverpaying || enteredAmt <= 0) ? 0.6 : 1,
                              cursor: (collectingFee || isOverpaying || enteredAmt <= 0) ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <Receipt size={15} />
                            <span>{collectingFee ? 'Generating Receipt...' : (isOverpaying ? 'Blocked: Exceeds Balance' : 'Collect Fee & Generate Receipt')}</span>
                          </button>
                        </div>
                      </form>
                    );
                  })()}

                  {/* Student's Past Receipts */}
                  {(stu.payments || []).length > 0 && (
                    <div style={{ marginBottom: '18px' }}>
                      <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>
                        Generated Receipts History ({stu.payments.length})
                      </div>
                      <div className="table-container">
                        <table className="data-table" style={{ fontSize: '12px' }}>
                          <thead>
                            <tr>
                              <th>Receipt No</th>
                              <th>Date</th>
                              <th>Installment</th>
                              <th>Mode</th>
                              <th style={{ textAlign: 'right' }}>Amount Paid</th>
                              <th>Status</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stu.payments.map((p) => {
                              const isCancelled = p.cancellation_status === 'Approved';
                              const hasAnyRefund = Number(p.approved_refunded_amount || 0) > 0 || Number(p.pending_refund_amount || 0) > 0;
                              const canCancel = (p.cancellation_status === 'None' || p.cancellation_status === 'Rejected') && !hasAnyRefund;
                              const canRefund = !isCancelled && Number(p.refundable_amount || 0) > 0;
                              return (
                                <tr key={p.id} style={{ backgroundColor: isCancelled ? '#fef2f2' : undefined, opacity: isCancelled ? 0.85 : 1 }}>
                                  <td style={{ fontWeight: '700', color: 'var(--primary)', fontFamily: 'monospace' }}>{p.receipt_number}</td>
                                  <td style={{ whiteSpace: 'nowrap' }}>{p.payment_date}</td>
                                  <td>{p.installment_label || '-'}</td>
                                  <td>{p.payment_mode}</td>
                                  <td style={{ textAlign: 'right', fontWeight: '700', color: isCancelled ? '#991b1b' : '#166534', textDecoration: isCancelled ? 'line-through' : 'none' }}>
                                    {formatINR(p.amount_paid)}
                                  </td>
                                  <td>{renderReceiptStatusBadge(p)}</td>
                                  <td>
                                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                      <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        style={{ padding: '3px 7px', fontSize: '11px' }}
                                        onClick={() => { setActiveReceipt(p); setActiveReceiptStudent(stu); }}
                                      >
                                        <Printer size={12} /> Print
                                      </button>
                                      {canCancel && (
                                        <button
                                          type="button"
                                          className="btn btn-secondary btn-sm"
                                          style={{ padding: '3px 7px', fontSize: '11px', color: '#991b1b', borderColor: '#fca5a5', backgroundColor: '#fef2f2' }}
                                          onClick={() => openCancelPaymentModal(p)}
                                          title="Request Payment Cancellation"
                                        >
                                          <XCircle size={12} /> Cancel
                                        </button>
                                      )}
                                      {canRefund && (
                                        <button
                                          type="button"
                                          className="btn btn-secondary btn-sm"
                                          style={{ padding: '3px 7px', fontSize: '11px', color: '#6b21a8', borderColor: '#d8b4fe', backgroundColor: '#faf5ff' }}
                                          onClick={() => openRefundModal(p)}
                                          title="Request Fee Refund"
                                        >
                                          <RotateCcw size={12} /> Refund
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Student's Refund History (if any) */}
                  {(stu.refunds || []).length > 0 && (
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#581c87', marginBottom: '8px' }}>
                        Refund History ({stu.refunds.length})
                      </div>
                      <div className="table-container">
                        <table className="data-table" style={{ fontSize: '12px' }}>
                          <thead>
                            <tr>
                              <th>Refund Ref</th>
                              <th>Receipt No</th>
                              <th>Date</th>
                              <th>Mode</th>
                              <th style={{ textAlign: 'right' }}>Refund Amt</th>
                              <th>Reason</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stu.refunds.map((rf) => (
                              <tr key={rf.id}>
                                <td style={{ fontFamily: 'monospace', fontWeight: '700', color: '#581c87' }}>{rf.refund_receipt_number}</td>
                                <td style={{ fontFamily: 'monospace' }}>{rf.payment_receipt_number}</td>
                                <td>{rf.refund_date}</td>
                                <td>{rf.refund_mode}</td>
                                <td style={{ textAlign: 'right', fontWeight: '700', color: '#991b1b' }}>{formatINR(rf.refund_amount)}</td>
                                <td>{rf.reason}</td>
                                <td>
                                  <span style={{
                                    padding: '2px 7px',
                                    borderRadius: '10px',
                                    fontSize: '10.5px',
                                    fontWeight: '700',
                                    backgroundColor: rf.status === 'Approved' ? '#581c87' : (rf.status === 'Pending' ? '#92400e' : '#64748b'),
                                    color: '#ffffff'
                                  }}>
                                    {rf.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: REPORTS (STUDENT REPORT, TOTAL FEES/PAID, REVENUE REPORT)  */}
      {/* ================================================================= */}
      {activeTab === 'reports' && canReports && (
        <div>
          {/* Report Sub-tabs + Export */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { key: 'students', label: 'Student Report' },
                { key: 'fees', label: 'Total Fees & Fee Paid Report' },
                { key: 'revenue', label: 'Revenue Report' }
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => { setReportSubTab(st.key); setRepPage(1); }}
                  className={`btn btn-sm ${reportSubTab === st.key ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {st.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-secondary btn-sm" onClick={fetchReports}>
                <RefreshCw size={14} /> Refresh
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => handleExportInternshipReport(reportSubTab)} style={{ backgroundColor: '#166534', borderColor: '#166534' }}>
                <FileSpreadsheet size={14} /> Export Excel
              </button>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid-cols-4" style={{ gap: '14px', marginBottom: '18px' }}>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Total Students</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--primary)', marginTop: '4px' }}>{reportData.summary?.total_students || 0}</div>
              <div style={{ fontSize: '11.5px', color: '#dc2626', marginTop: '2px' }}>
                {reportData.summary?.overdue_students_count || 0} overdue • {reportData.summary?.paid_students_count || 0} fully paid
              </div>
            </div>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Total Fees Assigned</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', marginTop: '4px' }}>{formatINR(reportData.summary?.total_fees)}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>Across filtered students</div>
            </div>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>
                {reportSubTab === 'revenue' ? 'Net Revenue Collected' : 'Net Fee Paid'}
              </div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#166534', marginTop: '4px' }}>
                {formatINR(reportSubTab === 'revenue' ? reportData.summary?.revenue_total : reportData.summary?.total_fee_paid)}
              </div>
              <div style={{ fontSize: '11px', color: '#15803d', marginTop: '2px' }}>
                {reportData.summary?.receipts_count || 0} active receipt(s)
                {Number(reportData.summary?.approved_refunds_total || 0) > 0 && (
                  <span style={{ color: '#6b21a8', fontWeight: '700' }}> • Refunded: -{formatINR(reportData.summary.approved_refunds_total)}</span>
                )}
                {Number(reportData.summary?.cancelled_total || 0) > 0 && (
                  <span style={{ color: '#991b1b', fontWeight: '700' }}> • Cancelled: {formatINR(reportData.summary.cancelled_total)}</span>
                )}
              </div>
            </div>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Total Pending Balance</div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: '#dc2626', marginTop: '4px' }}>{formatINR(reportData.summary?.total_balance)}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>Outstanding receivable</div>
            </div>
          </div>

          {/* Common Report Filters */}
          <div className="filter-bar" style={{ marginBottom: '16px' }}>
            <div className="filter-item filter-search">
              <label className="form-label">Search</label>
              <input type="text" className="form-control" placeholder="Name, Reg No, Receipt, Mobile..." value={repSearch} onChange={(e) => setRepSearch(e.target.value)} />
            </div>
            <div className="filter-item">
              <label className="form-label">Course</label>
              <select className="form-control" value={repCourse} onChange={(e) => setRepCourse(e.target.value)}>
                <option value="">All Courses</option>
                {courses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="filter-item">
              <label className="form-label">College</label>
              <select className="form-control" value={repCollege} onChange={(e) => setRepCollege(e.target.value)}>
                <option value="">All Colleges</option>
                {colleges.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="filter-item">
              <label className="form-label">Assigned Fee Structure</label>
              <select className="form-control" value={repFeeStructure} onChange={(e) => setRepFeeStructure(e.target.value)}>
                <option value="">All Fee Structures</option>
                {feeStructures.map((fs) => <option key={fs.id} value={fs.id}>{formatFeeStructureOption(fs)}</option>)}
              </select>
            </div>
            <div className="filter-item">
              <label className="form-label">Duration</label>
              <select className="form-control" value={repDuration} onChange={(e) => setRepDuration(e.target.value)}>
                <option value="">All Durations</option>
                {durations.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            {reportSubTab !== 'revenue' ? (
              <>
                <div className="filter-item">
                  <label className="form-label">DOJ From</label>
                  <input type="date" className="form-control" value={repDojFrom} onChange={(e) => setRepDojFrom(e.target.value)} />
                </div>
                <div className="filter-item">
                  <label className="form-label">DOJ To</label>
                  <input type="date" className="form-control" value={repDojTo} onChange={(e) => setRepDojTo(e.target.value)} />
                </div>
                <div className="filter-item">
                  <label className="form-label">Fee Status</label>
                  <select className="form-control" value={repFeeStatus} onChange={(e) => setRepFeeStatus(e.target.value)}>
                    <option value="all">All</option>
                    <option value="due_soon">Due Within 10 Days / Overdue</option>
                    <option value="pending">All Pending Fee</option>
                    <option value="overdue">Overdue</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>
              </>
            ) : (
              <>
                <div className="filter-item">
                  <label className="form-label">Payment Date From</label>
                  <input type="date" className="form-control" value={repDateFrom} onChange={(e) => setRepDateFrom(e.target.value)} />
                </div>
                <div className="filter-item">
                  <label className="form-label">Payment Date To</label>
                  <input type="date" className="form-control" value={repDateTo} onChange={(e) => setRepDateTo(e.target.value)} />
                </div>
                <div className="filter-item">
                  <label className="form-label">Payment Mode</label>
                  <select className="form-control" value={repPayMode} onChange={(e) => setRepPayMode(e.target.value)}>
                    <option value="all">All Modes</option>
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </>
            )}
          </div>

          {loadingReports ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '50px' }}><span className="spinner"></span></div>
          ) : reportSubTab === 'revenue' ? (
            <div>
              {/* Revenue Breakdown Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '18px' }}>
                <div className="card" style={{ padding: '14px 16px' }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: '700', color: '#334155', textTransform: 'uppercase' }}>Revenue by Payment Mode</h4>
                  {(reportData.revenue?.by_payment_mode || []).length === 0 ? (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No receipts found</div>
                  ) : (
                    reportData.revenue.by_payment_mode.map((item) => (
                      <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '5px 0', borderBottom: '1px dashed #e2e8f0' }}>
                        <span>{item.label}</span>
                        <strong style={{ color: '#166534' }}>{formatINR(item.amount)}</strong>
                      </div>
                    ))
                  )}
                </div>
                <div className="card" style={{ padding: '14px 16px' }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: '700', color: '#334155', textTransform: 'uppercase' }}>Revenue by Course</h4>
                  {(reportData.revenue?.by_course || []).length === 0 ? (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No receipts found</div>
                  ) : (
                    reportData.revenue.by_course.map((item) => (
                      <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '5px 0', borderBottom: '1px dashed #e2e8f0' }}>
                        <span>{item.label}</span>
                        <strong style={{ color: 'var(--primary)' }}>{formatINR(item.amount)}</strong>
                      </div>
                    ))
                  )}
                </div>
                <div className="card" style={{ padding: '14px 16px' }}>
                  <h4 style={{ margin: '0 0 10px', fontSize: '13px', fontWeight: '700', color: '#334155', textTransform: 'uppercase' }}>Revenue by Fee Structure</h4>
                  {(reportData.revenue?.by_fee_structure || []).length === 0 ? (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No receipts found</div>
                  ) : (
                    reportData.revenue.by_fee_structure.map((item) => (
                      <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '5px 0', borderBottom: '1px dashed #e2e8f0' }}>
                        <span>{item.label}</span>
                        <strong style={{ color: '#0f172a' }}>{formatINR(item.amount)}</strong>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Receipt Transaction Ledger */}
              {(() => {
                const receipts = reportData.revenue?.receipts || [];
                const refundsList = reportData.revenue?.refunds || [];
                const totalP = Math.max(1, Math.ceil(receipts.length / repPageSize));
                const safeP = Math.min(repPage, totalP);
                const slice = receipts.slice((safeP - 1) * repPageSize, safeP * repPageSize);
                return (
                  <>
                    {receipts.length === 0 ? (
                      <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No fee receipts match the selected filters.</div>
                    ) : (
                      <>
                        <div className="table-container">
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>Receipt No</th>
                                <th>Date</th>
                                <th>Student</th>
                                <th>Course</th>
                                <th>Fee Structure</th>
                                <th>Mode</th>
                                <th style={{ textAlign: 'right' }}>Gross (₹)</th>
                                <th style={{ textAlign: 'right' }}>Refund (₹)</th>
                                <th style={{ textAlign: 'right' }}>Net (₹)</th>
                                <th>Status</th>
                                <th>Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {slice.map((r) => {
                                const isCancelled = r.cancellation_status === 'Approved';
                                const hasAnyRefund = Number(r.approved_refunded_amount || 0) > 0 || Number(r.pending_refund_amount || 0) > 0;
                                const canCancel = (r.cancellation_status === 'None' || r.cancellation_status === 'Rejected') && !hasAnyRefund;
                                const canRefund = !isCancelled && Number(r.refundable_amount || 0) > 0;
                                return (
                                  <tr key={r.id} style={{ backgroundColor: isCancelled ? '#fef2f2' : undefined }}>
                                    <td style={{ fontFamily: 'monospace', fontWeight: '700', color: 'var(--primary)' }}>{r.receipt_number}</td>
                                    <td style={{ whiteSpace: 'nowrap' }}>{r.payment_date}</td>
                                    <td>
                                      <strong>{r.student_name}</strong>
                                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.registration_no}</div>
                                    </td>
                                    <td>{r.course_name}</td>
                                    <td>{r.fee_structure_name || '-'}</td>
                                    <td>{r.payment_mode}</td>
                                    <td style={{ textAlign: 'right', fontWeight: '700', color: isCancelled ? '#991b1b' : '#334155', textDecoration: isCancelled ? 'line-through' : 'none' }}>
                                      {formatINR(r.amount_paid)}
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: '700', color: Number(r.approved_refunded_amount || 0) > 0 ? '#6b21a8' : '#94a3b8' }}>
                                      {Number(r.approved_refunded_amount || 0) > 0 ? `-${formatINR(r.approved_refunded_amount)}` : '₹0'}
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: '800', color: isCancelled ? '#991b1b' : '#166534' }}>
                                      {formatINR(r.net_amount)}
                                    </td>
                                    <td>{renderReceiptStatusBadge(r)}</td>
                                    <td>
                                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                        <button
                                          type="button"
                                          className="btn btn-secondary btn-sm"
                                          style={{ padding: '3px 7px', fontSize: '11px' }}
                                          onClick={() => { setActiveReceipt(r); setActiveReceiptStudent(null); }}
                                        >
                                          <Printer size={12} /> Print
                                        </button>
                                        {canCancel && (
                                          <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            style={{ padding: '3px 7px', fontSize: '11px', color: '#991b1b', borderColor: '#fca5a5', backgroundColor: '#fef2f2' }}
                                            onClick={() => openCancelPaymentModal(r)}
                                            title="Cancel Payment"
                                          >
                                            <XCircle size={12} /> Cancel
                                          </button>
                                        )}
                                        {canRefund && (
                                          <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            style={{ padding: '3px 7px', fontSize: '11px', color: '#6b21a8', borderColor: '#d8b4fe', backgroundColor: '#faf5ff' }}
                                            onClick={() => openRefundModal(r)}
                                            title="Refund Payment"
                                          >
                                            <RotateCcw size={12} /> Refund
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                        <PaginationBar
                          currentPage={safeP}
                          pageSize={repPageSize}
                          totalItems={receipts.length}
                          onPageChange={setRepPage}
                          onPageSizeChange={(sz) => { setRepPageSize(sz); setRepPage(1); }}
                        />
                      </>
                    )}

                    {/* Refund Transactions Ledger in Revenue Report */}
                    {refundsList.length > 0 && (
                      <div style={{ marginTop: '22px' }}>
                        <h3 style={{ margin: '0 0 10px', fontSize: '14.5px', fontWeight: '800', color: '#581c87' }}>
                          Refund Transactions Ledger ({refundsList.length})
                        </h3>
                        <div className="table-container">
                          <table className="data-table" style={{ fontSize: '12.5px' }}>
                            <thead>
                              <tr>
                                <th>Refund Ref</th>
                                <th>Orig. Receipt</th>
                                <th>Refund Date</th>
                                <th>Student</th>
                                <th>Mode</th>
                                <th style={{ textAlign: 'right' }}>Refund Amt (₹)</th>
                                <th>Reason</th>
                                <th>Status</th>
                                <th>Approved By</th>
                              </tr>
                            </thead>
                            <tbody>
                              {refundsList.map((rf) => (
                                <tr key={rf.id}>
                                  <td style={{ fontFamily: 'monospace', fontWeight: '700', color: '#581c87' }}>{rf.refund_receipt_number}</td>
                                  <td style={{ fontFamily: 'monospace' }}>{rf.payment_receipt_number}</td>
                                  <td style={{ whiteSpace: 'nowrap' }}>{rf.refund_date}</td>
                                  <td>
                                    <strong>{rf.student_name}</strong>
                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{rf.registration_no}</div>
                                  </td>
                                  <td>{rf.refund_mode}</td>
                                  <td style={{ textAlign: 'right', fontWeight: '800', color: '#991b1b' }}>{formatINR(rf.refund_amount)}</td>
                                  <td>{rf.reason}</td>
                                  <td>
                                    <span style={{
                                      padding: '2px 8px',
                                      borderRadius: '10px',
                                      fontSize: '11px',
                                      fontWeight: '700',
                                      backgroundColor: rf.status === 'Approved' ? '#581c87' : (rf.status === 'Pending' ? '#92400e' : '#64748b'),
                                      color: '#ffffff'
                                    }}>
                                      {rf.status}
                                    </span>
                                  </td>
                                  <td>{rf.approved_by_username || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          ) : (() => {
            const rows = reportData.students || [];
            const totalP = Math.max(1, Math.ceil(rows.length / repPageSize));
            const safeP = Math.min(repPage, totalP);
            const slice = rows.slice((safeP - 1) * repPageSize, safeP * repPageSize);
            return rows.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No students match the selected report filters.</div>
            ) : (
              <>
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Reg No</th>
                        <th>Student Name</th>
                        <th>Mobile</th>
                        <th>Course</th>
                        <th>College</th>
                        <th>DOJ</th>
                        <th>Duration</th>
                        <th>Photo</th>
                        <th>Fee Structure</th>
                        <th style={{ textAlign: 'right' }}>Total Fee</th>
                        <th style={{ textAlign: 'right' }}>Fee Paid</th>
                        <th style={{ textAlign: 'right' }}>Balance</th>
                        <th>Fee Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slice.map((r) => (
                        <tr key={r.id}>
                          <td style={{ fontWeight: '700', color: 'var(--primary)' }}>{r.registration_no}</td>
                          <td style={{ fontWeight: '600' }}>{r.student_name}</td>
                          <td>{r.mobile}</td>
                          <td>{r.course_name}</td>
                          <td>{r.college_name}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{r.date_of_joining}</td>
                          <td>{r.duration}</td>
                          <td>{r.has_photo ? 'Yes' : 'No'}</td>
                          <td>
                            {r.fee_structure_name}
                            {r.fee_structure_duration ? <span style={{ color: '#64748b', fontSize: '11.5px' }}> ({r.fee_structure_duration})</span> : null}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: '600' }}>{formatINR(r.total_fee)}</td>
                          <td style={{ textAlign: 'right', fontWeight: '700', color: '#166534' }}>
                            {formatINR(r.total_paid)}
                            {Number(r.total_refunded || 0) > 0 && (
                              <div style={{ fontSize: '10.5px', color: '#6b21a8' }}>Ref: -{formatINR(r.total_refunded)}</div>
                            )}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: '700', color: r.balance_fee > 0 ? '#991b1b' : '#166534' }}>{formatINR(r.balance_fee)}</td>
                          <td>{renderFeeBadge(r)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  currentPage={safeP}
                  pageSize={repPageSize}
                  totalItems={rows.length}
                  onPageChange={setRepPage}
                  onPageSizeChange={(sz) => { setRepPageSize(sz); setRepPage(1); }}
                />
              </>
            );
          })()}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: CANCEL PAYMENT & REFUND APPROVALS                          */}
      {/* ================================================================= */}
      {activeTab === 'approvals' && canAnyApproval && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '16.5px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={19} color="var(--primary)" /> <span>Payment Cancellation &amp; Refund Approvals</span>
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                Cancellations and refunds only take effect on student balances and revenue reports once approved here. All requests and decisions are stored permanently in the database.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className={`btn btn-sm ${approvalFilter === 'Pending' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setApprovalFilter('Pending')}
              >
                Pending Only ({pendingApprovalsTotal})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${approvalFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setApprovalFilter('all')}
              >
                All History
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={fetchApprovals}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          </div>

          {loadingApprovals ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '50px' }}><span className="spinner"></span></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              {/* Cancel Payment Approvals Section */}
              {canCancelApprove && (() => {
                const list = approvalFilter === 'Pending'
                  ? cancelRequests.filter((c) => c.cancellation_status === 'Pending')
                  : cancelRequests;
                return (
                  <div className="card" style={{ padding: '18px' }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: '800', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <XCircle size={17} /> <span>Payment Cancellation Requests ({list.length})</span>
                    </h3>
                    {list.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                        No {approvalFilter === 'Pending' ? 'pending ' : ''}payment cancellation requests.
                      </div>
                    ) : (
                      <div className="table-container">
                        <table className="data-table" style={{ fontSize: '12.5px' }}>
                          <thead>
                            <tr>
                              <th>Receipt No</th>
                              <th>Student</th>
                              <th>Payment Date &amp; Mode</th>
                              <th style={{ textAlign: 'right' }}>Amount</th>
                              <th>Requested By</th>
                              <th>Cancellation Reason</th>
                              <th>Status</th>
                              <th>Decision / Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {list.map((c) => (
                              <tr key={c.id} style={{ backgroundColor: c.cancellation_status === 'Pending' ? '#fffbeb' : undefined }}>
                                <td style={{ fontFamily: 'monospace', fontWeight: '700', color: 'var(--primary)' }}>{c.receipt_number}</td>
                                <td>
                                  <strong>{c.student_name}</strong>
                                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.registration_no} • {c.course_name}</div>
                                </td>
                                <td>{c.payment_date}<div style={{ fontSize: '11px', color: '#64748b' }}>{c.payment_mode}</div></td>
                                <td style={{ textAlign: 'right', fontWeight: '800', color: '#991b1b' }}>{formatINR(c.amount_paid)}</td>
                                <td>{c.cancellation_requested_by_username || '-'}</td>
                                <td style={{ maxWidth: '240px' }}>{c.cancellation_reason}</td>
                                <td>
                                  <span style={{
                                    padding: '2px 8px',
                                    borderRadius: '10px',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    backgroundColor: c.cancellation_status === 'Approved' ? '#991b1b' : (c.cancellation_status === 'Pending' ? '#92400e' : '#475569'),
                                    color: '#ffffff'
                                  }}>
                                    {c.cancellation_status}
                                  </span>
                                </td>
                                <td>
                                  {c.cancellation_status === 'Pending' ? (
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                      <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        style={{ padding: '4px 9px', fontSize: '11.5px', backgroundColor: '#166534', borderColor: '#166534' }}
                                        onClick={() => { setReviewModal({ type: 'cancel', action: 'approve', item: c }); setReviewRemarks(''); }}
                                      >
                                        Approve
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        style={{ padding: '4px 9px', fontSize: '11.5px', color: '#991b1b', borderColor: '#fca5a5' }}
                                        onClick={() => { setReviewModal({ type: 'cancel', action: 'reject', item: c }); setReviewRemarks(''); }}
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  ) : (
                                    <div style={{ fontSize: '11.5px', color: '#475569' }}>
                                      By: <strong>{c.cancellation_approved_by_username || '-'}</strong>
                                      {c.cancellation_approval_remarks && <div>Note: {c.cancellation_approval_remarks}</div>}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Refund Approvals Section */}
              {canRefundApprove && (() => {
                const list = approvalFilter === 'Pending'
                  ? refundRequests.filter((r) => r.status === 'Pending')
                  : refundRequests;
                return (
                  <div className="card" style={{ padding: '18px' }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: '800', color: '#581c87', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <RotateCcw size={17} /> <span>Fee Refund Requests ({list.length})</span>
                    </h3>
                    {list.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                        No {approvalFilter === 'Pending' ? 'pending ' : ''}fee refund requests.
                      </div>
                    ) : (
                      <div className="table-container">
                        <table className="data-table" style={{ fontSize: '12.5px' }}>
                          <thead>
                            <tr>
                              <th>Refund Ref</th>
                              <th>Orig. Receipt</th>
                              <th>Student</th>
                              <th>Refund Date &amp; Mode</th>
                              <th style={{ textAlign: 'right' }}>Refund Amt</th>
                              <th>Requested By</th>
                              <th>Refund Reason</th>
                              <th>Status</th>
                              <th>Decision / Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {list.map((rf) => (
                              <tr key={rf.id} style={{ backgroundColor: rf.status === 'Pending' ? '#faf5ff' : undefined }}>
                                <td style={{ fontFamily: 'monospace', fontWeight: '700', color: '#581c87' }}>{rf.refund_receipt_number}</td>
                                <td style={{ fontFamily: 'monospace' }}>{rf.payment_receipt_number}</td>
                                <td>
                                  <strong>{rf.student_name}</strong>
                                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{rf.registration_no} • {rf.course_name}</div>
                                </td>
                                <td>{rf.refund_date}<div style={{ fontSize: '11px', color: '#64748b' }}>{rf.refund_mode}</div></td>
                                <td style={{ textAlign: 'right', fontWeight: '800', color: '#581c87' }}>{formatINR(rf.refund_amount)}</td>
                                <td>{rf.requested_by_username || '-'}</td>
                                <td style={{ maxWidth: '240px' }}>{rf.reason}</td>
                                <td>
                                  <span style={{
                                    padding: '2px 8px',
                                    borderRadius: '10px',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    backgroundColor: rf.status === 'Approved' ? '#581c87' : (rf.status === 'Pending' ? '#92400e' : '#475569'),
                                    color: '#ffffff'
                                  }}>
                                    {rf.status}
                                  </span>
                                </td>
                                <td>
                                  {rf.status === 'Pending' ? (
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                      <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        style={{ padding: '4px 9px', fontSize: '11.5px', backgroundColor: '#166534', borderColor: '#166534' }}
                                        onClick={() => { setReviewModal({ type: 'refund', action: 'approve', item: rf }); setReviewRemarks(''); }}
                                      >
                                        Approve
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        style={{ padding: '4px 9px', fontSize: '11.5px', color: '#991b1b', borderColor: '#fca5a5' }}
                                        onClick={() => { setReviewModal({ type: 'refund', action: 'reject', item: rf }); setReviewRemarks(''); }}
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  ) : (
                                    <div style={{ fontSize: '11.5px', color: '#475569' }}>
                                      By: <strong>{rf.approved_by_username || '-'}</strong>
                                      {rf.approval_remarks && <div>Note: {rf.approval_remarks}</div>}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: REGISTER / EDIT STUDENT                                    */}
      {/* ================================================================= */}
      {isStudentModalOpen && (
        <div className="modal-overlay" onClick={() => setIsStudentModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="modal-title" style={{ margin: 0 }}>{editingStudentId ? 'Edit Internship Student' : 'Register Internship Student'}</h2>
              <button type="button" onClick={() => setIsStudentModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveStudent}>
              <div className="grid-cols-2" style={{ gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Student Name *</label>
                  <input type="text" className="form-control" value={studentForm.student_name} onChange={(e) => setStudentForm({ ...studentForm, student_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile (Mob) *</label>
                  <input type="text" className="form-control" placeholder="e.g. 9876543210" value={studentForm.mobile} onChange={(e) => setStudentForm({ ...studentForm, mobile: e.target.value })} required />
                </div>
              </div>

              <div className="grid-cols-2" style={{ gap: '12px' }}>
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label">Course Name *</label>
                    <button type="button" onClick={() => setIsCourseModalOpen(true)} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '11.5px', fontWeight: '700', cursor: 'pointer' }}>
                      + New Course
                    </button>
                  </div>
                  <select className="form-control" value={studentForm.course_name} onChange={(e) => setStudentForm({ ...studentForm, course_name: e.target.value })} required>
                    <option value="">-- Select Course --</option>
                    {courses.map((c) => <option key={c} value={c}>{c}</option>)}
                    {studentForm.course_name && !courses.includes(studentForm.course_name) && (
                      <option value={studentForm.course_name}>{studentForm.course_name}</option>
                    )}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">College Name *</label>
                  <input
                    type="text"
                    list="college-suggestions"
                    className="form-control"
                    placeholder="Enter college / institution name"
                    value={studentForm.college_name}
                    onChange={(e) => setStudentForm({ ...studentForm, college_name: e.target.value })}
                    required
                  />
                  <datalist id="college-suggestions">
                    {colleges.map((c) => <option key={c} value={c} />)}
                  </datalist>
                </div>
              </div>

              <div className="grid-cols-2" style={{ gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Date of Joining (DOJ) *</label>
                  <input type="date" className="form-control" value={studentForm.date_of_joining} onChange={(e) => setStudentForm({ ...studentForm, date_of_joining: e.target.value })} required />
                </div>
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label">Assign Fee Structure</label>
                    <button
                      type="button"
                      onClick={() => openFsModal(null, true)}
                      style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '11.5px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      + New Fee Structure
                    </button>
                  </div>
                  <select
                    className="form-control"
                    value={studentForm.fee_structure}
                    onChange={(e) => {
                      const val = e.target.value;
                      const matched = feeStructures.find((f) => String(f.id) === val);
                      setStudentForm((prev) => ({
                        ...prev,
                        fee_structure: val,
                        duration: matched && matched.duration ? matched.duration : prev.duration
                      }));
                    }}
                  >
                    <option value="">-- Select Fee Structure (Optional) --</option>
                    {feeStructures.map((fs) => (
                      <option key={fs.id} value={fs.id}>
                        {formatFeeStructureOption(fs)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid-cols-3" style={{ gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Duration *</label>
                  <select className="form-control" value={studentForm.duration} onChange={(e) => setStudentForm({ ...studentForm, duration: e.target.value })} required>
                    {durations.map((d) => <option key={d} value={d}>{d}</option>)}
                    {studentForm.duration && !durations.includes(studentForm.duration) && (
                      <option value={studentForm.duration}>{studentForm.duration}</option>
                    )}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Photo Submitted *</label>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '2px' }}>
                    {[true, false].map((val) => (
                      <button
                        key={String(val)}
                        type="button"
                        onClick={() => setStudentForm({ ...studentForm, has_photo: val })}
                        style={{
                          flex: 1,
                          padding: '8px',
                          borderRadius: '6px',
                          fontWeight: '700',
                          fontSize: '13px',
                          cursor: 'pointer',
                          border: studentForm.has_photo === val ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                          backgroundColor: studentForm.has_photo === val ? '#eff6ff' : '#ffffff',
                          color: studentForm.has_photo === val ? 'var(--primary)' : '#475569'
                        }}
                      >
                        {val ? 'Yes' : 'No'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={studentForm.status} onChange={(e) => setStudentForm({ ...studentForm, status: e.target.value })}>
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                    <option value="Dropped">Dropped</option>
                  </select>
                </div>
              </div>

              {/* Upload Student Photo */}
              <div className="form-group" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  <Camera size={14} color="var(--primary)" /> <span>Student Photo (Saved to Profile &amp; DB)</span>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  {studentPhotoPreview ? (
                    <img
                      src={studentPhotoPreview}
                      alt="Student Preview"
                      style={{ width: '56px', height: '56px', borderRadius: '8px', objectFit: 'cover', border: '2px solid var(--primary)' }}
                    />
                  ) : (
                    <div style={{ width: '56px', height: '56px', borderRadius: '8px', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                      <Camera size={22} />
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleStudentPhotoChange}
                      className="form-control"
                      style={{ fontSize: '12.5px', padding: '6px' }}
                    />
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '3px' }}>
                      Upload passport photo (JPG / PNG / WebP). Automatically marks Photo Submitted = Yes.
                    </div>
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Remarks (Optional)</label>
                <textarea className="form-control" rows={2} value={studentForm.remarks} onChange={(e) => setStudentForm({ ...studentForm, remarks: e.target.value })} />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsStudentModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={savingStudent}>
                  {savingStudent ? 'Saving...' : (editingStudentId ? 'Update Student' : 'Register Student')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: QUICK ADD COURSE                                           */}
      {/* ================================================================= */}
      {isCourseModalOpen && (
        <div className="modal-overlay" style={{ zIndex: 1200 }} onClick={() => setIsCourseModalOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title" style={{ margin: 0 }}>Add New Course</h2>
            </div>
            <form onSubmit={handleAddCourse}>
              <div className="form-group">
                <label className="form-label">Course Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. M.Sc Nursing, B.Sc Perfusion Technology"
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsCourseModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={savingCourse}>{savingCourse ? 'Adding...' : 'Add Course'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: STUDENT PROFILE VIEW (+ PENDING FEE POPUP ALERT)           */}
      {/* ================================================================= */}
      {profileStudent && (() => {
        const fs = profileStudent.fee_summary || {};
        return (
          <div className="modal-overlay" onClick={() => { setProfileStudent(null); setShowPendingFeePopup(false); }}>
            <div className="modal-content" style={{ maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
              <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    {profileStudent.photo_url ? (
                      <a href={resolveMediaUrl(profileStudent.photo_url)} target="_blank" rel="noreferrer" title="Click to view full photo">
                        <img
                          src={resolveMediaUrl(profileStudent.photo_url)}
                          alt={profileStudent.student_name}
                          style={{ width: '74px', height: '74px', borderRadius: '12px', objectFit: 'cover', border: '2px solid var(--primary)', boxShadow: '0 2px 8px rgba(0,0,0,0.12)' }}
                        />
                      </a>
                    ) : (
                      <div style={{ width: '74px', height: '74px', borderRadius: '12px', backgroundColor: '#e2e8f0', border: '1.5px dashed #94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                        <Camera size={26} />
                      </div>
                    )}
                    <label style={{ fontSize: '10.5px', fontWeight: '700', color: 'var(--primary)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <Upload size={11} />
                      <span>{uploadingProfilePhoto ? 'Saving...' : (profileStudent.photo_url ? 'Change Photo' : 'Add Photo')}</span>
                      <input type="file" accept="image/*" onChange={handleProfilePhotoUpload} style={{ display: 'none' }} disabled={uploadingProfilePhoto} />
                    </label>
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', fontWeight: '800', color: 'var(--primary)', backgroundColor: '#eff6ff', padding: '2px 8px', borderRadius: '6px' }}>
                        {profileStudent.registration_no}
                      </span>
                      {renderFeeBadge(fs)}
                    </div>
                    <h2 style={{ margin: '6px 0 2px', fontSize: '21px', fontWeight: '800' }}>{profileStudent.student_name}</h2>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>
                      {profileStudent.course_name} • {profileStudent.college_name}
                    </div>
                  </div>
                </div>
                <button type="button" onClick={() => { setProfileStudent(null); setShowPendingFeePopup(false); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  <X size={20} />
                </button>
              </div>

              {/* Prominent Pending Fee Popup / Banner inside Student Profile */}
              {fs.has_pending_fee && showPendingFeePopup && (
                <div style={{
                  padding: '14px 16px',
                  borderRadius: '10px',
                  backgroundColor: fs.is_overdue ? '#fee2e2' : '#fef3c7',
                  border: `2px solid ${fs.is_overdue ? '#991b1b' : '#92400e'}`,
                  marginBottom: '18px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <AlertTriangle size={22} color={fs.is_overdue ? '#991b1b' : '#92400e'} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <div style={{ fontWeight: '800', fontSize: '14px', color: fs.is_overdue ? '#7f1d1d' : '#78350f' }}>
                        {fs.is_overdue ? 'Fee Payment Overdue Alert!' : 'Fee Payment Due Notice'}
                      </div>
                      <div style={{ fontSize: '12.5px', color: fs.is_overdue ? '#991b1b' : '#92400e', marginTop: '2px' }}>
                        Pending Balance: <strong>{formatINR(fs.balance_fee)}</strong>
                        {fs.is_overdue && <> ({fs.overdue_installments_count} overdue installment(s) totaling <strong>{formatINR(fs.overdue_amount)}</strong>)</>}
                        {fs.next_due_date && <> • Due Date: <strong>{fs.next_due_date}</strong></>}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {canFeeCollection && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ backgroundColor: '#991b1b', borderColor: '#991b1b' }}
                        onClick={() => {
                          const target = profileStudent;
                          setProfileStudent(null);
                          setShowPendingFeePopup(false);
                          handleSelectForCollection(target);
                          handleTabSwitch('fee-collection');
                        }}
                      >
                        <Wallet size={13} /> Collect Fee Now
                      </button>
                    )}
                    <button type="button" onClick={() => setShowPendingFeePopup(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#475569' }}>
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* Profile Details Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12.5px', marginBottom: '16px' }}>
                <div><span style={{ color: '#64748b' }}>Mobile:</span><br /><strong>{profileStudent.mobile}</strong></div>
                <div><span style={{ color: '#64748b' }}>Date of Joining:</span><br /><strong>{profileStudent.date_of_joining}</strong></div>
                <div><span style={{ color: '#64748b' }}>Duration:</span><br /><strong>{profileStudent.duration}</strong></div>
                <div><span style={{ color: '#64748b' }}>Photo Submitted:</span><br /><strong>{profileStudent.has_photo ? 'Yes' : 'No'}</strong></div>
                <div><span style={{ color: '#64748b' }}>Status:</span><br /><strong>{profileStudent.status}</strong></div>
                <div><span style={{ color: '#64748b' }}>Fee Balance:</span><br /><strong style={{ color: fs.balance_fee > 0 ? '#dc2626' : '#166534' }}>{formatINR(fs.balance_fee)}</strong></div>
              </div>

              {/* Assign / Update Fee Structure */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', marginBottom: '16px', flexWrap: 'wrap', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: '700' }}>Assigned Fee Structure</label>
                  <select className="form-control" value={assigningFeeId} onChange={(e) => setAssigningFeeId(e.target.value)} style={{ fontSize: '13px' }}>
                    <option value="">-- Not Assigned --</option>
                    {feeStructures.map((f) => (
                      <option key={f.id} value={f.id}>{formatFeeStructureOption(f)}</option>
                    ))}
                  </select>
                </div>
                <button type="button" className="btn btn-primary btn-sm" disabled={savingAssignFee} onClick={handleQuickAssignFeeStructure} style={{ height: '38px' }}>
                  {savingAssignFee ? 'Updating...' : 'Assign Fee Structure'}
                </button>
              </div>

              {/* Installment Schedule */}
              <h4 style={{ margin: '0 0 8px', fontSize: '13.5px', fontWeight: '700' }}>Installment Schedule</h4>
              {(fs.installment_schedule || []).length === 0 ? (
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginBottom: '16px' }}>No fee structure assigned yet.</div>
              ) : (
                <div className="table-container" style={{ marginBottom: '16px' }}>
                  <table className="data-table" style={{ fontSize: '12px' }}>
                    <thead>
                      <tr>
                        <th>Installment Period</th>
                        <th>Due Date</th>
                        <th style={{ textAlign: 'right' }}>Amount</th>
                        <th style={{ textAlign: 'right' }}>Paid</th>
                        <th style={{ textAlign: 'right' }}>Pending</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fs.installment_schedule.map((inst) => (
                        <tr key={inst.index}>
                          <td style={{ fontWeight: '600' }}>{inst.title}</td>
                          <td>{inst.due_date}</td>
                          <td style={{ textAlign: 'right' }}>{formatINR(inst.amount)}</td>
                          <td style={{ textAlign: 'right', color: '#166534' }}>{formatINR(inst.paid_amount)}</td>
                          <td style={{ textAlign: 'right', color: inst.pending_amount > 0 ? '#dc2626' : '#166534', fontWeight: '700' }}>{formatINR(inst.pending_amount)}</td>
                          <td>
                            <span style={{
                              padding: '2px 7px',
                              borderRadius: '10px',
                              fontSize: '10.5px',
                              fontWeight: '700',
                              backgroundColor: inst.status === 'Paid' ? '#ecfdf5' : (inst.status === 'Overdue' ? '#fef2f2' : '#fffbeb'),
                              color: inst.status === 'Paid' ? '#047857' : (inst.status === 'Overdue' ? '#dc2626' : '#b45309')
                            }}>
                              {inst.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Receipts History */}
              <h4 style={{ margin: '0 0 8px', fontSize: '13.5px', fontWeight: '700' }}>Payment History &amp; Receipts ({(profileStudent.payments || []).length})</h4>
              {(profileStudent.payments || []).length === 0 ? (
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>No payments recorded yet.</div>
              ) : (
                <div className="table-container" style={{ marginBottom: '16px' }}>
                  <table className="data-table" style={{ fontSize: '12px' }}>
                    <thead>
                      <tr>
                        <th>Receipt No</th>
                        <th>Date</th>
                        <th>Mode</th>
                        <th style={{ textAlign: 'right' }}>Amount</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {profileStudent.payments.map((p) => {
                        const isCancelled = p.cancellation_status === 'Approved';
                        const hasAnyRefund = Number(p.approved_refunded_amount || 0) > 0 || Number(p.pending_refund_amount || 0) > 0;
                        const canCancel = (p.cancellation_status === 'None' || p.cancellation_status === 'Rejected') && !hasAnyRefund;
                        const canRefund = !isCancelled && Number(p.refundable_amount || 0) > 0;
                        return (
                          <tr key={p.id} style={{ backgroundColor: isCancelled ? '#fef2f2' : undefined }}>
                            <td style={{ fontFamily: 'monospace', fontWeight: '700', color: 'var(--primary)' }}>{p.receipt_number}</td>
                            <td>{p.payment_date}</td>
                            <td>{p.payment_mode}</td>
                            <td style={{ textAlign: 'right', fontWeight: '700', color: isCancelled ? '#991b1b' : '#166534', textDecoration: isCancelled ? 'line-through' : 'none' }}>
                              {formatINR(p.amount_paid)}
                            </td>
                            <td>{renderReceiptStatusBadge(p)}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '3px 7px', fontSize: '11px' }} onClick={() => { setActiveReceipt(p); setActiveReceiptStudent(profileStudent); }}>
                                  <Printer size={12} /> Print
                                </button>
                                {canCancel && (
                                  <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '3px 7px', fontSize: '11px', color: '#991b1b', borderColor: '#fca5a5', backgroundColor: '#fef2f2' }} onClick={() => openCancelPaymentModal(p)}>
                                    <XCircle size={12} /> Cancel
                                  </button>
                                )}
                                {canRefund && (
                                  <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '3px 7px', fontSize: '11px', color: '#6b21a8', borderColor: '#d8b4fe', backgroundColor: '#faf5ff' }} onClick={() => openRefundModal(p)}>
                                    <RotateCcw size={12} /> Refund
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Student Profile Refund History */}
              {(profileStudent.refunds || []).length > 0 && (
                <div>
                  <h4 style={{ margin: '0 0 8px', fontSize: '13.5px', fontWeight: '700', color: '#581c87' }}>Refund History ({profileStudent.refunds.length})</h4>
                  <div className="table-container">
                    <table className="data-table" style={{ fontSize: '12px' }}>
                      <thead>
                        <tr>
                          <th>Refund Ref</th>
                          <th>Orig. Receipt</th>
                          <th>Date</th>
                          <th style={{ textAlign: 'right' }}>Amount</th>
                          <th>Reason</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profileStudent.refunds.map((rf) => (
                          <tr key={rf.id}>
                            <td style={{ fontFamily: 'monospace', fontWeight: '700', color: '#581c87' }}>{rf.refund_receipt_number}</td>
                            <td style={{ fontFamily: 'monospace' }}>{rf.payment_receipt_number}</td>
                            <td>{rf.refund_date}</td>
                            <td style={{ textAlign: 'right', fontWeight: '700', color: '#991b1b' }}>{formatINR(rf.refund_amount)}</td>
                            <td>{rf.reason}</td>
                            <td>
                              <span style={{
                                padding: '2px 7px',
                                borderRadius: '10px',
                                fontSize: '10.5px',
                                fontWeight: '700',
                                backgroundColor: rf.status === 'Approved' ? '#581c87' : (rf.status === 'Pending' ? '#92400e' : '#64748b'),
                                color: '#ffffff'
                              }}>
                                {rf.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => { setProfileStudent(null); setShowPendingFeePopup(false); }}>Close</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* MODAL: CREATE / EDIT FEE STRUCTURE                                */}
      {/* ================================================================= */}
      {isFsModalOpen && (
        <div className="modal-overlay" style={{ zIndex: 1250 }} onClick={() => { setIsFsModalOpen(false); setCreatingFsForStudentModal(false); }}>
          <div className="modal-content" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="modal-title" style={{ margin: 0 }}>{editingFsId ? 'Edit Fee Structure' : 'Create Fee Structure'}</h2>
              <button type="button" onClick={() => setIsFsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveFeeStructure}>
              <div className="form-group">
                <label className="form-label">Fee Structure Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Nursing 3-Month Internship Standard Fee"
                  value={fsForm.name}
                  onChange={(e) => setFsForm({ ...fsForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid-cols-3" style={{ gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Course (Optional)</label>
                  <select className="form-control" value={fsForm.course_name} onChange={(e) => setFsForm({ ...fsForm, course_name: e.target.value })}>
                    <option value="">All Courses</option>
                    {courses.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Duration</label>
                  <select className="form-control" value={fsForm.duration} onChange={(e) => setFsForm({ ...fsForm, duration: e.target.value })}>
                    {durations.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Total Fee (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-control"
                    value={fsForm.total_fee}
                    onChange={(e) => setFsForm({ ...fsForm, total_fee: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Installment Periods Builder */}
              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 14px', marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>Installment Periods ({fsForm.installments.length})</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '11.5px', padding: '4px 10px' }}
                    onClick={() => setFsForm((prev) => ({
                      ...prev,
                      installments: [...prev.installments, { title: `Installment ${prev.installments.length + 1}`, amount: '', due_days: prev.installments.length * 30 }]
                    }))}
                  >
                    + Add Installment
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {fsForm.installments.map((inst, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 120px 115px 34px', gap: '8px', alignItems: 'center' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Installment title"
                        value={inst.title}
                        onChange={(e) => handleInstallmentChange(idx, 'title', e.target.value)}
                        style={{ fontSize: '12.5px' }}
                        required
                      />
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="form-control"
                        placeholder="Amount ₹"
                        value={inst.amount}
                        onChange={(e) => handleInstallmentChange(idx, 'amount', e.target.value)}
                        style={{ fontSize: '12.5px' }}
                        required
                      />
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        placeholder="Due days"
                        title="Due days after Date of Joining (0 = At Joining)"
                        value={inst.due_days}
                        onChange={(e) => handleInstallmentChange(idx, 'due_days', e.target.value)}
                        style={{ fontSize: '12.5px' }}
                      />
                      <button
                        type="button"
                        disabled={fsForm.installments.length <= 1}
                        onClick={() => setFsForm((prev) => {
                          const next = prev.installments.filter((_, i) => i !== idx);
                          const sum = next.reduce((acc, it) => acc + (Number(it.amount) || 0), 0);
                          return { ...prev, installments: next, total_fee: sum > 0 ? String(sum) : prev.total_fee };
                        })}
                        style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#b91c1c', borderRadius: '6px', padding: '7px', cursor: fsForm.installments.length <= 1 ? 'not-allowed' : 'pointer' }}
                        title="Remove installment"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>
                  * Due days = number of days after student&apos;s Date of Joining (0 = Due at Joining, 30 = Month 2, 60 = Month 3).
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea className="form-control" rows={2} value={fsForm.description} onChange={(e) => setFsForm({ ...fsForm, description: e.target.value })} />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsFsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={savingFs}>{savingFs ? 'Saving...' : 'Save Fee Structure'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: GENERATED UNIQUE FEE RECEIPT                               */}
      {/* ================================================================= */}
      {activeReceipt && (
        <div className="modal-overlay" style={{ zIndex: 1300 }} onClick={() => setActiveReceipt(null)}>
          <div className="modal-content" style={{ maxWidth: '620px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--primary)', paddingBottom: '12px', marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#166534', textTransform: 'uppercase' }}>Payment Confirmed</div>
                <h2 style={{ margin: '2px 0 0', fontSize: '19px', fontWeight: '800', color: '#0f172a' }}>Internship Fee Receipt</h2>
              </div>
              <span style={{ fontFamily: 'monospace', fontWeight: '800', fontSize: '13.5px', color: '#b91c1c', backgroundColor: '#fef2f2', border: '1px solid #fecaca', padding: '6px 10px', borderRadius: '6px' }}>
                {activeReceipt.receipt_number}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px', marginBottom: '16px' }}>
              <div><strong>Student:</strong> {activeReceipt.student_name || activeReceiptStudent?.student_name}</div>
              <div><strong>Reg No:</strong> {activeReceipt.registration_no || activeReceiptStudent?.registration_no}</div>
              <div><strong>Course:</strong> {activeReceipt.course_name || activeReceiptStudent?.course_name}</div>
              <div><strong>College:</strong> {activeReceipt.college_name || activeReceiptStudent?.college_name}</div>
              <div><strong>Payment Date:</strong> {activeReceipt.payment_date}</div>
              <div><strong>Mode:</strong> {activeReceipt.payment_mode} {activeReceipt.reference_number ? `(${activeReceipt.reference_number})` : ''}</div>
              <div><strong>Installment:</strong> {activeReceipt.installment_label || 'Fee Payment'}</div>
              <div><strong>Collected By:</strong> {activeReceipt.collected_by_username || user?.username}</div>
            </div>

            <div style={{ padding: '16px', borderRadius: '10px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '14px', fontWeight: '700', color: '#166534' }}>Amount Paid</span>
              <span style={{ fontSize: '26px', fontWeight: '800', color: '#166534' }}>{formatINR(activeReceipt.amount_paid)}</span>
            </div>

            {activeReceiptStudent?.fee_summary && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', fontSize: '12px', textAlign: 'center', marginBottom: '16px' }}>
                <div style={{ padding: '8px', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                  <div style={{ color: '#64748b' }}>Total Fee</div>
                  <strong>{formatINR(activeReceiptStudent.fee_summary.total_fee)}</strong>
                </div>
                <div style={{ padding: '8px', backgroundColor: '#f0fdf4', borderRadius: '6px', border: '1px solid #bbf7d0' }}>
                  <div style={{ color: '#166534' }}>Total Paid</div>
                  <strong style={{ color: '#166534' }}>{formatINR(activeReceiptStudent.fee_summary.total_paid)}</strong>
                </div>
                <div style={{ padding: '8px', backgroundColor: '#fef2f2', borderRadius: '6px', border: '1px solid #fecaca' }}>
                  <div style={{ color: '#b91c1c' }}>Balance Due</div>
                  <strong style={{ color: '#dc2626' }}>{formatINR(activeReceiptStudent.fee_summary.balance_fee)}</strong>
                </div>
              </div>
            )}

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setActiveReceipt(null)}>Close</button>
              <button type="button" className="btn btn-primary" onClick={() => handlePrintReceipt(activeReceipt, activeReceiptStudent)}>
                <Printer size={15} /> Print / Save Receipt PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: BELL FEE DUES REMINDER (DUES-ONLY STUDENTS LIST)           */}
      {/* ================================================================= */}
      {isDuesReminderOpen && (
        <div className="modal-overlay" style={{ zIndex: 1280 }} onClick={() => setIsDuesReminderOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '820px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #991b1b', paddingBottom: '12px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#991b1b', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Bell size={19} />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#7f1d1d' }}>
                    Fee Dues Reminder ({dueReminderStudents.length} Student{dueReminderStudents.length === 1 ? '' : 's'})
                  </h2>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    Showing ONLY students whose next fee payment is overdue or due within the next 10 days
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => setIsDuesReminderOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            {loadingDuesReminder ? (
              <div style={{ textAlign: 'center', padding: '40px' }}><span className="spinner"></span></div>
            ) : dueReminderStudents.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#065f46' }}>
                <CheckCircle2 size={36} style={{ marginBottom: '8px' }} />
                <div style={{ fontWeight: '700', fontSize: '15px' }}>No Immediate Fee Dues (Next 10 Days)</div>
                <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '4px' }}>No students have overdue fees or upcoming installments due within the next 10 days.</div>
              </div>
            ) : (
              <div className="table-container" style={{ maxHeight: '460px', overflowY: 'auto' }}>
                <table className="data-table" style={{ fontSize: '12.5px' }}>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Course &amp; Fee Structure</th>
                      <th>Next Due Date</th>
                      <th style={{ textAlign: 'right' }}>Balance Due</th>
                      <th>Status</th>
                      <th>Quick Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dueReminderStudents.map((stu) => {
                      const fs = stu.fee_summary || {};
                      const dLeft = fs.days_until_next_due;
                      const dueCountdown = dLeft == null
                        ? ''
                        : (dLeft < 0 ? `Overdue by ${Math.abs(dLeft)}d` : (dLeft === 0 ? 'Due Today' : `Due in ${dLeft}d`));
                      return (
                        <tr key={stu.id} style={{ backgroundColor: fs.is_overdue ? '#fee2e2' : '#fef3c7', borderLeft: fs.is_overdue ? '4px solid #991b1b' : '4px solid #b45309' }}>
                          <td>
                            <strong style={{ color: '#0f172a' }}>{stu.student_name}</strong>
                            <div style={{ fontSize: '11px', color: '#475569' }}>{stu.registration_no} • {stu.mobile}</div>
                          </td>
                          <td>
                            <div style={{ fontWeight: '600', color: '#0369a1' }}>{stu.course_name}</div>
                            <div style={{ fontSize: '11px', color: '#475569' }}>{stu.fee_structure_name} ({formatINR(fs.total_fee)})</div>
                          </td>
                          <td style={{ fontWeight: '700', color: fs.is_overdue ? '#991b1b' : '#92400e', whiteSpace: 'nowrap' }}>
                            <div>{fs.next_due_date || '-'}</div>
                            {dueCountdown && (
                              <span style={{
                                display: 'inline-block',
                                marginTop: '2px',
                                fontSize: '10.5px',
                                fontWeight: '800',
                                padding: '1px 6px',
                                borderRadius: '6px',
                                backgroundColor: fs.is_overdue ? '#991b1b' : '#92400e',
                                color: '#ffffff'
                              }}>
                                {dueCountdown}
                              </span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: '800', color: '#991b1b', whiteSpace: 'nowrap' }}>
                            {formatINR(fs.balance_fee)}
                          </td>
                          <td>{renderFeeBadge(fs)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '5px' }}>
                              {canFeeCollection && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  style={{ padding: '4px 8px', fontSize: '11px', backgroundColor: '#166534', borderColor: '#166534' }}
                                  onClick={() => {
                                    setIsDuesReminderOpen(false);
                                    handleSelectForCollection(stu);
                                    handleTabSwitch('fee-collection');
                                  }}
                                >
                                  <Wallet size={12} /> Collect
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '4px 8px', fontSize: '11px' }}
                                onClick={() => {
                                  setIsDuesReminderOpen(false);
                                  handleOpenProfile(stu);
                                }}
                              >
                                <Eye size={12} /> Profile
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="modal-actions" style={{ justifyContent: 'space-between', marginTop: '14px' }}>
              {canStudents && dueReminderStudents.length > 0 ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setStuFeeStatus('due_soon');
                    setIsDuesReminderOpen(false);
                    handleTabSwitch('students');
                  }}
                >
                  Filter Main Table to Due Within 10 Days
                </button>
              ) : <div />}
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setIsDuesReminderOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: CANCEL PAYMENT REQUEST (WITH REASON)                       */}
      {/* ================================================================= */}
      {cancelTargetReceipt && (
        <div className="modal-overlay" style={{ zIndex: 1350 }} onClick={() => setCancelTargetReceipt(null)}>
          <div className="modal-content" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="modal-title" style={{ margin: 0, color: '#991b1b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <XCircle size={20} /> <span>Cancel Payment Receipt</span>
              </h2>
              <button type="button" onClick={() => setCancelTargetReceipt(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '12px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', fontSize: '12.5px', marginBottom: '14px' }}>
              <div><strong>Receipt No:</strong> <span style={{ fontFamily: 'monospace', color: '#991b1b' }}>{cancelTargetReceipt.receipt_number}</span></div>
              <div><strong>Amount Paid:</strong> <strong style={{ color: '#991b1b' }}>{formatINR(cancelTargetReceipt.amount_paid)}</strong></div>
              <div><strong>Student:</strong> {cancelTargetReceipt.student_name}</div>
              <div><strong>Payment Date:</strong> {cancelTargetReceipt.payment_date}</div>
              <div><strong>Mode:</strong> {cancelTargetReceipt.payment_mode}</div>
              <div><strong>Installment:</strong> {cancelTargetReceipt.installment_label || '-'}</div>
            </div>

            <div style={{ fontSize: '12px', color: '#92400e', backgroundColor: '#fef3c7', border: '1px solid #f59e0b', borderRadius: '6px', padding: '9px 11px', marginBottom: '14px' }}>
              <strong>Note:</strong> This cancellation request will be saved in the database and will <strong>only</strong> update the student&apos;s balance and revenue reports once approved by a user with <strong>Cancel Payment Approval</strong> privilege.
            </div>

            <form onSubmit={handleRequestCancelPayment}>
              <div className="form-group">
                <label className="form-label">Reason for Cancellation *</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Enter exact reason for cancelling this payment (e.g. duplicate entry, wrong amount entered)..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setCancelTargetReceipt(null)}>Close</button>
                <button type="submit" className="btn btn-primary" disabled={submittingCancel} style={{ backgroundColor: '#991b1b', borderColor: '#991b1b' }}>
                  {submittingCancel ? 'Submitting...' : 'Submit Cancellation Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: REQUEST FEE REFUND (WITH REASON)                           */}
      {/* ================================================================= */}
      {refundTargetReceipt && (
        <div className="modal-overlay" style={{ zIndex: 1350 }} onClick={() => setRefundTargetReceipt(null)}>
          <div className="modal-content" style={{ maxWidth: '540px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="modal-title" style={{ margin: 0, color: '#581c87', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <RotateCcw size={20} /> <span>Request Fee Refund</span>
              </h2>
              <button type="button" onClick={() => setRefundTargetReceipt(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '12px', backgroundColor: '#faf5ff', border: '1px solid #e9d5ff', borderRadius: '8px', fontSize: '12.5px', marginBottom: '14px' }}>
              <div><strong>Receipt No:</strong> <span style={{ fontFamily: 'monospace', color: '#581c87' }}>{refundTargetReceipt.receipt_number}</span></div>
              <div><strong>Original Paid:</strong> <strong>{formatINR(refundTargetReceipt.amount_paid)}</strong></div>
              <div><strong>Student:</strong> {refundTargetReceipt.student_name}</div>
              <div><strong>Max Refundable:</strong> <strong style={{ color: '#581c87' }}>{formatINR(refundTargetReceipt.refundable_amount ?? refundTargetReceipt.amount_paid)}</strong></div>
            </div>

            <div style={{ fontSize: '12px', color: '#581c87', backgroundColor: '#f3e8ff', border: '1px solid #d8b4fe', borderRadius: '6px', padding: '9px 11px', marginBottom: '14px' }}>
              <strong>Note:</strong> Refund requests are stored permanently in the database and will <strong>only</strong> deduct from student paid balance and revenue reports once approved by a user with <strong>Refund Approval</strong> privilege.
            </div>

            <form onSubmit={handleRequestRefundSubmit}>
              <div className="grid-cols-3" style={{ gap: '10px' }}>
                <div className="form-group">
                  <label className="form-label">Refund Amount (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={Number(refundTargetReceipt.refundable_amount ?? refundTargetReceipt.amount_paid ?? 0)}
                    className="form-control"
                    value={refundForm.refund_amount}
                    onChange={(e) => setRefundForm({ ...refundForm, refund_amount: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Refund Mode *</label>
                  <select className="form-control" value={refundForm.refund_mode} onChange={(e) => setRefundForm({ ...refundForm, refund_mode: e.target.value })}>
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Refund Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={refundForm.refund_date}
                    onChange={(e) => setRefundForm({ ...refundForm, refund_date: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reason for Refund *</label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Enter exact reason for refund (e.g. student discontinued course, excess fee collected)..."
                  value={refundForm.reason}
                  onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setRefundTargetReceipt(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submittingRefund} style={{ backgroundColor: '#581c87', borderColor: '#581c87' }}>
                  {submittingRefund ? 'Submitting...' : 'Submit Refund Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: CONFIRM APPROVAL / REJECTION (CANCEL OR REFUND)            */}
      {/* ================================================================= */}
      {reviewModal && (
        <div className="modal-overlay" style={{ zIndex: 1400 }} onClick={() => setReviewModal(null)}>
          <div className="modal-content" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="modal-title" style={{ margin: 0, color: reviewModal.action === 'approve' ? '#166534' : '#991b1b' }}>
                {reviewModal.action === 'approve' ? 'Approve' : 'Reject'}{' '}
                {reviewModal.type === 'cancel' ? 'Payment Cancellation' : 'Fee Refund'}
              </h2>
              <button type="button" onClick={() => setReviewModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '12.5px', marginBottom: '14px' }}>
              <div><strong>Student:</strong> {reviewModal.item.student_name} ({reviewModal.item.registration_no})</div>
              {reviewModal.type === 'cancel' ? (
                <>
                  <div><strong>Receipt No:</strong> {reviewModal.item.receipt_number}</div>
                  <div><strong>Amount to Cancel:</strong> <strong style={{ color: '#991b1b' }}>{formatINR(reviewModal.item.amount_paid)}</strong></div>
                  <div><strong>Reason:</strong> {reviewModal.item.cancellation_reason}</div>
                </>
              ) : (
                <>
                  <div><strong>Refund Ref:</strong> {reviewModal.item.refund_receipt_number} (Orig: {reviewModal.item.payment_receipt_number})</div>
                  <div><strong>Refund Amount:</strong> <strong style={{ color: '#581c87' }}>{formatINR(reviewModal.item.refund_amount)}</strong></div>
                  <div><strong>Reason:</strong> {reviewModal.item.reason}</div>
                </>
              )}
            </div>

            <form onSubmit={handleConfirmReviewAction}>
              <div className="form-group">
                <label className="form-label">Approval / Rejection Remarks (Optional)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="Optional remarks saved in audit log..."
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setReviewModal(null)}>Cancel</button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingReview}
                  style={{
                    backgroundColor: reviewModal.action === 'approve' ? '#166534' : '#991b1b',
                    borderColor: reviewModal.action === 'approve' ? '#166534' : '#991b1b'
                  }}
                >
                  {submittingReview ? 'Processing...' : (reviewModal.action === 'approve' ? 'Confirm Approval' : 'Confirm Rejection')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
