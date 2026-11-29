"""Create an Office administrator from the local terminal."""

from getpass import getpass
from typing import Literal

from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError

from .accounts import Credentials, password_hasher
from .database import SessionLocal
from .models import User


def main(role: Literal["admin", "operator"] = "admin") -> None:
    name = input("Full name: ").strip()
    email = input("Email: ").strip()
    password = getpass("Password (at least 12 characters): ")
    if not 1 <= len(name) <= 120 or not 12 <= len(password) <= 128:
        raise SystemExit("Enter a full name and a password between 12 and 128 characters.")
    try:
        credentials = Credentials(email=email, password=password, portal=role)
    except ValidationError:
        raise SystemExit("Enter a valid email address.") from None
    try:
        with SessionLocal.begin() as session:
            session.add(User(name=name, email=credentials.email, password_hash=password_hasher.hash(password), role=role))
    except IntegrityError:
        raise SystemExit("An account already uses this email.") from None
    print("Office administrator created." if role == "admin" else "Operator account created.")


if __name__ == "__main__":
    main()
