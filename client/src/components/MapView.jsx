import { MapContainer, TileLayer, Marker, Popup, Circle, CircleMarker, useMap } from "react-leaflet";
import { useEffect } from "react";

import L from "leaflet";

import "leaflet/dist/leaflet.css";
import "leaflet.heat";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const HeatmapLayer = ({ points }) => {
  const map = useMap();

  useEffect(() => {
    if (!points || points.length === 0) return;

    // Convert to heatmap points array: [lat, lng, intensity]
    const heatLayer = L.heatLayer(points, {
      radius: 35,
      blur: 20,
      maxZoom: 17,
      gradient: { 0.4: 'blue', 0.6: 'cyan', 0.7: 'lime', 0.8: 'yellow', 1.0: 'red' }
    }).addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [map, points]);

  return null;
};

const MapView = ({ locations, hotspots = [], blindspots = [] }) => {
  const center = [26.8467, 80.9462];

  const validLocations = (locations || []).filter(
    (item) =>
      typeof item.latitude === "number" &&
      typeof item.longitude === "number"
  );

  const heatPoints = validLocations.map(loc => [
    loc.latitude, 
    loc.longitude, 
    loc.severity === 'critical' ? 1.0 : loc.severity === 'high' ? 0.8 : 0.5
  ]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <h2 className="text-white font-bold mb-4">Live Crime Map</h2>

      <div className="rounded-xl overflow-hidden">
        <MapContainer center={center} zoom={13} className="h-[350px] w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            className="map-tiles"
          />

          <HeatmapLayer points={heatPoints} />

          {validLocations.map((item) => (
            <Marker key={item._id} position={[item.latitude, item.longitude]}>
              <Popup>
                <div>
                  <b>{item.crimeType}</b>
                  <br />
                  Severity: {item.severity}
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Render DBSCAN Hotspots */}
          {hotspots.map((hotspot, idx) => (
            <Circle
              key={`hotspot-${idx}`}
              center={[hotspot.latitude, hotspot.longitude]}
              radius={hotspot.radius}
              pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.3 }}
            >
              <Popup>
                <b>Crime Hotspot</b><br/>
                Incidents in cluster: {hotspot.incident_count}
              </Popup>
            </Circle>
          ))}

          {/* Render Surveillance Blind Spots & Optimal Camera Placement */}
          {blindspots.map((spot, idx) => (
            <div key={`blindspot-container-${idx}`}>
              <Circle
                center={[spot.latitude, spot.longitude]}
                radius={spot.radius}
                pathOptions={{ color: 'orange', fillColor: 'orange', fillOpacity: 0.6, dashArray: '5, 5' }}
                className="animate-pulse"
              >
                <Popup>
                  <b className="text-orange-500">SURVEILLANCE BLIND SPOT!</b><br/>
                  Incidents in cluster: {spot.incident_count}<br/>
                  Priority Score: {spot.priority_score}<br/>
                </Popup>
              </Circle>
              
              {/* MCLP Optimal Camera Placement Markers (Multiple) */}
              {spot.optimal_cameras && spot.optimal_cameras.map((cam, camIdx) => (
                <CircleMarker 
                  key={`opt-cam-${idx}-${camIdx}`}
                  center={[cam.latitude, cam.longitude]}
                  radius={10}
                  pathOptions={{ color: 'white', fillColor: '#22c55e', fillOpacity: 1, weight: 3 }}
                >
                  <Popup>
                    <b className="text-green-500">OPTIMAL CCTV PLACEMENT #{camIdx + 1}</b><br/>
                    Coordinates: {cam.latitude.toFixed(4)}, {cam.longitude.toFixed(4)}<br/>
                    <i>Crimes Covered within 150m: {cam.crimes_covered}</i>
                  </Popup>
                </CircleMarker>
              ))}
            </div>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapView;