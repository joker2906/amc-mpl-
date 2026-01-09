"""
Reset PostgreSQL Database - Drops and recreates
"""
import psycopg2
from psycopg2 import sql
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:password@localhost/amc_mpl_db")
parts = DATABASE_URL.replace("postgresql://", "").split("@")
user_pass = parts[0].split(":")
username = user_pass[0]
password = user_pass[1]
host_port = parts[1].split("/")
host = host_port[0].split(":")[0]
port = host_port[0].split(":")[1] if ":" in host_port[0] else "5432"
database_name = host_port[1]

try:
    # Connect as postgres superuser
    conn = psycopg2.connect(
        host=host,
        port=port,
        user="postgres",
        password=password,
        database="postgres"
    )
    conn.autocommit = True
    cur = conn.cursor()

    # Terminate connections to the database
    cur.execute("""
        SELECT pg_terminate_backend(pg_stat_activity.pid)
        FROM pg_stat_activity
        WHERE pg_stat_activity.datname = %s
        AND pid <> pg_backend_pid();
    """, (database_name,))

    # Drop and recreate database
    cur.execute(sql.SQL("DROP DATABASE IF EXISTS {}").format(
        sql.Identifier(database_name)
    ))
    print(f"✓ Database '{database_name}' dropped")

    cur.execute(sql.SQL("CREATE DATABASE {}").format(
        sql.Identifier(database_name)
    ))
    print(f"✓ Database '{database_name}' created")

    # Grant privileges to the user
    cur.execute(sql.SQL("GRANT ALL PRIVILEGES ON DATABASE {} TO {}").format(
        sql.Identifier(database_name),
        sql.Identifier(username)
    ))
    print(f"✓ Privileges granted")

    cur.close()
    conn.close()

    # Connect to the new database and set schema privileges
    conn = psycopg2.connect(
        host=host,
        port=port,
        user="postgres",
        password=password,
        database=database_name
    )
    conn.autocommit = True
    cur = conn.cursor()

    cur.execute(sql.SQL("GRANT ALL PRIVILEGES ON SCHEMA public TO {}").format(
        sql.Identifier(username)
    ))
    cur.execute(sql.SQL("GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO {}").format(
        sql.Identifier(username)
    ))
    cur.execute(sql.SQL("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO {}").format(
        sql.Identifier(username)
    ))

    cur.close()
    conn.close()

    print("✓ PostgreSQL database reset complete!")

except Exception as e:
    print(f"✗ Error: {str(e)}")
