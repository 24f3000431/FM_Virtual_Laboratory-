"""
Virtual Fluid Laboratory — Backend
==================================

FastAPI app that serves the root Lab Portal (index.html), shared assets,
and experiment modules (currently Venturimeter), plus JSON metadata APIs.

Run with:
    cd backend
    pip install -r ../requirements/requirements.txt
    uvicorn main:app --reload --port 8000

Then open:
    http://127.0.0.1:8000/                -> Lab Portal (experiment selector)
    http://127.0.0.1:8000/venturimeter    -> Venturimeter Theory page
    http://127.0.0.1:8000/Simulation      -> Venturimeter Simulation page
"""

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
ROOT_DIR = Path(__file__).resolve().parent.parent  # .../FM_Virtual_Laboratory-
SHARED_DIR = ROOT_DIR / "shared"
EXPERIMENTS_DIR = ROOT_DIR / "experiments"

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Virtual Fluid Laboratory",
    description="Backend for the Virtual Fluid Mechanics Laboratory portal and experiments.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

VENTURI_PAGES = ["Theory", "Formula", "Setup", "Procedure", "Observation", "Simulation"]
REYNOLDS_PAGES = ["Overview", "Theory", "Formula", "Setup", "Procedure", "Observation", "Simulation"]
BERNOULLI_PAGES = ["Overview", "Theory", "Formula", "Setup", "Procedure", "Observation", "Simulation"]
ORIFICE_PAGES = ["Overview", "Theory", "Formula", "Setup", "Procedure", "Observation", "Simulation"]
MINOR_LOSSES_PAGES = ["Overview", "Theory", "Formula", "Setup", "Procedure", "Observation", "Simulation"]
PITOT_PAGES = ["Overview", "Theory", "Formula", "Setup", "Procedure", "Observation", "Simulation"]
FORCED_VORTEX_PAGES = ["Overview", "Theory", "Formula", "Setup", "Procedure", "Observation", "Simulation"]
METACENTRIC_PAGES = ["Overview", "Theory", "Formula", "Setup", "Procedure", "Observation", "Simulation"]


@app.get("/", include_in_schema=False)
@app.get("/index.html", include_in_schema=False)
def lab_portal():
    """Serve the root Lab Portal (experiment selector)."""
    return FileResponse(ROOT_DIR / "index.html")


@app.get("/venturimeter", include_in_schema=False)
def venturimeter_home():
    """Redirect to the Venturimeter experiment's first tab."""
    return RedirectResponse(url="/experiments/venturimeter/pages/Theory/html/index.html")


@app.get("/venturimeter/{route}", include_in_schema=False)
def venturimeter_tab(route: str):
    """Shortcut: /venturimeter/Theory -> /experiments/venturimeter/pages/Theory/html/index.html"""
    for name in VENTURI_PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/experiments/venturimeter/pages/{name}/html/index.html")
    return RedirectResponse(url="/experiments/venturimeter/pages/Theory/html/index.html")


@app.get("/reynolds", include_in_schema=False)
def reynolds_home():
    """Redirect to the Reynolds Apparatus experiment's Overview tab."""
    return RedirectResponse(url="/experiments/reynolds_apparatus/pages/Overview/html/index.html")


@app.get("/reynolds/{route}", include_in_schema=False)
def reynolds_tab(route: str):
    """Shortcut: /reynolds/Theory -> /experiments/reynolds_apparatus/pages/Theory/html/index.html"""
    for name in REYNOLDS_PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/experiments/reynolds_apparatus/pages/{name}/html/index.html")
    return RedirectResponse(url="/experiments/reynolds_apparatus/pages/Overview/html/index.html")


@app.get("/bernoulli", include_in_schema=False)
def bernoulli_home():
    """Redirect to Bernoulli's Theorem Overview tab."""
    return RedirectResponse(url="/experiments/bernoulli_theorem/pages/Overview/html/index.html")


@app.get("/bernoulli/{route}", include_in_schema=False)
def bernoulli_tab(route: str):
    """Shortcut: /bernoulli/Theory -> /experiments/bernoulli_theorem/pages/Theory/html/index.html"""
    for name in BERNOULLI_PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/experiments/bernoulli_theorem/pages/{name}/html/index.html")
    return RedirectResponse(url="/experiments/bernoulli_theorem/pages/Overview/html/index.html")


