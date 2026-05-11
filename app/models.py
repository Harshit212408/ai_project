from app import db, login_manager
from flask_login import UserMixin
from datetime import datetime
import bcrypt


class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    date_of_birth = db.Column(db.Date, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    predictions = db.relationship("Prediction", backref="user", lazy=True, cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = bcrypt.hashpw(
            password.encode("utf-8"), bcrypt.gensalt()
        ).decode("utf-8")

    def check_password(self, password):
        return bcrypt.checkpw(
            password.encode("utf-8"), self.password_hash.encode("utf-8")
        )

    def __repr__(self):
        return f"<User {self.email}>"


class Disease(db.Model):
    __tablename__ = "diseases"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    description = db.Column(db.Text, nullable=False)
    general_advice = db.Column(db.Text, nullable=False)
    severity_level = db.Column(db.String(20), default="Moderate")  # Mild, Moderate, Severe, Chronic

    predictions = db.relationship("Prediction", backref="disease_ref", lazy=True)

    def __repr__(self):
        return f"<Disease {self.name}>"


class Prediction(db.Model):
    __tablename__ = "predictions"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    disease_id = db.Column(db.Integer, db.ForeignKey("diseases.id"), nullable=True)
    symptoms_json = db.Column(db.Text, nullable=False)       # JSON array of symptom strings
    predicted_disease = db.Column(db.String(100), nullable=False)
    confidence_score = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def symptoms_list(self):
        import json
        return json.loads(self.symptoms_json)

    def confidence_percent(self):
        return round(self.confidence_score * 100, 1)

    def __repr__(self):
        return f"<Prediction {self.predicted_disease} ({self.confidence_percent()}%)>"


@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))
