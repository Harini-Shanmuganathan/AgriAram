
import os
import mysql.connector
from dotenv import load_dotenv

# Ensure .env is loaded from backend directory
_backend_dir = os.path.dirname(os.path.abspath(__file__))
_dotenv_path = os.path.join(_backend_dir, ".env")
load_dotenv(_dotenv_path)

def get_db_connection():
    db_host = os.getenv("DB_HOST", "127.0.0.1")
    # On Windows, 'localhost' often attempts named pipe connection. Use 127.0.0.1 for TCP.
    if db_host == "localhost":
        db_host = "127.0.0.1"

    db_port = int(os.getenv("DB_PORT", "3306"))
    db_user = os.getenv("DB_USER", "root")
    db_password = os.getenv("DB_PASSWORD", "")
    db_name = os.getenv("DB_NAME", "agriaram")

    connection = mysql.connector.connect(
        host=db_host,
        port=db_port,
        user=db_user,
        password=db_password,
        database=db_name,
        autocommit=False
    )

    return connection

