import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHistory, deleteHistoryItem } from '../../services/historyService.js';
import InterviewCard from '../../components/InterviewCard';
import { DashboardSkeleton, ErrorState } from '../../components/common/Loading';
import { calculateStreak } from '../../utils/streakUtils.js';
import { BsPlayCircleFill, BsCheckCircleFill, BsClockFill, BsSearch, BsArrowRightShort, BsFire } from 'react-icons/bs';
import toast from 'react-hot-toast';
import './index.css';

function HomePage() {
  const navigate = useNavigate();

  const [allInterviews, setAllInterviews] = useState([]);
  const [summary, setSummary] = useState({ total: 0, completed: 0, averageScore: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const allData = await getHistory(1, 100);
      setAllInterviews(allData.entries || []);
      setSummary(allData.summary || { total: 0, completed: 0, averageScore: 0 });
    } catch (err) {
      console.error('Failed to load history:', err.message);
      setError(err.message || 'Unable to connect to backend server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteHistoryItem(id);
      await loadHistory();
      toast.success('Interview deleted');
    } catch (error) {
      toast.error('Failed to delete interview');
    }
  };

  const handleCardClick = (interview) => {
    if (interview.status === 'completed' || interview.status === 'cancelled') {
      navigate(`/feedback/${interview._id}`);
    } else {
      navigate(`/interview/${interview._id}`);
    }
  };

  const completionRate = summary.total ? Math.round(summary.completed / summary.total * 100) : 0;
  const avgScore = summary.averageScore;
  const streakInfo = calculateStreak(allInterviews);

  // Filtered Interviews
  const filteredInterviews = allInterviews.filter((item) => {
    const matchesSearch =
      item.role?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.resumeText?.toLowerCase().includes(searchQuery.toLowerCase());

    if (activeFilter === 'completed')
      return matchesSearch && item.status === 'completed';
    if (activeFilter === 'in_progress')
      return matchesSearch && item.status !== 'completed';
    return matchesSearch;
  });

  const recentFiltered = filteredInterviews.slice(0, 6);

  if (loading) {
    return (
      <div className="home-dashboard">
        <DashboardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="home-dashboard">
        <ErrorState
          title="Unable to Load Dashboard Data"
          message={error}
          onRetry={loadHistory}
          retryText="Reload Dashboard"
        />
      </div>
    );
  }

  return (
    <div className="home-dashboard">
      <section className="dashboard-intro">
        <div>
          <p className="dashboard-eyebrow">Dashboard</p>
          <h1>Interview practice</h1>
          <p>Start a session, review your progress, and continue where you left off.</p>
        </div>
        <button className="btn-primary dashboard-start" onClick={() => navigate('/setup')}>
          <BsPlayCircleFill aria-hidden="true" /> Start interview
        </button>
      </section>

      <section className="dashboard-overview" aria-label="Practice overview">
        <div className="dashboard-score-card">
          <div className="dashboard-score-copy">
            <span className="dashboard-card-label">Average score</span>
            <strong className="dashboard-score-value">{summary.completed ? `${avgScore}/100` : '—'}</strong>
            <p>{summary.completed ? `Based on ${summary.completed} completed ${summary.completed === 1 ? 'interview' : 'interviews'}` : 'Complete an interview to see your average.'}</p>
          </div>
          <div className="dashboard-score-chart" role="img" aria-label={summary.completed ? `Average score ${avgScore} out of 100` : 'No completed interviews yet'}>
            <div className="dashboard-score-track"><div className="dashboard-score-fill" style={{ width: `${avgScore}%` }} /></div>
            <div className="dashboard-score-scale"><span>0</span><span>100</span></div>
          </div>
        </div>
        <div className="dashboard-metric-card">
          <BsClockFill aria-hidden="true" className="dashboard-metric-icon" />
          <span className="dashboard-card-label">Total sessions</span>
          <strong>{summary.total}</strong>
          <span className="dashboard-metric-detail">Interviews started</span>
        </div>
        <div className="dashboard-metric-card">
          <BsCheckCircleFill aria-hidden="true" className="dashboard-metric-icon" />
          <span className="dashboard-card-label">Completion rate</span>
          <strong>{completionRate}%</strong>
          <span className="dashboard-metric-detail">{summary.completed} completed</span>
        </div>
        <div className="dashboard-metric-card">
          <BsFire aria-hidden="true" className="dashboard-metric-icon" />
          <span className="dashboard-card-label">Practice streak</span>
          <strong>{streakInfo.currentStreak} {streakInfo.currentStreak === 1 ? 'day' : 'days'}</strong>
          <span className="dashboard-metric-detail">{streakInfo.practicedToday ? 'Practiced today' : 'Start a session today'}</span>
        </div>
      </section>

      <section className="dashboard-recent" aria-labelledby="recent-interviews-title">
        <div className="dashboard-section-heading">
          <div>
            <h2 id="recent-interviews-title">Recent interviews</h2>
            <p>Open a session to continue or view its feedback.</p>
          </div>
          <button className="dashboard-history-link" onClick={() => navigate('/history')}>View history <BsArrowRightShort aria-hidden="true" /></button>
        </div>
        <div className="dashboard-recent-toolbar">
          <label className="dashboard-search">
            <BsSearch aria-hidden="true" />
            <span className="sr-only">Search interviews by role</span>
            <input type="search" placeholder="Search by role" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />
          </label>
          <div className="dashboard-filters" role="group" aria-label="Filter interviews">
            {[
              ['all', 'All'], ['completed', 'Completed'], ['in_progress', 'In progress'],
            ].map(([value, label]) => <button key={value} className={activeFilter === value ? 'active' : ''} aria-pressed={activeFilter === value} onClick={() => setActiveFilter(value)}>{label}</button>)}
          </div>
        </div>
        {recentFiltered.length ? (
          <div className="dashboard-session-grid">
            {recentFiltered.map((interview) => <InterviewCard key={interview._id} interview={interview} onClick={() => handleCardClick(interview)} onDelete={() => handleDelete(interview._id)} />)}
          </div>
        ) : (
          <div className="dashboard-empty">
            <h3>{searchQuery || activeFilter !== 'all' ? 'No matching interviews' : 'No interviews yet'}</h3>
            <p>{searchQuery || activeFilter !== 'all' ? 'Try another search or filter.' : 'Your sessions will appear here after you start practicing.'}</p>
            {!searchQuery && activeFilter === 'all' && <button className="btn-primary" onClick={() => navigate('/setup')}>Start interview</button>}
          </div>
        )}
      </section>
    </div>
  );
}

export default HomePage;
