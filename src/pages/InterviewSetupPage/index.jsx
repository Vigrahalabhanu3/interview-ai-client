import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  uploadResume,
  getResume,
  startInterview,
  scheduleInterview,
} from '../../services/interviewService.js';
import { ButtonLoader, ContextualAILoader, ErrorState } from '../../components/common/Loading';
import INTERVIEW_ROLES from '../../constants/roles.js';
import DIFFICULTY_LEVELS from '../../constants/difficulty.js';
import {
  BsDisplay,
  BsServer,
  BsLightningFill,
  BsGraphUp,
  BsCloudFill,
  BsStarFill,
  BsStar,
  BsFileEarmarkArrowUp,
  BsCheckCircleFill,
  BsArrowRightShort,
  BsArrowLeftShort,
  BsStars,
  BsFileCheck,
  BsHourglassSplit,
} from 'react-icons/bs';
import { FaPython, FaReact, FaJava } from 'react-icons/fa';
import toast from 'react-hot-toast';
import './index.css';

const ROLE_ICONS = {
  'frontend-developer': BsDisplay,
  'backend-developer': BsServer,
  'full-stack-developer': BsLightningFill,
  'data-analyst': BsGraphUp,
  'devops-engineer': BsCloudFill,
  'python-developer': FaPython,
  'react-developer': FaReact,
  'java-developer': FaJava,
};

const DIFFICULTY_ICONS = {
  easy: (
    <div className="setup-difficulty-stars">
      <BsStarFill className="star-filled" />
      <BsStar className="star-empty" />
      <BsStar className="star-empty" />
    </div>
  ),
  medium: (
    <div className="setup-difficulty-stars">
      <BsStarFill className="star-filled" />
      <BsStarFill className="star-filled" />
      <BsStar className="star-empty" />
    </div>
  ),
  hard: (
    <div className="setup-difficulty-stars">
      <BsStarFill className="star-filled" />
      <BsStarFill className="star-filled" />
      <BsStarFill className="star-filled" />
    </div>
  ),
};

const DURATION_ESTIMATES = {
  easy: '~10 min warmup',
  medium: '~20 min standard',
  hard: '~35 min deep-dive',
};

function InterviewSetupPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState(1);
  const [maxReachedStep, setMaxReachedStep] = useState(1);
  const stepSectionRef = useRef(null);
  const firstStepRender = useRef(true);
  const [selectedRole, setSelectedRole] = useState(location.state?.presetRole || '');
  const [selectedDifficulty, setSelectedDifficulty] = useState('medium');
  const [voiceGender, setVoiceGender] = useState('female');
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [initError, setInitError] = useState(null);

  // Scheduling state
  const getTomorrowDefaultDateTime = (daysAhead = 1, hour = 10) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, 0, 0, 0);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const [isScheduling, setIsScheduling] = useState(false);
  const [scheduledDateTime, setScheduledDateTime] = useState(() => getTomorrowDefaultDateTime(1, 10));
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata'
  );
  const [duration, setDuration] = useState(30);
  const [schedulingLoading, setSchedulingLoading] = useState(false);

  const handleScheduleInterview = async () => {
    if (!selectedRole) {
      toast.error('Please select an interview role.');
      return;
    }
    if (!resumeText) {
      toast.error('Please upload your resume first.');
      return;
    }
    if (!scheduledDateTime) {
      toast.error('Please select interview date and time.');
      return;
    }

    const targetDate = new Date(scheduledDateTime);
    if (isNaN(targetDate.getTime())) {
      toast.error('Please provide a valid scheduled date and time.');
      return;
    }
    if (targetDate <= new Date()) {
      toast.error('Scheduled date and time must be in the future.');
      return;
    }

    setSchedulingLoading(true);
    try {
      await scheduleInterview({
        role: selectedRole,
        resumeText,
        scheduledAt: targetDate.toISOString(),
        timezone,
        interviewType: `${selectedDifficulty.toUpperCase()} Technical & Behavioral Voice`,
        duration,
      });

      toast.success('Interview successfully scheduled! Confirmation email dispatched.');
      navigate('/history');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule interview.');
    } finally {
      setSchedulingLoading(false);
    }
  };

  useEffect(() => {
    // If presetRole was passed from HomePage, auto-advance step or ensure it's selected
    if (location.state?.presetRole) {
      setSelectedRole(location.state.presetRole);
    }
  }, [location.state]);

  useEffect(() => {
    if (firstStepRender.current) {
      firstStepRender.current = false;
      return undefined;
    }
    const frame = requestAnimationFrame(() => {
      stepSectionRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [step]);

  useEffect(() => {
    const loadResume = async () => {
      try {
        const data = await getResume();
        if (data) {
          setResumeText(data.text);
          setResumeFileName(data.fileName);
        }
      } catch (error) {
        // Resume not found - safe fallback
      }
    };

    loadResume();
  }, []);

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file.');
      return;
    }

    setUploadingResume(true);

    try {
      const data = await uploadResume(file);
      setResumeText(data.text);
      setResumeFileName(data.fileName);
      toast.success('Resume parsed successfully!');
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to upload resume';
      toast.error(message);
    } finally {
      setUploadingResume(false);
    }
  };

  const handleStartInterview = async () => {
    if (!selectedRole) {
      toast.error('Please select a role.');
      return;
    }
    if (!resumeText) {
      toast.error('Please upload or provide your resume.');
      return;
    }

    setLoading(true);
    setInitError(null);

    try {
      const difficultyConfig = DIFFICULTY_LEVELS.find((d) => d.id === selectedDifficulty);
      const totalQuestions = difficultyConfig ? difficultyConfig.questions : 5;
      const data = await startInterview(selectedRole, resumeText, totalQuestions, voiceGender);
      toast.success('Interview session initialized!');
      navigate(`/interview/${data.interviewId}`, {
        state: { audio: data.audio },
      });
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to initialize session. Please check connection and try again.';
      setInitError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (step === 1 && !selectedRole) {
      toast.error('Please select an interview role.');
      return;
    }
    const nextStep = Math.min(step + 1, 4);
    setMaxReachedStep((previous) => Math.max(previous, nextStep));
    setStep(nextStep);
  };

  const handleBack = () => {
    setStep((prev) => Math.max(prev - 1, 1));
  };

  if (loading || initError) {
    return (
      <div className="setup-page">
        <ContextualAILoader
          title="Initializing AI Interview Session"
          subtitle={`Analyzing your profile for the ${selectedRole} position...`}
          activeStep={2}
          steps={['Parsing Resume Data', 'Generating AI Technical Questions', 'Priming Speech Synthesizer']}
          error={initError}
          onRetry={handleStartInterview}
        />
      </div>
    );
  }

  return (
    <div className="setup-page">
      <div className="setup-wrapper">
        {/* Header Title */}
        <div className="setup-header">
          <h1 className="setup-title">Configure Mock Interview</h1>
          <p className="setup-subtitle">
            Customize your role, difficulty level, and resume to generate a personalized AI session.
          </p>
        </div>

        {/* Wizard Step Progress Indicator */}
        <div className="setup-wizard-nav glass-card">
          <button type="button" className={`wizard-step ${step === 1 ? 'active' : ''} ${selectedRole ? 'selected' : ''} ${step > 1 ? 'completed' : ''}`} aria-current={step === 1 ? 'step' : undefined} onClick={() => setStep(1)}>
            <div className="step-number">1</div>
            <div className="step-info">
              <span className="step-label">Target Role</span>
              <span className="step-val">{selectedRole || 'Select Role'}</span>
            </div>
          </button>

          <div className={`wizard-connector ${step > 1 ? 'filled' : ''}`} aria-hidden="true" />

          <button type="button" className={`wizard-step ${step === 2 ? 'active selected' : ''} ${step > 2 ? 'completed selected' : ''}`} aria-current={step === 2 ? 'step' : undefined} disabled={maxReachedStep < 2} onClick={() => setStep(2)}>
            <div className="step-number">2</div>
            <div className="step-info">
              <span className="step-label">Difficulty</span>
              <span className="step-val">{selectedDifficulty.toUpperCase()}</span>
            </div>
          </button>

          <div className={`wizard-connector ${step > 2 ? 'filled' : ''}`} aria-hidden="true" />

          <button type="button" className={`wizard-step ${step === 3 ? 'active selected' : ''} ${step > 3 ? 'completed selected' : ''}`} disabled={maxReachedStep < 3} onClick={() => setStep(3)}>
            <div className="step-number">3</div>
            <div className="step-info"><span className="step-label">Agent Voice</span><span className="step-val">{voiceGender === 'male' ? 'Male' : 'Female'}</span></div>
          </button>

          <div className={`wizard-connector ${step > 3 ? 'filled' : ''}`} aria-hidden="true" />

          <button type="button" className={`wizard-step ${step === 4 ? 'active' : ''} ${step === 4 && resumeText ? 'selected' : ''}`} aria-current={step === 4 ? 'step' : undefined} disabled={maxReachedStep < 4} onClick={() => setStep(4)}>
            <div className="step-number">4</div>
            <div className="step-info">
              <span className="step-label">Resume Data</span>
              <span className="step-val">{resumeFileName ? 'Uploaded' : 'Pending'}</span>
            </div>
          </button>
        </div>

        {/* STEP 1: ROLE SELECTION */}
        {step === 1 && (
          <div ref={stepSectionRef} className="setup-step-section animate-fade-in">
            <div className="section-header-box">
              <h2 className="step-heading">Step 1: Choose Your Interview Role</h2>
              <span className="step-subheading">Select the engineering discipline or specialization for your interview.</span>
            </div>

            <div className="roles-grid">
              {INTERVIEW_ROLES.map((role) => {
                const RoleIcon = ROLE_ICONS[role.id] || BsDisplay;
                const isSelected = selectedRole === role.title;
                return (
                  <button type="button"
                    key={role.id}
                    className={`role-card glass-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedRole(role.title)}
                    aria-pressed={isSelected}
                  >
                    {isSelected && (
                      <div className="selected-badge">
                        <BsCheckCircleFill />
                      </div>
                    )}
                    <div className="role-icon-box">
                      <RoleIcon />
                    </div>
                    <h3 className="role-card-title">{role.title}</h3>
                    <p className="role-card-desc">{role.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: DIFFICULTY SELECTION */}
        {step === 2 && (
          <div ref={stepSectionRef} className="setup-step-section animate-fade-in">
            <div className="section-header-box">
              <h2 className="step-heading">Step 2: Select Difficulty & Question Volume</h2>
              <span className="step-subheading">Adjust session depth based on your preparation goals.</span>
            </div>

            <div className="difficulty-grid">
              {DIFFICULTY_LEVELS.map((level) => {
                const isSelected = selectedDifficulty === level.id;
                return (
                  <button type="button"
                    key={level.id}
                    className={`difficulty-card glass-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedDifficulty(level.id)}
                    aria-pressed={isSelected}
                  >
                    {isSelected && (
                      <div className="selected-badge">
                        <BsCheckCircleFill />
                      </div>
                    )}
                    <span className="difficulty-duration-badge">{level.warmup}</span>
                    {DIFFICULTY_ICONS[level.id]}
                    <h3 className="difficulty-title">{level.label}</h3>
                    <div className="difficulty-pills">
                      <span className="pill questions-pill">{level.questions} Questions</span>
                      <span className="pill time-pill">{DURATION_ESTIMATES[level.id]}</span>
                    </div>
                    <p className="difficulty-desc">{level.description}</p>
                    <div className="question-type-list" aria-label={`${level.questions} question types`}>
                      <span className="question-type-heading">Question mix ({level.questions})</span>
                      {level.questionTypes.map((type, index) => (
                        <span className="question-type-item" key={type}><b>{index + 1}</b>{type}</span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 3: AGENT VOICE */}
        {step === 3 && (
          <div ref={stepSectionRef} className="setup-step-section animate-fade-in">
            <div className="section-header-box"><h2 className="step-heading">Step 3: Choose Your Interview Agent</h2><span className="step-subheading">Select the voice that will ask your interview questions.</span></div>
            <div className="difficulty-grid voice-agent-grid">
              {['female', 'male'].map((gender) => <button type="button" key={gender} className={`difficulty-card glass-card ${voiceGender === gender ? 'selected' : ''}`} onClick={() => setVoiceGender(gender)} aria-pressed={voiceGender === gender}><div className="role-icon-box">{gender === 'female' ? '♀' : '♂'}</div><h3 className="difficulty-title">{gender === 'female' ? 'Female Voice' : 'Male Voice'}</h3><p className="difficulty-desc">{gender === 'female' ? 'Use the configured female ElevenLabs agent.' : 'Use the configured male ElevenLabs agent when available.'}</p>{voiceGender === gender && <div className="selected-badge"><BsCheckCircleFill /></div>}</button>)}
            </div>
          </div>
        )}

        {/* STEP 4: RESUME UPLOAD */}
        {step === 4 && (
          <div ref={stepSectionRef} className="setup-step-section animate-fade-in">
            <div className="section-header-box">
              <h2 className="step-heading">Step 4: Attach Your Resume</h2>
              <span className="step-subheading">Upload your PDF resume so the AI can extract your relevant projects and tech stack.</span>
            </div>

            <div className="resume-upload-wrapper glass-card">
              {resumeText ? (
                <div className="resume-success-box">
                  <div className="resume-icon-badge">
                    <BsFileCheck className="file-check-icon" />
                  </div>
                  <div className="resume-file-details">
                    <h4 className="file-name">{resumeFileName || 'Resume Attached'}</h4>
                    <p className="file-status">PDF parsed & ready for question tailoring</p>
                  </div>

                  <label className="change-file-btn">
                    <span>Replace PDF</span>
                    <input type="file" accept=".pdf" onChange={handleResumeUpload} hidden />
                  </label>
                </div>
              ) : (
                <label className="upload-dropzone">
                  <div className="upload-icon-circle">
                    <BsFileEarmarkArrowUp />
                  </div>
                  <h4 className="upload-title">
                    {uploadingResume ? 'Parsing PDF Resume...' : 'Click or Drag & Drop PDF Resume'}
                  </h4>
                  <p className="upload-subtitle">Maximum file size: 10MB (PDF format only)</p>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleResumeUpload}
                    disabled={uploadingResume}
                    hidden
                  />
                </label>
              )}
            </div>

            {/* Timing Mode: Start Immediately or Schedule for Later */}
            <div className="timing-mode-card glass-card">
              <div className="timing-header">
                <span className="timing-title">Session Timing & Email Notifications</span>
                <span className="timing-sub">Choose when you want to take your interview</span>
              </div>

              <div className="timing-toggle-pills">
                <button
                  type="button"
                  className={`timing-pill ${!isScheduling ? 'active' : ''}`}
                  onClick={() => setIsScheduling(false)}
                >
                  <span>🚀 Start Immediately</span>
                </button>
                <button
                  type="button"
                  className={`timing-pill ${isScheduling ? 'active' : ''}`}
                  onClick={() => setIsScheduling(true)}
                >
                  <span>📅 Schedule for Later (with Reminders)</span>
                </button>
              </div>

              {isScheduling && (
                <div className="schedule-form-grid animate-fade-in">
                  <div className="schedule-field">
                    <label className="schedule-label">Interview Date & Time</label>
                    <input
                      type="datetime-local"
                      value={scheduledDateTime}
                      onChange={(e) => setScheduledDateTime(e.target.value)}
                      className="schedule-input"
                    />
                    <div className="schedule-quick-times">
                      <button
                        type="button"
                        className="schedule-quick-btn"
                        onClick={() => setScheduledDateTime(getTomorrowDefaultDateTime(1, 10))}
                      >
                        Tomorrow 10 AM
                      </button>
                      <button
                        type="button"
                        className="schedule-quick-btn"
                        onClick={() => setScheduledDateTime(getTomorrowDefaultDateTime(1, 14))}
                      >
                        Tomorrow 2 PM
                      </button>
                      <button
                        type="button"
                        className="schedule-quick-btn"
                        onClick={() => setScheduledDateTime(getTomorrowDefaultDateTime(2, 10))}
                      >
                        In 2 Days
                      </button>
                    </div>
                  </div>

                  <div className="schedule-field">
                    <label className="schedule-label">Time Zone</label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="schedule-input"
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="UTC">UTC (Coordinated Universal Time)</option>
                      <option value="America/New_York">America/New_York (EST/EDT)</option>
                      <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
                      <option value="Europe/London">Europe/London (GMT/BST)</option>
                      <option value="Europe/Paris">Europe/Paris (CET/CEST)</option>
                    </select>
                  </div>

                  <div className="schedule-field">
                    <label className="schedule-label">Duration</label>
                    <select
                      value={duration}
                      onChange={(e) => setDuration(parseInt(e.target.value, 10))}
                      className="schedule-input"
                    >
                      <option value={15}>15 minutes (Quick Screen)</option>
                      <option value={30}>30 minutes (Standard Round)</option>
                      <option value={45}>45 minutes (Technical Deep Dive)</option>
                      <option value={60}>60 minutes (Comprehensive Loop)</option>
                    </select>
                  </div>

                  <div className="email-notice-box">
                    <p>
                      ✉️ A confirmation email with your interview link will be sent automatically. Automatic reminders will follow <strong>24 hours</strong> and <strong>1 hour</strong> prior to start time.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* WIZARD NAVIGATION FOOTER BUTTONS */}
        <div className="setup-actions-bar">
          {step > 1 ? (
            <button className="nav-btn back-btn" onClick={handleBack}>
              <BsArrowLeftShort className="btn-arrow" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button className="nav-btn next-btn" onClick={handleNext}>
              <span>Next Step</span>
              <BsArrowRightShort className="btn-arrow" />
            </button>
          ) : isScheduling ? (
            <ButtonLoader
              className="nav-btn start-btn schedule-submit-btn"
              loading={schedulingLoading}
              loadingText="Scheduling & Sending Confirmation..."
              onClick={handleScheduleInterview}
              disabled={schedulingLoading}
            >
              <BsStars className="btn-sparkle" />
              <span>Confirm & Schedule Interview</span>
            </ButtonLoader>
          ) : (
            <ButtonLoader
              className="nav-btn start-btn"
              loading={loading}
              loadingText="Initializing AI Session..."
              onClick={handleStartInterview}
              disabled={!selectedRole || !resumeText}
            >
              <BsStars className="btn-sparkle" />
              <span>Initialize AI Session</span>
            </ButtonLoader>
          )}
        </div>
      </div>
    </div>
  );
}

export default InterviewSetupPage;
