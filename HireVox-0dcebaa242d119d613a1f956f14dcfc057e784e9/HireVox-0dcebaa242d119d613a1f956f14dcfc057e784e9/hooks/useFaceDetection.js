"use client";
import { useEffect, useRef, useState, useCallback } from "react";

const useFaceDetection = (videoRef, options = {}) => {
  const [faceapi, setFaceapi] = useState(null);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [faceDetections, setFaceDetections] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [anomalyCount, setAnomalyCount] = useState(0);
  const detectionIntervalRef = useRef(null);
  const canvasRef = useRef(null);

  const {
    enableDetection = true,
    detectionInterval = 1000, // Check every 1 second
    maxAnomalies = 2,
    onAnomalyDetected = () => {},
    onMaxAnomaliesReached = () => {},
    enableDebugCanvas = false,
  } = options;

  // Load face-api.js models
  const loadModels = useCallback(async () => {
    try {
      // Dynamically import face-api.js
      const faceapiModule = await import("face-api.js");
      setFaceapi(faceapiModule);

      const MODEL_URL = "/models"; // Models are in public/models

      await Promise.all([
        faceapiModule.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapiModule.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapiModule.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        faceapiModule.nets.faceExpressionNet.loadFromUri(MODEL_URL),
      ]);

      setIsModelLoaded(true);
      console.log("Face-api.js models loaded successfully");
    } catch (error) {
      console.error("Error loading face-api.js models:", error);
    }
  }, []);

  // Analyze detections for anomalies
  const analyzeAnomalies = useCallback(
    (detections) => {
      const currentTime = Date.now();
      const newAnomalies = [];

      // Check for multiple faces (more than 1 person)
      if (detections.length > 1) {
        newAnomalies.push({
          type: "multiple_faces",
          count: detections.length,
          message: `${detections.length} faces detected`,
          timestamp: currentTime,
          severity: "high",
        });
      }

      // Check for no faces (person left the frame)
      if (detections.length === 0) {
        newAnomalies.push({
          type: "no_face",
          message: "No face detected in frame",
          timestamp: currentTime,
          severity: "medium",
        });
      }

      // Check for face position anomalies (too far from center)
      if (detections.length === 1) {
        const face = detections[0];
        const video = videoRef.current;
        if (video) {
          const videoCenterX = video.videoWidth / 2;
          const videoCenterY = video.videoHeight / 2;
          const faceCenterX =
            face.detection.box.x + face.detection.box.width / 2;
          const faceCenterY =
            face.detection.box.y + face.detection.box.height / 2;

          const distanceFromCenter = Math.sqrt(
            Math.pow(faceCenterX - videoCenterX, 2) +
              Math.pow(faceCenterY - videoCenterY, 2)
          );

          // If face is too far from center (adjust threshold as needed)
          const maxDistance =
            Math.min(video.videoWidth, video.videoHeight) * 0.3;
          if (distanceFromCenter > maxDistance) {
            newAnomalies.push({
              type: "face_position",
              message: "Face too far from center",
              timestamp: currentTime,
              severity: "low",
            });
          }
        }
      }

      // Update anomalies if any found
      if (newAnomalies.length > 0) {
        // Count high and medium severity anomalies
        const significantAnomalies = newAnomalies.filter(
          (a) => a.severity === "high" || a.severity === "medium"
        );

        if (significantAnomalies.length > 0) {
          const newAnomalyCount = anomalyCount + significantAnomalies.length;

          // Update state after all calculations
          setAnomalies((prev) => [...prev, ...newAnomalies]);
          setAnomalyCount(newAnomalyCount);

          // Call callbacks after state updates
          significantAnomalies.forEach((anomaly) => {
            onAnomalyDetected?.(anomaly, newAnomalyCount);
          });

          if (newAnomalyCount >= maxAnomalies) {
            onMaxAnomaliesReached?.(newAnomalyCount, [
              ...anomalies,
              ...newAnomalies,
            ]);
          }
        } else {
          setAnomalies((prev) => [...prev, ...newAnomalies]);
        }
      }
    },
    [
      videoRef,
      maxAnomalies,
      onAnomalyDetected,
      onMaxAnomaliesReached,
      anomalies,
    ]
  );

  // Draw detections on debug canvas
  const drawDetections = useCallback((detections) => {
    if (!canvasRef.current || !videoRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);

    // Draw face detections
    detections.forEach((detection) => {
      const { x, y, width, height } = detection.detection.box;

      // Draw bounding box
      context.strokeStyle = "#00ff00";
      context.lineWidth = 2;
      context.strokeRect(x, y, width, height);

      // Draw landmarks
      const landmarks = detection.landmarks;
      context.fillStyle = "#ff0000";
      landmarks.positions.forEach((point) => {
        context.fillRect(point.x - 1, point.y - 1, 2, 2);
      });
    });
  }, []);

  // Detect faces in video frame
  const detectFaces = useCallback(async () => {
    if (!videoRef.current || !isModelLoaded || !enableDetection || !faceapi)
      return;

    try {
      const video = videoRef.current;
      if (video.readyState !== 4) return; // Not ready

      const detections = await faceapi
        .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceExpressions();

      setFaceDetections(detections);

      // Analyze for anomalies
      analyzeAnomalies(detections);

      // Draw debug canvas if enabled
      if (enableDebugCanvas && canvasRef.current) {
        drawDetections(detections);
      }
    } catch (error) {
      console.error("Error during face detection:", error);
    }
  }, [
    videoRef,
    isModelLoaded,
    enableDetection,
    enableDebugCanvas,
    analyzeAnomalies,
    drawDetections,
  ]);

  // Start detection interval
  const startDetection = useCallback(() => {
    if (detectionIntervalRef.current) return;

    detectionIntervalRef.current = setInterval(detectFaces, detectionInterval);
  }, [detectFaces, detectionInterval]);

  // Stop detection interval
  const stopDetection = useCallback(() => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
  }, []);

  // Reset anomaly tracking
  const resetAnomalies = useCallback(() => {
    setAnomalies([]);
    setAnomalyCount(0);
  }, []);

  // Initialize models on mount
  useEffect(() => {
    loadModels();
  }, [loadModels]);

  // Start/stop detection based on enableDetection
  useEffect(() => {
    if (isModelLoaded && enableDetection) {
      startDetection();
    } else {
      stopDetection();
    }

    return () => stopDetection();
  }, [isModelLoaded, enableDetection, startDetection, stopDetection]);

  return {
    isModelLoaded,
    faceDetections,
    anomalies,
    anomalyCount,
    startDetection,
    stopDetection,
    resetAnomalies,
    canvasRef, // For debug visualization
    loadModels,
  };
};

export default useFaceDetection;
