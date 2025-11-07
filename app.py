from flask import Flask, render_template, request, jsonify, redirect, url_for, flash
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, current_user, login_required
from flask_wtf import FlaskForm
from wtforms import StringField, PasswordField, SubmitField, SelectField
from wtforms.validators import DataRequired, Email, EqualTo, Length, ValidationError
from flask_bcrypt import Bcrypt
import email_validator
import random

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///game.db'
app.config['SECRET_KEY'] = 'votre_cle_secrete_ici'
db = SQLAlchemy(app)
bcrypt = Bcrypt(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(Personnage, int(user_id))

inventaire = db.Table('inventaire',
    db.Column('personnage_id', db.Integer, db.ForeignKey('personnage.id'), primary_key=True),
    db.Column('item_id', db.Integer, db.ForeignKey('item.id'), primary_key=True)
)


quete_joueur = db.Table('quete_joueur',
                        db.Column('personnage_id', db.Integer, db.ForeignKey('personnage.id'), primary_key=True),
                        db.Column('quete_id', db.Integer, db.ForeignKey('quete.id'), primary_key=True)
                        )

class Quete(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    description = db.Column(db.String(300))
    xp_donnee = db.Column(db.Integer, default=50)
    niveau_requis = db.Column(db.Integer, default=1)
    mots_cles = db.Column(db.Text) 

    def __repr__(self):
        return f'<Quete {self.nom}>'

boss_joueur = db.Table('boss_joueur',
    db.Column('personnage_id', db.Integer, db.ForeignKey('personnage.id'), primary_key=True),
    db.Column('boss_id', db.Integer, db.ForeignKey('boss.id'), primary_key=True)
)
class Boss(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nom = db.Column(db.String(100), nullable=False)
    points_de_vie = db.Column(db.Integer, default=100)
    niveau_requis = db.Column(db.Integer, default=5)

    image_splash = db.Column(db.String(100)) 

    mots_cles = db.Column(db.Text) 

    def __repr__(self):
        return f'<Boss {self.nom}>'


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
    items_possedes = db.relationship('Item', secondary=inventaire,
        backref=db.backref('proprietaires', lazy='dynamic'), lazy='dynamic')
    quetes_completees = db.relationship('Quete', secondary=quete_joueur, 
        backref=db.backref('joueurs_ayant_termine', lazy='dynamic'),lazy='dynamic')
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


@app.route('/')
@login_required
def home():
    theme = current_user.theme_equipe
    return render_template('index.html', theme_equipe = theme)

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
        print(f"Nouveau joueur créé : {nouveau_joueur.username}")
        return redirect(url_for('home'))
    
    return render_template('register.html', form=form)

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
    return render_template('login.html', form=form)

@app.route('/logout')
def logout():
    logout_user()
    return redirect(url_for('login'))

@app.route('/profil')
@login_required
def profil():
    return render_template('profil.html', joueur=current_user)

@app.route('/training')
@login_required
def training():
    return render_template('training.html', theme_equipe=current_user.theme_equipe)

@app.route('/quests')
@login_required
def quests():
    all_quests = Quete.query.order_by(Quete.niveau_requis).all()

    completed_quests_ids = [quete.id for quete in current_user.quetes_completees]

    return render_template('quests.html', 
                           all_quests=all_quests, 
                           completed_quests_ids=completed_quests_ids,
                           theme_equipe=current_user.theme_equipe)
@app.route('/dungeons')
@login_required
def dungeons():
    return render_template('dungeons.html', theme_equipe=current_user.theme_equipe)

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

    return render_template('play_quest.html', 
                           quete=quete, 
                           theme_equipe=current_user.theme_equipe)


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

    print(f"--- SCORE RECU DU JOUEUR ({current_user.username}) ---")
    print(f"WPM: {wpm_score}")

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
        print(f"MONTÉE DE NIVEAU ! Le joueur est maintenant niveau {joueur.level}")

    db.session.commit()
    print(f"Stats mises à jour pour {joueur.username}: Lvl {joueur.level}, XP {joueur.xp}")

    nom_item_gagne = None 
    if random.randint(1, 1) == 1:
        print("Jet de loot réussi ! Tentative de don d'item...")
        
        tous_les_items = Item.query.all()
        random.shuffle(tous_les_items)
        
        for item in tous_les_items:
            deja_possede = joueur.items_possedes.filter_by(id=item.id).first()
            
            if not deja_possede:
                joueur.items_possedes.append(item)
                db.session.commit()
                nom_item_gagne = item.nom
                print(f"Le joueur a gagné un nouvel item : {nom_item_gagne}")
                break 

    return jsonify({
        'status': 'success',
        'xp_gagne': xp_gagne,
        'nouveau_level': joueur.level,
        'nouveau_xp': joueur.xp,
        'item_gagne': nom_item_gagne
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
        return jsonify({
            'status': 'error',
            'message': 'Pas assez de points !'
        }), 400
    
@app.route('/api/complete-quest', methods=['POST'])
@login_required
def complete_quest():
    data = request.json
    quete_id = data.get('quete_id')

    quete = db.session.get(Quete, quete_id)
    joueur = current_user

    # --- Vérifications de sécurité ---
    if not quete:
        return jsonify({'status': 'error', 'message': 'Quête non trouvée'}), 404

    if quete in joueur.quetes_completees:
        return jsonify({'status': 'error', 'message': 'Quête déjà terminée'}), 400

    if joueur.level < quete.niveau_requis:
        return jsonify({'status': 'error', 'message': 'Niveau insuffisant'}), 403

    # --- Tout est bon, on donne la récompense ---

    # 1. On marque la quête comme terminée
    joueur.quetes_completees.append(quete)

    # 2. On donne l'XP
    xp_gagne = quete.xp_donnee
    joueur.xp += xp_gagne

    print(f"Quête terminée : {quete.nom}. Le joueur gagne {xp_gagne} XP.")

    # 3. On vérifie la montée de niveau (logique copiée de submit_score)
    level_up = False
    xp_necessaire_prochain_niveau = joueur.level * 100
    if joueur.xp >= xp_necessaire_prochain_niveau:
        joueur.level += 1
        joueur.xp -= xp_necessaire_prochain_niveau
        joueur.points_competence += 1
        level_up = True
        print(f"MONTÉE DE NIVEAU ! Le joueur est maintenant niveau {joueur.level}")

    db.session.commit()

    # 4. On renvoie le résultat au JavaScript
    return jsonify({
        'status': 'success',
        'xp_gagne': xp_gagne,
        'nouveau_level': joueur.level,
        'nouveau_xp': joueur.xp,
        'level_up': level_up
    })


@app.route('/api/equip-item', methods=['POST'])
@login_required
def equip_item():
    data = request.json
    item_id = data.get('item_id')
    item_a_equiper = db.session.get(Item, item_id)

    if not item_a_equiper or not current_user.items_possedes.filter_by(id=item_id).first():
        return jsonify({'status': 'error', 'message': 'Item non trouvé ou non possédé'}), 403

    if item_a_equiper.type_item == 'theme_fond':

        if current_user.theme_equipe == item_a_equiper.valeur:
            current_user.theme_equipe = None
            db.session.commit()
            return jsonify({'status': 'success', 'message': 'Thème déséquipé !', 'action': 'unequipped'})
        else:
            current_user.theme_equipe = item_a_equiper.valeur
            db.session.commit()
            return jsonify({'status': 'success', 'message': 'Thème équipé !', 'action': 'equipped'})

    return jsonify({'status': 'error', 'message': 'Cet item n\'est pas équipable.'})

if __name__ == '__main__':
    
    with app.app_context():
        try:
            if Item.query.count() == 0:
                print("Création des items de base...")
                theme_volcan = Item(nom='Thème Volcan', type_item='theme_fond', valeur='theme-volcan')
                theme_grotte = Item(nom='Thème Grotte', type_item='theme_fond', valeur='theme-grotte')
                titre_rapide = Item(nom='Le Rapide', type_item='titre', valeur='Le Rapide')
                
                db.session.add_all([theme_volcan, theme_grotte, titre_rapide])
                db.session.commit()
                print("Items créés.")
            if Quete.query.count() == 0:
                print("Création des quêtes de base...")

                quete_forgeron = Quete(
                    nom='Aider le Forgeron',
                    description='Le forgeron a besoin d\'aide pour sa forge. Il faut taper vite !',
                    xp_donnee=75,
                    niveau_requis=1,
                    mots_cles='forge,feu,fer,chaud,marteau,enclume,taper,vite,rouge'
                )

                quete_bibliotheque = Quete(
                    nom='Le Parchemin Ancien',
                    description='Aidez l\'archiviste à déchiffrer un vieux parchemin plein de ponctuation.',
                    xp_donnee=120,
                    niveau_requis=3,
                    mots_cles='il,était,une,fois.,le,roi,dit:,"Silence!",la,reine;elle,répondit.'
                )

                if Boss.query.count() == 0:
                    print("Création des boss de base...")

                    golem = Boss(
                        nom='Golem de Pierre',
                        points_de_vie=150,
                        niveau_requis=5,
                        image_splash='golem.png',
                        mots_cles='pierre,dur,rocher,fracasser,montagne,trembler,force,inerte,ancien'
                    )

                    db.session.add(golem)
                    db.session.commit()
                    print("Boss créés.")

                db.session.add_all([quete_forgeron, quete_bibliotheque])
                db.session.commit()
                print("Quêtes créées.")
        except Exception as e:
            print("Base de données en cours de création...")
    app.run(debug=True)