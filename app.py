from flask import Flask, render_template, request, jsonify, redirect, url_for, flash, session
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, current_user, login_required
from flask_wtf import FlaskForm
from wtforms import StringField, PasswordField, SubmitField, SelectField
from wtforms.validators import DataRequired, Email, EqualTo, Length, ValidationError
from flask_bcrypt import Bcrypt
import email_validator
import random

# --- DICTIONNAIRE DE TRADUCTION ---
TRANSLATIONS = {
    'fr': {
        'hub_titre': 'Typing Quest',
        'hub_bienvenue': 'Bienvenue,',
        'hub_choix': 'Choisissez votre mode de jeu.',
        'nav_hub': 'Hub',
        'nav_profil': 'Profil',
        'nav_logout': 'Se déconnecter',
        'nav_quests': 'Mode Quête (Histoire)',
        'nav_dungeons': 'Mode Donjon (Farm XP & Loot)',
        'nav_boss': 'Mode Boss',
        'nav_training': 'Mode Entraînement (Pratique)',
        'login_titre': 'Se connecter',
        'login_no_account': 'Pas encore de compte ? Inscrivez-vous.',
        'register_titre': 'S\'inscrire',
        'register_has_account': 'Déjà un compte ? Connectez-vous.',
        'profil_titre': 'Profil de',
        'profil_no_titre': '(Pas de titre équipé)',
        'profil_classe': 'Classe',
        'profil_niveau': 'Niveau',
        'profil_points': 'Points à dépenser',
        'profil_inventaire': 'Inventaire',
        'profil_inventaire_vide': 'Votre inventaire est vide. Jouez aux donjons pour trouver du loot !',
        'profil_equiper': 'Équiper',
        'profil_desequiper': 'Déséquiper',
        'profil_retour': 'Retour au jeu',
        'dungeon_titre': 'Donjons de Loot',
        'dungeon_desc': 'Farmez ici pour trouver des items et de l\'XP.',
        'quest_titre': 'Tableau des Quêtes',
        'quest_recompense': 'Récompense',
        'quest_terminee': 'Terminée',
        'quest_commencer': 'Commencer',
        'quest_requis': 'Niveau',
        'boss_titre': 'Antre des Boss',
        'boss_pv': 'Points de Vie',
        'boss_vaincu': 'Vaincu',
        'boss_combattre': 'Combattre',
        'training_titre': 'Mode Entraînement'
    },
    'en': {
        'hub_titre': 'Typing Quest',
        'hub_bienvenue': 'Welcome,',
        'hub_choix': 'Choose your game mode.',
        'nav_hub': 'Hub',
        'nav_profil': 'Profile',
        'nav_logout': 'Log out',
        'nav_quests': 'Quest Mode (Story)',
        'nav_dungeons': 'Dungeon Mode (XP & Loot Farm)',
        'nav_boss': 'Boss Mode',
        'nav_training': 'Training Mode (Practice)',
        'login_titre': 'Log In',
        'login_no_account': 'No account yet? Sign up.',
        'register_titre': 'Sign Up',
        'register_has_account': 'Already have an account? Log in.',
        'profil_titre': 'Profile of',
        'profil_no_titre': '(No title equipped)',
        'profil_classe': 'Class',
        'profil_niveau': 'Level',
        'profil_points': 'Skill Points to spend',
        'profil_inventaire': 'Inventory',
        'profil_inventaire_vide': 'Your inventory is empty. Play dungeons to find loot!',
        'profil_equiper': 'Equip',
        'profil_desequiper': 'Unequip',
        'profil_retour': 'Back to game',
        'dungeon_titre': 'Loot Dungeons',
        'dungeon_desc': 'Farm here for items and XP.',
        'quest_titre': 'Quest Board',
        'quest_recompense': 'Reward',
        'quest_terminee': 'Completed',
        'quest_commencer': 'Start',
        'quest_requis': 'Level',
        'boss_titre': 'Boss Lair',
        'boss_pv': 'Health Points',
        'boss_vaincu': 'Vanquished',
        'boss_combattre': 'Fight',
        'training_titre': 'Training Mode'
    }
}

