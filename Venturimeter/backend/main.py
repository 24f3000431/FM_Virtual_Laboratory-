"""
Virtual Fluid Laboratory — Venturimeter backend
================================================

A small FastAPI app that serves the static Frontend pages (Home, Theory,
Formula, Setup, Procedure, Observation, Simulation) and the standalone
simulation, plus a couple of JSON endpoints describing the experiment.

Run with:
    cd venturimeter/backend
    pip install -r ../requirements/requirements.txt
    uvicorn main:app --reload --port 8000

Then open:
    http://127.0.0.1:8000/            -> redirects to the Home page
    http://127.0.0.1:8000/Theory      -> Theory page (also works lowercase: /theory)
    http://127.0.0.1:8000/Simulation  -> Simulation page (embeds the rig)
"""

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent.parent          # .../venturimeter
FRONTEND_DIR = BASE_DIR / "Frontend"
SIMULATION_DIR = BASE_DIR / "simulation"

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Virtual Fluid Laboratory — Venturimeter",
    description="Backend for the Venturimeter experiment pages and simulation.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Each experiment "tab" maps to its page folder under Frontend/<Folder>/html/index.html.
# The URL segment matches the folder name's exact casing (e.g. /Theory), because
# the pages' own internal links (built to also work when opened straight off
# disk, no server required) point at "../../Theory/html/index.html" etc. — the
# server has to mirror that casing or those relative links would 404.
PAGES = {
    "Home": "Home",
    "Theory": "Theory",
    "Formula": "Formula",
    "Setup": "Setup",
    "Procedure": "Procedure",
    "Observation": "Observation",
    "Simulation": "Simulation",
}


@app.get("/", include_in_schema=False)
def root():
    """Land on the experiment's Home / overview page."""
    return RedirectResponse(url="/Home/html/index.html")


@app.get("/{route}", include_in_schema=False)
def page_shortcut(route: str):
    """
    Convenience shortcut: /Theory (or lowercase /theory) redirects straight to
    /Theory/html/index.html, where the real file lives on disk.
    """
    for name in PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/{name}/html/index.html")
    return RedirectResponse(url="/Home/html/index.html")


@app.get("/api/experiment", tags=["metadata"])
def get_experiment_metadata():
    """Basic metadata about this experiment — useful once the lab home page
    (outside this folder) wants to list every available experiment."""
    return {
        "id": "venturimeter",
        "name": "Venturimeter",
        "aim": "Determine the Coefficient of Discharge (C_d) of a Venturimeter "
               "for measuring fluid flow rate through a closed pipe.",
        "pages": [name.lower() for name in PAGES],
        "specifications": {
            "inlet_diameter_m": 0.025,
            "throat_diameter_m": 0.0125,
            "manometric_fluid": "Mercury",
            "specific_gravity_mercury": 13.6,
            "specific_gravity_water": 1.0,
            "measuring_tank_area_m2": 0.09,
        },
    }


@app.get("/api/sample-observations", tags=["metadata"])
def get_sample_observations():
    """The worked reference observation set shown on the Observation page."""
    return {
        "columns": ["x1_cm", "x2_cm", "x_cm", "head_m_h2o", "time_s_for_2cm_rise"],
        "rows": [
            {"x1_cm": 17.0, "x2_cm": 11.3, "x_cm": 5.7, "head_m_h2o": 0.7182, "time_s_for_2cm_rise": 3.97},
            {"x1_cm": 16.6, "x2_cm": 11.6, "x_cm": 5.0, "head_m_h2o": 0.6300, "time_s_for_2cm_rise": 4.05},
            {"x1_cm": 16.0, "x2_cm": 12.2, "x_cm": 3.8, "head_m_h2o": 0.4788, "time_s_for_2cm_rise": 4.80},
        ],
    }


# ---------------------------------------------------------------------------
# Static mounts
# ---------------------------------------------------------------------------
# Shared assets (theme.css, nav.js, images) used by every page.
app.mount(
    "/assets",
    StaticFiles(directory=FRONTEND_DIR / "assets"),
    name="assets",
)

# The standalone simulation file lives in venturimeter/simulation/. The
# Simulation page's <iframe> reaches it with a relative path that (when the
# files are opened straight off disk) climbs out of Frontend/Simulation/html/
# into venturimeter/simulation/. Mounted here at lowercase "/simulation" so
# that same relative path also resolves correctly when served by this API.
app.mount(
    "/simulation",
    StaticFiles(directory=SIMULATION_DIR, html=True),
    name="simulation-asset",
)

# Also reachable at a more explicit name.
app.mount(
    "/simulation-files",
    StaticFiles(directory=SIMULATION_DIR, html=True),
    name="simulation-files",
)

# Each experiment page gets its own mount, e.g. /theory/html/index.html,
# /theory/css/style.css, /theory/js/script.js — mirroring the folder
# structure on disk (Frontend/<Page>/{html,css,js}).
for route, folder in PAGES.items():
    app.mount(
        f"/{route}",
        StaticFiles(directory=FRONTEND_DIR / folder),
        name=route,
    )
