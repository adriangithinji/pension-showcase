import unittest

from pension_engine import PensionReportService


class PensionEngineTests(unittest.TestCase):
    def setUp(self) -> None:
        self.service = PensionReportService()

    def test_report_contains_projection_and_forecasts(self) -> None:
        report = self.service.build_report(
            {
                "name": "Alice",
                "monthly_salary": 50000,
                "employee_rate": 0.10,
                "years_to_retirement": 20,
            }
        )

        self.assertEqual(report["user"]["name"], "Alice")
        self.assertGreater(report["contributions"]["yearly_total"], 0)
        self.assertGreater(report["core_projection"]["estimated_pension"], 0)
        self.assertIn("Worst Case (5%)", report["ai_forecast"])
        self.assertIn("Average Case (7%)", report["ai_forecast"])
        self.assertIn("Best Case (10%)", report["ai_forecast"])


if __name__ == "__main__":
    unittest.main()
