import { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext.jsx';
import { getResume, uploadResume } from '../../services/interviewService.js';
import { getHistory } from '../../services/historyService.js';
import { ButtonLoader, ThreeDotLoader } from '../../components/common/Loading';
import { calculateStreak } from '../../utils/streakUtils.js';
import {
  BsPersonFillCheck,
  BsEnvelopeFill,
  BsFileEarmarkPdfFill,
  BsUpload,
  BsStars,
  BsLaptop,
  BsArrowLeftShort,
  BsFire,
  BsPencil,
  BsChevronDown,
  BsCheckCircleFill,
} from 'react-icons/bs';
import { updateProfile } from '../../services/authService.js';
import toast from 'react-hot-toast';
import './index.css';

const SENIORITY_OPTIONS = [
  'Entry Level (0-2 yrs)',
  'Mid-Senior Level (3-5 yrs)',
  'Senior Staff / Lead (5+ yrs)',
  'Principal Architect',
];

function SeniorityDropdown({ value, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    optionRefs.current[SENIORITY_OPTIONS.indexOf(value)]?.focus();
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [open, value]);

  const select = (option) => {
    onChange(option);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onOptionKeyDown = (event, index) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      optionRefs.current[(index + direction + SENIORITY_OPTIONS.length) % SENIORITY_OPTIONS.length]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <div
      className="profile-seniority-dropdown"
      ref={rootRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        ref={triggerRef}
        className={`profile-seniority-trigger ${open ? 'open' : ''}`}
        role="combobox"
        aria-expanded={open}
        aria-controls="profile-seniority-options"
        aria-haspopup="listbox"
        aria-labelledby="profile-seniority-label profile-seniority-value"
        disabled={disabled}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span id="profile-seniority-value">{value}</span>
        <BsChevronDown aria-hidden="true" />
      </button>
      {open && <div id="profile-seniority-options" className="profile-seniority-options" role="listbox" aria-labelledby="profile-seniority-label">
        {SENIORITY_OPTIONS.map((option, index) => (
          <button
            key={option}
            type="button"
            ref={(element) => { optionRefs.current[index] = element; }}
            className={`profile-seniority-option ${option === value ? 'selected' : ''}`}
            role="option"
            aria-selected={option === value}
            onClick={() => select(option)}
            onKeyDown={(event) => onOptionKeyDown(event, index)}
          >
            {option}
            {option === value && <BsCheckCircleFill aria-hidden="true" />}
          </button>
        ))}
      </div>}
    </div>
  );
}

function ProfilePage() {
  const { user, updateUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingResume, setEditingResume] = useState(false);
  const [pendingResumeFile, setPendingResumeFile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // Form State
  const [name, setName] = useState(user?.name || '');
  const [targetRole, setTargetRole] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Mid-Senior Level (3-5 yrs)');

  // Resume State
  const [resumeFileName, setResumeFileName] = useState('');
  const [resumeText, setResumeText] = useState('');

  const [streakDetails, setStreakDetails] = useState({
    currentStreak: 0,
    longestStreak: 0,
    practicedToday: false,
    weeklyActivity: [false, false, false, false, false, false, false],
  });

  useEffect(() => {
    const fetchProfileData = async () => {
      const [resumeResult, historyResult] = await Promise.allSettled([getResume(), getHistory(1, 100)]);
      if (resumeResult.status === 'fulfilled' && resumeResult.value) {
        setResumeFileName(resumeResult.value.fileName || 'Uploaded_Resume.pdf');
        setResumeText(resumeResult.value.text || '');
      }
      if (historyResult.status === 'fulfilled') {
        setStreakDetails(calculateStreak(historyResult.value.entries || []));
      }
      setProfileLoading(false);
    };

    fetchProfileData();
  }, []);

  const handleResumeUpload = async () => {
    const file = pendingResumeFile;
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file.');
      return;
    }

    setUploadingResume(true);
    try {
      const data = await uploadResume(file);
      setResumeFileName(data.fileName || file.name);
      setResumeText(data.text);
      setPendingResumeFile(null);
      setEditingResume(false);
      toast.success('Resume uploaded and parsed successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to upload resume PDF');
    } finally {
      setUploadingResume(false);
    }
  };

  useEffect(() => {
    if (user?.name) setName(user.name);
    if (user?.targetRole) setTargetRole(user.targetRole);
    if (user?.experienceLevel) setExperienceLevel(user.experienceLevel);
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please provide a name');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile({
        name: name.trim(),
        targetRole,
        experienceLevel,
      });
      if (updateUser) {
        updateUser(updated);
      }
      setEditingProfile(false);
      toast.success('Profile preferences updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-container">
        {/* Back Navigation Bar */}
        <div className="profile-top-bar">
          <button className="back-btn" onClick={() => navigate('/')}>
            <BsArrowLeftShort className="back-icon" />
            <span>Back to Dashboard</span>
          </button>
        </div>

        {/* Hero Card */}
        <div className="profile-hero-card glass-card">
          <div className="profile-hero-left">
            <div className="profile-avatar-wrapper">
              <div className="profile-avatar-circle">
                <BsPersonFillCheck className="profile-avatar-icon" />
              </div>

            </div>

            <div className="profile-hero-details">
              <div className="profile-name-row">
                <h1 className="profile-user-name">{user?.name || 'User Candidate'}</h1>
              </div>
              <p className="profile-user-email">
                <BsEnvelopeFill className="email-icon" /> {user?.email || '—'}
              </p>
              <div className="profile-tags-row">
                <span className="profile-role-tag">
                  <BsLaptop className="tag-icon" /> {targetRole}
                </span>
                <span className="profile-level-tag">
                  <BsStars className="tag-icon" /> {experienceLevel}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-streak-card glass-card" aria-label="Practice streak">
          <div className={`streak-symbol ${streakDetails.currentStreak ? 'has-streak' : ''}`} aria-hidden="true">
            {streakDetails.currentStreak ? <BsFire /> : <span />}
          </div>
          <div className="profile-streak-copy">
            <div className="profile-streak-heading">
              <h2>Practice streak</h2>
              {profileLoading ? <ThreeDotLoader label="Loading practice streak" /> : <strong className="streak-count">{streakDetails.currentStreak} {streakDetails.currentStreak === 1 ? 'day' : 'days'}</strong>}
            </div>
            <p>{streakDetails.currentStreak ? (streakDetails.practicedToday ? 'Active today' : 'Complete a session today to continue your streak') : 'Complete an interview to start your streak'}</p>
          </div>
        </div>

        {/* Content Layout: Form & Resume */}
        <div className="profile-content-grid">
          {/* Account Details Form */}
          <div className="profile-section-card glass-card">
            <div className="section-card-header">
              <div className="section-card-heading"><h2 className="section-title">Account & Interview Preferences</h2>
              <p className="section-subtitle">Your interview preferences.</p></div>
              {!editingProfile && <button type="button" className="profile-edit-btn" onClick={() => setEditingProfile(true)}><BsPencil aria-hidden="true" /> Edit</button>}
            </div>

            <form className="profile-form" onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="profile-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  readOnly={!editingProfile}
                  placeholder="Enter full name"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address (Read-only)</label>
                <input
                  type="email"
                  className="profile-input disabled"
                  value={user?.email || ''}
                  disabled
                />
              </div>

              <div className="form-group">
                <label className="form-label">Target Role Specialty</label>
                <input
                  type="text"
                  className="profile-input"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  readOnly={!editingProfile}
                  placeholder="e.g. Full Stack Developer, DevOps, Frontend Engineer"
                />
              </div>

              <div className="form-group">
                <span className="form-label" id="profile-seniority-label">Target Seniority Level</span>
                <SeniorityDropdown value={experienceLevel} onChange={setExperienceLevel} disabled={!editingProfile} />
              </div>

              {editingProfile && <div className="form-submit-row">
                <ButtonLoader
                  type="submit"
                  className="save-profile-btn"
                  loading={saving}
                  loadingText="Saving Changes..."
                >
                  Save changes
                </ButtonLoader>
                <button type="button" className="profile-cancel-btn" onClick={() => {
                  setName(user?.name || '');
                  setTargetRole(user?.targetRole || '');
                  setExperienceLevel(user?.experienceLevel || 'Mid-Senior Level (3-5 yrs)');
                  setEditingProfile(false);
                }}>Cancel</button>
              </div>}
            </form>
          </div>

          {/* Active Resume & Tech Stack Box */}
          <div className="profile-section-card glass-card">
            <div className="section-card-header">
              <div className="section-card-heading"><h2 className="section-title">Resume & Skills Profile</h2>
              <p className="section-subtitle">Used to tailor your interview questions.</p></div>
              {!editingResume && <button type="button" className="profile-edit-btn" onClick={() => setEditingResume(true)}><BsPencil aria-hidden="true" /> {resumeFileName ? 'Replace' : 'Upload'}</button>}
            </div>

            <div className="resume-box">
              <div className="resume-box-header">
                <div className="pdf-icon-circle">
                  <BsFileEarmarkPdfFill className="pdf-icon" />
                </div>
                <div className="resume-file-info">
                  <span className="pdf-filename">{profileLoading ? <ThreeDotLoader label="Loading resume" /> : resumeFileName || 'No PDF Uploaded Yet'}</span>
                  <span className="pdf-file-status">
                    {resumeText ? 'Parsed & Synced with AI' : 'Upload PDF to customize AI sessions'}
                  </span>
                </div>
              </div>

              {editingResume && <div className="resume-upload-action">
                <label className={`upload-resume-btn ${uploadingResume ? 'disabled' : ''}`}>
                  <BsUpload className="upload-icon" />
                  <span>{pendingResumeFile?.name || 'Choose PDF'}</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(event) => setPendingResumeFile(event.target.files?.[0] || null)}
                    disabled={uploadingResume}
                    style={{ display: 'none' }}
                  />
                </label>
                <ButtonLoader type="button" className="save-profile-btn" loading={uploadingResume} disabled={!pendingResumeFile || uploadingResume} onClick={handleResumeUpload}>Save resume</ButtonLoader>
                <button type="button" className="profile-cancel-btn" onClick={() => { setPendingResumeFile(null); setEditingResume(false); }}>Cancel</button>
              </div>}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
