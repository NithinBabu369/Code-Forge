
# Start with the official Python 3.14 environment
FROM python:3.14-slim

# Prevent Python from creating unnecessary cache files
ENV PYTHONDONTWRITEBYTECODE=1

# Display output immediately
ENV PYTHONUNBUFFERED=1

# Working directory inside the container
WORKDIR /workspace

# Default command for testing the image
CMD ["python", "--version"]
