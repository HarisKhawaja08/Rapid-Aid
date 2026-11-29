from datetime import datetime

from sqlalchemy import CheckConstraint, ForeignKey, LargeBinary, String, Text, func, text
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('public', 'operator', 'admin')", name="valid_user_role"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(254, collation="NOCASE"), unique=True)
    password_hash: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(String(16), server_default="public")
    active: Mapped[bool] = mapped_column(server_default=text("1"))
    created_at: Mapped[datetime] = mapped_column(server_default=func.current_timestamp())


class EmergencyReport(Base):
    __tablename__ = "emergency_reports"
    __table_args__ = (
        CheckConstraint(
            "category IN ('medical', 'fire', 'collapse', 'security', 'accident', 'flood', 'wild_animal')",
            name="valid_report_category",
        ),
        CheckConstraint(
            "severity IN ('low', 'medium', 'high', 'critical')",
            name="valid_report_severity",
        ),
        CheckConstraint(
            "status IN ('pending', 'under_review', 'dispatched', 'resolved')",
            name="valid_report_status",
        ),
        CheckConstraint(
            "priority IS NULL OR priority IN ('low', 'medium', 'high', 'critical')",
            name="valid_report_priority",
        ),
        CheckConstraint("affected_people >= 0", name="nonnegative_affected_people"),
        CheckConstraint("latitude BETWEEN -90 AND 90", name="valid_report_latitude"),
        CheckConstraint("longitude BETWEEN -180 AND 180", name="valid_report_longitude"),
        CheckConstraint(
            "length(trim(description)) BETWEEN 1 AND 2000",
            name="valid_report_description",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), index=True)
    category: Mapped[str] = mapped_column(String(16))
    severity: Mapped[str] = mapped_column(String(16))
    description: Mapped[str] = mapped_column(Text)
    affected_people: Mapped[int]
    immediate_danger: Mapped[bool]
    latitude: Mapped[float]
    longitude: Mapped[float]
    status: Mapped[str] = mapped_column(String(16), server_default="pending")
    priority: Mapped[str | None] = mapped_column(String(16))
    priority_reason: Mapped[str | None] = mapped_column(Text)
    priority_rule_id: Mapped[str | None] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(server_default=func.current_timestamp())


class UserProfile(Base):
    __tablename__ = "user_profiles"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    birthplace: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(35))
    emergency_contact_name: Mapped[str] = mapped_column(String(120))
    emergency_contact_phone: Mapped[str] = mapped_column(String(35))
    emergency_contact_relation: Mapped[str] = mapped_column(String(80))
    blood_group: Mapped[str | None] = mapped_column(String(3))
    medical_history: Mapped[str | None] = mapped_column(Text)
    disability: Mapped[str | None] = mapped_column(Text)


class ReportResponse(Base):
    __tablename__ = "report_responses"

    id: Mapped[int] = mapped_column(primary_key=True)
    report_id: Mapped[int] = mapped_column(ForeignKey("emergency_reports.id", ondelete="RESTRICT"), index=True)
    admin_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"))
    status: Mapped[str] = mapped_column(String(16))
    note: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(server_default=func.current_timestamp())


class ProfilePhoto(Base):
    __tablename__ = "profile_photos"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    jpeg: Mapped[bytes] = mapped_column(LargeBinary)


class AccountSession(Base):
    __tablename__ = "account_sessions"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[int] = mapped_column(index=True)
