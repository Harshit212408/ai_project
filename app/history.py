from flask import Blueprint, render_template, redirect, url_for, flash, request, jsonify
from flask_login import login_required, current_user
from app import db
from app.models import Prediction

history_bp = Blueprint("history", __name__)


@history_bp.route("/history")
@login_required
def history():
    page = request.args.get("page", 1, type=int)
    per_page = 8
    pagination = (
        Prediction.query
        .filter_by(user_id=current_user.id)
        .order_by(Prediction.created_at.desc())
        .paginate(page=page, per_page=per_page, error_out=False)
    )
    return render_template("history.html", pagination=pagination,
                           predictions=pagination.items)


@history_bp.route("/history/delete/<int:pred_id>", methods=["POST"])
@login_required
def delete_prediction(pred_id):
    pred = Prediction.query.filter_by(id=pred_id, user_id=current_user.id).first_or_404()
    db.session.delete(pred)
    db.session.commit()
    flash("Prediction record deleted.", "info")
    return redirect(url_for("history.history"))


@history_bp.route("/history/clear", methods=["POST"])
@login_required
def clear_history():
    Prediction.query.filter_by(user_id=current_user.id).delete()
    db.session.commit()
    flash("All prediction history cleared.", "info")
    return redirect(url_for("history.history"))
