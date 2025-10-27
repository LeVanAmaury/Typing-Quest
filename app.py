from flask import Flask, render_template, request, jsonify, redirect, url_for, flash
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, current_user, login_required
from flask_wtf import FlaskForm
from wtforms import StringField, PasswordField, SubmitField
from wtforms.validators import DataRequired, Email, EqualTo, Length, ValidationError
from flask_bcrypt import Bcrypt
import email_validator
from wtforms import StringField, PasswordField, SubmitField, SelectField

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
    return render_template('index.html')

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
        'stats': {
            'precision': joueur.stat_precision,
            'vitesse': joueur.stat_vitesse,
            'endurance': joueur.stat_endurance,
            'focus': joueur.stat_focus
        }
    })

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


@app.route('/api/submit-score', methods=['POST'])
@login_required
def submit_score():
    data = request.json
    wpm_score = data.get('wpm')

    print("---SCORE RECU DU JOUEUR---")
    print(f"WPM: {wpm_score}")
    print("-----------------------------")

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

    return jsonify({
        'status': 'success',
        'message': f'Score de {wpm_score} WPM reçu !',
        'xp_gagne': xp_gagne,
        'nouveau_level': joueur.level,
        'nouveau_xp': joueur.xp
    })

@app.route('/profil')
@login_required
def profil():
    return render_template('profil.html', joueur=current_user)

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

if __name__ == '__main__' :
    app.run(debug=True)