import csv
import os
from pathlib import Path

import pytest
import requests
from deepeval.test_case import LLMTestCase


@pytest.fixture(scope="session")
def chatbot_test_case():
    cases_path = Path(__file__).resolve().parent.parent / "prompts" / "testcases.csv"
    with cases_path.open(newline="", encoding="utf-8") as cases_file:
        case = next(csv.DictReader(cases_file))

    endpoint = os.getenv("CHAT_API_URL", "http://127.0.0.1:3001/api/chat")
    response = requests.post(endpoint, json={"message": case["message"]}, timeout=15)
    response.raise_for_status()
    payload = response.json()
    reply = payload.get("reply")
    if not isinstance(reply, str) or not reply.strip():
        raise ValueError(f"Chat API returned an invalid reply payload: {payload!r}")

    return LLMTestCase(
        input=case["message"],
        actual_output=reply,
        expected_output=case["expected"],
        context=[case["context"]],
        retrieval_context=[case["context"]],
    )
