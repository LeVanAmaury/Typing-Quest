// =============================================
// --- MOTEUR TRAINING (Leçon 38) ---
// =============================================
const gameContainer = document.getElementById('game-container');
const gameWorld = document.getElementById('game-world');
const inputJoueurEl = document.getElementById('input-joueur');

// On crée l'affichage WPM ici
const wpmDisplay = document.createElement('h3');
wpmDisplay.className = 'wpm-display';
wpmDisplay.innerHTML = 'WPM: <span id="score-wpm">0</span>';
gameContainer.prepend(wpmDisplay); // On l'ajoute avant le game-world
const scoreWPMEl = document.getElementById('score-wpm');

// --- Variables de jeu ---
let mots = []; // La liste complète
let motsActifs = []; // Les <span> actuellement à l'écran
let indexMotActuel = 0;
let premierInput = true;
let tempsDebut = 0;
let totalCaracteresCorrects = 0;

// Stockage des listes
const listesDeMots = {}; 

// --- Fonctions du Moteur ---

async function demarrerEntrainement() {
    const lang = gameContainer.dataset.lang;
    let listeChargee;

    if (listesDeMots[lang]) {
        listeChargee = listesDeMots[lang];
    } else {
        try {
            const response = await fetch(`/static/js/wordlists/${lang}.json`);
            if (!response.ok) throw new Error('Fichier non trouvé');
            const data = await response.json();
            listesDeMots[lang] = data.mots;
            listeChargee = data.mots;
        } catch (err) {
            gameWorld.innerText = "Erreur de chargement...";
            return;
        }
    }
    
    // On mélange la liste et on commence
    mots = [...listeChargee].sort(() => Math.random() - 0.5);
    gameWorld.innerHTML = ""; // Vide l'arène
    motsActifs = [];
    indexMotActuel = 0;
    totalCaracteresCorrects = 0;
    premierInput = true;
    scoreWPMEl.innerText = "0";
    
    genererLigneDeMots(); // Génère la première ligne
    
    inputJoueurEl.value = "";
    inputJoueurEl.focus();
}

/**
 * Ajoute 20 nouveaux mots à l'arène
 */
function genererLigneDeMots() {
    for (let i = 0; i < 20; i++) {
        const motIndex = (indexMotActuel + motsActifs.length) % mots.length;
        const motSpan = document.createElement('span');
        motSpan.className = 'word';
        motSpan.innerText = mots[motIndex];
        gameWorld.appendChild(motSpan);
        motsActifs.push(motSpan);
    }
    
    // On active le premier mot (s'il n'y en a pas déjà un)
    if (!gameWorld.querySelector('.active')) {
        motsActifs[0].classList.add('active');
    }
}

/**
 * Calcule et met à jour le WPM moyen
 */
function mettreAJourWPM() {
    if (premierInput) return; // Le chrono n'est pas parti
    
    const tempsActuel = new Date();
    const totalTempsMinutes = ((tempsActuel - tempsDebut) / 1000) / 60;
    
    if (totalTempsMinutes > 0) {
        const WPM = (totalCaracteresCorrects / 5) / totalTempsMinutes;
        scoreWPMEl.innerText = Math.round(WPM);
    }
}

// --- ÉCOUTEURS D'ÉVÉNEMENTS ---

/**
 * Gère l'appui sur Espace (ou Entrée)
 */
inputJoueurEl.addEventListener('keydown', (event) => {
    if (event.key !== ' ' && event.key !== 'Enter') {
        return; // On n'agit que sur Espace/Entrée
    }
    
    event.preventDefault();
    
    const motTape = inputJoueurEl.value.trim();
    if (!motTape) return; // Ne rien faire si l'input est vide

    const motActifEl = motsActifs[indexMotActuel];
    const motCible = motActifEl.innerText;

    // On démarre le chrono à la validation du premier mot
    if (premierInput) {
        tempsDebut = new Date();
        premierInput = false;
        // On lance le timer de WPM (mise à jour toutes les secondes)
        setInterval(mettreAJourWPM, 1000); 
    }

    // Vérification
    if (motTape === motCible) {
        motActifEl.classList.add('correct');
        totalCaracteresCorrects += motCible.length + 1; 
        motActifEl.classList.add('incorrect');
    }
    
    motActifEl.classList.remove('active');
    inputJoueurEl.value = "";

    indexMotActuel++;
    
    if (indexMotActuel > motsActifs.length - 10) {
        genererLigneDeMots();
    }
    
    const prochainMotEl = motsActifs[indexMotActuel];
    prochainMotEl.classList.add('active');

    if (prochainMotEl.offsetTop > motActifEl.offsetTop) {
        gameWorld.scrollTop += lineHeight;
    }
});

inputJoueurEl.addEventListener('input', () => {
    if (premierInput) return;
    
    const motActifEl = motsActifs[indexMotActuel];
    if (!motActifEl) return;
    
    const motCible = motActifEl.innerText;
    const motTape = inputJoueurEl.value;
    
    if (motCible.startsWith(motTape)) {
        inputJoueurEl.classList.remove('error');
    } else {
        inputJoueurEl.classList.add('error');
    }
});

demarrerEntrainement();