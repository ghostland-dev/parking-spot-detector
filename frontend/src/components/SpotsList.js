import React from 'react';
import '../styles/SpotsList.css';

const SpotsList = ({ spots }) => {
  if (!spots || spots.length === 0) return null;

  return (
    <div className="spots-list">
      <h3>Détails des places</h3>
      <div className="spots-grid">
        {spots.map((spot) => (
          <div
            key={spot.id}
            className={`spot-card ${spot.occupied ? 'occupied' : 'available'}`}
          >
            <h4>Place #{spot.id}</h4>
            <p className="status">
              <strong>Statut:</strong> {spot.occupied ? 'OCCUPÉE' : 'LIBRE'}
            </p>
            {spot.confidence > 0 && (
              <p className="confidence">
                <strong>Confiance:</strong> {(spot.confidence * 100).toFixed(1)}%
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default SpotsList;

