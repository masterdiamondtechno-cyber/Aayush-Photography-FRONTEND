import { useState } from 'react';
import { BiVideo, BiPlus, BiEditAlt, BiTrash, BiPlay, BiCalendar, BiTime, BiLinkExternal, BiSearch, BiCheck, BiX } from 'react-icons/bi';
import DataTable from '../../components/common/DataTable';
import { useToast } from '../../context/ToastContext';

/**
 * Mock data for live lectures
 */
const INITIAL_LIVE_LECTURES = [
  { id: 'LL001', title: 'Algebra – Quadratic Equations', subject: 'Mathematics', teacher: 'Arvind Verma', class: '10-A', date: '2026-03-25', startTime: '09:00', duration: '45 min', meetLink: 'https://meet.google.com/abc-defg-hij', status: 'Live' },
  { id: 'LL002', title: 'Chemical Bonding', subject: 'Chemistry', teacher: 'Sneha Sharma', class: '12-B', date: '2026-03-25', startTime: '10:00', duration: '50 min', meetLink: 'https://meet.google.com/xyz-uvwx-yz', status: 'Scheduled' },
  { id: 'LL003', title: 'Essay Writing Techniques', subject: 'English', teacher: 'Raj Kumar', class: '9-C', date: '2026-03-25', startTime: '11:30', duration: '40 min', meetLink: '', status: 'Scheduled' },
  { id: 'LL004', title: 'Hindi Vyakaran – Samas', subject: 'Hindi', teacher: 'Priya Singh', class: '10-A', date: '2026-03-24', startTime: '09:00', duration: '45 min', meetLink: 'https://meet.google.com/lmn-opqr-st', status: 'Completed' },
  { id: 'LL005', title: 'Data Structures – Linked Lists', subject: 'Computer Science', teacher: 'Vikram Patel', class: '11-A', date: '2026-03-24', startTime: '14:00', duration: '60 min', meetLink: 'https://meet.google.com/rst-uvwx-yz', status: 'Completed' },
  { id: 'LL006', title: 'Newton\'s Laws of Motion', subject: 'Physics', teacher: 'Sneha Sharma', class: '11-B', date: '2026-03-26', startTime: '10:00', duration: '50 min', meetLink: '', status: 'Scheduled' },
];

const EMPTY_FORM = {
  title: '',
  subject: '',
  teacher: '',
  class: '',
  date: '',
  startTime: '',
  duration: '45 min',
  meetLink: '',
  status: 'Scheduled',
};

/**
 * Live Lecture Management Page (Admin)
 * Schedule, manage and monitor live lectures
 */