# --- CONFIGURATION DE L'APP ---
app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///game.db'
app.config['SECRET_KEY'] = 'votre_cle_secrete_ici'
db = SQLAlchemy(app)
bcrypt = Bcrypt(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'

# --- PROCESSEUR DE CONTEXTE (Injecte les traductions) ---
@app.context_processor
def inject_global_vars():
    lang = session.get('lang', 'fr')
    t = TRANSLATIONS.get(lang, TRANSLATIONS['fr'])

    if current_user.is_authenticated:
        return {
            'theme_equipe': current_user.theme_equipe,
            'clavier_equipe': current_user.clavier_equipe,
            'lang': lang,
            't': t
        }
    return {
        'theme_equipe': None,
        'clavier_equipe': None,
        'lang': lang,
        't': t
    }

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(Personnage, int(user_id))

# --- MODÈLES DE BASE DE DONNÉES ---

inventaire = db.Table('inventaire',
    db.Column('personnage_id', db.Integer, db.ForeignKey('personnage.id'), primary_key=True),
    db.Column('item_id', db.Integer, db.ForeignKey('item.id'), primary_key=True)
)
quete_joueur = db.Table('quete_joueur',
    db.Column('personnage_id', db.Integer, db.ForeignKey('personnage.id'), primary_key=True),
    db.Column('quete_id', db.Integer, db.ForeignKey('quete.id'), primary_key=True)
)
boss_joueur = db.Table('boss_joueur',
    db.Column('personnage_id', db.Integer, db.ForeignKey('personnage.id'), primary_key=True),
    db.Column('boss_id', db.Integer, db.ForeignKey('boss.id'), primary_key=True)
)

class Personnage(db.Model, UserMixin):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(60), nullable=False)
    level = db.Column(db.Integer, default=1)
    xp = db.Column(db.Integer, default=0)
    points_competence = db.Column(db.Integer, default=0)
    stat_precision = db.Column(db.Integer, default=0)
    stat_vitesse = db.Column(db.Integer, default=0)
    stat_endurance = db.Column(db.Integer, default=0)
    stat_focus = db.Column(db.Integer, default=0)
    classe_personnage = db.Column(db.String(50), default='Berserker')
    theme_equipe = db.Column(db.String(50), nullable=True, default=None)
    titre_equipe = db.Column(db.String(100), nullable=True, default=None)
    clavier_equipe = db.Column(db.String(50), nullable=True, default=None)

    items_possedes = db.relationship('Item', secondary=inventaire,
        backref=db.backref('proprietaires', lazy='dynamic'), lazy='dynamic')
    quetes_completees = db.relationship('Quete', secondary=quete_joueur,
        backref=db.backref('joueurs_ayant_termine', lazy='dynamic'), lazy='dynamic')
    bosses_vaincus = db.relationship('Boss', secondary=boss_joueur,
        backref=db.backref('joueurs_ayant_vaincu', lazy='dynamic'), lazy='dynamic')

    @property
    def password(self):
        raise AttributeError('password is not a readable attribute')
    
    @password.setter
    def password(self, password_brut):
        self.password_hash = bcrypt.generate_password_hash(password_brut).decode('utf-8')

    def check_password(self, password_brut):
        return bcrypt.check_password_hash(self.password_hash, password_brut)

    def __repr__(self):
        return f'<Personnage {self.username} - Lvl {self.level}>'

