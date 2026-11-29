"""Initialize and upgrade the local SQLite database."""

from sqlalchemy import Table, or_, select
from sqlalchemy.engine import Connection

from .ai.priority_engine import assess_priority
from .database import Base, database_path, engine
from .models import AccountSession, EmergencyReport, ProfilePhoto, ReportResponse, User, UserProfile


def rebuild_table(connection: Connection, table: Table) -> None:
    previous = f"{table.name}_previous"
    old_columns = {row.name for row in connection.exec_driver_sql(f"PRAGMA table_info({table.name})")}
    columns = ", ".join(column.name for column in table.columns if column.name in old_columns)
    connection.exec_driver_sql(f"ALTER TABLE {table.name} RENAME TO {previous}")
    for index in table.indexes:
        connection.exec_driver_sql(f"DROP INDEX IF EXISTS {index.name}")
    table.create(connection)
    connection.exec_driver_sql(f"INSERT INTO {table.name} ({columns}) SELECT {columns} FROM {previous}")
    connection.exec_driver_sql(f"DROP TABLE {previous}")


def upgrade(connection: Connection) -> None:
    reports = EmergencyReport.__table__
    responses = ReportResponse.__table__
    schema = connection.exec_driver_sql(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'emergency_reports'"
    ).scalar_one_or_none()

    if schema and "'wild_animal'" not in schema:
        rebuild_table(connection, reports)
    elif schema and not any(
        row.name == "priority_rule_id" for row in connection.exec_driver_sql("PRAGMA table_info(emergency_reports)")
    ):
        connection.exec_driver_sql("ALTER TABLE emergency_reports ADD COLUMN priority_rule_id VARCHAR(40)")

    response_keys = connection.exec_driver_sql("PRAGMA foreign_key_list(report_responses)")
    if any(row.table == "emergency_reports_previous" for row in response_keys):
        rebuild_table(connection, responses)

    Base.metadata.create_all(
        connection,
        tables=[User.__table__, reports, UserProfile.__table__, ProfilePhoto.__table__, AccountSession.__table__, responses],
    )

    unassessed = connection.execute(
        select(
            reports.c.id, reports.c.severity, reports.c.affected_people, reports.c.immediate_danger,
            reports.c.priority, reports.c.priority_reason,
        ).where(or_(reports.c.priority.is_(None), reports.c.priority_rule_id.is_(None)))
    ).all()
    for report in unassessed:
        decision = assess_priority(report.severity, report.affected_people, report.immediate_danger)
        if report.priority is None or report.priority == decision.priority:
            values = {
                "priority": decision.priority, "priority_reason": decision.reason, "priority_rule_id": decision.rule_id,
            }
        else:
            values = {
                "priority_reason": report.priority_reason or "Priority retained from the earlier report.",
                "priority_rule_id": "LEGACY_PRIORITY",
            }
        connection.execute(reports.update().where(reports.c.id == report.id).values(**values))


def main() -> None:
    with engine.connect() as connection:
        # Keep child references pointed at the permanent table name during a rebuild.
        connection.exec_driver_sql("PRAGMA foreign_keys = OFF")
        connection.exec_driver_sql("PRAGMA legacy_alter_table = ON")
        try:
            connection.exec_driver_sql("BEGIN IMMEDIATE")
            upgrade(connection)
            broken = connection.exec_driver_sql("PRAGMA foreign_key_check").first()
            if broken is not None:
                raise RuntimeError(f"SQLite upgrade found a broken foreign key in {broken.table}, row {broken.rowid}.")
            connection.commit()
        finally:
            connection.rollback()
            connection.exec_driver_sql("PRAGMA legacy_alter_table = OFF")
            connection.exec_driver_sql("PRAGMA foreign_keys = ON")
    print(f"SQLite initialized at {database_path}")


if __name__ == "__main__":
    main()
