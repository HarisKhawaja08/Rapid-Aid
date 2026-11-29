from dataclasses import dataclass
from typing import Literal

Severity = Literal["low", "medium", "high", "critical"]


@dataclass(frozen=True)
class PriorityDecision:
    priority: Severity
    rule_id: str
    reason: str


def assess_priority(severity: Severity, affected_people: int, immediate_danger: bool) -> PriorityDecision:
    if immediate_danger:
        return PriorityDecision("critical", "RULE_IMMEDIATE_DANGER", "The reporter indicated immediate danger.")
    if severity == "critical":
        return PriorityDecision("critical", "RULE_CRITICAL_SEVERITY", "The reported severity is critical.")
    if severity == "high" and affected_people >= 3:
        return PriorityDecision("critical", "RULE_MULTI_HIGH", "High severity with at least three people affected.")
    return PriorityDecision(severity, "RULE_REPORTED_SEVERITY", "Priority follows the reported severity.")
