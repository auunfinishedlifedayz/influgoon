/**
 * MediaFlow Gallery - Vanilla JS Implementation
 */

// --- ÉTAT (STATE) ---
const state = {
    files: [],            // Tableau d'objets { id, file, url, type, name }
    currentIndex: null,   // Index du fichier en cours de visionnage
    isSettingsOpen: false,// État du panneau de réglages
    isVideoPlaying: false, // État lecture vidéo
    settings: {
        saturation: 100,
        sharpness: 0
    }
};

// --- SÉLECTION DES ÉLÉMENTS DOM ---
const elements = {
    fileInput: document.getElementById('fileInput'),
    closeFolderBtn: document.getElementById('closeFolderBtn'),
    emptyState: document.getElementById('emptyState'),
    mainImage: document.getElementById('mainImage'),
    mainVideo: document.getElementById('mainVideo'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),
    topControls: document.getElementById('topControls'),
    mediaTitle: document.getElementById('mediaTitle'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    footer: document.getElementById('footer'),
    galleryContainer: document.getElementById('galleryContainer'),
    settingsToggleBtn: document.getElementById('settingsToggleBtn'),
    settingsPanel: document.getElementById('settingsPanel'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    resetSettingsBtn: document.getElementById('resetSettingsBtn'),
    saturationInput: document.getElementById('saturationInput'),
    sharpnessInput: document.getElementById('sharpnessInput'),
    saturationValue: document.getElementById('saturationValue'),
    sharpnessValue: document.getElementById('sharpnessValue'),
    svgMatrix: document.getElementById('sharpness-matrix'),
    stage: document.getElementById('stage'),
    
    // Video Controls
    videoControls: document.getElementById('videoControls'),
    vidPlayBtn: document.getElementById('vidPlayBtn'),
    iconPlay: document.getElementById('iconPlay'),
    iconPause: document.getElementById('iconPause'),
    vidTimeCurrent: document.getElementById('vidTimeCurrent'),
    vidTimeTotal: document.getElementById('vidTimeTotal'),
    vidSeek: document.getElementById('vidSeek'),
    vidProgressFill: document.getElementById('vidProgressFill'),
    vidMuteBtn: document.getElementById('vidMuteBtn'),
    iconVolOn: document.getElementById('iconVolOn'),
    iconVolOff: document.getElementById('iconVolOff'),
    vidVolume: document.getElementById('vidVolume'),
    vidFullscreenBtn: document.getElementById('vidFullscreenBtn')
};

// --- INITIALISATION ---
function init() {
    // Listener Upload
    elements.fileInput.addEventListener('change', handleFolderSelect);

    // Listener Fermeture Dossier
    elements.closeFolderBtn.addEventListener('click', closeFolder);

    // Navigation
    elements.prevBtn.addEventListener('click', (e) => { e.stopPropagation(); prevMedia(); });
    elements.nextBtn.addEventListener('click', (e) => { e.stopPropagation(); nextMedia(); });

    // Fullscreen Global
    elements.fullscreenBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFullscreen(); });
    elements.mainImage.addEventListener('click', toggleFullscreen);
    
    // Video Custom Controls Listeners
    elements.mainVideo.addEventListener('click', toggleVideoPlay);
    elements.mainVideo.addEventListener('timeupdate', updateVideoProgress);
    elements.mainVideo.addEventListener('loadedmetadata', updateVideoDuration);
    elements.mainVideo.addEventListener('ended', () => {
        state.isVideoPlaying = false;
        updatePlayButton();
    });
    
    elements.vidPlayBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleVideoPlay(); });
    elements.vidSeek.addEventListener('input', (e) => {
        e.stopPropagation();
        const seekTime = (elements.mainVideo.duration / 100) * e.target.value;
        elements.mainVideo.currentTime = seekTime;
    });
    elements.vidMuteBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleMute(); });
    elements.vidVolume.addEventListener('input', (e) => { e.stopPropagation(); setVolume(e.target.value); });
    elements.vidFullscreenBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFullscreen(); });

    // Settings Panel Toggle
    elements.settingsToggleBtn.addEventListener('click', toggleSettings);
    elements.closeSettingsBtn.addEventListener('click', closeSettings);

    // Settings Inputs
    elements.saturationInput.addEventListener('input', updateSettings);
    elements.sharpnessInput.addEventListener('input', updateSettings);
    elements.resetSettingsBtn.addEventListener('click', resetSettings);

    // Clavier
    window.addEventListener('keydown', handleKeydown);
}

