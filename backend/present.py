"""Print local classroom URLs and serve the existing app without a cloud service."""
import ipaddress
import socket
import subprocess
import sys
from pathlib import Path


def addresses():
    try:
        values = subprocess.check_output(["hostname", "-I"], text=True,
                                         stderr=subprocess.DEVNULL, timeout=2).split()
    except (OSError, subprocess.SubprocessError):
        try:
            values = socket.gethostbyname_ex(socket.gethostname())[2]
        except OSError:
            values = []
    for value in values:
        address = ipaddress.ip_address(value)
        if address.version == 4 and address.is_private and not address.is_loopback:
            yield address


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    if not (root / "frontend/dist/vote.html").is_file():
        sys.exit("Run npm run build in frontend before presenting.")
    try:
        import uvicorn
        from .api import app
    except ImportError:
        sys.exit("Prepare the Python environment first. See the classroom guide.")
    print("Use a trusted class network. Stop with Ctrl+C.", flush=True)
    print("Open the address for the laptop's Wi-Fi adapter on the presenter laptop.", flush=True)
    for address in addresses():
        print(f"  http://{address}:8000/", flush=True)
    print("For a show of hands open http://127.0.0.1:8000/ instead.", flush=True)
    uvicorn.run(app, host="0.0.0.0", port=8000, access_log=False)
