const motCibleEl = document.getElementById('mot-cible');
const inputJoueurEl = document.getElementById('input-joueur');
const gameContainer = document.getElementById('game-container');
const scoreWPMEl = document.getElementById('score-wpm');
const gameTitle = document.getElementById('game-title');

let premierInput = true;
let totalCaracteres = 0;
let tempsDebut = 0;
let indexMotActuel = 0;
let mots = [];

async function envoyerQueteTerminee(queteId) {
    console.log("Envoi de la complétion de la quête au serveur...");
    try {
        const response = await fetch('/api/complete-quest', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 'quete_id': queteId })
        });
        
        const resultat = await response.json();
        
        if (resultat.status === 'success') {
            let message = `Vous avez gagné ${resultat.xp_gagne} XP !`;
            if (resultat.level_up) {
                message += `\n🎉 MONTÉE DE NIVEAU ! Vous êtes niveau ${resultat.nouveau_level} ! 🎉`;
            }
            alert(message);
        } else {
            alert(`Erreur : ${resultat.message}`);
        }

    } catch (error) {
        console.error("Erreur lors de la validation de la quête:", error);
    }
}

function demarrerQuete() {
    if (!gameTitle) {
        motCibleEl.innerText = "ERREUR : Titre non trouvé.";
        return;
    }
    
    const queteId = gameTitle.dataset.queteId;
    const motsCles = gameTitle.dataset.motsCles;

    if (!motsCles) {
        motCibleEl.innerText = "ERREUR : Mots non trouvés.";
        return;
    }

    let listeMots = motsCles.split(',');
    
    mots = [...listeMots].sort(() => Math.random() - 0.5);
    indexMotActuel = 0;
    
    inputJoueurEl.focus();
    motSuivant();
}

function motSuivant() {
    if (indexMotActuel >= mots.length) {
        motCibleEl.innerText = "Quête Terminée !";
        inputJoueurEl.disabled = true;
        
        const queteId = gameTitle.dataset.queteId;
        envoyerQueteTerminee(queteId);
        
        const lienRetour = document.createElement('a');
        lienRetour.href = '/quests';
        lienRetour.innerText = 'Retourner au tableau des quêtes';
        gameContainer.appendChild(lienRetour);
        
        return;
    }
    
    motCibleEl.innerText = mots[indexMotActuel];
    inputJoueurEl.value = "";
    inputJoueurEl.classList.remove('error');
}

inputJoueurEl.addEventListener('input', () => {
    if (premierInput === true) {
        premierInput = false;
    }
    
    const cible = mots[indexMotActuel];
    if (!cible) return; 

    const tape = inputJoueurEl.value;
    const tapeSansEspace = tape.trim(); 

    if (cible.startsWith(tapeSansEspace)) {
        inputJoueurEl.classList.remove('error');
    } else {
        inputJoueurEl.classList.add('error');
    }
});

inputJoueurEl.addEventListener('keydown', (event) => {
    if (inputJoueurEl.disabled) return;
    
    if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault(); 
        
        const cible = mots[indexMotActuel];
        const tape = inputJoueurEl.value.trim();

        if (tape === cible) {
            totalCaracteres += tape.length;

            const tempsActuel = new Date();
            const totalTempsMinutes = ((tempsActuel - tempsDebut) / 1000) / 60;
            if (totalTempsMinutes > 0) {
                const WPM = (totalCaracteres / 5) / totalTempsMinutes;
                scoreWPMEl.innerText = Math.round(WPM);
            }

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

demarrerQuete();