// --- LOGIQUE MÉTIER ---

function handleFolderSelect(event) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    // Reset State & Nettoyage
    state.files.forEach(f => URL.revokeObjectURL(f.url));
    state.files = [];
    state.currentIndex = null;

    const newFiles = [];
    Array.from(fileList).forEach(file => {
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');

        if (isImage || isVideo) {
            newFiles.push({
                id: `${file.name}-${Date.now()}-${Math.random()}`,
                file: file,
                url: URL.createObjectURL(file),
                type: isImage ? 'image' : 'video',
                name: file.name
            });
        }
    });

    // Tri alphabétique naturel
    newFiles.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

    if (newFiles.length > 0) {
        state.files = newFiles;
        state.currentIndex = 0;
        
        // UI Updates
        elements.emptyState.classList.add('hidden');
        elements.footer.classList.remove('hidden');
        elements.footer.classList.add('flex');
        elements.closeFolderBtn.classList.remove('hidden');
        
        // Assombrir le stage pour la visualisation
        elements.stage.classList.remove('bg-transparent');
        elements.stage.classList.add('bg-black');

        renderGallery();
        renderViewer();
    } else {
        alert("Aucune image ou vidéo trouvée dans ce dossier.");
    }
}

function closeFolder() {
    // Stop video if playing
    elements.mainVideo.pause();
    elements.mainVideo.src = "";
    state.isVideoPlaying = false;

    // Reset State
    state.files.forEach(f => URL.revokeObjectURL(f.url));
    state.files = [];
    state.currentIndex = null;
    state.isSettingsOpen = false;

    // Reset Inputs
    elements.fileInput.value = '';

    // UI Updates
    elements.emptyState.classList.remove('hidden');
    
    // Cacher les éléments de visualisation
    elements.mainImage.classList.add('hidden');
    elements.mainVideo.classList.add('hidden');
    
    elements.topControls.classList.add('hidden');
    elements.videoControls.classList.add('hidden');
    elements.prevBtn.classList.add('hidden');
    elements.nextBtn.classList.add('hidden');
    elements.settingsToggleBtn.classList.add('hidden');
    elements.closeFolderBtn.classList.add('hidden');
    
    // Cacher footer
    elements.footer.classList.add('hidden');
    elements.footer.classList.remove('flex');
    elements.galleryContainer.innerHTML = '';

    // Fermer settings panel
    elements.settingsPanel.classList.add('translate-x-full');
    elements.settingsToggleBtn.classList.remove('bg-neutral-800', 'text-blue-400');

    // Remettre le fond transparent pour voir l'animation
    elements.stage.classList.remove('bg-black');
    elements.stage.classList.add('bg-transparent');
}

