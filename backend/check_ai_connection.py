import os
from pathlib import Path
from dotenv import load_dotenv
from openai import OpenAI

# Load environment variables
load_dotenv(Path(__file__).resolve().parent / ".env")

api_key = os.getenv("OPENAI_API_KEY")
model = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")

print("=" * 50)
print("RESOLVEAI - API CONNECTION TEST")
print("=" * 50)

print("API Key Detected:", bool(api_key))
print("Selected Model:", model)

if not api_key:
    print("ERROR: No API key found.")
    raise SystemExit(1)

try:
    client = OpenAI(
        api_key=api_key,
        timeout=30.0,
        max_retries=0
    )

    response = client.responses.create(
        model=model,
        input="Respond with: ResolveAI is successfully connected to OpenAI.",
        max_output_tokens=100
    )

    print("\nCONNECTION SUCCESSFUL")
    print("AI Response:", response.output_text)

except Exception as error:
    print("\nCONNECTION FAILED")
    print("Error Type:", type(error).__name__)
    print("Status Code:", getattr(error, "status_code", None))
    print("Error Code:", getattr(error, "code", None))