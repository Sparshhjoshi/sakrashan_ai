# C:\PoliceAI-Command-Center\ai-engine\api\model_service.py
import os
from datetime import datetime

import joblib
import pandas as pd
import numpy as np
import math
from sklearn.cluster import DBSCAN

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "crime_prediction", "models")

# Load trained model + encoders once at startup
model = joblib.load(os.path.join(MODEL_DIR, "crime_model.pkl"))
area_encoder = joblib.load(os.path.join(MODEL_DIR, "area_encoder.pkl"))
day_encoder = joblib.load(os.path.join(MODEL_DIR, "day_encoder.pkl"))
crime_encoder = joblib.load(os.path.join(MODEL_DIR, "crime_type_encoder.pkl"))
weather_encoder = joblib.load(os.path.join(MODEL_DIR, "weather_encoder.pkl"))


RISK_LEVELS = {0: "LOW", 1: "MEDIUM", 2: "HIGH"}

# Approximate population density per area (people/km²).
# Used as a fallback when the caller doesn't supply one directly.
AREA_POPULATION_DENSITY = {
    "AirportRoad": 6500,
    "IndustrialZone": 4200,
    "MarketArea": 18500,
    "RailwayStation": 17200,
    "Residential": 9800,
    "Sector15": 12100,
    "Sector20": 10600,
}
DEFAULT_POPULATION_DENSITY = 11540  # dataset mean, used if area isn't in the table above

DEFAULT_WEATHER = "Clear"
DEFAULT_PREVIOUS_CRIMES = 50  # dataset mean, used if caller doesn't supply real historical count

# Column order must match what the model was trained on
FEATURE_ORDER = [
    "area", "day", "hour", "month",
    "crime_type", "previous_crimes", "population_density", "weather",
]


class UnseenLabelError(Exception):
    """Raised when an input value wasn't seen during model training."""
    def __init__(self, field: str, value: str, valid_values: list):
        self.field = field
        self.value = value
        self.valid_values = valid_values
        super().__init__(f"Unknown {field}: '{value}'")


def _safe_transform(encoder, field_name: str, value: str):
    try:
        return encoder.transform([value])[0]
    except ValueError:
        raise UnseenLabelError(field_name, value, list(encoder.classes_))


def predict_crime(data: dict) -> dict:
    now = datetime.now()

    raw_area = data["area"]
    weather = data.get("weather", DEFAULT_WEATHER)
    hour = data.get("hour", now.hour)
    month = data.get("month", now.month)
    previous_crimes = data.get("previous_crimes", DEFAULT_PREVIOUS_CRIMES)
    population_density = data.get(
        "population_density",
        AREA_POPULATION_DENSITY.get(raw_area, DEFAULT_POPULATION_DENSITY),
    )

    row = {
        "area": _safe_transform(area_encoder, "area", raw_area),
        "day": _safe_transform(day_encoder, "day", data["day"]),
        "hour": hour,
        "month": month,
        "crime_type": _safe_transform(crime_encoder, "crime_type", data["crime_type"]),
        "previous_crimes": previous_crimes,
        "population_density": population_density,
        "weather": _safe_transform(weather_encoder, "weather", weather),
    }

    df = pd.DataFrame([row])[FEATURE_ORDER]

    prediction = model.predict(df)[0]
    probability = model.predict_proba(df)
    score = float(max(probability[0]) * 100)

    return {
        "risk_level": RISK_LEVELS[prediction],
        "risk_score": round(score, 2),
        "context_used": {
            "hour": hour,
            "month": month,
            "weather": weather,
            "previous_crimes": previous_crimes,
            "population_density": population_density,
        },
    }

def calculate_distance(lat1, lon1, lat2, lon2):
    # Haversine formula in meters
    R = 6371e3
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)
    a = math.sin(delta_phi/2.0)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda/2.0)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    return R * c

def find_optimal_camera_placements(cluster_coords, coverage_radius=150, max_cameras=5):
    """
    Solves a Greedy Set-Covering Problem.
    Selects multiple optimal locations until all crimes are covered or max_cameras is reached.
    """
    min_lat, min_lon = np.min(cluster_coords, axis=0)
    max_lat, max_lon = np.max(cluster_coords, axis=0)
    
    # 10x10 Grid over bounding box
    lat_steps = np.linspace(min_lat, max_lat, 10)
    lon_steps = np.linspace(min_lon, max_lon, 10)
    candidates = [(lat, lon) for lat in lat_steps for lon in lon_steps]
    
    # Convert numpy arrays to list of tuples for easier removal
    uncovered_crimes = [(float(c[0]), float(c[1])) for c in cluster_coords]
    selected_cameras = []
    
    while uncovered_crimes and len(selected_cameras) < max_cameras:
        best_candidate = None
        best_covered_crimes = []
        
        for cand_lat, cand_lon in candidates:
            covered = []
            for c_lat, c_lon in uncovered_crimes:
                if calculate_distance(cand_lat, cand_lon, c_lat, c_lon) <= coverage_radius:
                    covered.append((c_lat, c_lon))
            
            if len(covered) > len(best_covered_crimes):
                best_covered_crimes = covered
                best_candidate = (cand_lat, cand_lon)
                
        if not best_candidate or len(best_covered_crimes) == 0:
            break
            
        selected_cameras.append({
            "latitude": float(best_candidate[0]),
            "longitude": float(best_candidate[1]),
            "crimes_covered": len(best_covered_crimes)
        })
        
        # Remove covered crimes
        uncovered_crimes = [c for c in uncovered_crimes if c not in best_covered_crimes]
        
    return selected_cameras

def analyze_hotspots(crimes, cameras):
    if not crimes:
        return {"hotspots": [], "blind_spots": []}
        
    coords = np.array([[c.latitude, c.longitude] for c in crimes])
    
    # DBSCAN: eps roughly 0.01 degrees (~1km), min_samples=3
    db = DBSCAN(eps=0.01, min_samples=3).fit(coords)
    labels = db.labels_
    
    hotspots = []
    blind_spots = []
    
    unique_labels = set(labels)
    for k in unique_labels:
        if k == -1:
            continue # Noise
            
        cluster_mask = (labels == k)
        cluster_coords = coords[cluster_mask]
        
        # Center of cluster
        center_lat = np.mean(cluster_coords[:, 0])
        center_lon = np.mean(cluster_coords[:, 1])
        incident_count = len(cluster_coords)
        
        hotspot = {
            "latitude": float(center_lat),
            "longitude": float(center_lon),
            "incident_count": int(incident_count),
            "radius": 400
        }
        hotspots.append(hotspot)
        
        # Check blind spot
        is_blind = True
        for cam in cameras:
            dist = calculate_distance(center_lat, center_lon, cam.latitude, cam.longitude)
            if dist < 800: # If a camera is within 800m, it's not a blind spot
                is_blind = False
                break
                
        if is_blind:
            optimal_cams = find_optimal_camera_placements(cluster_coords, coverage_radius=150, max_cameras=5)
            
            hotspot["priority_score"] = int(incident_count * 10)
            hotspot["optimal_cameras"] = optimal_cams
            blind_spots.append(hotspot)
            
    return {"hotspots": hotspots, "blind_spots": blind_spots}