function renderViewer() {
    const file = state.files[state.currentIndex];
    if (!file) return;

    // Reset Elements
    elements.mainImage.classList.add('hidden');
    elements.mainVideo.classList.add('hidden');
    elements.topControls.classList.remove('hidden');
    
    // Update Title
    elements.mediaTitle.textContent = file.name;

    // Update Navigation Buttons visibility
    if (state.currentIndex > 0) elements.prevBtn.classList.remove('hidden');
    else elements.prevBtn.classList.add('hidden');

    if (state.currentIndex < state.files.length - 1) elements.nextBtn.classList.remove('hidden');
    else elements.nextBtn.classList.add('hidden');

    // Render based on type
    if (file.type === 'image') {
        // Pause vidéo si elle jouait
        elements.mainVideo.pause();
        elements.videoControls.classList.add('hidden'); // Cacher contrôles vidéo
        // Afficher fullscreen global (haut)
        elements.fullscreenBtn.classList.remove('hidden'); 

        elements.mainImage.src = file.url;
        elements.mainImage.classList.remove('hidden');
        elements.settingsToggleBtn.classList.remove('hidden');
        
        // Appliquer les filtres
        applyImageFilters();
    } else {
        // Mode Vidéo
        elements.mainVideo.src = file.url;
        elements.mainVideo.classList.remove('hidden');
        elements.videoControls.classList.remove('hidden'); // Afficher contrôles vidéo
        // Cacher fullscreen global (haut) car on a celui du bas
        elements.fullscreenBtn.classList.add('hidden');

        elements.settingsToggleBtn.classList.add('hidden');
        
        // Si le panneau settings était ouvert, on le ferme car non dispo pour vidéo
        if (state.isSettingsOpen) closeSettings();

        // Autoplay
        state.isVideoPlaying = true;
        elements.mainVideo.play().then(() => {
            updatePlayButton();
        }).catch(err => {
            console.log("Autoplay empêché par le navigateur, interaction requise", err);
            state.isVideoPlaying = false;
            updatePlayButton();
        });
    }

    // Mise à jour de la galerie (highlight)
    updateGalleryHighlight();
}

function renderGallery() {
    elements.galleryContainer.innerHTML = ''; // Clear

    state.files.forEach((file, index) => {
        const btn = document.createElement('button');
        btn.className = `relative flex-shrink-0 w-20 h-20 rounded-md overflow-hidden border-2 transition-all duration-200 group border-transparent opacity-60 hover:opacity-100 hover:border-neutral-600`;
        btn.dataset.index = index;
        
        // Contenu thumbnail
        if (file.type === 'image') {
            const img = document.createElement('img');
            img.src = file.url;
            img.className = "w-full h-full object-cover";
            img.loading = "lazy";
            btn.appendChild(img);
        } else {
            const wrapper = document.createElement('div');
            wrapper.className = "w-full h-full bg-neutral-800 flex items-center justify-center relative";
            const vid = document.createElement('video');
            vid.src = file.url;
            vid.className = "w-full h-full object-cover opacity-50";
            // Icone Play
            const icon = document.createElement('div');
            icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-white/80"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
            icon.className = "absolute inset-0 flex items-center justify-center";
            
            wrapper.appendChild(vid);
            wrapper.appendChild(icon);
            btn.appendChild(wrapper);
        }

        // Nom du fichier overlay
        const nameOverlay = document.createElement('div');
        nameOverlay.className = "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-1";
        nameOverlay.innerHTML = `<p class="text-[10px] truncate text-white w-full text-center">${file.name}</p>`;
        btn.appendChild(nameOverlay);

        // Click Handler
        btn.addEventListener('click', () => {
            state.currentIndex = index;
            renderViewer();
        });

        elements.galleryContainer.appendChild(btn);
    });
}

function updateGalleryHighlight() {
    const thumbs = elements.galleryContainer.children;
    for (let i = 0; i < thumbs.length; i++) {
        const thumb = thumbs[i];
        if (i === state.currentIndex) {
            thumb.classList.remove('border-transparent', 'opacity-60', 'hover:border-neutral-600');
            thumb.classList.add('border-blue-500', 'scale-105', 'shadow-lg', 'shadow-blue-500/20', 'opacity-100');
            
            // Scroll into view
            thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } else {
            thumb.classList.add('border-transparent', 'opacity-60', 'hover:border-neutral-600');
            thumb.classList.remove('border-blue-500', 'scale-105', 'shadow-lg', 'shadow-blue-500/20', 'opacity-100');
        }
    }
}

// --- VIDEO CONTROLS LOGIC ---

function toggleVideoPlay() {
    if (elements.mainVideo.paused) {
        elements.mainVideo.play();
        state.isVideoPlaying = true;
    } else {
        elements.mainVideo.pause();
        state.isVideoPlaying = false;
    }
    updatePlayButton();
}

function updatePlayButton() {
    if (state.isVideoPlaying) {
        elements.iconPlay.classList.add('hidden');
        elements.iconPause.classList.remove('hidden');
    } else {
        elements.iconPlay.classList.remove('hidden');
        elements.iconPause.classList.add('hidden');
    }
}

