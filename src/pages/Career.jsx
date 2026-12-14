/*
 * Career Path Predictor page powered by the Groq API.
 * Course concept: useEffect, async/await, loading/error/empty states, third-party API.
 */
import { useState, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { useStudents } from '../context/StudentContext.jsx';
import { predictCareer } from '../services/groq.js';
import Select from '../components/Select.jsx';
import Input from '../components/Input.jsx';
import Button from '../components/Button.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import '../styles/Career.css';

function Career() {
  const { students } = useStudents();
  const [selectedId, setSelectedId] = useState('');
  const [rollQuery, setRollQuery] = useState('');
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const selectedStudent = students.find((s) => String(s.id) === selectedId) || null;

  const loadPrediction = useCallback(async () => {
    if (!selectedStudent) {
      return;
    }
    setIsLoading(true);
    setErrorMessage('');
    try {
      const data = await predictCareer(selectedStudent);
      setResult(data);
    } catch (error) {
      setErrorMessage(error.message || 'Prediction failed');
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  }, [selectedStudent]);

  if (students.length === 0) {
    return (
      <section className="page-section">
        <h1>Career Path Predictor</h1>
        <EmptyState title="No students yet" description="Add a student." />
      </section>
    );
  }

  const options = [
    { value: '', label: 'Select student' },
    ...students.map((s) => ({ value: String(s.id), label: `${s.name} (${s.branch})` })),
  ];
  const roles = result && Array.isArray(result.roles) ? result.roles : [];
  const gaps = result && Array.isArray(result.skillGaps) ? result.skillGaps : [];
  const topSkills = selectedStudent && Array.isArray(selectedStudent.skills)
    ? selectedStudent.skills.slice(0, 4).map((s) => s.name)
    : [];

  const handleRollChange = (e) => {
    const val = e.target.value;
    setRollQuery(val);
    const trimmed = val.trim().toLowerCase();
    if (!trimmed) {
      setSelectedId('');
      setResult(null);
      return;
    }
    const match = students.find((s) => String(s.rollNumber || '').toLowerCase() === trimmed);
    if (match) {
      setSelectedId(String(match.id));
      setResult(null);
    } else {
      setSelectedId('');
      setResult(null);
    }
  };

  const handleSelectChange = (e) => {
    const id = e.target.value;
    setSelectedId(id);
    const match = students.find((s) => String(s.id) === id);
    setRollQuery(match?.rollNumber ? String(match.rollNumber) : '');
    setResult(null);
  };

  return (
    <section className="page-section">
      <header className="page-header">
        <div>
          <h1>Career Path Predictor</h1>
          <p className="career-subtitle">Role recommendations and skill gaps based on student profile</p>
        </div>
        <Button variant="secondary" size="small" onClick={loadPrediction} disabled={!selectedStudent || isLoading}>
          <RefreshCw size={15} />
          <span>{isLoading ? 'Analyzing...' : 'Refresh Analysis'}</span>
        </Button>
      </header>

      <form
        className="card career-controls-card"
        onSubmit={(e) => {
          e.preventDefault();
          loadPrediction();
        }}
      >
        <div className="career-select">
          <Select
            id="career-student"
            label="Pick a student"
            value={selectedId}
            onChange={handleSelectChange}
            options={options}
          />
        </div>
        <div className="career-select">
          <Input
            id="career-roll"
            label="Roll no."
            value={rollQuery}
            onChange={handleRollChange}
            placeholder="Roll no."
          />
        </div>
        <Button type="submit" variant="primary" disabled={!selectedStudent || isLoading}>
          {isLoading ? 'Analyzing...' : 'Analyze'}
        </Button>
        {selectedStudent && (
          <div className="career-student-summary">
            <span className="tabular-nums">
              <strong>{selectedStudent.branch}</strong> · Sem {selectedStudent.semester} · CGPA {selectedStudent.cgpa}
            </span>
            {topSkills.length > 0 && (
              <span className="career-skills-preview">
                Skills: {topSkills.join(', ')}
              </span>
            )}
          </div>
        )}
      </form>

      {!selectedStudent && !isLoading && (
        <EmptyState title="No student selected" description="Pick a student or enter roll no." />
      )}

      {isLoading && <Loader message="Analyzing student profile..." />}
      {errorMessage && <ErrorMessage message={errorMessage} onRetry={loadPrediction} />}

      {!isLoading && !errorMessage && result && (
        <div className="career-results">
          <section className="card">
            <h2 className="career-heading">Suggested Roles</h2>
            <ul className="career-list">
              {roles.map((role, index) => (
                <li key={index} className="career-item">
                  <strong>{role.title}</strong>
                  <p>{role.reason}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <h2 className="career-heading">Skill Gaps to Focus On</h2>
            <ul className="career-list">
              {gaps.map((gap, index) => (
                <li key={index} className="career-item">{gap}</li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </section>
  );
}

export default Career;
