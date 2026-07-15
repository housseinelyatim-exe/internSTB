import os
from dotenv import load_dotenv

load_dotenv()

JWT_KEY = os.environ["JWT_KEY"]
JWT_ISSUER = os.environ["JWT_ISSUER"]
JWT_AUDIENCE = os.environ["JWT_AUDIENCE"]
GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
INTERNSHIP_SERVICE_URL = os.environ["INTERNSHIP_SERVICE_URL"]
RABBITMQ_HOST = os.environ["RABBITMQ_HOST"]
RABBITMQ_USER = os.environ["RABBITMQ_USER"]
RABBITMQ_PASSWORD = os.environ["RABBITMQ_PASSWORD"]

ROLE_CLAIM = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"