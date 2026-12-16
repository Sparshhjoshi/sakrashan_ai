# Sarakshan (संरक्षण) - Project Presentation & Architecture Report

## 1. Project Overview & Motivation

**Introduction**
"Good morning respected faculty. We are incredibly proud to present our project, Sarakshan (संरक्षण) — an intelligent, AI-powered Command Center designed to modernize law enforcement. When we started this project, we observed that traditional policing is heavily reactive. Police forces typically respond *after* a crime has occurred, and their command centers are overwhelmed by scattered data, isolated CCTV feeds, and thousands of paper-based First Information Reports (FIRs)."

**Our Solution**
"We built Sarakshan to transition law enforcement from a reactive model to a highly proactive one. By combining Machine Learning, Computer Vision, Natural Language Processing, and Geographic Information Systems (GIS), we have unified the entire policing workflow into a single, real-time dashboard. Our system can automatically flag suspicious events on live cameras, predict where crimes are statistically likely to occur next, mathematically optimize where new cameras should be placed, and instantly query historical case files using Generative AI."

---

## 2. Algorithms Used in This Project (And Why)

When designing Sarakshan, we deliberately avoided using complex AI as a "black box." Here is the explicit breakdown of the specific algorithms we used, where they are applied, and exactly *why* we chose them over the alternatives:

*   **1. Random Forest Classifier**
    *   **Where it's used:** Crime Risk Prediction Engine.
    *   **Why we chose it:** In law enforcement, you cannot arrest someone or deploy a squad based on an unexplained 'black box' output. We chose Random Forest over Deep Learning because it handles tabular data perfectly and offers *high interpretability*. It allows us to extract "feature importance," explicitly telling officers exactly *why* an area was flagged as high risk (e.g., specific weather or historical density).

*   **2. DBSCAN (Density-Based Spatial Clustering of Applications with Noise)**
    *   **Where it's used:** Crime Hotspot Spatial Analysis.
    *   **Why we chose it:** We actively rejected standard algorithms like K-Means because K-Means assumes clusters are perfectly spherical and requires you to guess the number of clusters in advance. Crime doesn't happen in circles; it follows streets and geography. DBSCAN maps arbitrary, natural shapes of crime density perfectly and automatically filters out isolated incidents as 'noise'.

*   **3. YOLO (You Only Look Once) & ByteTrack**
    *   **Where it's used:** Real-Time CCTV Surveillance.
    *   **Why we chose it:** Live camera monitoring requires extreme speed and low latency. We selected YOLO over older R-CNN models because it frames object detection as a single regression problem, enabling exceptionally high frames-per-second (FPS). ByteTrack handles the object permanence across video frames.

*   **4. Retrieval-Augmented Generation (RAG) & Sentence Transformers**
    *   **Where it's used:** Natural Language Document Analyzer & Police Assistant.
    *   **Why we chose it:** Standard Large Language Models (LLMs) hallucinate fake information. We built a RAG pipeline that converts past FIRs into mathematical vector embeddings. When an officer asks a question, it uses *Semantic Vector Similarity* to pull actual case files and forces the LLM to generate an answer based *strictly on hard evidence*.

*   **5. Greedy Set-Covering Algorithm (MCLP Variation)**
    *   **Where it's used:** Optimal CCTV Camera Placement (Blind-Spot Analysis).
    *   **Why we chose it:** We didn't want to just guess where to put new cameras. We used a greedy Set-Covering algorithm to solve the Maximal Covering Location Problem (MCLP). It runs a mathematical grid search over unmonitored zones to iteratively place cameras at exact GPS coordinates that cover the maximum number of past crimes.

---

## 3. Individual Team Contributions

To bring this massive system to life, we divided the architecture across our team of five based on our specific domains of expertise.

### 👤 Shantanu Deb | Team Leader & Backend Developer
"As the Team Leader and Backend Developer, my primary responsibility was architecting the foundational nervous system of Sarakshan. I built the entire Node.js/Express backend server and designed the MongoDB database schemas to handle high-throughput incident reports. Because we are dealing with police data, security was paramount, so I implemented robust JWT authentication and Role-Based Access Control (RBAC). Furthermore, I developed the RESTful APIs and WebSocket infrastructure that allows all of our AI microservices (Computer Vision, ML, and NLP) to communicate with the frontend seamlessly in real-time."

### 👤 Suryansh | Computer Vision Developer
"My role was to give the system 'eyes.' I spearheaded the real-time CCTV analytics module. Instead of forcing an operator to stare at a wall of monitors, I implemented and fine-tuned YOLO and OpenCV models to continuously process live video streams. I integrated ByteTrack to maintain object permanence across frames. If my algorithms detect an anomaly—such as an unauthorized weapon or a violent altercation—my module instantly triggers a real-time socket alert to Shantanu's backend, alerting the nearest patrol unit."

### 👤 Shreya | ML & Data Science Developer
"I focused on discovering hidden patterns in the crime data. My contribution started with heavy data preprocessing, cleaning up thousands of historical crime records, and handling missing variables. I then trained and evaluated the Random Forest models that power our predictive policing engine. Additionally, I implemented the DBSCAN spatial clustering algorithms on the Python FastAPI server. My work ensures that the system doesn't just record crime, but actively anticipates it by analyzing temporal trends, weather patterns, and historical density."

### 👤 Anushka | NLP & Generative AI Developer
"My responsibility was unlocking the massive amount of unstructured data hidden inside police paperwork and FIRs. I built the Natural Language Processing pipeline. First, I integrated OCR to digitize handwritten case files. Then, I generated text embeddings using Sentence Transformers and stored them in a Vector Database. Finally, I built the 'Similar Case Search' engine and our AI Police Assistant using the RAG architecture. My contribution allows an officer to simply type, *'Show me all recent robberies involving a red motorcycle,'* and instantly receive contextualized answers backed by evidence."

### 👤 Sparsh | Frontend & GIS Developer
"I brought the entire system to life by building the Sarakshan Command Center dashboard. Using React, I developed a high-performance, dark-mode user interface designed for 24/7 control room environments. As the GIS (Geographic Information Systems) developer, I integrated `react-leaflet` to map out the physical reality of the data. I visualized Shreya's hotspots using Spatio-Temporal Kernel Density (STKDE) heatmaps, plotted the live CCTV feeds, and engineered the interactive visualizations for the Surveillance Blind-Spots and optimal camera placements. My goal was to take our team's highly complex AI calculations and present them as a beautiful, intuitive, and actionable map for the end-user."
