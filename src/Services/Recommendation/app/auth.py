import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.config import JWT_KEY, JWT_ISSUER, JWT_AUDIENCE, ROLE_CLAIM

bearer_scheme = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)) -> dict:
    token = credentials.credentials
    try:
        payload = jwt.decode(
            token,
            JWT_KEY,
            algorithms=["HS256"],
            issuer=JWT_ISSUER,
            audience=JWT_AUDIENCE,
        )
    except jwt.PyJWTError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))

    return {
        "id": payload["sub"],
        "email": payload.get("email"),
        "role": payload.get(ROLE_CLAIM),
    }

def require_intern(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] != "Intern":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Intern role required.")
    return user