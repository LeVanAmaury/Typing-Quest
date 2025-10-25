const motCibleEl = document.getElementById('mot-cible');
const inputJoueurEl = document.getElementById('input-joueur');
const scoreWPMEl = document.getElementById('score-wpm');
const scoreVie = document.getElementById('score-vie');
const scoreLevel = document.getElementById('score-level');
const scoreXp = document.getElementById('score-xp');
const btnRejouer = document.getElementById('btn-rejouer');
let vies = 3;
let premierInput = true;
let totalCaracteres = 0;
let tempsDebut = 0;

const mots = ['Bonjour', 'monde', 'ceci', 'est', 'un', 'test', 'Python', 'Flask'];
let indexMotActuel = 0; 

async function envoyerScoreAuBackend(scoreFinal) {
    
    console.log("Envoi du score au serveur...", scoreFinal);

    try {
        const response = await fetch('/api/submit-score', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                'wpm': scoreFinal
            }) 
        });
        
        const resultat = await response.json();
        console.log("Réponse du serveur:", resultat);

        alert(`Réponse du serveur : Vous avez gagné ${resultat.xp_gagne} XP !
            Vous êtes maintenant Niveau ${resultat.nouveau_level} (${resultat.nouveau_xp} XP)`);
    
        scoreLevel.innerText = resultat.nouveau_level;
        scoreXp.innerText = resultat.nouveau_xp;
        } catch (error) {
        console.error("Erreur lors de l'envoi du score:", error);
    }
}

async function chargerEtatInitial() {
    console.log("Chargement de l'état du joueur...");
    try {
        const response = await fetch('/api/get-etat-joueur');
        const data = await response.json();
        scoreLevel.innerText = data.level;
        scoreXp.innerText = data.xp;

        console.log(`État chargé: Level ${data.level}, XP ${data.xp}`);

    } catch(error) {
        console.error("Impossible de charger l'état du joueur:", error);
    }
}


function resetJeu(){
    console.log("Réinitialisation du jeu...");

    vies = 3;
    premierInput = true;
    totalCaracteres = 0;
    indexMotActuel = 0;
    tempsDebut = 0;

    scoreVie.innerText = vies;
    scoreWPMEl.innerText = 0;

    inputJoueurEl.disabled = false;
    btnRejouer.style.display = 'none';

    inputJoueurEl.focus();
    motSuivant();
}


function motSuivant() {
    if (indexMotActuel < mots.length) {
        
        motCibleEl.innerText = mots[indexMotActuel];
        inputJoueurEl.value = "";
        inputJoueurEl.style.backgroundColor = "white";
    } else {
        let tempsFin = new Date();
        totalTemps = (((tempsFin - tempsDebut)/1000)/60);
        WPM = (totalCaracteres / 5) / totalTemps
        envoyerScoreAuBackend(Math.round(WPM))
        console.log(WPM)
        scoreWPMEl.innerText = Math.round(WPM);
        motCibleEl.innerText = "Terminé !";
        inputJoueurEl.value = "";
        inputJoueurEl.disabled = true;
        btnRejouer.style.display = "block";
    }
}

inputJoueurEl.addEventListener('input', () => {
    const cible = mots[indexMotActuel];
    const tape = inputJoueurEl.value;
    if (premierInput === true) {
        tempsDebut = new Date();
        premierInput = false;
    }

    const tapeSansEspace = tape.trim(); 

    if (cible.startsWith(tapeSansEspace)) {
        inputJoueurEl.style.backgroundColor = "white";
    } else {
        inputJoueurEl.style.backgroundColor = "red";
    }
});

function gameOver() {
    let tempsFin = new Date();
    totalTemps = (((tempsFin - tempsDebut)/1000)/60);
    WPM = (totalCaracteres / 5) / totalTemps
    envoyerScoreAuBackend(Math.round(WPM))
    console.log(WPM)
    scoreWPMEl.innerText = Math.round(WPM);
    motCibleEl.innerText = "Game Over !"
    inputJoueurEl.value = "";
    inputJoueurEl.disabled = true;
    btnRejouer.style.display = 'block';
    console.log("Vous n'avez plus de vie, game over");

}

inputJoueurEl.addEventListener('keydown', (event) => {
    
    if (event.key === ' ') {

        event.preventDefault(); 
        
        const cible = mots[indexMotActuel];
        const tape = inputJoueurEl.value.trim();

        if (tape === cible) {
            totalCaracteres = totalCaracteres + mots[indexMotActuel].length;
            indexMotActuel++;
            motSuivant();
        } else {
            vies--;
            scoreVie.innerText = vies;
            inputJoueurEl.classList.add('shake');
            setTimeout(() => {
                inputJoueurEl.classList.remove('shake');
            }, 300);
            if (vies === 0) {
                gameOver();
            } else {
                console.log("Mot incorrect, validation refusée.");
            }
        }
    }
});

btnRejouer.addEventListener('click', resetJeu);
scoreVie.innerText = vies;
chargerEtatInitial();
motSuivant();