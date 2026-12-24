"""Loopback only. Serve the exported Expo Web client and API on one port."""

from fastapi.staticfiles import StaticFiles

from .app import HERE, app

app.mount(
    "/", StaticFiles(directory=HERE.parent / "dist" / "web", html=True), name="preview"
)
