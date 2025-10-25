const motCibleEl = document.getElementById('mot-cible');
const inputJoueurEl = document.getElementById('input-joueur');
const scoreWPMEl = document.getElementById('score-wpm');
const scoreVie = document.getElementById('score-vie')
let vies = 3;
let premierInput = true;
let totalCaracteres = 0;
let tempsDebut = 0;

const mots = ['Bonjour', 'monde', 'ceci', 'est', 'un', 'test', 'Python', 'Flask'];
let indexMotActuel = 0; 
function motSuivant() {
    if (indexMotActuel < mots.length) {
        
        motCibleEl.innerText = mots[indexMotActuel];
        inputJoueurEl.value = "";
        inputJoueurEl.style.backgroundColor = "white";
    } else {
        let tempsFin = new Date();
        totalTemps = (((tempsFin - tempsDebut)/1000)/60);
        WPM = (totalCaracteres / 5) / totalTemps
        console.log(WPM)
        scoreWPMEl.innerText = Math.round(WPM);
        motCibleEl.innerText = "Terminé !";
        inputJoueurEl.value = "";
        inputJoueurEl.disabled = true;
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
    console.log(WPM)
    scoreWPMEl.innerText = Math.round(WPM);
    motCibleEl.innerText = "Game Over !"
    inputJoueurEl.value = "";
    inputJoueurEl.disabled = true;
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

scoreVie.innerText = vies;
motSuivant();