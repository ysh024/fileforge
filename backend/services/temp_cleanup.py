"""Safe temp-file helpers — auto-deletes uploads immediately after processing."""

import shutil
import tempfile
from contextlib import contextmanager
from pathlib import Path


@contextmanager
def temp_workspace(prefix: str = "fileforge_"):
    tmp = Path(tempfile.mkdtemp(prefix=prefix))
    try:
        yield tmp
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
