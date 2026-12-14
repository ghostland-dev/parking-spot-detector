import React from 'react';
import '../styles/StatsCard.css';

const StatsCard = ({ results }) => {
  if (!results) return null;

  return (
    <div className="stats-card">
      <div className="stat">
        <div className="stat-value">{results.total_spots}</div>
        <div className="stat-label">Places totales</div>
      </div>
      <div className="stat">
        <div className="stat-value available">{results.available_spots}</div>
        <div className="stat-label">Places libres</div>
      </div>
      <div className="stat">
        <div className="stat-value occupied">{results.occupied_spots}</div>
        <div className="stat-label">Places occupées</div>
      </div>
      <div className="stat">
        <div className="stat-value">{results.availability_rate}%</div>
        <div className="stat-label">Taux de disponibilité</div>
      </div>
    </div>
  );
};

export default StatsCard;

