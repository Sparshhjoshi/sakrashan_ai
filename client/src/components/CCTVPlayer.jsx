// C:\PoliceAI-Command-Center\client\src\components\CCTVPlayer.jsx
import { useState, useEffect, useRef } from "react";
import { Radio, Maximize2, Minimize2 } from "lucide-react";
import * as tf from "@tensorflow/tfjs";
import * as cocossd from "@tensorflow-models/coco-ssd";
import API from "../services/api";


const CCTVPlayer = ({ camera }) => {

  const [time, setTime] = useState(new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [model, setModel] = useState(null);
  const [threatDetected, setThreatDetected] = useState(false);
  const lastAlertTime = useRef(0);

  useEffect(() => {
    if (camera?.streamUrl === "webcam") {
      cocossd.load().then(loadedModel => {
        setModel(loadedModel);
        console.log("COCO-SSD Model Loaded!");
      }).catch(err => console.error("Error loading model", err));
      
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(err => console.error("Error accessing webcam:", err));
    }
  }, [camera?.streamUrl]);

  useEffect(() => {
    let interval;
    if (model && videoRef.current && camera?.streamUrl === "webcam") {
      interval = setInterval(async () => {
        if (videoRef.current.readyState >= 2) {
          const predictions = await model.detect(videoRef.current);
          const persons = predictions.filter(p => p.class === "person" && p.score > 0.5);
          let alertType = null;
          let highestConfidence = 0;
          let isHighRisk = false;

          // 1. Weapon Detection
          const weapon = predictions.find(p => ["cell phone", "knife", "bottle"].includes(p.class));
          if (weapon && weapon.score > 0.4) {
            alertType = `Weapon Detected (${weapon.class})`;
            highestConfidence = weapon.score;
            isHighRisk = true;
          } 
          // 2. Fight Detection (2+ people very close together)
          else if (persons.length >= 2) {
            const [p1, p2] = persons;
            // Calculate distance between the center of their bounding boxes
            const center1 = p1.bbox[0] + p1.bbox[2] / 2;
            const center2 = p2.bbox[0] + p2.bbox[2] / 2;
            const distance = Math.abs(center1 - center2);
            
            if (distance < 250) { // If they are very close
              alertType = "Physical Altercation Detected";
              highestConfidence = (p1.score + p2.score) / 2;
              isHighRisk = true;
            }
          } 
          
          if (alertType) {
            // Only flash the massive red warning for high-risk threats
            if (isHighRisk) {
              setThreatDetected(true);
              setTimeout(() => setThreatDetected(false), 3000);
            }
            
            const now = Date.now();
            if (now - lastAlertTime.current > 10000) { // 10 second cooldown
              lastAlertTime.current = now;
              API.post("/alert", {
                type: alertType,
                location: camera.location,
                confidence: Math.round(highestConfidence * 100),
                source: "CCTV"
              }).catch(err => console.error("Failed to send alert", err));
            }
          }
        }
      }, 1000); // Check every 1 second
    }
    return () => clearInterval(interval);
  }, [model, camera?.streamUrl, camera?.location]);


  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => clearInterval(timer);

  }, []);



  useEffect(() => {

    const handleFsChange = () => {
      setIsFullscreen(
        document.fullscreenElement === containerRef.current
      );
    };


    document.addEventListener(
      "fullscreenchange",
      handleFsChange
    );


    return () =>
      document.removeEventListener(
        "fullscreenchange",
        handleFsChange
      );

  }, []);



  const toggleFullscreen = () => {

    if (!document.fullscreenElement) {

      containerRef.current?.requestFullscreen?.();

    } else {

      document.exitFullscreen?.();

    }

  };



  if (!camera) {
    return (
      <div className="bg-slate-900 text-white p-5 rounded-xl">
        No camera selected
      </div>
    );
  }



  const isOnline = camera.status === "online";



  return (

    <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-800">


      {/* Camera Header */}

      <div className="flex items-center justify-between px-3 py-2">

        <h2 className="font-bold text-white text-sm tracking-wide">
          {camera.cameraName}
        </h2>


        <div className="flex items-center gap-1.5">

          <span
            className={`h-2 w-2 rounded-full ${
              isOnline
                ? "bg-green-400 animate-pulse"
                : "bg-slate-600"
            }`}
          />


          <span
            className={`text-xs uppercase ${
              isOnline
                ? "text-green-400"
                : "text-slate-500"
            }`}
          >
            {camera.status}
          </span>


        </div>

      </div>





      {/* Video Area */}

      <div
        ref={containerRef}
        className={`relative bg-black group ${
          isFullscreen
            ? "h-screen w-screen"
            : "h-[260px] md:h-[280px]"
        }`}
      >


        {
          camera.streamUrl === "webcam" ? (

            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-cover"
            />

          ) : camera.streamUrl ? (

            <video
              src={camera.streamUrl}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
            />

          ) : (

            <div className="h-full w-full flex items-center justify-center text-slate-500 text-sm">

              Waiting for CCTV stream...

            </div>

          )
        }




        {/* CCTV Effects */}

        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_60px_20px_rgba(0,0,0,0.6)]" />

        {threatDetected && (
          <div className="absolute inset-0 border-4 border-red-500 animate-pulse z-10 pointer-events-none flex items-center justify-center">
            <div className="bg-red-600/90 text-white font-bold px-6 py-2 rounded-lg tracking-widest text-lg shadow-2xl">
              THREAT DETECTED
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 opacity-[0.06] bg-[repeating-linear-gradient(0deg,#fff_0px,transparent_1px,transparent_3px)]" />






        {/* REC */}

        <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-2 py-1 rounded">

          <Radio
            size={12}
            className="text-red-500 animate-pulse"
          />

          <span className="text-red-500 text-xs font-mono tracking-wider">
            REC
          </span>

        </div>






        {/* Time */}

        <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm px-2 py-1 rounded">

          <span className="text-white text-xs font-mono">

            {time.toLocaleTimeString(
              "en-IN",
              {
                hour12:false
              }
            )}

          </span>

        </div>






        {/* Location */}

        <div className="absolute bottom-2 left-2 bg-black/50 backdrop-blur-sm px-2 py-1 rounded">

          <span className="text-slate-300 text-xs font-mono">

            {camera.location}

          </span>

        </div>







        {/* Fullscreen */}

        <button

          onClick={toggleFullscreen}

          className="absolute bottom-2 right-2 bg-black/50 backdrop-blur-sm p-1.5 rounded hover:bg-black/80 transition-colors cursor-pointer"

          title={
            isFullscreen
              ? "Exit fullscreen"
              : "Fullscreen"
          }

        >

          {
            isFullscreen ?

            (
              <Minimize2
                size={14}
                className="text-slate-300"
              />
            )

            :

            (
              <Maximize2
                size={14}
                className="text-slate-300"
              />
            )
          }


        </button>



      </div>


    </div>

  );

};


export default CCTVPlayer;