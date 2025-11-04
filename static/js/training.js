// En haut, gardez seulement ça :
const motCibleEl = document.getElementById('mot-cible');
const inputJoueurEl = document.getElementById('input-joueur');
const gameContainer = document.getElementById('game-container');

// Gardez celles-ci :
let premierInput = true;
let totalCaracteres = 0;
let tempsDebut = 0;
let mots = [];
let indexMotActuel = 0;

const listesDeMots = {}; 


async function demarrerEntrainement() {
    try {
        const response = await fetch('/static/js/wordlists/fr.json');
        const data = await response.json();
        
        listesDeMots.fr = data.mots;
        
        mots = [...listesDeMots.fr].sort(() => Math.random() - 0.5);
        indexMotActuel = 0;
        
        gameContainer.style.display = 'flex';
        inputJoueurEl.focus();
        motSuivant();

    } catch(err) {
        console.error("Erreur de chargement de la liste de mots:", err);
        motCibleEl.innerText = "Erreur de chargement...";
    }
}

function motSuivant() {
    if (indexMotActuel >= mots.length) {
        console.log("Fin de la liste, on remélange.");
        mots = [...listesDeMots.fr].sort(() => Math.random() - 0.5);
        indexMotActuel = 0;
    }
    
    motCibleEl.innerText = mots[indexMotActuel];
    inputJoueurEl.value = "";
    inputJoueurEl.style.backgroundColor = "white";
    
}

inputJoueurEl.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
        event.preventDefault(); 
        
        const cible = mots[indexMotActuel];
        const tape = inputJoueurEl.value.trim();

        if (tape === cible) {
            indexMotActuel++;
            motSuivant();
        } else {
            inputJoueurEl.classList.add('shake');
            setTimeout(() => {
                inputJoueurEl.classList.remove('shake');
            }, 300);
        }
    }
});
demarrerEntrainement();