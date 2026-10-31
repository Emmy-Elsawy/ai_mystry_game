"""Local-only administrator commands for the SQLite deployment."""
from __future__ import annotations

import argparse
from getpass import getpass

from .services.game import reset_password_locally
from .services.storage import STORE


def main() -> int:
    parser = argparse.ArgumentParser(description="Local Mystery Investigation account administration")
    subparsers = parser.add_subparsers(dest="command", required=True)
    subparsers.add_parser("reset-password", help="Reset a registered account from the local server")
    args = parser.parse_args()

    STORE.init()
    if args.command == "reset-password":
        email = input("Registered account email: ").strip()
        password = getpass("New password (minimum 8 characters): ")
        confirmation = getpass("Confirm new password: ")
        if password != confirmation:
            parser.error("The passwords did not match.")
        try:
            reset_password_locally(email, password)
        except ValueError as exc:
            parser.error(str(exc))
        print("Password reset. All existing sessions for this account were revoked.")
        return 0
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
