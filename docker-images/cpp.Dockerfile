
# GCC environment containing the C++ compiler
FROM gcc:14

# Working directory inside the container
WORKDIR /workspace

# Default command for testing the image
CMD ["g++", "--version"]
