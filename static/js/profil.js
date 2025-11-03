const btnPrecision = document.getElementById('btn-precision');
const btnVitesse = document.getElementById('btn-vitesse');
const btnEndurance = document.getElementById('btn-endurance');
const btnFocus = document.getElementById('btn-focus');
const displayPrecision = document.getElementById('display-precision');
const displayVitesse = document.getElementById('display-vitesse');
const displayEndurance = document.getElementById('display-endurance');
const displayFocus = document.getElementById('display-focus');
const displayPoints = document.getElementById('display-points')

btnPrecision.addEventListener('click', () => {
    upgradeSkill('precision');
});

btnVitesse.addEventListener('click', () => {
    upgradeSkill('vitesse');
});

btnEndurance.addEventListener('click', () => {
    upgradeSkill('endurance');
});

btnFocus.addEventListener('click', () => {
    upgradeSkill('focus');
});

async function upgradeSkill(skillName) {
    try {
        const response = await fetch('/api/upgrade-skill', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                'skill': skillName
            })
        });

        const resultat = await response.json();

        if (resultat.status === 'success') {
            console.log("Compétence augmentée !");
            displayPoints.innerText = resultat.nouveau_points;
            if(resultat.stat_name === 'precision') {
                displayPrecision.innerText = resultat.stat_value;
            }else if (resultat.stat_name === 'vitesse') {
                displayVitesse.innerText = resultat.stat_value;
            } else if (resultat.stat_name === 'endurance') {
                displayEndurance.innerText = resultat.stat_value;
            } else if (resultat.stat_name === 'focus') {
                displayFocus.innerText = resultat.stat_value;
            } else {
                alert(resultat.message);
            }
        }
    }catch (error) {
        console.error("Erreur lors de l'upgrade:", error);
    }
}

// --- AJOUTEZ CE BLOC À LA FIN DE profil.js ---

// 1. On attrape TOUS les boutons qui ont la classe 'equip-btn'
const equipButtons = document.querySelectorAll('.equip-btn');

// 2. On boucle sur chaque bouton trouvé
equipButtons.forEach(button => {
    // 3. On ajoute un écouteur de clic
    button.addEventListener('click', () => {
        // 4. On récupère l'ID stocké dans 'data-item-id'
        const itemId = button.dataset.itemId; 
        equipItem(itemId); // On appelle la fonction pour équiper
    });
});

async function equipItem(itemId) {
    try {
        const response = await fetch('/api/equip-item', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 'item_id': itemId })
        });

        const resultat = await response.json();

        if (resultat.status === 'success') {
            alert('Thème équipé ! (Rafraîchissez la page du jeu pour voir le changement)');
        } else {
            alert(resultat.message);
        }
    } catch (error) {
        console.error("Erreur lors de l'équipement:", error);
    }
}