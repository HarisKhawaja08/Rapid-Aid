from unittest import TestCase

from app.ai.priority_engine import assess_priority


class PriorityEngineTests(TestCase):
    def test_rules_and_precedence(self) -> None:
        cases = [
            ("low", 0, False, "low", "RULE_REPORTED_SEVERITY"),
            ("medium", 4, False, "medium", "RULE_REPORTED_SEVERITY"),
            ("high", 2, False, "high", "RULE_REPORTED_SEVERITY"),
            ("high", 3, False, "critical", "RULE_MULTI_HIGH"),
            ("critical", 0, False, "critical", "RULE_CRITICAL_SEVERITY"),
            ("high", 3, True, "critical", "RULE_IMMEDIATE_DANGER"),
            ("critical", 5, True, "critical", "RULE_IMMEDIATE_DANGER"),
        ]
        for severity, count, immediate, priority, rule in cases:
            with self.subTest(severity=severity, count=count, immediate=immediate):
                result = assess_priority(severity, count, immediate)
                self.assertEqual((result.priority, result.rule_id), (priority, rule))
                self.assertTrue(result.reason)
