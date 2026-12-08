import { useState, useEffect, useRef } from 'react';
import { BiSpreadsheet, BiX, BiDownload, BiUpload, BiLoader, BiCheckCircle, BiErrorCircle, BiMailSend } from 'react-icons/bi';
import {
  downloadExcelTemplate,
  startAsyncExcelUpload,
  getExcelJobStatus,
  downloadExcelErrorReport,
  getAllStandards,
  getAllDivisionsByStandardId
} from '../../api/api';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../utils/apiError';

const TERMINAL_STATES = new Set(['COMPLETED', 'COMPLETED_WITH_ERRORS', 'FAILED']);

/**
 * Reusable Enterprise Bulk Excel Upload Modal with:
 * - Immediate 202 async job creation
 * - Live chunked progress bar polling
 * - Toggleable background credential emails
 * - Automatic roster refresh & downloadable failed-rows Excel report
 */
const ExcelBulkUploadModal = ({
  isOpen,
  onClose,
  entityType, // 'teacher' | 'student'
  schoolId,
  academicYearId,
  requireClassSection = false,
  onImportComplete,
}) => {
  const { toast } = useToast();
  const [standards, setStandards] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [selectedStandardId, setSelectedStandardId] = useState('');
  const [selectedDivisionId, setSelectedDivisionId] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [sendEmails, setSendEmails] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [jobState, setJobState] = useState(null);
  const [jobError, setJobError] = useState('');
  const fileInputRef = useRef(null);
  const pollTimerRef = useRef(null);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopPolling();
      return;
    }
    setJobState(null);
    setJobError('');
    setUploadFile(null);
    setSelectedStandardId('');
    setSelectedDivisionId('');
    setDivisions([]);

    if (schoolId && academicYearId) {
      getAllStandards(schoolId, academicYearId)
        .then((res) => {
          if (res?.data) setStandards(Array.isArray(res.data) ? res.data : []);
        })
        .catch((err) => console.error('Error loading standards for Excel upload:', err));
    }

    return () => stopPolling();
  }, [isOpen, schoolId, academicYearId]);

  if (!isOpen) return null;

  const isTeacher = entityType === 'teacher';
  const entityLabel = isTeacher ? 'Teacher' : 'Student';
  const pluralLabel = isTeacher ? 'teacher(s)' : 'student(s)';
  const isRunning = submitting || (jobState && !TERMINAL_STATES.has(jobState.status));

  const handleStandardChange = async (e) => {
    const stdId = e.target.value;
    setSelectedStandardId(stdId);
    setSelectedDivisionId('');
    if (!stdId) {
      setDivisions([]);
      return;
    }
    try {
      const res = await getAllDivisionsByStandardId({ schoolId, standardId: Number(stdId), academicYearId });
      setDivisions(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.error('Error loading divisions for Excel upload:', err);
      setDivisions([]);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const res = await downloadExcelTemplate(entityType);
      const blobData = res?.data instanceof Blob ? res.data : res;
      const blob = blobData instanceof Blob ? blobData : new Blob([blobData]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${entityType}_template.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success(`${entityLabel} Excel template downloaded.`);
    } catch (err) {
      console.error('Error downloading template:', err);
      toast.error(getApiErrorMessage(err, `Failed to download ${entityType} Excel template.`));
    }
  };

  const handleDownloadFailedRows = async () => {
    if (!jobState?.jobId) return;
    try {
      const res = await downloadExcelErrorReport(jobState.jobId, schoolId);
      const blobData = res?.data instanceof Blob ? res.data : res;
      const blob = blobData instanceof Blob ? blobData : new Blob([blobData]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${entityType}_failed_rows.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.info('Failed rows error report downloaded.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to download error report.'));
    }
  };

  const handleFinalizeJob = async (finalJob) => {
    stopPolling();
    if (finalJob.status === 'FAILED') {
      const errMsg = finalJob.errorMessage || 'Excel import job failed.';
      setJobError(errMsg);
      toast.error(errMsg);
      return;
    }
    if ((finalJob.successCount || 0) > 0 && onImportComplete) {
      await onImportComplete();
    }
    if ((finalJob.failedCount || 0) > 0 && (finalJob.successCount || 0) === 0) {
      toast.error(`All ${finalJob.totalRows || finalJob.failedCount} row(s) failed validation.`);
    } else if ((finalJob.failedCount || 0) > 0) {
      toast.warning(`Imported ${finalJob.successCount} ${pluralLabel}; ${finalJob.failedCount} row(s) failed.`);
    } else if ((finalJob.successCount || 0) > 0) {
      toast.success(`Successfully imported ${finalJob.successCount} ${pluralLabel}!`);
    }
  };

  const handleStartUpload = async () => {
    if (requireClassSection && (!selectedStandardId || !selectedDivisionId)) {
      toast.warning('Please select both Standard/Class and Division/Section.');
      return;
    }
    if (!uploadFile) {
      toast.warning('Please select an Excel (.xlsx or .xls) file first.');
      return;
    }
    if (!schoolId || !academicYearId) {
      toast.warning('Active School or Academic Year context is missing. Please select an academic year first.');
      return;
    }

    stopPolling();
    setSubmitting(true);
    setJobError('');
    setJobState(null);

    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('schoolId', schoolId);
      fd.append('academicYearId', academicYearId);
      fd.append('sendEmails', String(sendEmails));
      if (selectedStandardId) fd.append('standardId', selectedStandardId);
      if (selectedDivisionId) fd.append('divisionId', selectedDivisionId);

      const res = await startAsyncExcelUpload(entityType, fd);
      if (res?.status === 'FAILED' || (res?.code && res.code >= 400)) {
        const msg = res?.message || 'Failed to start Excel import.';
        setJobError(msg);
        toast.error(msg);
        setSubmitting(false);
        return;
      }

      const initialJob = res?.data || res;
      setJobState(initialJob);
      setSubmitting(false);

      if (TERMINAL_STATES.has(initialJob.status)) {
        await handleFinalizeJob(initialJob);
        return;
      }

      pollTimerRef.current = setInterval(async () => {
        try {
          const pollRes = await getExcelJobStatus(initialJob.jobId, schoolId);
          const nextJob = pollRes?.data || pollRes;
          setJobState(nextJob);
          if (TERMINAL_STATES.has(nextJob.status)) {
            await handleFinalizeJob(nextJob);
          }
        } catch (pollErr) {
          console.error('Error polling import job:', pollErr);
        }
      }, 700);
    } catch (err) {
      console.error('Error uploading Excel file:', err);
      const errMsg = getApiErrorMessage(err, 'Excel upload failed. Please verify the file and try again.');
      setJobError(errMsg);
      toast.error(errMsg);
      setSubmitting(false);
    }
  };

  const progressPercent = jobState?.percent ?? 0;
  const isDone = jobState && TERMINAL_STATES.has(jobState.status);

  return (
    <div className="modal-overlay" style={{ zIndex: 1050 }}>
      <div className="modal-content card" style={{ maxWidth: '540px', width: '100%', padding: '2rem' }}>
        <div className="flex-between border-bottom pb-05" style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BiSpreadsheet style={{ color: '#FFC629' }} />
            Bulk Import {entityLabel} Roster
          </h2>
          <button
            className="btn-icon"
            onClick={() => { stopPolling(); onClose(); }}
            title="Close"
          >
            <BiX style={{ fontSize: '1.2rem' }} />
          </button>
        </div>

        <div style={{ display: 'grid', gap: '1rem' }}>
          <button
            type="button"
            className="btn btn-outline flex-center gap-1 w-100"
            onClick={handleDownloadTemplate}
            disabled={isRunning}
            style={{ justifyContent: 'center' }}
          >
            <BiDownload /> Download Template (.xlsx)
          </button>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ fontWeight: 600, fontSize: '0.85rem' }}>
              Standard / Class Placement {requireClassSection ? '*' : '(Optional)'}
            </label>
            <select
              className="form-control"
              value={selectedStandardId}
              onChange={handleStandardChange}
              disabled={isRunning}
              required={requireClassSection}
            >
              <option value="">Select Standard</option>
              {standards.map((s) => (
                <option key={s.id || s.standardId} value={s.id || s.standardId}>
                  {s.standard || s.standardName || s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ fontWeight: 600, fontSize: '0.85rem' }}>
              Division / Section {requireClassSection ? '*' : '(Optional)'}
            </label>
            <select
              className="form-control"
              value={selectedDivisionId}
              onChange={(e) => setSelectedDivisionId(e.target.value)}
              disabled={isRunning || !selectedStandardId}
              required={requireClassSection}
            >
              <option value="">Select Division</option>
              {divisions.map((d) => (
                <option key={d.id || d.divisionId} value={d.id || d.divisionId}>
                  {d.divisionName || d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ fontWeight: 600, fontSize: '0.85rem' }}>Roster Spreadsheet</label>
            <div
              style={{
                border: '2px dashed #333333',
                borderRadius: '12px',
                padding: '1.35rem',
                textAlign: 'center',
                cursor: isRunning ? 'not-allowed' : 'pointer',
                background: '#101010',
                opacity: isRunning ? 0.65 : 1,
              }}
              onClick={() => { if (!isRunning) fileInputRef.current?.click(); }}
            >
              <input
                type="file"
                ref={fileInputRef}
                accept=".xlsx,.xls"
                style={{ display: 'none' }}
                onChange={(e) => {
                  setUploadFile(e.target.files?.[0] || null);
                  setJobState(null);
                  setJobError('');
                }}
              />
              {uploadFile ? (
                <p style={{ margin: 0, fontWeight: 700, color: '#FFC629' }}>{uploadFile.name}</p>
              ) : (
                <p style={{ margin: 0, color: '#A0A0A0' }}>Click to select .xlsx or .xls spreadsheet</p>
              )}
            </div>
          </div>

          {/* Async Email Option */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.65rem 0.85rem',
              borderRadius: '10px',
              background: '#141414',
              border: '1px solid #262626',
              cursor: isRunning ? 'not-allowed' : 'pointer',
              fontSize: '0.82rem',
              color: '#D4D4D4',
            }}
          >
            <input
              type="checkbox"
              checked={sendEmails}
              disabled={isRunning}
              onChange={(e) => setSendEmails(e.target.checked)}
              style={{ accentColor: '#FFC629', width: '16px', height: '16px' }}
            />
            <BiMailSend style={{ color: '#FFC629', fontSize: '1.05rem', flexShrink: 0 }} />
            <span>Send login credential emails in background after import</span>
          </label>

          {/* Live Chunk Progress Bar */}
          {jobState && jobState.status !== 'FAILED' && (
            <div
              style={{
                background: isDone && jobState.failedCount === 0
                  ? 'rgba(16, 185, 129, 0.12)'
                  : isDone
                    ? 'rgba(245, 158, 11, 0.12)'
                    : 'rgba(255, 198, 41, 0.08)',
                border: isDone && jobState.failedCount === 0
                  ? '1px solid rgba(16, 185, 129, 0.35)'
                  : '1px solid rgba(255, 198, 41, 0.3)',
                borderRadius: '12px',
                padding: '1rem',
                color: '#E5E5E5',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.88rem', color: isDone ? '#34d399' : '#FFC629', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {isDone ? <BiCheckCircle /> : <BiLoader className="excel-spinner" />}
                  {isDone ? 'Upload Session Completed' : `Processing Batch (${jobState.status})...`}
                </span>
                <span style={{ fontWeight: 800, fontSize: '0.85rem', color: '#FFC629' }}>{progressPercent}%</span>
              </div>

              <div style={{ width: '100%', height: '8px', borderRadius: '999px', background: '#1F1F1F', overflow: 'hidden', marginBottom: '0.65rem' }}>
                <div
                  style={{
                    width: `${progressPercent}%`,
                    height: '100%',
                    borderRadius: '999px',
                    background: isDone && jobState.failedCount === 0
                      ? 'linear-gradient(90deg, #10b981, #34d399)'
                      : 'linear-gradient(90deg, #f59e0b, #FFC629)',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>

              <p style={{ margin: 0, fontSize: '0.82rem', color: '#F5F5F5' }}>
                Processed: <strong>{jobState.processedRows || 0}</strong> / <strong>{jobState.totalRows || 0}</strong> | Imported: <strong style={{ color: '#34d399' }}>{jobState.successCount || 0}</strong> | Failed: <strong style={{ color: (jobState.failedCount || 0) > 0 ? '#f87171' : '#A0A0A0' }}>{jobState.failedCount || 0}</strong>
              </p>

              {jobState.failedRows && jobState.failedRows.length > 0 && (
                <>
                  <div style={{ marginTop: '0.6rem', maxHeight: '110px', overflowY: 'auto', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '0.5rem' }}>
                    {jobState.failedRows.slice(0, 20).map((f, i) => (
                      <p key={i} style={{ margin: '0.2rem 0', fontSize: '0.78rem', color: '#fca5a5' }}>
                        Row {f.row}: {f.error}
                      </p>
                    ))}
                    {jobState.failedRows.length > 20 && (
                      <p style={{ margin: '0.3rem 0 0', fontSize: '0.75rem', color: '#A0A0A0' }}>
                        ...and {jobState.failedRows.length - 20} more. Download the error report below for all failed rows.
                      </p>
                    )}
                  </div>
                  {isDone && (
                    <button
                      type="button"
                      className="btn btn-outline flex-center gap-1"
                      onClick={handleDownloadFailedRows}
                      style={{ marginTop: '0.75rem', width: '100%', justifyContent: 'center', fontSize: '0.8rem', padding: '0.5rem' }}
                    >
                      <BiDownload /> Download Failed Rows (.xlsx)
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {jobError && (
            <div style={{ background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(239, 68, 68, 0.35)', borderRadius: '10px', padding: '0.9rem', color: '#fca5a5', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BiErrorCircle style={{ flexShrink: 0, fontSize: '1.1rem' }} />
              <span>{jobError}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => { stopPolling(); onClose(); }}
            >
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary flex-center gap-1"
              onClick={handleStartUpload}
              disabled={isRunning || !uploadFile || (requireClassSection && (!selectedStandardId || !selectedDivisionId))}
            >
              {isRunning ? <><BiLoader className="excel-spinner" /> Importing...</> : <><BiUpload /> Upload Excel</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExcelBulkUploadModal;
