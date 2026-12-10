
# Java Development Kit 21
FROM eclipse-temurin:21-jdk

# Working directory inside the container
WORKDIR /workspace

# Default command for testing the image
CMD ["java", "-version"]
