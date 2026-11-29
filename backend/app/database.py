import os
from pathlib import Path
from sqlite3 import Connection

from sqlalchemy import URL, create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker


class Base(DeclarativeBase):
    pass


default_path = Path(__file__).resolve().parents[1] / "rapid_aid.sqlite3"
database_path = Path(os.getenv("RAPID_AID_DB_PATH", str(default_path))).expanduser().resolve()
engine = create_engine(URL.create("sqlite", database=str(database_path)), hide_parameters=True)


@event.listens_for(engine, "connect")
def enable_foreign_keys(connection: Connection, _connection_record: object) -> None:
    cursor = connection.cursor()
    try:
        cursor.execute("PRAGMA foreign_keys = ON")
    finally:
        cursor.close()


SessionLocal = sessionmaker(bind=engine)
