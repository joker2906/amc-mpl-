"""
PostgreSQL Database Setup Script
Creates the database and user if they don't exist
"""
import psycopg2
from psycopg2 import sql
import os
from dotenv import load_dotenv

load_dotenv()

# Parse the DATABASE_URL
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:password@localhost/amc_mpl_db")
# Format: postgresql://username:password@host:port/database

parts = DATABASE_URL.replace("postgresql://", "").split("@")
user_pass = parts[0].split(":")
username = user_pass[0]
password = user_pass[1]

host_port = parts[1].split("/")
host = host_port[0].split(":")[0]
port = host_port[0].split(":")[1] if ":" in host_port[0] else "5432"
database_name = host_port[1]

print(f"Setting up PostgreSQL database...")
print(f"Host: {host}")
print(f"Port: {port}")
print(f"Database: {database_name}")
print(f"User: {username}")

try:
    # Connect to PostgreSQL default database to create our database
    conn = psycopg2.connect(
        host=host,
        port=port,
        user="postgres",
        password=password,  # Using the same password
        database="postgres"
    )
    conn.autocommit = True
    cur = conn.cursor()

    # Create database if it doesn't exist
    try:
        cur.execute(sql.SQL("CREATE DATABASE {}").format(
            sql.Identifier(database_name)
        ))
        print(f"✓ Database '{database_name}' created successfully")
    except psycopg2.errors.DuplicateDatabase:
        print(f"✓ Database '{database_name}' already exists")

    # Grant privileges to the user
    try:
        cur.execute(sql.SQL("GRANT ALL PRIVILEGES ON DATABASE {} TO {}").format(
            sql.Identifier(database_name),
            sql.Identifier(username)
        ))
        print(f"✓ Granted privileges to user '{username}'")
    except Exception as e:
        print(f"Note: {str(e)}")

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

    # Grant schema privileges
    cur.execute(sql.SQL("GRANT ALL PRIVILEGES ON SCHEMA public TO {}").format(
        sql.Identifier(username)
    ))
    print(f"✓ Granted schema privileges to user '{username}'")

    # Grant table privileges (for future tables)
    cur.execute(sql.SQL("GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO {}").format(
        sql.Identifier(username)
    ))
    print(f"✓ Granted table privileges to user '{username}'")

    # Set default privileges
    cur.execute(sql.SQL("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO {}").format(
        sql.Identifier(username)
    ))
    print(f"✓ Set default privileges for future tables")

    cur.close()
    conn.close()

    print("✓ PostgreSQL database setup complete!")
    print(f"\nYou can now run: python init_db.py")

except Exception as e:
    print(f"✗ Error setting up database: {str(e)}")
    print("\nManual setup instructions:")
    print(f"1. Connect to PostgreSQL: psql -U postgres")
    print(f"2. Create database: CREATE DATABASE {database_name};")
    print(f"3. Grant privileges:")
    print(f"   GRANT ALL PRIVILEGES ON DATABASE {database_name} TO {username};")
    print(f"   \\c {database_name}")
    print(f"   GRANT ALL PRIVILEGES ON SCHEMA public TO {username};")
    print(f"   GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO {username};")
    print(f"   ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO {username};")
    print(f"4. Exit: \\q")
    print(f"5. Then run: python init_db.py")
