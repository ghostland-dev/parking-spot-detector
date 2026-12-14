import React from 'react';
import '../styles/ResultsSection.css';
import SpotsList from './SpotsList';

const ResultsSection = ({ results }) => {
  if (!results) return null;

  return (
    <div className="results-section">
      <div className="image-container">
        <img
          src={`data:image/jpeg;base64,${results.annotated_image}`}
          alt="Résultat de la détection"
          className="result-image"
        />
      </div>
      
      <SpotsList spots={results.spots} />
    </div>
  );
};

export default ResultsSection;

