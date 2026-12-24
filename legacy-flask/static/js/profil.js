// =============================================
// --- SCRIPT DE PROFIL (COMPLET) ---
// =============================================

// --- 1. ATTRAPER TOUS LES ÉLÉMENTS ---
const btnPrecision = document.getElementById('btn-precision');
const btnVitesse = document.getElementById('btn-vitesse');
const btnEndurance = document.getElementById('btn-endurance');
const btnFocus = document.getElementById('btn-focus');
const displayPrecision = document.getElementById('display-precision');
const displayVitesse = document.getElementById('display-vitesse');
const displayEndurance = document.getElementById('display-endurance');
const displayFocus = document.getElementById('display-focus');
const displayPoints = document.getElementById('display-points');
const displayTitre = document.getElementById('display-titre');
const equipButtons = document.querySelectorAll('.equip-btn');
const translationsEl = document.getElementById('translations');

// On récupère les traductions depuis le HTML
const T_EQUIPER = translationsEl.dataset.equiper;
const T_DESEQUIPER = translationsEl.dataset.desequiper;
const T_NO_TITRE = translationsEl.dataset.noTitre;

// =============================================
// --- 2. BRANCHER LES ÉCOUTEURS ---
// =============================================
btnPrecision.addEventListener('click', () => { upgradeSkill('precision'); });
btnVitesse.addEventListener('click', () => { upgradeSkill('vitesse'); });
btnEndurance.addEventListener('click', () => { upgradeSkill('endurance'); });
btnFocus.addEventListener('click', () => { upgradeSkill('focus'); });

equipButtons.forEach(button => {
    button.addEventListener('click', () => {
        const itemId = button.dataset.itemId;
        const itemType = button.dataset.itemType;
        equipItem(itemId, button, itemType); 
    });
});

// =============================================
// --- 3. FONCTIONS ASYNCHRONES ---
// =============================================
async function upgradeSkill(skillName) {
    try {
        const response = await fetch('/api/upgrade-skill', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 'skill': skillName })
        });
        const resultat = await response.json();
        
        if (resultat.status === 'success') {
            displayPoints.innerText = resultat.nouveau_points;
            if(resultat.stat_name === 'precision') { displayPrecision.innerText = resultat.stat_value; }
            else if (resultat.stat_name === 'vitesse') { displayVitesse.innerText = resultat.stat_value; }
            else if (resultat.stat_name === 'endurance') { displayEndurance.innerText = resultat.stat_value; }
            else if (resultat.stat_name === 'focus') { displayFocus.innerText = resultat.stat_value; }
        } else {
            alert(resultat.message);
        }
    } catch (error) { 
        console.error("Erreur lors de l'upgrade de la stat:", error); 
    }
}

async function equipItem(itemId, buttonElement, itemType) {
    try {
        const response = await fetch('/api/equip-item', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 'item_id': itemId })
        });
        
        const resultat = await response.json();
        
        if (resultat.status === 'success') {
            alert(resultat.message);
            
            if (resultat.type_item === 'titre') {
                if (resultat.action === 'equipped') {
                    displayTitre.innerText = `"${resultat.valeur}"`;
                    displayTitre.style.color = '#ffd700';
                } else {
                    displayTitre.innerText = T_NO_TITRE;
                    displayTitre.style.color = '#777';
                }
            }
            
            const allButtonsOfType = document.querySelectorAll(`.equip-btn[data-item-type="${itemType}"]`);
            allButtonsOfType.forEach(btn => {
                if (btn !== buttonElement) {
                    btn.innerText = T_EQUIPER;
                }
            });

            if (resultat.action === 'equipped') {
                buttonElement.innerText = T_DESEQUIPER;
            } else {
                buttonElement.innerText = T_EQUIPER;
            }
            
            // On rafraîchit la page pour voir les changements de thème/skin
            if (resultat.type_item === 'theme_fond' || resultat.type_item === 'skin_clavier') {
                window.location.reload();
            }

        } else {
            alert(resultat.message);
        }
    } catch (error) {
        console.error("Erreur lors de l'équipement:", error);
    }
}