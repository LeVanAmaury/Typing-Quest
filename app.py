from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__)

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///game.db'
db = SQLAlchemy(app)

class Personnage(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    level = db.Column(db.Integer, default=1)
    xp = db.Column(db.Integer, default=0)
    classe_personnage = db.Column(db.String(50), default='Berserker')


    def __repr__(self):
        return f'<Personnage {self.username} - Lvl {self.level}>'


@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/get-etat-joueur')
def get_etat_joueur():
    joueur = db.session.get(Personnage, 1)
    if not joueur:
        print("Création du joueur 1 (Berserker) au chargement")
        joueur = Personnage(id=1, username='Kevin', level=1, xp=0)
        db.session.add(joueur)
        db.session.commit()

    return jsonify({
        'level': joueur.level,
        'xp': joueur.xp
    })


@app.route('/api/submit-score', methods=['POST'])
def submit_score():
    data = request.json
    wpm_score = data.get('wpm')

    print("---SCORE RECU DU JOUEUR---")
    print(f"WPM: {wpm_score}")
    print("-----------------------------")

    xp_gagne = wpm_score * 2
    joueur = db.session.get(Personnage, 1)

    if not joueur:
        print("Création du joueur 1 (Berserker)")
        joueur = Personnage(id=1, username='Kevin', level=1, xp=0)
        db.session.add(joueur)

    joueur.xp += xp_gagne

    xp_necessaire_prochain_niveau = joueur.level * 100
    if joueur.xp >= xp_necessaire_prochain_niveau:
        joueur.level += 1
        joueur.xp -= xp_necessaire_prochain_niveau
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

if __name__ == '__main__' :
    app.run(debug=True)