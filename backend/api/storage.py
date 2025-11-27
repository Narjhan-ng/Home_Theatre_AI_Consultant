"""File storage utilities."""
import os
import uuid
from pathlib import Path
from fastapi import UploadFile


UPLOAD_DIR = Path("uploads/planimetries")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


async def save_uploaded_file(file: UploadFile) -> tuple[str, str]:
    """
    Save uploaded file to disk.

    Args:
        file: FastAPI UploadFile

    Returns:
        tuple of (upload_id, file_path)
    """
    # Generate unique ID
    upload_id = str(uuid.uuid4())

    # Get file extension
    ext = file.filename.split('.')[-1] if '.' in file.filename else 'jpg'

    # Create file path
    filename = f"{upload_id}.{ext}"
    file_path = UPLOAD_DIR / filename

    # Save file
    contents = await file.read()
    with open(file_path, 'wb') as f:
        f.write(contents)

    return upload_id, str(file_path)
