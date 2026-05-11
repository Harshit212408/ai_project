from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager
from flask_wtf.csrf import CSRFProtect
from config import config
import os

db = SQLAlchemy()
login_manager = LoginManager()
csrf = CSRFProtect()
login_manager.login_view = "auth.login"
login_manager.login_message = "Please log in to access this page."
login_manager.login_message_category = "info"


def create_app(config_name=None):
    if config_name is None:
        config_name = os.environ.get("FLASK_ENV", "default")

    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(config[config_name])

    # Ensure instance folder exists
    os.makedirs(app.instance_path, exist_ok=True)

    db.init_app(app)
    login_manager.init_app(app)
    csrf.init_app(app)

    # Register blueprints
    from app.auth import auth_bp
    from app.predict import predict_bp
    from app.history import history_bp
    from app.main import main_bp

    app.register_blueprint(main_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(predict_bp)
    app.register_blueprint(history_bp)

    # Create tables
    with app.app_context():
        db.create_all()
        _seed_diseases(app)

    return app


def _seed_diseases(app):
    """Populate disease reference table on first run."""
    from app.models import Disease

    if Disease.query.count() == 0:
        diseases = [
            Disease(name="Influenza", description="A contagious respiratory illness caused by influenza viruses, leading to fever, muscle aches, and fatigue.", general_advice="Rest, stay hydrated, use OTC fever reducers. See a doctor if symptoms worsen.", severity_level="Moderate"),
            Disease(name="Common Cold", description="A mild viral infection of the upper respiratory tract causing runny nose, sore throat, and cough.", general_advice="Rest, drink fluids, use saline nasal spray. Usually resolves in 7–10 days.", severity_level="Mild"),
            Disease(name="Typhoid", description="A bacterial infection caused by Salmonella typhi, spread through contaminated food and water.", general_advice="Seek medical care immediately. Antibiotics are required. Maintain hydration.", severity_level="Severe"),
            Disease(name="Dengue", description="A mosquito-borne viral disease causing high fever, severe headache, and joint pain.", general_advice="See a doctor. Stay hydrated, avoid NSAIDs like aspirin. Monitor platelet count.", severity_level="Severe"),
            Disease(name="Malaria", description="A parasitic disease transmitted by infected mosquitoes causing recurring fever and chills.", general_advice="Seek immediate medical attention. Antimalarial medication required.", severity_level="Severe"),
            Disease(name="Pneumonia", description="An infection inflaming the air sacs in one or both lungs, which may fill with fluid.", general_advice="See a doctor. Antibiotics for bacterial pneumonia. Rest and hydration essential.", severity_level="Severe"),
            Disease(name="Diabetes", description="A chronic disease affecting how the body processes blood sugar (glucose).", general_advice="Consult an endocrinologist. Monitor blood sugar, manage diet, and exercise regularly.", severity_level="Chronic"),
            Disease(name="Hypertension", description="High blood pressure is a common condition where the force of blood against artery walls is too high.", general_advice="Reduce salt intake, exercise, manage stress. Medication may be required — see a doctor.", severity_level="Chronic"),
            Disease(name="Migraine", description="A neurological condition causing intense, debilitating headaches often with nausea and light sensitivity.", general_advice="Rest in a dark, quiet room. OTC pain relievers or prescribed migraine medications.", severity_level="Moderate"),
            Disease(name="Gastroenteritis", description="Inflammation of the stomach and intestines, commonly caused by viral or bacterial infections.", general_advice="Stay hydrated with electrolytes. BRAT diet. See doctor if severe or prolonged.", severity_level="Mild"),
            Disease(name="Allergy", description="An immune system response to a foreign substance that is normally harmless to most people.", general_advice="Identify and avoid triggers. Antihistamines can help. Consult an allergist.", severity_level="Mild"),
            Disease(name="Bronchitis", description="Inflammation of the bronchial tubes lining, causing coughing and mucus production.", general_advice="Rest, fluids, and humidifier. See doctor if cough lasts more than 3 weeks or fever persists.", severity_level="Moderate"),
        ]
        db.session.bulk_save_objects(diseases)
        db.session.commit()
