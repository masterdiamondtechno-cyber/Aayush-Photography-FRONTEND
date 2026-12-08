import { useState, useRef } from 'react';
import { BiPlayCircle, BiPlus, BiEditAlt, BiTrash, BiPlay, BiCalendar, BiDownload, BiSearch, BiCheck, BiX } from 'react-icons/bi';
import DataTable from '../../components/common/DataTable';
import { useToast } from '../../context/ToastContext';


/**
 * Mock data for recorded lectures
 */
const INITIAL_RECORDED_LECTURES = [
  { id: 'RL001', title: 'Algebra – Quadratic Equations', subject: 'Mathematics', teacher: 'Arvind Verma', class: '10-A', recordedDate: '2026-03-20', duration: '45 min', fileSize: '120 MB', views: 234, status: 'Published', videoUrl: '' },
  { id: 'RL002', title: 'Chemical Bonding – Ionic & Covalent', subject: 'Chemistry', teacher: 'Sneha Sharma', class: '12-B', recordedDate: '2026-03-18', duration: '50 min', fileSize: '145 MB', views: 189, status: 'Published', videoUrl: '' },
  { id: 'RL003', title: 'Essay Writing – Advanced Techniques', subject: 'English', teacher: 'Raj Kumar', class: '9-C', recordedDate: '2026-03-15', duration: '40 min', fileSize: '98 MB', views: 156, status: 'Published', videoUrl: '' },
  { id: 'RL004', title: 'Hindi Vyakaran – Alankar', subject: 'Hindi', teacher: 'Priya Singh', class: '10-A', recordedDate: '2026-03-22', duration: '35 min', fileSize: '85 MB', views: 45, status: 'Processing', videoUrl: '' },
  { id: 'RL005', title: 'Data Structures – Binary Trees', subject: 'Computer Science', teacher: 'Vikram Patel', class: '11-A', recordedDate: '2026-03-21', duration: '60 min', fileSize: '180 MB', views: 312, status: 'Published', videoUrl: '' },
  { id: 'RL006', title: 'Newton\'s Laws – Applications', subject: 'Physics', teacher: 'Sneha Sharma', class: '11-B', recordedDate: '2026-03-19', duration: '55 min', fileSize: '160 MB', views: 278, status: 'Published', videoUrl: '' },
  { id: 'RL007', title: 'Trigonometry Basics', subject: 'Mathematics', teacher: 'Arvind Verma', class: '9-C', recordedDate: '2026-03-23', duration: '42 min', fileSize: '110 MB', views: 0, status: 'Draft', videoUrl: '' },
];

const EMPTY_FORM = {
  title: '',
  subject: '',
  teacher: '',
  class: '',
  recordedDate: '',
  duration: '45 min',
  status: 'Published',
};

/**
 * Recorded Lecture Management Page (Admin)
 * Upload, manage and organize recorded lectures
 */
