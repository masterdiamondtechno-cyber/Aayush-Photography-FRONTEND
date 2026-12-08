import React, { useState, useEffect } from 'react';
import { 
  BiPlus, 
  BiTrash, 
  BiEdit, 
  BiShow, 
  BiBell, 
  BiUser, 
  BiCalendar, 
  BiFilterAlt, 
  BiLockAlt, 
  BiCheckCircle, 
  BiXCircle, 
  BiInfoCircle, 
  BiMailSend,
  BiEnvelope,
  BiSearch
} from 'react-icons/bi';
import DataTable from '../../components/common/DataTable';
import { 
  createNotification, 
  getAllNotifications, 
  deleteNotification, 
  updateNotification, 
  deactivateNotification,
  getAllStandards,
  getAllBatches
} from '../../api/api';
import { getAuthValue } from '../../utils/auth';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../utils/apiError';

// ─── Helpers (same pattern as Teachers.jsx) ─────────────────────────────────
const parseJwtPayload = (token) => {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '=');
    return JSON.parse(window.atob(padded));
  } catch { return null; }
};

const toNumber = (v) => {
  if (v === null || v === undefined || v === 'undefined' || v === 'null') return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Notice Board Management Page (Admin)
 * Sleek, glassmorphic layout, fully integrated with Spring Boot NotificationController
 */
const Noticeboard = () => {
  const { toast, confirm } = useToast();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Filter and Category States
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAudience, setFilterAudience] = useState('ALL');

  // ── Robust session context (sessionStorage → localStorage → JWT → fallback) ──
  let schoolId = toNumber(getAuthValue('schoolId'));
  let academicYearId = toNumber(getAuthValue('academicYearId'));

  if (!schoolId || !academicYearId) {
    const payload = parseJwtPayload(
      localStorage.getItem('token') || sessionStorage.getItem('token')
    );
    if (payload) {
      if (!schoolId)       schoolId       = toNumber(payload.schoolId || payload.sid);
      if (!academicYearId) academicYearId = toNumber(payload.academicYearId || payload.ayi);
    }
  }
  if (!academicYearId) academicYearId = 6; // Safety fallback

  // Dropdown lists
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);

  // Active Selected Item
  const [selectedNotice, setSelectedNotice] = useState(null);

  // Form Field States
  const [formFields, setFormFields] = useState({
    title: '',
    message: '',
    type: 'GENERAL', // GENERAL, IMPORTANT, EVENT
    targetAudience: 'ALL', // ALL, TEACHERS, STUDENTS
    targetStandardId: '',
    targetDivisionId: '',
    expiryDate: '',
    sentBy: 'School Administration'
  });

  // Fetch all live notices from Spring Boot
  const fetchNotices = async () => {
    if (!schoolId || !academicYearId) return;
    setLoading(true);
    setError(null);
    try {
      // NOTE: axiosInstance interceptor returns response.data directly
      // so `res` is { code, status, message, data } — NOT the Axios envelope
      const res = await getAllNotifications({ schoolId, academicYearId });
      if (res?.status === 'SUCCESS' || res?.code === 200) {
        setNotices(Array.isArray(res?.data) ? res.data : []);
      } else if (Array.isArray(res)) {
        // interceptor may return empty array for 404 empty-list
        setNotices(res);
      } else {
        setNotices([]);
      }
    } catch (err) {
      console.warn("Failed to load backend notices, falling back to empty list", err);
      setNotices([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch dropdown helper data
  const fetchDropdowns = async () => {
    try {
      if (schoolId && academicYearId) {
        const stdRes = await getAllStandards(schoolId, academicYearId);
        if (stdRes.data && Array.isArray(stdRes.data.data)) {
          setStandards(stdRes.data.data);
        } else if (Array.isArray(stdRes.data)) {
          setStandards(stdRes.data);
        }

        const divRes = await getAllBatches(schoolId, academicYearId);
        if (divRes.data && Array.isArray(divRes.data.data)) {
          setDivisions(divRes.data.data);
        } else if (Array.isArray(divRes.data)) {
          setDivisions(divRes.data);
        }
      }
    } catch (e) {
      console.error("Error loading standards/divisions:", e);
    }
  };

  useEffect(() => {
    fetchNotices();
    fetchDropdowns();
  }, [schoolId, academicYearId]);

  // Handle Save Notice (Create)
  const handleCreateNotice = async (e) => {
    e.preventDefault();
    if (!formFields.title || !formFields.message) {
      toast.warning("Please fill in the title and message fields.");
      return;
    }
    if (!schoolId || !academicYearId) {
      toast.error("Session context is missing (schoolId / academicYearId). Please log out and log in again.");
      return;
    }

    try {
      const payload = {
        schoolId,
        academicYearId,
        title: formFields.title,
        message: formFields.message,
        type: formFields.type,
        targetAudience: formFields.targetAudience,
        targetStandardId: formFields.targetStandardId ? Number(formFields.targetStandardId) : null,
        targetDivisionId: formFields.targetDivisionId ? Number(formFields.targetDivisionId) : null,
        sentBy: formFields.sentBy || "School Administration",
        expiryDate: formFields.expiryDate || null,
        isActive: true
      };

      const res = await createNotification(payload);
      const ok = res?.status === 'SUCCESS' || res?.code === 200;
      if (ok) {
        toast.success("Notice published successfully!");
        setShowCreateModal(false);
        resetForm();
        fetchNotices();
      } else {
        toast.error(res?.message || "Failed to create notice.");
      }
    } catch (err) {
      console.error('[Noticeboard] createNotification error:', err);
      toast.error(getApiErrorMessage(err, "Something went wrong while publishing."));
    }
  };

  // Handle Update Notice (Edit)
  const handleUpdateNotice = async (e) => {
    e.preventDefault();
    if (!selectedNotice) return;

    try {
      const payload = {
        notificationId: selectedNotice.notificationId,
        schoolId,
        academicYearId,
        title: formFields.title,
        message: formFields.message,
        type: formFields.type,
        targetAudience: formFields.targetAudience,
        targetStandardId: formFields.targetStandardId ? Number(formFields.targetStandardId) : null,
        targetDivisionId: formFields.targetDivisionId ? Number(formFields.targetDivisionId) : null,
        sentBy: formFields.sentBy || "School Administration",
        expiryDate: formFields.expiryDate || null,
        isActive: selectedNotice.isActive
      };

      const res = await updateNotification(payload);
      const ok = res?.status === 'SUCCESS' || res?.code === 200;
      if (ok) {
        toast.success("Notice updated successfully!");
        setShowEditModal(false);
        resetForm();
        fetchNotices();
      } else {
        toast.error(res?.message || "Failed to update notice.");
      }
    } catch (err) {
      console.error('[Noticeboard] updateNotification error:', err);
      toast.error(getApiErrorMessage(err, "Failed to edit notice."));
    }
  };

  // Handle Delete Notice
  const handleDelete = async (noticeId) => {
    const okConfirm = await confirm({
      title: 'Delete Notice',
      message: 'Are you sure you want to permanently delete this notice?',
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!okConfirm) return;

    try {
      const res = await deleteNotification({
        notificationId: noticeId,
        schoolId
      });
      const ok = res?.status === 'SUCCESS' || res?.code === 200;
      if (ok) {
        toast.success("Notice deleted successfully.");
        fetchNotices();
      } else {
        toast.error(res?.message || "Failed to delete notice.");
      }
    } catch (err) {
      console.error('[Noticeboard] deleteNotification error:', err);
      toast.error(getApiErrorMessage(err, "Failed to delete notice."));
    }
  };

  // Handle Deactivate Notice
  const handleDeactivate = async (noticeId) => {
    try {
      const res = await deactivateNotification({
        notificationId: noticeId,
        schoolId,
        academicYearId
      });
      const ok = res?.status === 'SUCCESS' || res?.code === 200;
      if (ok) {
        toast.success("Notice deactivated successfully.");
        fetchNotices();
      } else {
        toast.error(res?.message || "Failed to deactivate notice.");
      }
    } catch (err) {
      console.error('[Noticeboard] deactivateNotification error:', err);
      toast.error(getApiErrorMessage(err, "Failed to deactivate notice."));
    }
  };

  const openCreateModal = () => {
    resetForm();
    setShowCreateModal(true);
  };

  const openEditModal = (notice) => {
    setSelectedNotice(notice);
    setFormFields({
      title: notice.title || '',
      message: notice.message || '',
      type: notice.type || 'GENERAL',
      targetAudience: notice.targetAudience || 'ALL',
      targetStandardId: notice.targetStandardId || '',
      targetDivisionId: notice.targetDivisionId || '',
      expiryDate: notice.expiryDate || '',
      sentBy: notice.sentBy || 'School Administration'
    });
    setShowEditModal(true);
  };

  const openViewModal = (notice) => {
    setSelectedNotice(notice);
    setShowViewModal(true);
  };

  const resetForm = () => {
    setFormFields({
      title: '',
      message: '',
      type: 'GENERAL',
      targetAudience: 'ALL',
      targetStandardId: '',
      targetDivisionId: '',
      expiryDate: '',
      sentBy: 'School Administration'
    });
    setSelectedNotice(null);
  };

  // Filters calculation
  const filteredNotices = notices.filter(n => {
    const matchesSearch = n.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          n.message?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAudience = filterAudience === 'ALL' || n.targetAudience === filterAudience;
    return matchesSearch && matchesAudience;
  });

  const getAudienceBadge = (aud) => {
    switch (aud) {
      case 'TEACHERS':
        return <span className="notice-badge badge-teachers">Teachers</span>;
      case 'STUDENTS':
        return <span className="notice-badge badge-students">Students</span>;
      default:
        return <span className="notice-badge badge-all">All Users</span>;
    }
  };

  const getTypeBadge = (type) => {
    switch (type) {
      case 'IMPORTANT':
        return <span className="type-badge badge-important">⚠️ Important</span>;
      case 'EVENT':
        return <span className="type-badge badge-event">📅 Event</span>;
      default:
        return <span className="type-badge badge-general">📢 Announcement</span>;
    }
  };

  const totalActiveCount = notices.filter(n => n.isActive).length;
  const totalImportantCount = notices.filter(n => n.type === 'IMPORTANT').length;

  return (
    <div className="noticeboard-page space-y-8">
      <style>{`
        .noticeboard-page {
          font-family: 'Inter', sans-serif;
          animation: fadeIn 0.4s ease;
        }

        .stats-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 1.25rem;
          margin-bottom: 1.5rem;
        }

        .stat-card-notice {
          display: flex;
          align-items: center;
          gap: 1.15rem;
          padding: 1.35rem 1.5rem;
          background: #141414;
          border: 1px solid #262626;
          border-radius: 16px;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35);
          transition: border-color 0.2s ease, transform 0.2s ease;
        }

        .stat-card-notice:hover {
          border-color: rgba(255, 198, 41, 0.35);
          transform: translateY(-2px);
        }

        .stat-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .stat-icon.blue { background: rgba(255, 198, 41, 0.14); color: #FFC629; }
        .stat-icon.green { background: rgba(16, 185, 129, 0.14); color: #34d399; }
        .stat-icon.red { background: rgba(239, 68, 68, 0.14); color: #f87171; }

        .stat-info p {
          margin: 0;
          font-size: 0.75rem;
          font-weight: 700;
          color: #A0A0A0;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .stat-info h3 {
          margin: 0.25rem 0 0;
          font-size: 1.6rem;
          font-weight: 800;
          color: #FFC629;
        }

        .workspace-card {
          background: #141414;
          border: 1px solid #262626;
          border-radius: 16px;
          padding: 1.5rem;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
        }

        .filter-panel {
          display: flex;
          flex-wrap: wrap;
          gap: 1rem;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1.5rem;
        }

        .search-input-wrapper {
          position: relative;
          min-width: 280px;
        }

        .search-input {
          width: 100%;
          padding: 0.75rem 1rem 0.75rem 2.75rem;
          border-radius: 12px;
          border: 1.5px solid #333333;
          background: #101010;
          color: #FFFFFF;
          font-size: 0.9rem;
          outline: none;
          transition: 0.2s;
        }

        .search-input:focus {
          border-color: #FFC629;
          box-shadow: 0 0 0 3px rgba(255, 198, 41, 0.18);
        }

        .audience-select {
          padding: 0.75rem 2.25rem 0.75rem 1rem;
          border-radius: 12px;
          border: 1.5px solid #333333;
          font-size: 0.9rem;
          background: #101010;
          color: #FFFFFF;
          outline: none;
          min-width: 170px;
          cursor: pointer;
        }

        .btn-create {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: linear-gradient(135deg, #FFC629 0%, #FFB703 100%);
          color: #090909;
          border: none;
          padding: 0.75rem 1.35rem;
          border-radius: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 14px rgba(255, 198, 41, 0.28);
        }
        .btn-create:hover {
          transform: translateY(-1px);
          background: linear-gradient(135deg, #FFE066 0%, #FFC629 100%);
          box-shadow: 0 6px 20px rgba(255, 198, 41, 0.42);
        }

        /* Notice Badges */
        .notice-badge {
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .badge-teachers { background: rgba(139, 92, 246, 0.18); color: #c4b5fd; border: 1px solid rgba(139, 92, 246, 0.35); }
        .badge-students { background: rgba(59, 130, 246, 0.18); color: #93c5fd; border: 1px solid rgba(59, 130, 246, 0.35); }
        .badge-all { background: rgba(255, 198, 41, 0.14); color: #FFC629; border: 1px solid rgba(255, 198, 41, 0.3); }

        .type-badge {
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 700;
        }

        .badge-important { background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.35); }
        .badge-event { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.35); }
        .badge-general { background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.35); }

        /* Action Buttons */
        .btn-action-icon {
          background: #1E1E1E;
          border: 1px solid #2A2A2A;
          cursor: pointer;
          color: #CCCCCC;
          font-size: 18px;
          padding: 6px;
          border-radius: 8px;
          transition: all 0.2s;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .btn-action-icon:hover {
          background: #2A2A2A;
          border-color: #FFC629;
          color: #FFC629;
        }

        .btn-action-icon.text-danger {
          color: #f87171;
        }

        .btn-action-icon.text-danger:hover {
          color: #ef4444;
          border-color: #ef4444;
          background: rgba(239, 68, 68, 0.12);
        }

        /* Modal Overlay */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.72);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          animation: fadeIn 0.2s ease;
        }

        .modal-body-content {
          background: #141414;
          border: 1px solid #2A2A2A;
          color: #FFFFFF;
          border-radius: 20px;
          padding: 30px;
          width: 100%;
          max-width: 580px;
          box-shadow: 0 25px 50px rgba(0,0,0,0.75);
          max-height: 90vh;
          overflow-y: auto;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          padding-bottom: 12px;
          border-bottom: 1px solid #262626;
        }

        .modal-header h2 {
          margin: 0;
          font-size: 20px;
          color: #FFC629;
          font-weight: 800;
        }

        .btn-modal-close {
          background: #1E1E1E;
          border: 1px solid #333333;
          border-radius: 50%;
          width: 34px;
          height: 34px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          cursor: pointer;
          color: #CCCCCC;
          padding: 0;
        }

        .btn-modal-close:hover {
          color: #FFC629;
          border-color: #FFC629;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 15px;
          margin-bottom: 15px;
        }

        .form-control-notice {
          width: 100%;
          padding: 10px 14px;
          border-radius: 12px;
          border: 1.5px solid #333333;
          background: #101010;
          color: #FFFFFF;
          font-size: 14px;
          outline: none;
          transition: 0.2s;
        }

        .form-control-notice:focus {
          border-color: #FFC629;
          box-shadow: 0 0 0 3px rgba(255, 198, 41, 0.18);
        }

        .form-label {
          display: block;
          font-weight: 700;
          font-size: 13px;
          color: #FFC629;
          margin-bottom: 6px;
        }

        .btn-submit {
          background: linear-gradient(135deg, #FFC629 0%, #FFB703 100%);
          color: #090909;
          font-weight: 800;
          padding: 10px 24px;
          border: none;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 4px 14px rgba(255, 198, 41, 0.25);
        }

        .btn-submit:hover {
          background: linear-gradient(135deg, #FFE066 0%, #FFC629 100%);
          transform: translateY(-1px);
        }

        .btn-cancel {
          background: #1A1A1A;
          border: 1.5px solid #333333;
          color: #E0E0E0;
          padding: 10px 20px;
          font-weight: 600;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-cancel:hover {
          border-color: #FFC629;
          color: #FFC629;
          background: #222222;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-['Lexend'] text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Notice Board Control Panel
          </h1>
          <p className="text-sm text-slate-500">Communication &gt; Live Announcements</p>
        </div>
        <button type="button" className="btn btn-create" onClick={openCreateModal}>
          <BiPlus size={20} /> Publish Announcement
        </button>
      </div>

      {/* Stats Board */}
      <div className="stats-row">
        <div className="stat-card-notice">
          <div className="stat-icon blue">
            <BiBell size={24} />
          </div>
          <div className="stat-info">
            <p>Total Published</p>
            <h3>{notices.length}</h3>
          </div>
        </div>

        <div className="stat-card-notice">
          <div className="stat-icon green">
            <BiCheckCircle size={24} />
          </div>
          <div className="stat-info">
            <p>Active Live Announcements</p>
            <h3>{totalActiveCount}</h3>
          </div>
        </div>

        <div className="stat-card-notice">
          <div className="stat-icon red">
            <BiInfoCircle size={24} />
          </div>
          <div className="stat-info">
            <p>Critical Warnings</p>
            <h3>{totalImportantCount}</h3>
          </div>
        </div>
      </div>

      {/* Notice Board Workspace */}
      <div className="workspace-card">
        <div className="filter-panel">
          <div className="search-input-wrapper search-box">
            <BiSearch style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '1.15rem', pointerEvents: 'none', zIndex: 2 }} />
            <input 
              type="text" 
              className="search-input" 
              placeholder="Search announcements..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <select 
              className="audience-select"
              value={filterAudience}
              onChange={(e) => setFilterAudience(e.target.value)}
            >
              <option value="ALL">All Audiences</option>
              <option value="TEACHERS">Teachers Only</option>
              <option value="STUDENTS">Students Only</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '50px', textAlign: 'center' }}>
            <div style={{ border: '4px solid #2A2A2A', borderTop: '4px solid #FFC629', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
            <p style={{ marginTop: '15px', color: '#A0A0A0', fontWeight: '500' }}>Fetching live board announcements...</p>
          </div>
        ) : filteredNotices.length === 0 ? (
          <div style={{ padding: '60px 24px', textAlign: 'center', background: '#181818', border: '1.5px dashed #333333', borderRadius: '16px' }}>
            <BiEnvelope size={48} color="#FFC629" style={{ margin: '0 auto 12px', opacity: 0.75 }} />
            <h3 style={{ margin: 0, color: '#FFC629', fontWeight: 700 }}>No announcements published</h3>
            <p style={{ margin: '8px 0 0', color: '#CCCCCC', fontSize: '14px' }}>Click &apos;Publish Announcement&apos; to broadcast your first announcement.</p>
          </div>
        ) : (
          <DataTable 
            headers={['Topic/Title', 'Date Posted', 'Audience', 'Severity', 'Active', 'Actions']}
            data={filteredNotices}
            renderRow={(notice) => (
              <tr key={notice.notificationId}>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <strong style={{ color: '#FFFFFF', fontSize: '14px' }}>{notice.title}</strong>
                    <span style={{ fontSize: '12px', color: '#A0A0A0', marginTop: '2px' }}>By {notice.sentBy || "School Administration"}</span>
                  </div>
                </td>
                <td style={{ fontSize: '13px', color: '#CCCCCC' }}>
                  {notice.sentAt ? new Date(notice.sentAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                </td>
                <td>{getAudienceBadge(notice.targetAudience)}</td>
                <td>{getTypeBadge(notice.type)}</td>
                <td>
                  <span style={{ 
                    background: notice.isActive ? 'rgba(16, 185, 129, 0.15)' : '#1E1E1E', 
                    color: notice.isActive ? '#34d399' : '#A0A0A0',
                    border: `1px solid ${notice.isActive ? 'rgba(16, 185, 129, 0.3)' : '#333333'}`,
                    padding: '3px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: '700'
                  }}>
                    {notice.isActive ? 'LIVE' : 'ARCHIVED'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="btn-action-icon" title="View details" onClick={() => openViewModal(notice)}>
                      <BiShow />
                    </button>
                    <button className="btn-action-icon" title="Edit announcement" onClick={() => openEditModal(notice)}>
                      <BiEdit />
                    </button>
                    {notice.isActive ? (
                      <button className="btn-action-icon" style={{ color: '#d97706' }} title="Deactivate" onClick={() => handleDeactivate(notice.notificationId)}>
                        <BiXCircle />
                      </button>
                    ) : null}
                    <button className="btn-action-icon text-danger" title="Delete notice" onClick={() => handleDelete(notice.notificationId)}>
                      <BiTrash />
                    </button>
                  </div>
                </td>
              </tr>
            )}
          />
        )}
      </div>

      {/* CREATE MODAL */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-body-content">
            <div className="modal-header">
              <h2>Publish Announcement</h2>
              <button className="btn-modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreateNotice}>
              <div style={{ marginBottom: '15px' }}>
                <label className="form-label">Announcement Title *</label>
                <input 
                  type="text" 
                  className="form-control-notice"
                  placeholder="e.g. Mid-term Examinations Postponed"
                  value={formFields.title}
                  onChange={(e) => setFormFields(p => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label className="form-label">Detailed Message *</label>
                <textarea 
                  className="form-control-notice"
                  rows="4"
                  placeholder="Provide detailed description of the announcement..."
                  value={formFields.message}
                  onChange={(e) => setFormFields(p => ({ ...p, message: e.target.value }))}
                  required
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div className="form-row">
                <div>
                  <label className="form-label">Type / Category</label>
                  <select 
                    className="form-control-notice"
                    value={formFields.type}
                    onChange={(e) => setFormFields(p => ({ ...p, type: e.target.value }))}
                  >
                    <option value="GENERAL">📢 General Announcement</option>
                    <option value="IMPORTANT">⚠️ Important Alert</option>
                    <option value="EVENT">📅 Event Broadcast</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Target Audience</label>
                  <select 
                    className="form-control-notice"
                    value={formFields.targetAudience}
                    onChange={(e) => setFormFields(p => ({ ...p, targetAudience: e.target.value }))}
                  >
                    <option value="ALL">All Users</option>
                    <option value="TEACHERS">Teachers Only</option>
                    <option value="STUDENTS">Students Only</option>
                  </select>
                </div>
              </div>

              {formFields.targetAudience === 'STUDENTS' && (
                <div className="form-row" style={{ marginBottom: '15px' }}>
                  <div>
                    <label className="form-label">Limit to Standard (Optional)</label>
                    <select 
                      className="form-control-notice"
                      value={formFields.targetStandardId}
                      onChange={(e) => setFormFields(p => ({ ...p, targetStandardId: e.target.value }))}
                    >
                      <option value="">Select Standard</option>
                      {standards.map(s => (
                        <option key={s.standardId} value={s.standardId}>{s.standard || s.standardName || s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Limit to Section (Optional)</label>
                    <select 
                      className="form-control-notice"
                      value={formFields.targetDivisionId}
                      onChange={(e) => setFormFields(p => ({ ...p, targetDivisionId: e.target.value }))}
                    >
                      <option value="">Select Section</option>
                      {divisions.map(d => (
                        <option key={d.batchId || d.divisionId || d.id} value={d.batchId || d.divisionId || d.id}>
                          {d.batchName || d.divisionName || d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="form-row">
                <div>
                  <label className="form-label">Expiry Date (Optional)</label>
                  <input 
                    type="date" 
                    className="form-control-notice"
                    value={formFields.expiryDate}
                    onChange={(e) => setFormFields(p => ({ ...p, expiryDate: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Sender Identity</label>
                  <input 
                    type="text" 
                    className="form-control-notice"
                    placeholder="e.g. Principal's Office"
                    value={formFields.sentBy}
                    onChange={(e) => setFormFields(p => ({ ...p, sentBy: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '25px' }}>
                <button type="button" className="btn-cancel" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn-submit">Publish</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal-body-content">
            <div className="modal-header">
              <h2>Edit Announcement</h2>
              <button className="btn-modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdateNotice}>
              <div style={{ marginBottom: '15px' }}>
                <label className="form-label">Announcement Title *</label>
                <input 
                  type="text" 
                  className="form-control-notice"
                  value={formFields.title}
                  onChange={(e) => setFormFields(p => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label className="form-label">Detailed Message *</label>
                <textarea 
                  className="form-control-notice"
                  rows="4"
                  value={formFields.message}
                  onChange={(e) => setFormFields(p => ({ ...p, message: e.target.value }))}
                  required
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div className="form-row">
                <div>
                  <label className="form-label">Type / Category</label>
                  <select 
                    className="form-control-notice"
                    value={formFields.type}
                    onChange={(e) => setFormFields(p => ({ ...p, type: e.target.value }))}
                  >
                    <option value="GENERAL">📢 General Announcement</option>
                    <option value="IMPORTANT">⚠️ Important Alert</option>
                    <option value="EVENT">📅 Event Broadcast</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Target Audience</label>
                  <select 
                    className="form-control-notice"
                    value={formFields.targetAudience}
                    onChange={(e) => setFormFields(p => ({ ...p, targetAudience: e.target.value }))}
                  >
                    <option value="ALL">All Users</option>
                    <option value="TEACHERS">Teachers Only</option>
                    <option value="STUDENTS">Students Only</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div>
                  <label className="form-label">Expiry Date (Optional)</label>
                  <input 
                    type="date" 
                    className="form-control-notice"
                    value={formFields.expiryDate}
                    onChange={(e) => setFormFields(p => ({ ...p, expiryDate: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="form-label">Sender Identity</label>
                  <input 
                    type="text" 
                    className="form-control-notice"
                    value={formFields.sentBy}
                    onChange={(e) => setFormFields(p => ({ ...p, sentBy: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '25px' }}>
                <button type="button" className="btn-cancel" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn-submit">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}
      {showViewModal && selectedNotice && (
        <div className="modal-overlay" onClick={() => setShowViewModal(false)}>
          <div className="modal-body-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', padding: '24px' }}>
            <div className="modal-header" style={{ borderBottom: '1px solid #262626', paddingBottom: '12px', marginBottom: '15px' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  {getTypeBadge(selectedNotice.type)}
                  {getAudienceBadge(selectedNotice.targetAudience)}
                </div>
                <h2 style={{ fontSize: '18px', fontWeight: 800, marginTop: '8px', color: '#FFC629' }}>{selectedNotice.title}</h2>
              </div>
              <button className="btn-modal-close" onClick={() => setShowViewModal(false)}>&times;</button>
            </div>
            
            <div style={{ minHeight: '100px', fontSize: '14px', lineHeight: '1.6', color: '#E0E0E0', whiteSpace: 'pre-wrap', background: '#181818', padding: '16px', borderRadius: '12px', border: '1px solid #2A2A2A' }}>
              {selectedNotice.message}
            </div>

            <div style={{ marginTop: '20px', display: 'flex', flexWrap: 'wrap', gap: '15px', fontSize: '12px', color: '#A0A0A0', borderTop: '1px dashed #333333', paddingTop: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <BiUser size={16} /> <strong>Sender:</strong> {selectedNotice.sentBy || "School Administration"}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <BiCalendar size={16} /> <strong>Posted:</strong> {selectedNotice.sentAt ? new Date(selectedNotice.sentAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
              </div>
              {selectedNotice.expiryDate && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#ef4444' }}>
                  <BiCalendar size={16} /> <strong>Expires:</strong> {new Date(selectedNotice.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                </div>
              )}
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button className="btn-cancel" onClick={() => setShowViewModal(false)} style={{ padding: '8px 16px' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Noticeboard;
