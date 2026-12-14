import React, { useRef, useState } from 'react';
import '../styles/UploadSection.css';

const UploadSection = ({ onDetect, loading, options, onOptionsChange }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);
  const uploadBoxRef = useRef(null);

  const handleFileSelect = (file) => {
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      
      // Crée un aperçu
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    uploadBoxRef.current?.classList.remove('dragover');
    
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    uploadBoxRef.current?.classList.add('dragover');
  };

  const handleDragLeave = () => {
    uploadBoxRef.current?.classList.remove('dragover');
  };

  const handleSubmit = () => {
    if (!selectedFile) {
      return;
    }

    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('auto_detect', options.autoDetect);
    formData.append('show_vehicles', options.showVehicles);
    formData.append('style', options.style);

    onDetect(formData);
  };

  return (
    <div className="upload-section">
      <div
        ref={uploadBoxRef}
        className="upload-box"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleFileSelect(e.target.files[0])}
          style={{ display: 'none' }}
        />
        
        {preview ? (
          <div className="preview-container">
            <img src={preview} alt="Aperçu" className="preview-image" />
            <p className="file-name">{selectedFile?.name}</p>
            <p className="hint">Cliquez pour changer d'image</p>
          </div>
        ) : (
          <div className="upload-content">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
            <p>Cliquez pour sélectionner une image</p>
            <p className="hint">ou glissez-déposez une image ici</p>
          </div>
        )}
      </div>

      <div className="options-panel">
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={options.autoDetect}
            onChange={(e) => onOptionsChange({ ...options, autoDetect: e.target.checked })}
          />
          <span>Détection automatique des places</span>
        </label>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={options.showVehicles}
            onChange={(e) => onOptionsChange({ ...options, showVehicles: e.target.checked })}
          />
          <span>Afficher les véhicules détectés</span>
        </label>

        <div className="select-group">
          <label>Style de visualisation:</label>
          <select
            value={options.style}
            onChange={(e) => onOptionsChange({ ...options, style: e.target.value })}
          >
            <option value="points">Points de couleur (recommandé)</option>
            <option value="rectangles">Rectangles</option>
          </select>
        </div>
      </div>

      <button
        className="btn btn-primary"
        onClick={handleSubmit}
        disabled={!selectedFile || loading}
      >
        {loading ? (
          <>
            <span className="spinner"></span>
            Détection en cours...
          </>
        ) : (
          'Détecter les places de parking'
        )}
      </button>
    </div>
  );
};

export default UploadSection;

