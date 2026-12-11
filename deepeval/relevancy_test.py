import os

from deepeval import assert_test
from deepeval.metrics import AnswerRelevancyMetric


def test_answer_relevancy(chatbot_test_case):
    assert_test(
        chatbot_test_case,
        [
            AnswerRelevancyMetric(
                threshold=0.7,
                model=os.getenv("DEEPEVAL_MODEL", "gpt-5-nano"),
            )
        ],
    )
