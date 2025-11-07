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


async function demarrerQuete() {
    const body = document.body;
    const queteId = body.dataset.queteId;
    const motsCles = body.dataset.motsCles;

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

        const queteId = document.body.dataset.queteId;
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

demarrerQuete();