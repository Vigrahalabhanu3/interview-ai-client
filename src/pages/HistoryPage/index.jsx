import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getHistory,
  deleteHistoryItem,
  clearHistory,
} from '../../services/historyService.js';
import InterviewCard from '../../components/InterviewCard';
import {
  BsClockHistory,
  BsSearch,
  BsTrash3Fill,
  BsCheckCircleFill,
  BsTrophyFill,
  BsChevronLeft,
  BsChevronRight,
  BsPlayCircleFill,
  BsFilterLeft,
} from 'react-icons/bs';
import { CardSkeleton, ErrorState, ButtonLoader, ThreeDotLoader } from '../../components/common/Loading';
import toast from 'react-hot-toast';
import './index.css';

function HistoryPage() {
  const navigate = useNavigate();

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalEntries, setTotalEntries] = useState(0);
  const [summary, setSummary] = useState({ total: 0, completed: 0, averageScore: 0 });

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const ITEMS_PER_PAGE = 8;

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHistory(page, ITEMS_PER_PAGE, searchQuery, activeFilter);
      setInterviews(data.entries || []);
      setTotalPages(data.totalPages || 1);
      setTotalEntries(data.totalEntries || 0);
      setSummary(data.summary || { total: 0, completed: 0, averageScore: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load interview history records.');
      toast.error('Failed to load interview history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [page, searchQuery, activeFilter]);

  const handleDelete = async (id) => {
    try {
      await deleteHistoryItem(id);
      if (interviews.length === 1 && page > 1) setPage(page - 1);
      else loadHistory();
      toast.success('Interview deleted');
    } catch (error) {
      toast.error('Failed to delete interview');
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear all interview history? This cannot be undone.')) {
      return;
    }

    setClearing(true);
    try {
      await clearHistory();
      setInterviews([]);
      setTotalEntries(0);
      setTotalPages(1);
      setSummary({ total: 0, completed: 0, averageScore: 0 });
      toast.success('All history cleared successfully');
    } catch (error) {
      toast.error('Failed to clear history');
    } finally {
      setClearing(false);
    }
  };

  const handleCardClick = (interview) => {
    if (interview.status === 'completed' || interview.status === 'cancelled') {
      navigate(`/feedback/${interview._id}`);
    } else {
      navigate(`/interview/${interview._id}`);
    }
  };

  const filteredInterviews = interviews;
  const completedCount = summary.completed;
  const inProgressCount = summary.total - summary.completed;
  const avgScore = summary.averageScore;
  const achievements = [
    { label: 'First practice session', reached: summary.total >= 1 },
    { label: 'First completed interview', reached: summary.completed >= 1 },
    { label: 'Five completed interviews', reached: summary.completed >= 5 },
  ];

  return (
    <div className="history-page">
      <div className="history-wrapper">
        {/* Header Title & Top Actions */}
        <div className="history-header">
          <div className="title-group">
            <h1 className="history-title">Interview History & Archives</h1>
            <p className="history-subtitle">
              Review detailed score breakdowns, past feedback reports, and resume metrics.
            </p>
          </div>

          {interviews.length > 0 && (
            <ButtonLoader
              className="clear-all-btn"
              loading={clearing}
              loadingText="Clearing..."
              onClick={handleClearAll}
            >
              <BsTrash3Fill className="trash-icon" />
              <span>Clear History</span>
            </ButtonLoader>
          )}
        </div>

        {/* Mini KPI Summary Strip */}
        <h2 className="history-section-title">Practice progress</h2>
        <div className="history-summary-strip glass-card">
          <div className="strip-item">
            <div className="strip-icon-box blue">
              <BsClockHistory />
            </div>
            <div className="strip-info">
              <span className="strip-val">{loading ? <ThreeDotLoader label="Loading sessions" /> : totalEntries}</span>
              <span className="strip-lbl">Total Practice Sessions</span>
            </div>
          </div>

          <div className="strip-divider" />

          <div className="strip-item">
            <div className="strip-icon-box green">
              <BsCheckCircleFill />
            </div>
            <div className="strip-info">
              <span className="strip-val">{loading ? <ThreeDotLoader label="Loading completed interviews" /> : completedCount}</span>
              <span className="strip-lbl">Completed Reports</span>
            </div>
          </div>

          <div className="strip-divider" />

          <div className="strip-item">
            <div className="strip-icon-box purple">
              <BsTrophyFill />
            </div>
            <div className="strip-info">
              <span className="strip-val">{loading ? <ThreeDotLoader label="Loading average score" /> : `${avgScore}/100`}</span>
              <span className="strip-lbl">Average Score</span>
            </div>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="history-toolbar">
          <div className="search-input-wrapper">
            <BsSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search by role..."
              value={searchQuery}
              onChange={(e) => { setPage(1); setSearchQuery(e.target.value); }}
              className="history-search-input"
            />
          </div>

          <div className="history-filter-tabs">
            <button
              className={`history-tab ${activeFilter === 'all' ? 'active' : ''}`}
              aria-pressed={activeFilter === 'all'}
              onClick={() => { setPage(1); setActiveFilter('all'); }}
            >
              All ({summary.total})
            </button>
            <button
              className={`history-tab ${activeFilter === 'completed' ? 'active' : ''}`}
              aria-pressed={activeFilter === 'completed'}
              onClick={() => { setPage(1); setActiveFilter('completed'); }}
            >
              Completed ({completedCount})
            </button>
            <button
              className={`history-tab ${activeFilter === 'in_progress' ? 'active' : ''}`}
              aria-pressed={activeFilter === 'in_progress'}
              onClick={() => { setPage(1); setActiveFilter('in_progress'); }}
            >
              In Progress ({inProgressCount})
            </button>
          </div>
        </div>

        {/* Grid Content */}
        {loading ? (
          <div aria-busy="true">
            <ThreeDotLoader label="Loading interview history" className="history-loading-dots" />
            <div className="history-cards-grid">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <CardSkeleton key={n} />
              ))}
            </div>
          </div>
        ) : error ? (
          <ErrorState
            title="Failed to Load History"
            message={error}
            onRetry={loadHistory}
            retryText="Retry Loading"
          />
        ) : filteredInterviews.length === 0 ? (
          <div className="history-empty-card glass-card">
            <div className="empty-icon-circle">
              <BsFilterLeft />
            </div>
            <h3 className="empty-title">
              {searchQuery || activeFilter !== 'all' ? 'No matching history records' : 'No mock interviews yet'}
            </h3>
            <p className="empty-desc">
              {searchQuery || activeFilter !== 'all'
                ? 'Try broadening your search query or switching filter tabs.'
                : 'Start your first AI mock interview session to build your evaluation records.'}
            </p>
            <button className="empty-start-btn" onClick={() => navigate('/setup')}>
              <BsPlayCircleFill className="btn-icon" />
              <span>Start Mock Interview</span>
            </button>
          </div>
        ) : (
          <>
            <div className="history-cards-grid">
              {filteredInterviews.map((interview) => (
                <InterviewCard
                  key={interview._id}
                  interview={interview}
                  onClick={() => handleCardClick(interview)}
                  onDelete={handleDelete}
                />
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="history-pagination-bar">
                <button
                  className="page-nav-btn"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <BsChevronLeft />
                  <span>Previous</span>
                </button>

                <span className="page-indicator">
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                </span>

                <button
                  className="page-nav-btn"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <span>Next</span>
                  <BsChevronRight />
                </button>
              </div>
            )}
          </>
        )}

        {!loading && !error && <section className="history-achievements" aria-labelledby="history-achievements-title">
          <h2 id="history-achievements-title" className="history-section-title">Achievements</h2>
          <div className="history-achievement-grid">
            {achievements.map(({ label, reached }) => (
              <div key={label} className={`history-achievement ${reached ? 'unlocked' : ''}`}>
                <BsTrophyFill aria-hidden="true" />
                <span>{label}</span>
                <strong>{reached ? 'Unlocked' : 'Not yet'}</strong>
              </div>
            ))}
          </div>
        </section>}
      </div>
    </div>
  );
}

export default HistoryPage;