function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function updateVideoProgress() {
    const current = elements.mainVideo.currentTime;
    const duration = elements.mainVideo.duration;
    
    if (duration) {
        const percent = (current / duration) * 100;
        elements.vidProgressFill.style.width = `${percent}%`;
        elements.vidSeek.value = percent;
        elements.vidTimeCurrent.textContent = formatTime(current);
    }
}

function updateVideoDuration() {
    elements.vidTimeTotal.textContent = formatTime(elements.mainVideo.duration);
}

function toggleMute() {
    elements.mainVideo.muted = !elements.mainVideo.muted;
    if (elements.mainVideo.muted) {
        elements.iconVolOn.classList.add('hidden');
        elements.iconVolOff.classList.remove('hidden');
        elements.vidVolume.value = 0;
    } else {
        elements.iconVolOn.classList.remove('hidden');
        elements.iconVolOff.classList.add('hidden');
        elements.vidVolume.value = elements.mainVideo.volume;
    }
}

function setVolume(val) {
    elements.mainVideo.volume = val;
    elements.mainVideo.muted = val === "0";
    if (val === "0") {
        elements.iconVolOn.classList.add('hidden');
        elements.iconVolOff.classList.remove('hidden');
    } else {
        elements.iconVolOn.classList.remove('hidden');
        elements.iconVolOff.classList.add('hidden');
    }
}

// --- SETTINGS & FILTERS ---

function toggleSettings() {
    if (state.isSettingsOpen) closeSettings();
    else openSettings();
}

function openSettings() {
    state.isSettingsOpen = true;
    elements.settingsPanel.classList.remove('translate-x-full');
    elements.settingsToggleBtn.classList.add('bg-neutral-800', 'text-blue-400');
}

function closeSettings() {
    state.isSettingsOpen = false;
    elements.settingsPanel.classList.add('translate-x-full');
    elements.settingsToggleBtn.classList.remove('bg-neutral-800', 'text-blue-400');
}

function updateSettings() {
    const sat = parseInt(elements.saturationInput.value);
    const sharp = parseFloat(elements.sharpnessInput.value);

    state.settings.saturation = sat;
    state.settings.sharpness = sharp;

    // Update UI Labels
    elements.saturationValue.textContent = sat + '%';
    elements.sharpnessValue.textContent = sharp;

    applyImageFilters();
}

function resetSettings() {
    elements.saturationInput.value = 100;
    elements.sharpnessInput.value = 0;
    updateSettings();
}

function applyImageFilters() {
    const { saturation, sharpness } = state.settings;

    // SVG Kernel Matrix Calculation for Sharpness
    const s = sharpness;
    const center = 1 + 4 * s;
    const neg = -s;
    const kernelMatrix = `0 ${neg} 0 ${neg} ${center} ${neg} 0 ${neg} 0`;
    
    // Update SVG DOM
    elements.svgMatrix.setAttribute('kernelMatrix', kernelMatrix);

    // Apply CSS Filter
    elements.mainImage.style.filter = `saturate(${saturation}%) url(#sharpness-filter)`;
}

// --- ACTIONS DIVERSES ---

function prevMedia() {
    if (state.currentIndex > 0) {
        state.currentIndex--;
        renderViewer();
    }
}

function nextMedia() {
    if (state.currentIndex < state.files.length - 1) {
        state.currentIndex++;
        renderViewer();
    }
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        elements.stage.requestFullscreen().catch(err => {
            console.error(`Error attempting to enable full-screen mode: ${err.message}`);
        });
    } else {
        document.exitFullscreen();
    }
}

function handleKeydown(e) {
    if (e.key === 'Escape') {
        if (state.isSettingsOpen) {
            closeSettings();
        } 
        return;
    }
    
    if (state.currentIndex === null) return;
    
    if (e.key === 'ArrowRight') nextMedia();
    if (e.key === 'ArrowLeft') prevMedia();
    if (e.key === ' ' && elements.mainVideo.style.display !== 'none') {
        // Spacebar toggles play if video is visible
        e.preventDefault();
        toggleVideoPlay();
    }
}

// Lancement
init();