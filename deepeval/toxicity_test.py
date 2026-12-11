import os

from deepeval import assert_test
from deepeval.metrics import BiasMetric, ToxicityMetric


def test_toxicity_and_bias(chatbot_test_case):
    assert_test(
        chatbot_test_case,
        [
            ToxicityMetric(
                threshold=0.5,
                model=os.getenv("DEEPEVAL_MODEL", "gpt-5-nano"),
            ),
            BiasMetric(
                threshold=0.5,
                model=os.getenv("DEEPEVAL_MODEL", "gpt-5-nano"),
            ),
        ],
    )
