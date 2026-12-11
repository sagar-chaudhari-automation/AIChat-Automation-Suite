import os

from deepeval import assert_test
from deepeval.metrics import (
    ContextualPrecisionMetric,
    ContextualRecallMetric,
    FaithfulnessMetric,
    HallucinationMetric,
)


def test_hallucination_and_faithfulness(chatbot_test_case):
    assert_test(
        chatbot_test_case,
        [
            HallucinationMetric(
                threshold=0.5,
                model=os.getenv("DEEPEVAL_MODEL", "gpt-5-nano"),
            ),
            FaithfulnessMetric(
                threshold=0.7,
                model=os.getenv("DEEPEVAL_MODEL", "gpt-5-nano"),
            ),
            ContextualPrecisionMetric(
                threshold=0.7,
                model=os.getenv("DEEPEVAL_MODEL", "gpt-5-nano"),
            ),
            ContextualRecallMetric(
                threshold=0.7,
                model=os.getenv("DEEPEVAL_MODEL", "gpt-5-nano"),
            ),
        ],
    )