@app.get("/orifice", include_in_schema=False)
def orifice_home():
    """Redirect to Orifice Meter Overview tab."""
    return RedirectResponse(url="/experiments/orifice_meter/pages/Overview/html/index.html")


@app.get("/orifice/{route}", include_in_schema=False)
def orifice_tab(route: str):
    """Shortcut: /orifice/Theory -> /experiments/orifice_meter/pages/Theory/html/index.html"""
    for name in ORIFICE_PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/experiments/orifice_meter/pages/{name}/html/index.html")
    return RedirectResponse(url="/experiments/orifice_meter/pages/Overview/html/index.html")


@app.get("/minor-losses", include_in_schema=False)
def minor_losses_home():
    """Redirect to Minor Losses Overview tab."""
    return RedirectResponse(url="/experiments/minor_losses/pages/Overview/html/index.html")


@app.get("/minor-losses/{route}", include_in_schema=False)
def minor_losses_tab(route: str):
    """Shortcut: /minor-losses/Theory -> /experiments/minor_losses/pages/Theory/html/index.html"""
    for name in MINOR_LOSSES_PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/experiments/minor_losses/pages/{name}/html/index.html")
    return RedirectResponse(url="/experiments/minor_losses/pages/Overview/html/index.html")


@app.get("/pitot", include_in_schema=False)
def pitot_home():
    """Redirect to Pitot Tube Overview tab."""
    return RedirectResponse(url="/experiments/pitot_tube/pages/Overview/html/index.html")


@app.get("/pitot/{route}", include_in_schema=False)
def pitot_tab(route: str):
    """Shortcut: /pitot/Theory -> /experiments/pitot_tube/pages/Theory/html/index.html"""
    for name in PITOT_PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/experiments/pitot_tube/pages/{name}/html/index.html")
    return RedirectResponse(url="/experiments/pitot_tube/pages/Overview/html/index.html")


@app.get("/forced-vortex", include_in_schema=False)
def forced_vortex_home():
    """Redirect to Cylindrical Forced Vortex Overview tab."""
    return RedirectResponse(url="/experiments/forced_vortex/pages/Overview/html/index.html")


@app.get("/forced-vortex/{route}", include_in_schema=False)
def forced_vortex_tab(route: str):
    """Shortcut: /forced-vortex/Theory -> /experiments/forced_vortex/pages/Theory/html/index.html"""
    for name in FORCED_VORTEX_PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/experiments/forced_vortex/pages/{name}/html/index.html")
    return RedirectResponse(url="/experiments/forced_vortex/pages/Overview/html/index.html")


@app.get("/metacentric", include_in_schema=False)
def metacentric_home():
    """Redirect to Metacentric Height Overview tab."""
    return RedirectResponse(url="/experiments/metacentric_height/pages/Overview/html/index.html")


@app.get("/metacentric/{route}", include_in_schema=False)
def metacentric_tab(route: str):
    """Shortcut: /metacentric/Theory -> /experiments/metacentric_height/pages/Theory/html/index.html"""
    for name in METACENTRIC_PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/experiments/metacentric_height/pages/{name}/html/index.html")
    return RedirectResponse(url="/experiments/metacentric_height/pages/Overview/html/index.html")