const RecordedLecture = () => {
  const { confirm } = useToast();
  const [lectures, setLectures] = useState(INITIAL_RECORDED_LECTURES);
  const [showModal, setShowModal] = useState(false);
  const [editingLecture, setEditingLecture] = useState(null);
  const [playingLecture, setPlayingLecture] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterSubject, setFilterSubject] = useState('All');
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 3000);
  };

  const totalLectures = lectures.length;
  const publishedCount = lectures.filter(l => l.status === 'Published').length;
  const totalViews = lectures.reduce((sum, l) => sum + l.views, 0);

  const filteredLectures = lectures.filter(l => {
    const matchesSearch = l.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.teacher.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.subject.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'All' || l.status === filterStatus;
    const matchesSubject = filterSubject === 'All' || l.subject === filterSubject;
    return matchesSearch && matchesStatus && matchesSubject;
  });

  const subjects = [...new Set(lectures.map(l => l.subject))];

  const handleOpenUpload = () => {
    setEditingLecture(null);
    setFormData(EMPTY_FORM);
    setSelectedFile(null);
    setShowModal(true);
  };

  const handleEdit = (lecture) => {
    setEditingLecture(lecture);
    setFormData({
      title: lecture.title || '',
      subject: lecture.subject || '',
      teacher: lecture.teacher || '',
      class: lecture.class || '',
      recordedDate: lecture.recordedDate || '',
      duration: lecture.duration || '45 min',
      status: lecture.status || 'Published',
    });
    setSelectedFile(null);
    setShowModal(true);
  };

  const handleDelete = async (lecture) => {
    const ok = await confirm({
      title: 'Delete Recorded Lecture',
      message: `Delete recorded lecture "${lecture.title}"?`,
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    setLectures(prev => prev.filter(item => item.id !== lecture.id));
    showToast(`Deleted "${lecture.title}"`);
  };

  const handlePlay = (lecture) => {
    setLectures(prev =>
      prev.map(item => (item.id === lecture.id ? { ...item, views: item.views + 1 } : item))
    );
    setPlayingLecture({ ...lecture, views: lecture.views + 1 });
  };

  const handleDownload = (lecture) => {
    const safeName = lecture.title.replace(/[^a-zA-Z0-9_-]+/g, '_');
    const a = document.createElement('a');
    if (lecture.videoUrl) {
      a.href = lecture.videoUrl;
      a.download = lecture.fileName || `${safeName}.mp4`;
    } else {
      const summary = [
        `Lecture ID: ${lecture.id}`,
        `Title: ${lecture.title}`,
        `Subject: ${lecture.subject}`,
        `Teacher: ${lecture.teacher}`,
        `Class: ${lecture.class}`,
        `Recorded Date: ${lecture.recordedDate}`,
        `Duration: ${lecture.duration}`,
        `File Size: ${lecture.fileSize}`,
        `Status: ${lecture.status}`,
      ].join('\n');
      const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' });
      a.href = URL.createObjectURL(blob);
      a.download = `${lecture.id}_${safeName}.txt`;
    }
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(`Downloading "${lecture.title}"`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.subject || !formData.teacher || !formData.class || !formData.recordedDate) {
      showToast('Please fill in all required lecture details.', 'error');
      return;
    }

    const fileUrl = selectedFile ? URL.createObjectURL(selectedFile) : (editingLecture?.videoUrl || '');
    const fileSize = selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB` : (editingLecture?.fileSize || '110 MB');

    if (editingLecture) {
      setLectures(prev =>
        prev.map(item =>
          item.id === editingLecture.id
            ? {
                ...item,
                ...formData,
                fileSize,
                videoUrl: fileUrl,
                fileName: selectedFile ? selectedFile.name : item.fileName,
              }
            : item
        )
      );
      showToast('Recorded lecture updated successfully!');
    } else {
      const nextNum = lectures.reduce((max, item) => {
        const n = parseInt(String(item.id).replace(/\D/g, ''), 10);
        return Number.isFinite(n) && n > max ? n : max;
      }, 0) + 1;
      const newLecture = {
        id: `RL${String(nextNum).padStart(3, '0')}`,
        ...formData,
        fileSize,
        views: 0,
        videoUrl: fileUrl,
        fileName: selectedFile?.name || '',
      };
      setLectures(prev => [newLecture, ...prev]);
      showToast('Lecture uploaded successfully!');
    }
    setShowModal(false);
    setEditingLecture(null);
    setSelectedFile(null);
    setFormData(EMPTY_FORM);
  };

  return (
    <div className="recorded-lecture-page space-y-8">
      {feedback && (
        <div className={`rl-toast ${feedback.type}`}>
          {feedback.type === 'success' ? <BiCheck /> : <BiX />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-['Lexend'] text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Recorded Lectures</h1>
          <p className="text-sm text-slate-500">Academic &gt; Recorded Lectures</p>
        </div>
        <button
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-violet-700"
          onClick={handleOpenUpload}
        >
          <BiPlus className="text-lg" /> Upload Lecture
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 border-l-4 border-l-indigo-500 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <BiPlayCircle size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Lectures</p>
            <h3 className="mt-1 font-['Lexend'] text-xl font-extrabold text-slate-900">{totalLectures}</h3>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 border-l-4 border-l-emerald-500 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <BiCalendar size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Published</p>
            <h3 className="mt-1 font-['Lexend'] text-xl font-extrabold text-emerald-600">{publishedCount}</h3>
          </div>
        </div>
        <div className="card rl-shadow-sm rl-padding-1 flex-center rl-gap-1" style={{ justifyContent: 'flex-start', borderLeft: '4px solid #f59e0b' }}>
          <div className="rl-icon-box" style={{ background: 'rgba(245, 158, 11, 0.1)' }}>
            <BiPlay size={24} color="#f59e0b" />
          </div>
          <div>
            <p className="rl-text-muted rl-text-xs rl-mb-0">Total Views</p>
            <h3 className="rl-mb-0" style={{ color: '#f59e0b' }}>{totalViews.toLocaleString()}</h3>
          </div>
        </div>
      </div>

      {/* Lectures List Card */}
      <div className="card shadow-sm" style={{ marginTop: '2rem', padding: '0', background: '#141414' }}>
        <div style={{ padding: '1.5rem' }}>
          {/* Filter Bar */}
          <div className="flex-between" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div className="flex-center rl-gap-1" style={{ flexWrap: 'wrap' }}>
              <div className="rl-search-box" style={{ position: 'relative' }}>
                <BiSearch style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none', zIndex: 2 }} />
                <input
                  type="text"
                  className="rl-form-control rl-text-sm"
                  placeholder="Search lectures..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ paddingLeft: '2.75rem', width: '260px' }}
                />
              </div>
              <select
                className="rl-form-control rl-text-sm"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{ width: '150px' }}
              >
                <option value="All">All Status</option>
                <option value="Published">Published</option>
                <option value="Processing">Processing</option>
                <option value="Draft">Draft</option>
              </select>
              <select
                className="rl-form-control rl-text-sm"
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                style={{ width: '170px' }}
              >
                <option value="All">All Subjects</option>
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="rl-text-muted rl-text-sm">
              Showing <strong>{filteredLectures.length}</strong> of {lectures.length} lectures
            </div>
          </div>

          {/* Lectures Table */}
          <DataTable
            headers={[
              <div key="id" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '80px' }}>ID</div>,
              'Lecture Title', 'Subject', 'Teacher',
              <div key="class" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '70px' }}>Class</div>,
              <div key="recordeddate" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '110px' }}>Recorded Date</div>,
              <div key="duration" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '80px' }}>Duration</div>,
              <div key="views" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '70px' }}>Views</div>,
              <div key="status" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '100px' }}>Status</div>,
              <div key="actions" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minWidth: '150px' }}>Actions</div>
            ]}
            data={filteredLectures}
            renderRow={(lecture) => (
              <tr key={lecture.id}>
                <td className="rl-font-bold rl-text-sm" style={{ textAlign: 'center', minWidth: '80px' }}>#{lecture.id}</td>
                <td style={{ textAlign: 'left', minWidth: '220px' }}>
                  <div className="flex-center rl-gap-1" style={{ justifyContent: 'flex-start' }}>
                    <div className="rl-lecture-icon-small">
                      <BiPlayCircle size={16} />
                    </div>
                    <div>
                      <span className="rl-font-bold">{lecture.title}</span>
                      <div className="rl-text-muted rl-text-xs">{lecture.fileSize}</div>
                    </div>
                  </div>
                </td>
                <td style={{ textAlign: 'left', minWidth: '110px' }}><span className="rl-badge-light">{lecture.subject}</span></td>
                <td style={{ textAlign: 'left', minWidth: '140px' }}>
                  <div className="flex-center rl-gap-1" style={{ justifyContent: 'flex-start' }}>
                    <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(lecture.teacher)}&size=28&background=5d5fef&color=fff`} alt="" style={{ borderRadius: '50%', width: '28px', height: '28px' }} />
                    <span className="rl-text-sm">{lecture.teacher}</span>
                  </div>
                </td>
                <td style={{ textAlign: 'center', minWidth: '70px' }}><span className="rl-badge-light">{lecture.class}</span></td>
                <td style={{ textAlign: 'center', minWidth: '110px' }} className="rl-text-sm">
                  {new Date(lecture.recordedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                </td>
                <td style={{ textAlign: 'center', minWidth: '80px' }} className="rl-text-sm">{lecture.duration}</td>
                <td style={{ textAlign: 'center', minWidth: '70px' }} className="rl-text-sm rl-font-bold">{lecture.views}</td>
                <td style={{ textAlign: 'center', minWidth: '100px' }}>
                  <span className={`rl-status-pill rl-status-${lecture.status.toLowerCase()}`}>
                    {lecture.status}
                  </span>
                </td>
                <td style={{ textAlign: 'center', minWidth: '150px' }}>
                  <div className="flex-center rl-gap-1" style={{ justifyContent: 'center' }}>
                    <button type="button" className="rl-btn-icon" title="Play Lecture" onClick={() => handlePlay(lecture)}><BiPlay /></button>
                    <button type="button" className="rl-btn-icon" title="Download Lecture" onClick={() => handleDownload(lecture)}><BiDownload /></button>
                    <button type="button" className="rl-btn-icon" title="Edit Lecture" onClick={() => handleEdit(lecture)}><BiEditAlt /></button>
                    <button type="button" className="rl-btn-icon rl-text-danger" title="Delete Lecture" onClick={() => handleDelete(lecture)}><BiTrash /></button>
                  </div>
                </td>
              </tr>
            )}
          />
        </div>
      </div>

      {/* Play Lecture Preview Modal */}
      {playingLecture && (
        <div className="rl-modal-overlay" onClick={() => setPlayingLecture(null)}>
          <div className="rl-modal-content card rl-max-w-600" onClick={(e) => e.stopPropagation()}>
            <div className="flex-between rl-mb-1">
              <div>
                <h2 style={{ margin: 0 }}>{playingLecture.title}</h2>
                <p className="rl-text-muted rl-text-xs" style={{ marginTop: '0.25rem' }}>
                  {playingLecture.subject} • {playingLecture.teacher} • Class {playingLecture.class} • {playingLecture.duration}
                </p>
              </div>
              <button type="button" className="rl-btn-icon" onClick={() => setPlayingLecture(null)} style={{ fontSize: '1.5rem' }}>&times;</button>
            </div>
            <div style={{ background: '#0A0A0A', borderRadius: '14px', border: '1px solid #2A2A2A', overflow: 'hidden', marginTop: '1rem' }}>
              {playingLecture.videoUrl ? (
                <video src={playingLecture.videoUrl} controls autoPlay style={{ width: '100%', maxHeight: '340px' }} />
              ) : (
                <div style={{ padding: '3.5rem 1.5rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                  <BiPlayCircle size={56} color="#FFC629" />
                  <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{playingLecture.title}</div>
                  <div style={{ fontSize: '0.85rem', color: '#A0A0A0' }}>
                    Recorded on {new Date(playingLecture.recordedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} • {playingLecture.fileSize} • {playingLecture.views} views
                  </div>
                </div>
              )}
            </div>
            <div className="rl-flex-end rl-gap-1 rl-mt-1">
              <button type="button" className="btn rl-btn-outline" onClick={() => handleDownload(playingLecture)}>
                <BiDownload /> Download
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setPlayingLecture(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Upload / Edit Lecture Modal */}
      {showModal && (
        <div className="rl-modal-overlay">
          <div className="rl-modal-content card rl-max-w-600">
            <div className="flex-between rl-mb-1">
              <h2>{editingLecture ? 'Edit Recorded Lecture' : 'Upload Recorded Lecture'}</h2>
              <button type="button" className="rl-btn-icon" onClick={() => setShowModal(false)} style={{ fontSize: '1.5rem' }}>&times;</button>
            </div>
            <form className="grid rl-gap-1 rl-mt-1" onSubmit={handleSubmit}>
              <div className="rl-form-group">
                <label>Lecture Title *</label>
                <input
                  type="text"
                  className="rl-form-control"
                  placeholder="e.g. Algebra – Quadratic Equations"
                  value={formData.title}
                  onChange={e => setFormData(p => ({ ...p, title: e.target.value }))}
                  required
                />
              </div>
              <div className="grid rl-grid-2 rl-gap-1">
                <div className="rl-form-group">
                  <label>Subject *</label>
                  <select
                    className="rl-form-control"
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
                <div className="rl-form-group">
                  <label>Teacher *</label>
                  <select
                    className="rl-form-control"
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
              <div className="grid rl-grid-3 rl-gap-1">
                <div className="rl-form-group">
                  <label>Class *</label>
                  <select
                    className="rl-form-control"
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
                <div className="rl-form-group">
                  <label>Recorded Date *</label>
                  <input
                    type="date"
                    className="rl-form-control"
                    value={formData.recordedDate}
                    onChange={e => setFormData(p => ({ ...p, recordedDate: e.target.value }))}
                    required
                  />
                </div>
                <div className="rl-form-group">
                  <label>Status</label>
                  <select
                    className="rl-form-control"
                    value={formData.status}
                    onChange={e => setFormData(p => ({ ...p, status: e.target.value }))}
                  >
                    <option value="Published">Published</option>
                    <option value="Processing">Processing</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
              </div>
              <div className="rl-form-group">
                <label>Upload Video File {editingLecture ? '(optional)' : ''}</label>
                <div className="rl-upload-zone" onClick={() => fileInputRef.current?.click()}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    style={{ display: 'none' }}
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                  <BiPlayCircle size={36} color="#FFC629" />
                  <p className="rl-text-muted rl-text-sm" style={{ margin: '0.5rem 0 0' }}>
                    {selectedFile ? (
                      <span style={{ color: '#FFC629', fontWeight: 700 }}>{selectedFile.name}</span>
                    ) : (
                      <>Drag &amp; drop video file or <span className="rl-upload-link">Browse</span></>
                    )}
                  </p>
                  <p className="rl-text-muted rl-text-xs">Supports MP4, AVI, MKV (max 500MB)</p>
                </div>
              </div>
              <div className="rl-flex-end rl-gap-1 rl-mt-1">
                <button type="button" className="btn rl-btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <BiPlus /> {editingLecture ? 'Save Changes' : 'Upload Lecture'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .recorded-lecture-page { animation: fadeIn 0.5s ease; }
        .rl-toast {
          position: fixed; top: 20px; right: 20px; z-index: 2000;
          padding: 0.75rem 1.25rem; border-radius: 10px; font-size: 0.9rem; font-weight: 600;
          display: flex; align-items: center; gap: 0.5rem; box-shadow: 0 8px 20px rgba(0,0,0,0.4);
        }
        .rl-toast.success { background: #102a1d; color: #34d399; border: 1px solid #059669; }
        .rl-toast.error { background: #2c1215; color: #f87171; border: 1px solid #dc2626; }

        /* Stats icon box */
        .rl-icon-box { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
        .rl-bg-primary-light { background: rgba(93, 95, 239, 0.1); }

        /* Lecture icon in table */
        .rl-lecture-icon-small { width: 32px; height: 32px; border-radius: 8px; background: linear-gradient(135deg, #5d5fef, #7000ff); color: white; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }

        /* Status pills */
        .rl-status-pill { padding: 0.25rem 0.75rem; border-radius: 2rem; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; display: inline-flex; align-items: center; gap: 0.35rem; letter-spacing: 0.02em; }
        .rl-status-published { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
        .rl-status-processing { background: #fffbeb; color: #d97706; border: 1px solid #fde68a; animation: processingPulse 2s infinite; }
        .rl-status-draft { background: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; }

        @keyframes processingPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(217, 119, 6, 0); }
          50% { box-shadow: 0 0 0 4px rgba(217, 119, 6, 0.1); }
        }

        /* Upload zone */
        .rl-upload-zone { border: 2px dashed #333333; background: #181818; border-radius: 12px; padding: 2rem; text-align: center; cursor: pointer; transition: 0.2s; }
        .rl-upload-zone:hover { border-color: #FFC629; background: rgba(255, 198, 41, 0.06); }
        .rl-upload-link { color: #FFC629; font-weight: 600; cursor: pointer; }

        /* Table action icons */
        .rl-btn-icon { font-size: 1.2rem; color: #CCCCCC; padding: 0.4rem; border-radius: 8px; transition: 0.2s; cursor: pointer; background: #1E1E1E; border: 1px solid #2A2A2A; display: inline-flex; align-items: center; justify-content: center; }
        .rl-btn-icon:hover { background: #2A2A2A; color: #FFC629; border-color: #FFC629; }
        .rl-text-danger { color: #f87171 !important; }
        .rl-text-danger:hover { color: #ef4444 !important; border-color: #ef4444 !important; }

        /* Badges */
        .rl-badge-light { background: #1E1E1E; color: #E0E0E0; border: 1px solid #2E2E2E; padding: 0.25rem 0.65rem; border-radius: 0.4rem; font-size: 0.8rem; font-weight: 600; }

        /* Modal */
        .rl-modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; z-index: 1000; animation: fadeIn 0.2s ease; }
        .rl-max-w-600 { width: 100%; max-width: 640px; }
        .rl-modal-content { max-height: 90vh; overflow-y: auto; }

        /* Form overrides */
        .rl-form-group { display: flex; flex-direction: column; gap: 0.35rem; }
        .rl-form-group label { font-weight: 600; font-size: 0.85rem; color: var(--text-main); }
        .rl-form-control { padding: 0.65rem 0.75rem; border-radius: 8px; border: 1.5px solid var(--border-light); font-size: 0.9rem; transition: 0.2s; }
        .rl-form-control:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(93, 95, 239, 0.12); outline: none; }

        /* Grid helpers */
        .rl-grid-2 { grid-template-columns: 1fr 1fr; }
        .rl-grid-3 { grid-template-columns: 1fr 1fr 1fr; }
        .rl-gap-1 { gap: 0.75rem; }
        .rl-mt-2 { margin-top: 1.5rem; }
        .rl-mb-2 { margin-bottom: 1.5rem; }
        .rl-mb-1 { margin-bottom: 0.75rem; }
        .rl-mb-0 { margin-bottom: 0; }
        .rl-mt-1 { margin-top: 0.75rem; }
        .rl-padding-1 { padding: 1.25rem; }
        .rl-text-xs { font-size: 0.75rem; }
        .rl-text-sm { font-size: 0.85rem; }
        .rl-text-muted { color: var(--text-muted); }
        .rl-font-bold { font-weight: 600; }
        .rl-flex-end { display: flex; justify-content: flex-end; align-items: center; }
        .rl-btn-outline { background: transparent; border: 1.5px solid var(--border-light); color: var(--text-main); }
        .rl-btn-outline:hover { border-color: var(--primary); color: var(--primary); }
        .rl-shadow-sm { box-shadow: var(--shadow-sm); }
        .rl-breadcrumb { font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem; }

        @media (max-width: 768px) {
          .rl-grid-2, .rl-grid-3 { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
};

export default RecordedLecture;