const LiveLecture = () => {
  const { confirm } = useToast();
  const [lectures, setLectures] = useState(INITIAL_LIVE_LECTURES);
  const [showModal, setShowModal] = useState(false);
  const [editingLecture, setEditingLecture] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [feedback, setFeedback] = useState(null);

  const showToast = (message, type = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 3000);
  };

  const todaysCount = lectures.filter(l => l.date === '2026-03-25').length;
  const liveNow = lectures.filter(l => l.status === 'Live').length;
  const totalScheduled = lectures.filter(l => l.status === 'Scheduled').length;

  const filteredLectures = lectures.filter(l => {
    const matchesSearch = l.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.teacher.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'All' || l.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleOpenCreate = () => {
    setEditingLecture(null);
    setFormData(EMPTY_FORM);
    setShowModal(true);
  };

  const handleEdit = (lecture) => {
    setEditingLecture(lecture);
    setFormData({
      title: lecture.title || '',
      subject: lecture.subject || '',
      teacher: lecture.teacher || '',
      class: lecture.class || '',
      date: lecture.date || '',
      startTime: lecture.startTime || '',
      duration: lecture.duration || '45 min',
      meetLink: lecture.meetLink || '',
      status: lecture.status || 'Scheduled',
    });
    setShowModal(true);
  };

  const handleDelete = async (lecture) => {
    const ok = await confirm({
      title: 'Delete Lecture',
      message: `Delete lecture "${lecture.title}"?`,
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    setLectures(prev => prev.filter(item => item.id !== lecture.id));
    showToast(`Deleted "${lecture.title}"`);
  };

  const handleJoinOrOpen = (lecture) => {
    if (lecture.meetLink && lecture.meetLink.trim()) {
      window.open(lecture.meetLink, '_blank', 'noopener,noreferrer');
    } else {
      showToast('No meeting link configured. Add a link via Edit.', 'error');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.subject || !formData.teacher || !formData.class || !formData.date || !formData.startTime) {
      showToast('Please fill in all required lecture details.', 'error');
      return;
    }

    if (editingLecture) {
      setLectures(prev =>
        prev.map(item => (item.id === editingLecture.id ? { ...item, ...formData } : item))
      );
      showToast('Lecture updated successfully!');
    } else {
      const nextNum = lectures.reduce((max, item) => {
        const n = parseInt(String(item.id).replace(/\D/g, ''), 10);
        return Number.isFinite(n) && n > max ? n : max;
      }, 0) + 1;
      const newLecture = {
        id: `LL${String(nextNum).padStart(3, '0')}`,
        ...formData,
      };
      setLectures(prev => [newLecture, ...prev]);
      showToast('Lecture scheduled successfully!');
    }
    setShowModal(false);
    setEditingLecture(null);
    setFormData(EMPTY_FORM);
  };

  return (
    <div className="live-lecture-page space-y-8">
      {feedback && (
        <div className={`ll-toast ${feedback.type}`}>
          {feedback.type === 'success' ? <BiCheck /> : <BiX />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-['Lexend'] text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Live Lecture Management</h1>
          <p className="text-sm text-slate-500">Academic &gt; Live Lectures</p>
        </div>
        <button
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700"
          onClick={handleOpenCreate}
        >
          <BiPlus className="text-lg" /> Schedule Lecture
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 border-l-4 border-l-indigo-500 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <BiCalendar size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Today&apos;s Lectures</p>
            <h3 className="mt-1 font-['Lexend'] text-xl font-extrabold text-slate-900">{todaysCount}</h3>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 border-l-4 border-l-red-500 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <BiVideo size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Live Now</p>
            <h3 className="mt-1 font-['Lexend'] text-xl font-extrabold text-red-600">{liveNow}</h3>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 border-l-4 border-l-emerald-500 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <BiTime size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Upcoming Scheduled</p>
            <h3 className="mt-1 font-['Lexend'] text-xl font-extrabold text-slate-900">{totalScheduled}</h3>
          </div>
        </div>
      </div>

      {/* Lectures List Card */}
      <div className="card shadow-sm" style={{ marginTop: '2rem', padding: '0', background: '#141414' }}>
        <div style={{ padding: '1.5rem' }}>
          {/* Filter Bar */}
          <div className="flex-between" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div className="flex-center gap-1" style={{ flexWrap: 'wrap' }}>
              <div className="search-box" style={{ position: 'relative' }}>
                <BiSearch style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none', zIndex: 2 }} />
                <input
                  type="text"
                  className="form-control text-sm"
                  placeholder="Search lectures..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ paddingLeft: '2.75rem', width: '260px' }}
                />
              </div>
              <select
                className="form-control text-sm"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{ width: '150px' }}
              >
                <option value="All">All Status</option>
                <option value="Live">Live</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="text-muted text-sm">
              Showing <strong>{filteredLectures.length}</strong> of {lectures.length} lectures
            </div>
          </div>

          {/* Lectures Table */}
          <DataTable
            headers={[
              <div key="id" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '70px' }}>ID</div>,
              'Lecture Title',
              'Subject',
              'Teacher',
              <div key="class" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '80px' }}>Class</div>,
              <div key="datetime" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '115px' }}>Date & Time</div>,
              <div key="duration" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '80px' }}>Duration</div>,
              <div key="status" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '95px' }}>Status</div>,
              <div key="actions" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '140px' }}>Actions</div>
            ]}
            data={filteredLectures}
            renderRow={(lecture) => (
              <tr key={lecture.id}>
                <td style={{ textAlign: 'center' }} className="font-bold text-sm">#{lecture.id}</td>
                <td style={{ textAlign: 'left' }}>
                  <div className="flex-center gap-1" style={{ justifyContent: 'flex-start' }}>
                    <div className="lecture-icon-small">
                      <BiVideo size={16} />
                    </div>
                    <span className="font-bold">{lecture.title}</span>
                  </div>
                </td>
                <td style={{ textAlign: 'left' }}><span className="badge badge-light">{lecture.subject}</span></td>
                <td style={{ textAlign: 'left' }}>
                  <div className="flex-center gap-1" style={{ justifyContent: 'flex-start' }}>
                    <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(lecture.teacher)}&size=28&background=5d5fef&color=fff`} alt="" style={{ borderRadius: '50%', width: '28px', height: '28px' }} />
                    <span className="text-sm">{lecture.teacher}</span>
                  </div>
                </td>
                <td style={{ textAlign: 'center' }}><span className="badge badge-light">{lecture.class}</span></td>
                <td style={{ textAlign: 'center' }}>
                  <div className="text-sm" style={{ display: 'inline-block', textAlign: 'center' }}>
                    <div className="font-bold">{new Date(lecture.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                    <div className="text-muted">{lecture.startTime}</div>
                  </div>
                </td>
                <td style={{ textAlign: 'center' }} className="text-sm">{lecture.duration}</td>
                <td style={{ textAlign: 'center' }}>
                  <span className={`status-pill ${lecture.status.toLowerCase()}`} style={{ justifyContent: 'center' }}>
                    {lecture.status === 'Live' && <span className="live-dot"></span>}
                    {lecture.status}
                  </span>
                </td>
                <td style={{ textAlign: 'center' }}>
                  <div className="flex-center gap-1" style={{ justifyContent: 'center' }}>
                    {lecture.status === 'Live' && (
                      <button type="button" className="btn btn-sm btn-live flex-center gap-05" onClick={() => handleJoinOrOpen(lecture)}>
                        <BiPlay /> Join
                      </button>
                    )}
                    {lecture.status === 'Scheduled' && (
                      <button type="button" className="btn-icon" title={lecture.meetLink ? 'Open Link' : 'No Link Configured'} onClick={() => handleJoinOrOpen(lecture)}>
                        <BiLinkExternal />
                      </button>
                    )}
                    <button type="button" className="btn-icon" title="Edit Lecture" onClick={() => handleEdit(lecture)}>
                      <BiEditAlt />
                    </button>
                    <button type="button" className="btn-icon text-danger" title="Delete Lecture" onClick={() => handleDelete(lecture)}>
                      <BiTrash />
                    </button>
                  </div>
                </td>
              </tr>
            )}
          />
        </div>
      </div>

      {/* Schedule / Edit Lecture Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content card max-w-600">
            <div className="flex-between mb-1">
              <h2>{editingLecture ? 'Edit Live Lecture' : 'Schedule New Lecture'}</h2>
              <button type="button" className="btn-icon" onClick={() => setShowModal(false)} style={{ fontSize: '1.5rem' }}>&times;</button>
            </div>
            <form className="grid gap-1 mt-1" onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Lecture Title *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Algebra – Quadratic Equations"
                  value={formData.title}
                  onChange={e => setFormData(p => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-2 gap-1">
                <div className="form-group">
                  <label>Subject *</label>
                  <select
                    className="form-control"
                    value={formData.subject}
                    onChange={e => setFormData(p => ({ ...p, subject: e.target.value }))}
                    required
                  >
                    <option value="">Select Subject</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Computer Science">Computer Science</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Teacher *</label>
                  <select
                    className="form-control"
                    value={formData.teacher}
                    onChange={e => setFormData(p => ({ ...p, teacher: e.target.value }))}
                    required
                  >
                    <option value="">Select Teacher</option>
                    <option value="Arvind Verma">Arvind Verma</option>
                    <option value="Sneha Sharma">Sneha Sharma</option>
                    <option value="Raj Kumar">Raj Kumar</option>
                    <option value="Priya Singh">Priya Singh</option>
                    <option value="Vikram Patel">Vikram Patel</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-3 gap-1">
                <div className="form-group">
                  <label>Class *</label>
                  <select
                    className="form-control"
                    value={formData.class}
                    onChange={e => setFormData(p => ({ ...p, class: e.target.value }))}
                    required
                  >
                    <option value="">Select Class</option>
                    <option value="9-C">9-C</option>
                    <option value="10-A">10-A</option>
                    <option value="10-B">10-B</option>
                    <option value="11-A">11-A</option>
                    <option value="11-B">11-B</option>
                    <option value="12-A">12-A</option>
                    <option value="12-B">12-B</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={formData.date}
                    onChange={e => setFormData(p => ({ ...p, date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Start Time *</label>
                  <input
                    type="time"
                    className="form-control"
                    value={formData.startTime}
                    onChange={e => setFormData(p => ({ ...p, startTime: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-3 gap-1">
                <div className="form-group">
                  <label>Duration</label>
                  <select
                    className="form-control"
                    value={formData.duration}
                    onChange={e => setFormData(p => ({ ...p, duration: e.target.value }))}
                  >
                    <option value="30 min">30 min</option>
                    <option value="40 min">40 min</option>
                    <option value="45 min">45 min</option>
                    <option value="50 min">50 min</option>
                    <option value="60 min">60 min</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select
                    className="form-control"
                    value={formData.status}
                    onChange={e => setFormData(p => ({ ...p, status: e.target.value }))}
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Live">Live</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Meeting Link <span className="text-muted text-xs">(optional)</span></label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://meet.google.com/..."
                    value={formData.meetLink}
                    onChange={e => setFormData(p => ({ ...p, meetLink: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex-end gap-1 mt-1">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <BiCalendar /> {editingLecture ? 'Save Changes' : 'Schedule Lecture'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .live-lecture-page { animation: fadeIn 0.5s ease; }
        .ll-toast {
          position: fixed; top: 20px; right: 20px; z-index: 2000;
          padding: 0.75rem 1.25rem; border-radius: 10px; font-size: 0.9rem; font-weight: 600;
          display: flex; align-items: center; gap: 0.5rem; box-shadow: 0 8px 20px rgba(0,0,0,0.4);
        }
        .ll-toast.success { background: #102a1d; color: #34d399; border: 1px solid #059669; }
        .ll-toast.error { background: #2c1215; color: #f87171; border: 1px solid #dc2626; }

        /* Stats icon box */
        .icon-box { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
        .bg-primary-light { background: rgba(93, 95, 239, 0.1); }
        .bg-success-light { background: rgba(16, 185, 129, 0.1); }

        /* Lecture icon in table */
        .lecture-icon-small { width: 32px; height: 32px; border-radius: 8px; background: linear-gradient(135deg, #5d5fef, #7000ff); color: white; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }

        /* Status pills */
        .status-pill { padding: 0.25rem 0.75rem; border-radius: 2rem; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; display: inline-flex; align-items: center; gap: 0.35rem; letter-spacing: 0.02em; }
        .status-pill.live { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; animation: liveGlow 2s infinite; }
        .status-pill.scheduled { background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; }
        .status-pill.completed { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }

        .live-dot { width: 8px; height: 8px; border-radius: 50%; background: #dc2626; animation: pulse 1.5s infinite; }

        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.3); }
        }

        @keyframes liveGlow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0); }
          50% { box-shadow: 0 0 0 4px rgba(220, 38, 38, 0.1); }
        }

        /* Join button */
        .btn-live { background: #dc2626 !important; color: white !important; font-size: 0.8rem; padding: 0.3rem 0.75rem; border-radius: 6px; font-weight: 600; }
        .btn-live:hover { background: #b91c1c !important; transform: translateY(-1px); }

        /* Table action icons */
        .btn-icon { font-size: 1.2rem; color: #CCCCCC; padding: 0.4rem; border-radius: 8px; transition: 0.2s; cursor: pointer; background: #1E1E1E; border: 1px solid #2A2A2A; display: inline-flex; align-items: center; justify-content: center; }
        .btn-icon:hover { background: #2A2A2A; color: #FFC629; border-color: #FFC629; }
        .text-danger { color: #f87171 !important; }
        .text-danger:hover { color: #ef4444 !important; border-color: #ef4444 !important; }

        /* Badges */
        .badge-light { background: #1E1E1E; color: #E0E0E0; border: 1px solid #2E2E2E; padding: 0.25rem 0.65rem; border-radius: 0.4rem; font-size: 0.8rem; font-weight: 600; }

        /* Modal */
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; animation: fadeIn 0.2s ease; }
        .max-w-600 { width: 100%; max-width: 640px; }
        .modal-content { max-height: 90vh; overflow-y: auto; }

        /* Form overrides */
        .form-group { display: flex; flex-direction: column; gap: 0.35rem; }
        .form-group label { font-weight: 600; font-size: 0.85rem; color: var(--text-main); }
        .form-control { padding: 0.65rem 0.75rem; border-radius: 8px; border: 1.5px solid var(--border-light); font-size: 0.9rem; transition: 0.2s; }
        .form-control:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(93, 95, 239, 0.12); outline: none; }

        /* Grid helpers */
        .grid-2 { grid-template-columns: 1fr 1fr; }
        .grid-3 { grid-template-columns: 1fr 1fr 1fr; }
        .gap-05 { gap: 0.35rem; }
        .gap-1 { gap: 0.75rem; }
        .mt-2 { margin-top: 1.5rem; }
        .mb-2 { margin-bottom: 1.5rem; }
        .mb-1 { margin-bottom: 0.75rem; }
        .mb-0 { margin-bottom: 0; }
        .mt-1 { margin-top: 0.75rem; }
        .padding-1 { padding: 1.25rem; }
        .text-xs { font-size: 0.75rem; }
        .text-sm { font-size: 0.85rem; }
        .text-muted { color: var(--text-muted); }
        .font-bold { font-weight: 600; }
        .flex-end { display: flex; justify-content: flex-end; align-items: center; }
        .btn-sm { font-size: 0.8rem; padding: 0.35rem 0.65rem; }
        .btn-outline { background: transparent; border: 1.5px solid var(--border-light); color: var(--text-main); }
        .btn-outline:hover { border-color: var(--primary); color: var(--primary); }
        .shadow-sm { box-shadow: var(--shadow-sm); }
        .breadcrumb { font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem; }

        @media (max-width: 768px) {
          .grid-2, .grid-3 { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
};

export default LiveLecture;
