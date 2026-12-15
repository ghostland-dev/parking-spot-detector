import React, { useState } from 'react';
import './styles/App.css';
import Header from './components/Header';
import UploadSection from './components/UploadSection';
import ResultsSection from './components/ResultsSection';
import StatsCard from './components/StatsCard';

function App() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [options, setOptions] = useState({
    autoDetect: true,
    showVehicles: false,
    style: 'points'
  });

  const handleDetection = async (formData) => {
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await fetch('/api/detect', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Erreur HTTP ${response.status}`);
      }

      if (data.success) {
        setResults(data);
      } else {
        throw new Error(data.error || 'Une erreur est survenue lors de la détection');
      }
    } catch (err) {
      setError(err.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <Header />
      <main className="main-content">
        <UploadSection
          onDetect={handleDetection}
          loading={loading}
          options={options}
          onOptionsChange={setOptions}
        />
        
        {error && (
          <div className="error-message">
            <strong>Error:</strong> {error}
          </div>
        )}

        {results && (
          <>
            <StatsCard results={results} />
            <ResultsSection results={results} />
          </>
        )}
      </main>
      <footer className="footer">
        <p>Powered by YOLO & OpenCV</p>
      </footer>
    </div>
  );
}

export default App;

