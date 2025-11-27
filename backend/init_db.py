"""Initialize database tables."""
from database import init_db

if __name__ == "__main__":
    init_db()
    print("✓ Database initialized successfully!")
    print("✓ Created tables: planimetry_uploads, room_configurations")
