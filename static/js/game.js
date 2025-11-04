const motCibleEl = document.getElementById('mot-cible');
const inputJoueurEl = document.getElementById('input-joueur');
const scoreWPMEl = document.getElementById('score-wpm');
const scoreVie = document.getElementById('score-vie');
const scoreLevel = document.getElementById('score-level');
const scoreXp = document.getElementById('score-xp');
const btnRejouer = document.getElementById('btn-rejouer');
const gameContainer = document.getElementById('game-container');
const dungeonSelection = document.getElementById('dungeon-selection');
const btnDonjonSimple = document.getElementById('btn-donjon-simple');
const btnDonjonPonctuation = document.getElementById('btn-donjon-ponctuation');
const btnDonjonChiffres = document.getElementById('btn-donjon-chiffres');

let vies = 3;
let viesInitiales = 3;
let statsJoueur = {
    precision: 0,
    vitesse: 0,
    endurance: 0,
    focus: 0,
    classe: ''
};
let premierInput = true;
let totalCaracteres = 0;
let tempsDebut = 0;

const listesDeMots = {
    simple: ['bonjour', 'monde', 'ceci', 'est', 'un', 'test', 'python', 'flask', 'rapide', 'clavier', 'projet', 'terminer'],
    ponctuation: ['bonjour,', 'comment', 'allez-vous', '?', 'c\'est', 'un', 'test', '!', 'Flask:Python', 'super.', 'virgule', ';'],
    chiffres: ['test', '123', 'année', '2025', 'code', '42', 'chiffre', '7', '8', '9', '0123', '987']
};
let mots = [];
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

        
        let messageAlerte = `Réponse du serveur : Vous avez gagné ${resultat.xp_gagne} XP !\nVous êtes maintenant Niveau ${resultat.nouveau_level} (${resultat.nouveau_xp} XP)`;

        if (resultat.item_gagne) {
            messageAlerte += `\n\n🎉 NOUVEAU LOOT : ${resultat.item_gagne} ! 🎉`;
        }
        
        alert(messageAlerte);
    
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
        
        const theme = data.theme_equipe;

        if (theme) {
            document.body.classList.add(data.theme);
        } else {
            document.body.className = "";
        }

        scoreLevel.innerText = data.level;
        scoreXp.innerText = data.xp;
        statsJoueur = data.stats;
        
        viesInitiales = data.vies_initiales;
        vies = viesInitiales;
        scoreVie.innerText = vies;
        statsJoueur.classe = data.classe;
        
        let focusRequisPonctuation = 2;
        let focusRequisChiffres = 5;

        if (statsJoueur.classe == 'Mage') {
            console.log("Passif Mage : Prérequis Focus réduits !");
            focusRequisPonctuation = 1;
            focusRequisChiffres = 3;
        }
        
        btnDonjonPonctuation.innerText = `Grotte de Ponctuation (Niv. ${focusRequisPonctuation} Focus requis)`;
        btnDonjonChiffres.innerText = `Volcan des Chiffres (Niv. ${focusRequisChiffres} Focus requis)`;

        if (statsJoueur.focus >= focusRequisPonctuation) {
            btnDonjonPonctuation.disabled = false;
        }
        if (statsJoueur.focus >= focusRequisChiffres) {
            btnDonjonChiffres.disabled = false;
        }
        
        console.log(`État chargé: Level ${data.level}, Classe: ${statsJoueur.classe}`);

    } catch(error) {
        console.error("Impossible de charger l'état du joueur:", error);
    }
}


function resetJeu(){
    console.log("Retour au sélecteur de donjon...");

    gameContainer.style.display = 'none';
    btnRejouer.style.display = 'none';
    dungeonSelection.style.display = 'block';
    
    vies = viesInitiales;
    premierInput = true;
    totalCaracteres = 0;
    indexMotActuel = 0;
    tempsDebut = 0;
    
    scoreVie.innerText = vies;
    scoreWPMEl.innerText = 0;
}

function startGame(nomListe) {
    console.log("Lancement du donjon:", nomListe);
    mots = [...listesDeMots[nomListe]].sort(() => Math.random() - 0.5);
    
    dungeonSelection.style.display = 'none';
    gameContainer.style.display = 'flex';
    inputJoueurEl.disabled = false;
    inputJoueurEl.focus();
    
    vies = viesInitiales;
    scoreVie.innerText = vies;
    premierInput = true;
    totalCaracteres = 0;
    indexMotActuel = 0;
    
    motSuivant();
}

function motSuivant() {
    if (indexMotActuel < mots.length) {
        motCibleEl.innerText = mots[indexMotActuel];
        inputJoueurEl.value = "";
        inputJoueurEl.style.backgroundColor = "white";
    } else {
        let tempsFin = new Date();
        let totalTemps = (((tempsFin - tempsDebut)/1000)/60);
        let WPM = (totalCaracteres / 5) / totalTemps;
        
        if (!totalTemps) WPM = 0; 
        
        envoyerScoreAuBackend(Math.round(WPM));
        
        scoreWPMEl.innerText = Math.round(WPM);
        motCibleEl.innerText = "Donjon Terminé !";
        inputJoueurEl.value = "";
        inputJoueurEl.disabled = true;
        btnRejouer.style.display = "block";
    }
}

inputJoueurEl.addEventListener('input', () => {
    if (indexMotActuel >= mots.length) return; 
    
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
    let totalTemps = (((tempsFin - tempsDebut)/1000)/60);
    let WPM = (totalCaracteres / 5) / totalTemps;
    
    if (!totalTemps) WPM = 0;

    envoyerScoreAuBackend(Math.round(WPM));
    
    scoreWPMEl.innerText = Math.round(WPM);
    motCibleEl.innerText = "Game Over !";
    inputJoueurEl.value = "";
    inputJoueurEl.disabled = true;
    btnRejouer.style.display = 'block';
    console.log("Vous n'avez plus de vie, game over");
}

inputJoueurEl.addEventListener('keydown', (event) => {
    if (inputJoueurEl.disabled) return; 

    if (event.key === ' ') {
        event.preventDefault(); 
        
        const cible = mots[indexMotActuel];
        const tape = inputJoueurEl.value.trim();

        if (tape === cible) {
            totalCaracteres = totalCaracteres + mots[indexMotActuel].length;
            indexMotActuel++;
            motSuivant();
        } else {
            let penalite = 1.0 - (statsJoueur.precision * 0.1);
            if (penalite < 0.1){
                penalite = 0.1;
            }

            vies -= penalite;
            scoreVie.innerText = Math.ceil(vies);
            
            inputJoueurEl.classList.add('shake');
            setTimeout(() => {
                inputJoueurEl.classList.remove('shake');
            }, 300);
            
            if (vies <= 0) {
                gameOver();
            } else {
                console.log("Mot incorrect, pénalité réduite:", penalite);
            }
        }
    }
});

btnDonjonSimple.addEventListener('click', () => {startGame('simple');});
btnDonjonPonctuation.addEventListener('click', () => {startGame('ponctuation')});
btnDonjonChiffres.addEventListener('click', () => {startGame('chiffres')});
btnRejouer.addEventListener('click', resetJeu);

chargerEtatInitial();