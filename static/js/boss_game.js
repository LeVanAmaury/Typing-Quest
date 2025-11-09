// =============================================
// --- CONFIGURATION & ÉLÉMENTS ---
// =============================================
const bossHealthBar = document.getElementById('boss-health');
const playerHealthBar = document.getElementById('player-health');
const gameWorld = document.getElementById('boss-game-world');
const inputJoueurEl = document.getElementById('input-joueur');
const gameTitle = document.getElementById('game-title'); // Corrigé
const scoreWPMEl = document.getElementById('score-wpm');
const bossMaxHP = parseInt(gameTitle.dataset.bossHp);
let bossCurrentHP = bossMaxHP;
const bossId = gameTitle.dataset.bossId; 
const playerMaxHP = parseInt(gameTitle.dataset.playerMaxHp);

let playerCurrentHP = playerMaxHP;

const bossWordList = gameTitle.dataset.motsCles.split(',');
let wordsOnScreen = [];
let gameInterval = null;
let totalCaracteres = 0;
let tempsDebut = null;

// =============================================
// --- FONCTIONS ASYNCHRONES ---
// =============================================

async function envoyerVictoireBoss(bossId) {
    console.log("Envoi de la victoire au serveur...");
    try {
        const response = await fetch('/api/complete-boss', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 'boss_id': bossId })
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
        console.error("Erreur lors de la validation du boss:", error);
    }
}

// =============================================
// --- FONCTIONS DU JEU ---
// =============================================

function updateHealthBars() {
    const bossPercent = Math.max(0, (bossCurrentHP / bossMaxHP) * 100);
    const playerPercent = Math.max(0, (playerCurrentHP / playerMaxHP) * 100);
    bossHealthBar.style.width = `${bossPercent}%`;
    playerHealthBar.style.width = `${playerPercent}%`;
}

function bossAttack(wordObj) {
    console.log("Le boss attaque !");
    playerCurrentHP -= 5;
    updateHealthBars();
    
    wordObj.element.remove();
    wordsOnScreen = wordsOnScreen.filter(w => w !== wordObj);
    
    if (playerCurrentHP <= 0) {
        loseGame();
    }
}

function spawnWord() {
    const index = Math.floor(Math.random() * bossWordList.length);
    const mot = bossWordList[index];
    const wordEl = document.createElement('span');
    wordEl.classList.add('boss-word');
    wordEl.innerText = mot;
    wordEl.style.top = `${Math.random() * 80 + 10}%`;
    wordEl.style.left = `${Math.random() * 80 + 10}%`;
    
    let wordObj = { element: wordEl };
    
    wordObj.timerWarning = setTimeout(() => {
        wordEl.classList.add('urgent');
    }, 3000); 

    wordObj.timerAttack = setTimeout(() => {
        bossAttack(wordObj);
    }, 5000); 
    
    gameWorld.appendChild(wordEl);
    wordsOnScreen.push(wordObj);
}

function clearAllTimers() {
    clearInterval(gameInterval);
    for (let wordObj of wordsOnScreen) {
        clearTimeout(wordObj.timerWarning);
        clearTimeout(wordObj.timerAttack); // Corrigé (faute de frappe)
    }
    gameWorld.innerHTML = "";
}

function winGame() {
    console.log("Vous avez gagné !");
    clearAllTimers();
    inputJoueurEl.disabled = true;
    gameWorld.innerHTML = "<h1>BOSS VAINCU !</h1>";
    
    envoyerVictoireBoss(bossId); 

    const lienRetour = document.createElement('a');
    lienRetour.href = '/bosses';
    lienRetour.innerText = 'Retourner à l\'Antre des Boss';
    gameWorld.appendChild(lienRetour);
}

function loseGame() {
    console.log("Vous avez perdu !");
    clearAllTimers();
    inputJoueurEl.disabled = true;
    gameWorld.innerHTML = "<h1>VOUS ÊTES VAINCU...</h1>";
}

inputJoueurEl.addEventListener('keydown', (event) => {
    if (inputJoueurEl.disabled) return; 

    if (event.key === ' ') {
        event.preventDefault(); 
        const typedWord = inputJoueurEl.value.trim();

        if (tempsDebut === null) {
            tempsDebut = new Date();
        }
        
        let foundWordObj = null;
        for (let wordObj of wordsOnScreen) {
            if (wordObj.element.innerText.toLowerCase() === typedWord.toLowerCase()) {
                foundWordObj = wordObj;
                break;
            }
        }
        
        if (foundWordObj) {
            clearTimeout(foundWordObj.timerWarning);
            clearTimeout(foundWordObj.timerAttack);
            
            bossCurrentHP -= 20; 
            updateHealthBars();
            
            totalCaracteres += typedWord.length;
            const tempsActuel = new Date();
            const totalTempsMinutes = ((tempsActuel - tempsDebut) / 1000) / 60;
            if (totalTempsMinutes > 0) {
                const WPM = (totalCaracteres / 5) / totalTempsMinutes;
                scoreWPMEl.innerText = Math.round(WPM);
            }

            foundWordObj.element.remove();
            wordsOnScreen = wordsOnScreen.filter(w => w !== foundWordObj);
            
            if (bossCurrentHP <= 0) {
                winGame();
            }
            
        } else {
            playerCurrentHP -= 1; 
            updateHealthBars();
            
            inputJoueurEl.classList.add('shake');
            setTimeout(() => {
                inputJoueurEl.classList.remove('shake');
            }, 300);
            
            if (playerCurrentHP <= 0) {
                loseGame();
            }
        }
        
        inputJoueurEl.value = "";
    }
});

// =============================================
// --- DÉMARRAGE ---
// =============================================
gameInterval = setInterval(spawnWord, 2000);
updateHealthBars();
inputJoueurEl.focus();