import base64
import os
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

def derive_key(password: str, salt: bytes) -> bytes:
    """Derives a safe url-safe base64-encoded key from a password."""
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=100000,
    )
    return base64.urlsafe_b64encode(kdf.derive(password.encode()))

def encrypt_file_content(file_bytes: bytes, password: str) -> bytes:
    """
    Encrypts bytes. Prepends salt to the output.
    Output Format: SALT(16 bytes) + ENCRYPTED_DATA
    """
    salt = os.urandom(16)
    key = derive_key(password, salt)
    f = Fernet(key)
    token = f.encrypt(file_bytes)
    return salt + token

def decrypt_file_content(encrypted_bytes: bytes, password: str) -> bytes:
    """
    Decrypts bytes. Expects salt at the beginning.
    """
    if len(encrypted_bytes) < 16:
        raise ValueError("Invalid encrypted file format")
        
    salt = encrypted_bytes[:16]
    token = encrypted_bytes[16:]
    
    key = derive_key(password, salt)
    f = Fernet(key)
    return f.decrypt(token)
