import pytest
from fastapi import HTTPException

from app.services import game
from app.services.storage import STORE


def test_local_admin_password_reset_replaces_hash_and_revokes_sessions():
    STORE.init()
    email = "local-admin-recovery@example.test"
    player_id = game.signup(email, "OldPassword8", "Local Detective")
    token = game.issue_session(player_id)
    assert game.session_player(token) == player_id

    assert game.reset_password_locally(email, "NewPassword9") == player_id

    assert game.session_player(token) is None
    with pytest.raises(HTTPException):
        game.login(email, "OldPassword8")
    assert game.login(email, "NewPassword9") == player_id


def test_local_admin_reset_rejects_unknown_accounts_and_weak_passwords():
    with pytest.raises(ValueError, match="8 characters"):
        game.reset_password_locally("unknown@example.test", "short")
    with pytest.raises(ValueError, match="No registered account"):
        game.reset_password_locally("unknown@example.test", "LongEnough9")