@app.get("/api/experiments", tags=["metadata"])
def list_experiments():
    """List all experiments available in the Lab Portal."""
    return {
        "experiments": [
            {
                "id": "venturimeter",
                "name": "Venturimeter",
                "status": "live",
                "url": "/experiments/venturimeter/pages/Theory/html/index.html",
            },
            {
                "id": "reynolds-apparatus",
                "name": "Reynolds Apparatus",
                "status": "live",
                "url": "/experiments/reynolds_apparatus/pages/Overview/html/index.html",
            },
            {
                "id": "bernoulli-theorem",
                "name": "Bernoulli's Theorem",
                "status": "live",
                "url": "/experiments/bernoulli_theorem/pages/Overview/html/index.html",
            },
            {
                "id": "orifice-meter",
                "name": "Orifice Meter",
                "status": "live",
                "url": "/experiments/orifice_meter/pages/Overview/html/index.html",
            },
            {
                "id": "minor-losses",
                "name": "Minor Losses in Pipe Fittings",
                "status": "live",
                "url": "/experiments/minor_losses/pages/Overview/html/index.html",
            },
            {
                "id": "pitot-tube",
                "name": "Pitot Tube",
                "status": "live",
                "url": "/experiments/pitot_tube/pages/Overview/html/index.html",
            },
            {
                "id": "forced-vortex",
                "name": "Cylindrical Forced Vortex",
                "status": "live",
                "url": "/experiments/forced_vortex/pages/Overview/html/index.html",
            },
            {
                "id": "metacentric-height",
                "name": "Metacentric Height",
                "status": "live",
                "url": "/experiments/metacentric_height/pages/Overview/html/index.html",
            },
        ]
    }


@app.get("/api/metacentric", tags=["metadata"])
def get_metacentric_metadata():
    """Metadata and configurable defaults for Metacentric Height."""
    return {
        "id": "metacentric-height",
        "name": "Metacentric Height",
        "aim": "To find metacentric height and initial static stability of a floating body.",
        "pages": [name.lower() for name in METACENTRIC_PAGES],
        "specifications_assumed_defaults": {
            "pontoon_length_m": 0.40,
            "pontoon_width_m": 0.30,
            "pontoon_depth_m": 0.16,
            "pontoon_mass_kg": 4.50,
            "horizontal_weight_kg": 0.30,
            "vertical_weight_kg": 1.20,
            "water_density_kg_m3": 1000.0,
            "gravity_m_s2": 9.81,
        },
    }


@app.get("/api/forced-vortex", tags=["metadata"])
def get_forced_vortex_metadata():
    """Metadata and specifications for Cylindrical Forced Vortex."""
    return {
        "id": "forced-vortex",
        "name": "Cylindrical Forced Vortex",
        "aim": "To study the paraboloidal free surface of a forced vortex and verify Δh = ω²R²/(2g).",
        "pages": [name.lower() for name in FORCED_VORTEX_PAGES],
        "specifications": {
            "default_radius_m": 1.00,
            "default_omega_rad_s": 5.00,
            "default_static_height_m": 1.50,
            "gravity_m_s2": 9.81,
        },
    }


@app.get("/api/pitot", tags=["metadata"])
def get_pitot_metadata():
    """Metadata and default configuration for the Pitot Tube experiment."""
    return {
        "id": "pitot-tube",
        "name": "Pitot Tube",
        "aim": "To determine the coefficient of velocity of a Pitot tube.",
        "pages": [name.lower() for name in PITOT_PAGES],
        "arrangements": ["arr1", "arr2", "arr3", "arr4"],
        "specifications": {
            "pipe_diameter_m_assumed_default": 0.025,
            "collecting_tank_area_m2_assumed_default": 0.09,
            "prescribed_rise_cm": 10.0,
            "gravity_m_s2": 9.81,
        },
    }


@app.get("/api/minor-losses", tags=["metadata"])
def get_minor_losses_metadata():
    """Metadata and manual defaults for Minor Losses in Pipe Fittings."""
    return {
        "id": "minor-losses",
        "name": "Minor Losses in Pipe Fittings",
        "aim": "To determine the minor head loss coefficient for different pipe fittings.",
        "pages": [name.lower() for name in MINOR_LOSSES_PAGES],
        "fittings": ["large_bend", "gate_valve", "sudden_enlargement", "globe_valve", "sudden_contraction", "small_bend"],
        "specifications": {
            "main_pipe_diameter_m": 0.015,
            "large_pipe_diameter_m": 0.025,
            "mercury_sg": 13.6,
            "water_sg": 1.0,
            "gravity_m_s2": 9.81,
        },
    }