class Item(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    type_item = db.Column(db.String(50), nullable=False) 
    valeur = db.Column(db.String(200)) 

    def __repr__(self):
        return f'<Item {self.nom}>'

class Quete(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    description = db.Column(db.String(300))
    xp_donnee = db.Column(db.Integer, default=50)
    niveau_requis = db.Column(db.Integer, default=1)
    mots_cles = db.Column(db.Text) 

    def __repr__(self):
        return f'<Quete {self.nom}>'

class Boss(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    points_de_vie = db.Column(db.Integer, default=100)
    niveau_requis = db.Column(db.Integer, default=5)
    image_splash = db.Column(db.String(100)) 
    mots_cles = db.Column(db.Text) 
    
    def __repr__(self):
        return f'<Boss {self.nom}>'

# --- FORMULAIRES ---
class RegisterForm(FlaskForm):
    username = StringField('Nom d\'utilisateur', validators=[DataRequired(), Length(min=3, max=20)])
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Mot de passe', validators=[DataRequired(), Length(min=6)])
    confirm_password = PasswordField('Confirmer le mot de passe', validators=[DataRequired(), EqualTo('password')])
    classe_personnage = SelectField('Classe',
                                    choices=[
                                        ('Berserker', 'Berserker (Bonus d\'XP)'),
                                        ('Tank', 'Tank (Bonus de Vies)'),
                                        ('Mage', 'Mage (Focus amélioré)')
                                    ],
                                    validators=[DataRequired()]
                                    )
    submit = SubmitField('S\'inscrire')

    def validate_username(self, username):
        user = Personnage.query.filter_by(username=username.data).first()
        if user:
            raise ValidationError('Ce nom d\'utilisateur est déjà pris.')
            
    def validate_email(self, email):
        user = Personnage.query.filter_by(email=email.data).first()
        if user:
            raise ValidationError('Cet email est déjà utilisé.')
            
class LoginForm(FlaskForm):
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Mot de passe', validators=[DataRequired()])
    submit = SubmitField('Se connecter')

# --- ROUTES DES PAGES ---
@app.route('/')
@login_required
def home():
    return render_template('index.html')

@app.route('/register', methods=['GET','POST'])
def register():
    form = RegisterForm()
    if form.validate_on_submit():
        nouveau_joueur = Personnage(
            username=form.username.data,
            email=form.email.data,
            password=form.password.data,
            classe_personnage=form.classe_personnage.data
        )
        db.session.add(nouveau_joueur)
        db.session.commit()
        login_user(nouveau_joueur)
        return redirect(url_for('home'))
    
    # Doit passer des variables "None" car il n'hérite pas de base.html
    return render_template('register.html', form=form, theme_equipe=None, clavier_equipe=None)

@app.route('/login', methods=['GET','POST'])
def login():
    form = LoginForm()
    if form.validate_on_submit():
        joueur_trouve = Personnage.query.filter_by(email=form.email.data).first()
        if joueur_trouve and joueur_trouve.check_password(form.password.data):
            login_user(joueur_trouve)
            return redirect(url_for('home'))
        else:
            flash('Email ou mot de passe incorrect. Veuillez réessayer.', 'danger')
            
    # Doit passer des variables "None" car il n'hérite pas de base.html
    return render_template('login.html', form=form, theme_equipe=None, clavier_equipe=None)

@app.route('/logout')
def logout():
    logout_user()
    return redirect(url_for('login'))

@app.route('/profil')
@login_required
def profil():
    return render_template('profil.html', joueur=current_user)

@app.route('/dungeons')
@login_required
def dungeons():
    return render_template('dungeons.html')

@app.route('/quests')
@login_required
def quests():
    all_quests = Quete.query.order_by(Quete.niveau_requis).all()
    completed_quests_ids = [quete.id for quete in current_user.quetes_completees]
    return render_template('quests.html', 
                           all_quests=all_quests, 
                           completed_quests_ids=completed_quests_ids)

@app.route('/quest/play/<int:quete_id>')
@login_required
def play_quest(quete_id):
    quete = db.session.get(Quete, quete_id)
    if not quete:
        flash("Cette quête n'existe pas.", "danger")
        return redirect(url_for('quests'))
    if quete in current_user.quetes_completees:
        flash("Vous avez déjà terminé cette quête.", "warning")
        return redirect(url_for('quests'))
    if current_user.level < quete.niveau_requis:
        flash("Vous n'avez pas le niveau requis.", "danger")
        return redirect(url_for('quests'))
    return render_template('play_quest.html', quete=quete)

@app.route('/bosses')
@login_required
def bosses():
    all_bosses = Boss.query.order_by(Boss.niveau_requis).all()
    defeated_boss_ids = [boss.id for boss in current_user.bosses_vaincus]
    return render_template('bosses.html', 
                           all_bosses=all_bosses, 
                           defeated_boss_ids=defeated_boss_ids)

@app.route('/boss/play/<int:boss_id>')
@login_required
def play_boss(boss_id):
    boss = db.session.get(Boss, boss_id)
    if not boss:
        flash("Ce boss n'existe pas.", "danger")
        return redirect(url_for('bosses'))
    if boss in current_user.bosses_vaincus:
        flash("Vous avez déjà vaincu ce boss.", "warning")
        return redirect(url_for('bosses'))
    if current_user.level < boss.niveau_requis:
        flash("Vous n'avez pas le niveau requis.", "danger")
        return redirect(url_for('bosses'))
        
    joueur = current_user
    player_max_hp = 3 + joueur.stat_endurance
    if joueur.classe_personnage == 'Tank':
        player_max_hp += 2
        
    return render_template('play_boss.html', 
                           boss=boss, 
                           player_max_hp=player_max_hp)

@app.route('/training')
@login_required
def training():
    return render_template('training.html')

# --- ROUTES API (pour JavaScript) ---

@app.route('/set-language/<lang>')
def set_language(lang):
    session['lang'] = lang
    return redirect(request.referrer or url_for('home'))

@app.route('/api/get-etat-joueur')
@login_required
def get_etat_joueur():
    joueur = current_user
    vies_de_depart = 3 + joueur.stat_endurance
    if joueur.classe_personnage == 'Tank':
        vies_de_depart += 2
        
    return jsonify({
        'level': joueur.level,
        'xp': joueur.xp,
        'vies_initiales': vies_de_depart,
        'classe': joueur.classe_personnage,
        'theme_equipe': joueur.theme_equipe,
        'clavier_equipe': joueur.clavier_equipe,
        'stats': {
            'precision': joueur.stat_precision,
            'vitesse': joueur.stat_vitesse,
            'endurance': joueur.stat_endurance,
            'focus': joueur.stat_focus
        }
    })

@app.route('/api/submit-score', methods=['POST'])
@login_required
def submit_score():
    data = request.json
    wpm_score = data.get('wpm')
    joueur = current_user
    
    multiplicateur_xp = 2 + (joueur.stat_vitesse * 0.1)
    if joueur.classe_personnage == 'Berserker':
        multiplicateur_xp += 0.5
    xp_gagne = int(wpm_score * multiplicateur_xp)
    joueur.xp += xp_gagne

    xp_necessaire_prochain_niveau = joueur.level * 100
    if joueur.xp >= xp_necessaire_prochain_niveau:
        joueur.level += 1
        joueur.xp -= xp_necessaire_prochain_niveau
        joueur.points_competence += 1

    nom_item_gagne = None 
    if random.randint(1, 4) == 1: 
        tous_les_items = Item.query.all()
        random.shuffle(tous_les_items)
        for item in tous_les_items:
            deja_possede = joueur.items_possedes.filter_by(id=item.id).first()
            if not deja_possede:
                joueur.items_possedes.append(item)
                nom_item_gagne = item.nom
                break 
    
    db.session.commit()
    return jsonify({
        'status': 'success',
        'xp_gagne': xp_gagne,
        'nouveau_level': joueur.level,
        'nouveau_xp': joueur.xp,
        'item_gagne': nom_item_gagne
    })

@app.route('/api/complete-quest', methods=['POST'])
@login_required
def complete_quest():
    data = request.json
    quete_id = data.get('quete_id')
    quete = db.session.get(Quete, quete_id)
    joueur = current_user
    
    if not quete or quete in joueur.quetes_completees or joueur.level < quete.niveau_requis:
        return jsonify({'status': 'error', 'message': 'Condition de quête non remplie'}), 403
    
    joueur.quetes_completees.append(quete)
    xp_gagne = quete.xp_donnee
    joueur.xp += xp_gagne
    level_up = False
    
    while joueur.xp >= (joueur.level * 100):
        joueur.level += 1
        joueur.xp -= (joueur.level - 1) * 100
        joueur.points_competence += 1
        level_up = True
        
    db.session.commit()
    return jsonify({
        'status': 'success',
        'xp_gagne': xp_gagne,
        'nouveau_level': joueur.level,
        'nouveau_xp': joueur.xp,
        'level_up': level_up
    })

@app.route('/api/complete-boss', methods=['POST'])
@login_required
def complete_boss():
    data = request.json
    boss_id = data.get('boss_id')
    boss = db.session.get(Boss, boss_id)
    joueur = current_user
    
    if not boss or boss in joueur.bosses_vaincus or joueur.level < boss.niveau_requis:
        return jsonify({'status': 'error', 'message': 'Condition de boss non remplie'}), 403
        
    joueur.bosses_vaincus.append(boss)
    xp_gagne = 500
    joueur.xp += xp_gagne
    level_up = False
    
    while joueur.xp >= (joueur.level * 100):
        joueur.level += 1
        joueur.xp -= (joueur.level - 1) * 100
        joueur.points_competence += 1
        level_up = True
            
    db.session.commit()
    return jsonify({
        'status': 'success',
        'xp_gagne': xp_gagne,
        'nouveau_level': joueur.level,
        'nouveau_xp': joueur.xp,
        'level_up': level_up
    })

@app.route('/api/upgrade-skill', methods=['POST'])
@login_required
def upgrade_skill():
    data = request.json
    skill_name = data.get('skill')
    joueur = current_user
    
    if joueur.points_competence > 0:
        if skill_name == 'precision':
            joueur.stat_precision += 1
        elif skill_name == 'vitesse':
            joueur.stat_vitesse += 1
        elif skill_name == 'endurance':
            joueur.stat_endurance += 1
        elif skill_name == 'focus':
            joueur.stat_focus += 1
        
        joueur.points_competence -= 1
        db.session.commit()
        return jsonify({
            'status': 'success',
            'nouveau_points': joueur.points_competence,
            'stat_name': skill_name,
            'stat_value': getattr(joueur, f'stat_{skill_name}')
        })
    else:
        return jsonify({'status': 'error', 'message': 'Pas assez de points !'}), 400

@app.route('/api/equip-item', methods=['POST'])
@login_required
def equip_item():
    data = request.json
    item_id = data.get('item_id')
    item_a_equiper = db.session.get(Item, item_id)
    
    if not item_a_equiper or not current_user.items_possedes.filter_by(id=item_id).first():
        return jsonify({'status': 'error', 'message': 'Item non trouvé ou non possédé'}), 403

    action_prise = None
    
    if item_a_equiper.type_item == 'theme_fond':
        if current_user.theme_equipe == item_a_equiper.valeur:
            current_user.theme_equipe = None
            action_prise = 'unequipped'
        else:
            current_user.theme_equipe = item_a_equiper.valeur
            action_prise = 'equipped'
    
    elif item_a_equiper.type_item == 'titre':
        if current_user.titre_equipe == item_a_equiper.valeur:
            current_user.titre_equipe = None
            action_prise = 'unequipped'
        else:
            current_user.titre_equipe = item_a_equiper.valeur
            action_prise = 'equipped'
    
    elif item_a_equiper.type_item == 'skin_clavier':
        if current_user.clavier_equipe == item_a_equiper.valeur:
            current_user.clavier_equipe = None
            action_prise = 'unequipped'
        else:
            current_user.clavier_equipe = item_a_equiper.valeur
            action_prise = 'equipped'
    
    else:
        return jsonify({'status': 'error', 'message': 'Cet item n\'est pas équipable.'})
        
    db.session.commit()
    
    return jsonify({
        'status': 'success', 
        'message': 'Item équipé/déséquipé !', 
        'action': action_prise,
        'type_item': item_a_equiper.type_item,
        'valeur': item_a_equiper.valeur     
    })

# --- Lancement de l'application ---
if __name__ == '__main__':
    with app.app_context():
        try:
            if Item.query.count() == 0:
                print("Création des items de base...")
                db.session.add_all([
                    Item(nom='Thème Volcan', type_item='theme_fond', valeur='theme-volcan'),
                    Item(nom='Thème Grotte', type_item='theme_fond', valeur='theme-grotte'),
                    Item(nom='Le Rapide', type_item='titre', valeur='Le Rapide'),
                    Item(nom='Skin Enflammé', type_item='skin_clavier', valeur='skin-flamme')
                ])
                db.session.commit()
                print("Items créés.")

            if Quete.query.count() == 0:
                print("Création des quêtes de base...")
                db.session.add_all([
                    Quete(
                        nom='Aider le Forgeron',
                        description='Le forgeron a besoin d\'aide pour sa forge. Il faut taper vite !',
                        xp_donnee=75,
                        niveau_requis=1,
                        mots_cles='forge,feu,fer,chaud,marteau,enclume,taper,vite,rouge'
                    ),
                    Quete(
                        nom='Le Parchemin Ancien',
                        description='Aidez l\'archiviste à déchiffrer un vieux parchemin plein de ponctuation.',
                        xp_donnee=120,
                        niveau_requis=3,
                        mots_cles='il,était,une,fois.,le,roi,dit:,"Silence!",la,reine;elle,répondit.'
                    )
                ])
                db.session.commit()
                print("Quêtes créées.")
                
            if Boss.query.count() == 0:
                print("Création des boss de base...")
                db.session.add(
                    Boss(
                        nom='Golem de Pierre',
                        points_de_vie=150,
                        niveau_requis=5,
                        image_splash='golem.png',
                        mots_cles='pierre,dur,rocher,fracasser,montagne,trembler,force,inerte,ancien'
                    )
                )
                db.session.commit()
                print("Boss créés.")
                
        except Exception as e:
            print(f"Erreur lors de l'init BDD (probablement 'no such table'): {e}")

    app.run(debug=True)