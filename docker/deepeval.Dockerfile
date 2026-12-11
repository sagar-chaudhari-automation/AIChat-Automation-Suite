FROM python:3.11-slim
WORKDIR /app
COPY deepeval/requirements.txt ./deepeval/requirements.txt
RUN pip install --no-cache-dir -r deepeval/requirements.txt
COPY deepeval ./deepeval
COPY prompts/testcases.csv ./prompts/testcases.csv
CMD ["python", "-m", "pytest", "deepeval", "-q", "--json-report", "--json-report-file=reports/deepeval-results.json", "--junitxml=reports/deepeval-results.xml"]
