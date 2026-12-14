// Éléments DOM
const uploadBox = document.getElementById('uploadBox');
const imageInput = document.getElementById('imageInput');
const detectBtn = document.getElementById('detectBtn');
const autoDetectCheckbox = document.getElementById('autoDetect');
const resultsSection = document.getElementById('resultsSection');
const errorMessage = document.getElementById('errorMessage');

// Éléments de résultats
const totalSpots = document.getElementById('totalSpots');
const availableSpots = document.getElementById('availableSpots');
const occupiedSpots = document.getElementById('occupiedSpots');
const availabilityRate = document.getElementById('availabilityRate');
const resultImage = document.getElementById('resultImage');
const spotsList = document.getElementById('spotsList');

let selectedFile = null;

// Gestion du clic sur la zone d'upload
uploadBox.addEventListener('click', () => {
    imageInput.click();
});

// Gestion de la sélection de fichier
imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        handleFileSelect(file);
    }
});

// Gestion du glisser-déposer
uploadBox.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadBox.classList.add('dragover');
});

uploadBox.addEventListener('dragleave', () => {
    uploadBox.classList.remove('dragover');
});

uploadBox.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadBox.classList.remove('dragover');
    
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        handleFileSelect(file);
    } else {
        showError('Please choose a valid image file');
    }
});

// Gestion de la sélection de fichier
function handleFileSelect(file) {
    selectedFile = file;
    detectBtn.disabled = false;
    
    // Affiche un aperçu
    const reader = new FileReader();
    reader.onload = (e) => {
        uploadBox.innerHTML = `
            <div style="text-align: center;">
                <img src="${e.target.result}" style="max-width: 100%; max-height: 200px; border-radius: 10px; margin-bottom: 10px;">
                <p style="color: #667eea; font-weight: bold;">${file.name}</p>
                <p class="hint">Cliquez pour changer d'image</p>
            </div>
        `;
    };
    reader.readAsDataURL(file);
}

// Gestion du bouton de détection
detectBtn.addEventListener('click', async () => {
    if (!selectedFile) {
        showError('Please choose an image');
        return;
    }
    
    // Affiche le loader
    detectBtn.disabled = true;
    detectBtn.querySelector('.btn-text').style.display = 'none';
    detectBtn.querySelector('.btn-loader').style.display = 'inline';
    hideError();
    
    try {
        const formData = new FormData();
        formData.append('image', selectedFile);
        formData.append('auto_detect', autoDetectCheckbox.checked);
        formData.append('show_vehicles', document.getElementById('showVehicles').checked);
        formData.append('style', document.getElementById('visualizationStyle').value);
        
        const response = await fetch('/api/detect', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            showError(data.error || `HTTP error ${response.status}: ${response.statusText}`);
            return;
        }
        
        if (data.success) {
            displayResults(data);
        } else {
            showError(data.error || 'Something went wrong during detection');
        }
    } catch (error) {
        showError('Connection error: ' + error.message);
    } finally {
        detectBtn.disabled = false;
        detectBtn.querySelector('.btn-text').style.display = 'inline';
        detectBtn.querySelector('.btn-loader').style.display = 'none';
    }
});

// Affiche les résultats
function displayResults(data) {
    // Met à jour les statistiques
    totalSpots.textContent = data.total_spots;
    availableSpots.textContent = data.available_spots;
    occupiedSpots.textContent = data.occupied_spots;
    availabilityRate.textContent = data.availability_rate + '%';
    
    // Affiche l'image annotée
    resultImage.src = 'data:image/jpeg;base64,' + data.annotated_image;
    
    // Affiche la liste des places
    spotsList.innerHTML = '';
    data.spots.forEach(spot => {
        const spotCard = document.createElement('div');
        spotCard.className = `spot-card ${spot.occupied ? 'occupied' : 'available'}`;
        spotCard.innerHTML = `
            <h3>Spot #${spot.id}</h3>
            <p><strong>Status:</strong> ${spot.occupied ? 'OCCUPIED' : 'FREE'}</p>
            ${spot.confidence > 0 ? `<p><strong>Confidence:</strong> ${(spot.confidence * 100).toFixed(1)}%</p>` : ''}
        `;
        spotsList.appendChild(spotCard);
    });
    
    // Affiche la section de résultats
    resultsSection.style.display = 'block';
    resultsSection.scrollIntoView({ behavior: 'smooth' });
}

// Affiche un message d'erreur
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
}

// Cache le message d'erreur
function hideError() {
    errorMessage.style.display = 'none';
}

