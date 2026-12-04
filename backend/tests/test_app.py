import unittest
from app import app


class ResolveAITestCase(unittest.TestCase):

    def setUp(self):
        """Prepare the Flask testing environment."""

        app.config["TESTING"] = True
        self.client = app.test_client()

    def test_homepage(self):
        """Verify that the backend homepage works."""

        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)

    def test_invalid_endpoint(self):
        """Verify that nonexistent routes return 404."""

        response = self.client.get("/nonexistent")

        self.assertEqual(response.status_code, 404)

    def test_analyze_empty_request(self):
        """Verify that empty incident data is rejected."""

        response = self.client.post(
            "/api/analyze",
            json={}
        )

        self.assertEqual(response.status_code, 400)

    def test_analyze_get_not_allowed(self):
        """Verify that the analysis endpoint requires POST."""

        response = self.client.get("/api/analyze")

        self.assertEqual(response.status_code, 405)


if __name__ == "__main__":
    unittest.main()