@app.get("/api/orifice", tags=["metadata"])
def get_orifice_metadata():
    """Metadata and GLOBAL LUMINOUS manual specifications for Orifice Meter."""
    return {
        "id": "orifice-meter",
        "name": "Orifice Meter",
        "aim": "To determine the coefficient of discharge for an Orifice Meter.",
        "pages": [name.lower() for name in ORIFICE_PAGES],
        "specifications": {
            "pipe_diameter_m": 0.025,
            "orifice_diameter_m": 0.015,
            "beta_ratio": 0.60,
            "measuring_tank_area_m2": 0.09,
            "sump_tank_m": [0.30, 0.30, 0.90],
            "mercury_specific_gravity": 13.6,
            "water_specific_gravity": 1.0,
            "gravity_m_s2": 9.81,
        },
    }


@app.get("/api/bernoulli", tags=["metadata"])
def get_bernoulli_metadata():
    """Metadata and manual specifications for Bernoulli's Theorem experiment."""
    return {
        "id": "bernoulli-theorem",
        "name": "Bernoulli's Theorem",
        "aim": "To verify Bernoulli's Theorem.",
        "pages": [name.lower() for name in BERNOULLI_PAGES],
        "specifications": {
            "channel_length_m": 0.70,
            "channel_width_m": 0.05,
            "num_stations": 11,
            "sump_tank_m": [1.0, 0.5, 0.4],
            "measuring_tank_m": [0.5, 0.4, 0.4],
            "measuring_tank_area_m2": 0.20,
            "prescribed_rise_m": 0.10,
            "inlet_outlet_pipe_diameter_mm_printed": 150,
        },
    }


@app.get("/api/reynolds", tags=["metadata"])
def get_reynolds_metadata():
    """Metadata and IIT Patna manual specifications for the Reynolds Apparatus."""
    return {
        "id": "reynolds-apparatus",
        "name": "Reynolds Apparatus",
        "aim": "To study different patterns of a flow through a pipe and correlate them with the Reynolds number of the flow.",
        "pages": [name.lower() for name in REYNOLDS_PAGES],
        "specifications": {
            "pipe_diameter_m": 0.01,
            "pipe_length_m": 0.74,
            "fluid": "Water",
            "default_temperature_c": 20,
            "default_density_kg_m3": 998.2,
            "default_dynamic_viscosity_pa_s": 0.001002,
            "reference_thresholds": {"laminar_max": 2300, "turbulent_min": 4000},
        },
    }


@app.get("/api/experiment", tags=["metadata"])
def get_experiment_metadata():
    """Metadata for the Venturimeter experiment."""
    return {
        "id": "venturimeter",
        "name": "Venturimeter",
        "aim": "Determine the Coefficient of Discharge (C_d) of a Venturimeter "
               "for measuring fluid flow rate through a closed pipe.",
        "pages": [name.lower() for name in VENTURI_PAGES],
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
    """Worked reference observation set shown on the Observation page."""
    return {
        "columns": ["x1_cm", "x2_cm", "x_cm", "head_m_h2o", "time_s_for_2cm_rise"],
        "rows": [
            {"x1_cm": 17.0, "x2_cm": 11.3, "x_cm": 5.7, "head_m_h2o": 0.7182, "time_s_for_2cm_rise": 3.97},
            {"x1_cm": 16.6, "x2_cm": 11.6, "x_cm": 5.0, "head_m_h2o": 0.6300, "time_s_for_2cm_rise": 4.05},
            {"x1_cm": 16.0, "x2_cm": 12.2, "x_cm": 3.8, "head_m_h2o": 0.4788, "time_s_for_2cm_rise": 4.80},
        ],
    }


# ---------------------------------------------------------------------------
# Static mounts (mirrors disk layout so relative paths work identically)
# ---------------------------------------------------------------------------
app.mount("/shared", StaticFiles(directory=SHARED_DIR), name="shared")
app.mount("/experiments", StaticFiles(directory=EXPERIMENTS_DIR, html=True), name="experiments")


@app.get("/{route}", include_in_schema=False)
def legacy_tab_shortcut(route: str):
    """Legacy shortcut: /Theory or /Simulation redirects to the Venturimeter tab."""
    for name in VENTURI_PAGES:
        if route.lower() == name.lower():
            return RedirectResponse(url=f"/experiments/venturimeter/pages/{name}/html/index.html")
    return RedirectResponse(url="/")
