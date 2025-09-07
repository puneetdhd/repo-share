"use client";
import { useEffect, useRef, useState, useCallback } from "react";

import { toast } from "sonner";
import { AlertTriangle, Eye, Camera, Users } from "lucide-react";
import useFaceDetection from "@/hooks/useFaceDetection";

const AnomalyDetector = ({
  onAnomalyLimitReached,
  onInterviewComplete,
  isInterviewActive = false,
  maxAnomalies = 2,
  enableDebugMode = false,
  vapiClient = null,
}) => {
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [warnings, setWarnings] = useState([]);

  const handleAnomalyDetected = (anomaly, totalCount) => {
    console.log("Anomaly detected:", anomaly);

    const warningMessage = getAnomalyMessage(anomaly);
    setWarnings((prev) => [...prev, { ...anomaly, message: warningMessage }]);

    // Show toast notification
    if (anomaly.severity === "high") {
      toast.error(`⚠️ ${warningMessage}`);
    } else if (anomaly.severity === "medium") {
      toast.warning(`⚠️ ${warningMessage}`);
    }
  };

  const endVapiMeeting = async () => {
    if (vapiClient) {
      try {
        // First leave the meeting gracefully
        await vapiClient.leave();
        // Then destroy the client to clean up resources
        await vapiClient.destroy();
      } catch (error) {
        console.error("Error ending VAPI meeting:", error);
      }
    }
  };

  const handleMaxAnomaliesReached = useCallback(
    async (count, allAnomalies) => {
      console.log("Maximum anomalies reached:", count);

      // First, end the VAPI meeting gracefully
      await endVapiMeeting();

      // Then stop the camera and clean up
      stopCamera();

      // Show termination message
      toast.error(
        `Interview terminated: Too many anomalies detected (${count}/${maxAnomalies})`
      );

      // Notify parent components
      onAnomalyLimitReached?.(count, allAnomalies);

      // Complete the interview after a short delay to ensure messages are shown
      setTimeout(() => {
        onInterviewComplete?.({
          reason: "anomaly_limit_reached",
          anomalyCount: count,
          anomalies: allAnomalies,
          timestamp: new Date().toISOString(),
        });
      }, 2000);
    },
    [maxAnomalies, onAnomalyLimitReached, onInterviewComplete]
  );

  const {
    isModelLoaded,
    faceDetections,
    anomalies,
    anomalyCount,
    canvasRef,
    resetAnomalies,
  } = useFaceDetection(videoRef, {
    enableDetection: isInterviewActive,
    detectionInterval: 2000, // Check every 2 seconds
    maxAnomalies,
    onAnomalyDetected: handleAnomalyDetected,
    onMaxAnomaliesReached: handleMaxAnomaliesReached,
    enableDebugCanvas: enableDebugMode,
  });

  const getAnomalyMessage = (anomaly) => {
    switch (anomaly.type) {
      case "multiple_faces":
        return `Multiple people detected (${anomaly.count} faces)`;
      case "no_face":
        return "Please stay in the camera view";
      case "face_position":
        return "Please position yourself in the center of the camera";
      default:
        return "Unusual activity detected";
    }
  };

  const setupCamera = async () => {
    try {
      setCameraError(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user",
        },
        audio: false, // We only need video for face detection
      });

      setStream(mediaStream);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
        };
      }
    } catch (error) {
      console.error("Error accessing camera:", error);
      setCameraError("Unable to access camera. Please check permissions.");
      toast.error("Camera access required for anomaly detection");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  // Setup camera when interview starts
  useEffect(() => {
    if (isInterviewActive) {
      setupCamera();
      resetAnomalies();
      setWarnings([]);
    } else {
      // End VAPI meeting and cleanup when interview becomes inactive
      (async () => {
        await endVapiMeeting();
        stopCamera();
      })();
    }

    // Cleanup function to ensure everything is properly cleaned up when component unmounts
    return () => {
      (async () => {
        await endVapiMeeting();
        stopCamera();
        // Reset state
        setWarnings([]);
        resetAnomalies();
      })();
    };
  }, [isInterviewActive, resetAnomalies]);

  // Get status info
  const getStatusInfo = () => {
    if (!isInterviewActive) return { status: "inactive", color: "gray" };
    if (cameraError) return { status: "error", color: "red" };
    if (!isModelLoaded) return { status: "loading", color: "yellow" };
    if (anomalies.length === 0) return { status: "monitoring", color: "green" };
    if (anomalyCount >= maxAnomalies)
      return { status: "violated", color: "red" };
    return { status: "warning", color: "orange" };
  };

  const statusInfo = getStatusInfo();

  return (
    <div className="anomaly-detector">
      {/* Video feed container - Bottom left corner */}
      <div className="fixed bottom-4 left-4 z-50" style={{ width: "240px" }}>
        <div className="relative rounded-lg overflow-hidden shadow-lg border-2 border-gray-200 bg-gray-50">
          <video
            ref={videoRef}
            className="w-full h-auto"
            style={{ aspectRatio: "4/3" }}
            autoPlay
            muted
            playsInline
          />

          {/* Overlay canvas for face detection visualization */}
          <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full pointer-events-none"
          />

          {/* Status indicator overlay */}
          <div className="absolute top-2 right-2 px-2 py-1 rounded-full bg-black bg-opacity-50">
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full bg-${statusInfo.color}-500`}
              ></div>
              <span className="text-white text-xs">
                {anomalyCount}/{maxAnomalies}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Debug view (only shown in debug mode) */}
      {enableDebugMode && (
        <div className="debug-panel bg-gray-100 p-4 rounded-lg mb-4">
          <h3 className="font-semibold mb-2">Debug View</h3>
          <div className="border border-gray-300 max-w-full h-auto">
            Debug information is overlaid on the video feed above
          </div>
        </div>
      )}

      {/* Status indicator */}
      <div className="flex items-center gap-2 text-sm">
        <div
          className={`w-2 h-2 rounded-full bg-${statusInfo.color}-500`}
        ></div>
        <span className="capitalize">
          {statusInfo.status === "inactive" && "Anomaly detection inactive"}
          {statusInfo.status === "error" && "Camera error"}
          {statusInfo.status === "loading" && "Loading detection models..."}
          {statusInfo.status === "monitoring" && "Monitoring - All clear"}
          {statusInfo.status === "warning" &&
            `Warnings detected (${anomalyCount}/${maxAnomalies})`}
          {statusInfo.status === "violated" && "Maximum violations reached"}
        </span>
      </div>

      {/* Error display */}
      {cameraError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-md text-sm mt-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4" />
            {cameraError}
          </div>
        </div>
      )}

      {/* Recent warnings */}
      {warnings.length > 0 && (
        <div className="mt-2">
          <div className="text-xs text-gray-600 mb-1">Recent warnings:</div>
          <div className="space-y-1">
            {warnings.slice(-3).map((warning, index) => (
              <div
                key={index}
                className="flex items-center gap-2 text-xs text-yellow-700 bg-yellow-50 px-2 py-1 rounded"
              >
                {warning.type === "multiple_faces" && (
                  <Users className="w-3 h-3" />
                )}
                {warning.type === "no_face" && <Eye className="w-3 h-3" />}
                {warning.type === "face_position" && (
                  <Camera className="w-3 h-3" />
                )}
                <span>{warning.message}</span>
                <span className="text-gray-500">
                  {new Date(warning.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detection stats (for debugging) */}
      {enableDebugMode && (
        <div className="mt-4 text-xs text-gray-600 space-y-1">
          <div>Model loaded: {isModelLoaded ? "✅" : "❌"}</div>
          <div>Faces detected: {faceDetections.length}</div>
          <div>Total anomalies: {anomalies.length}</div>
          <div>
            Significant anomalies: {anomalyCount}/{maxAnomalies}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnomalyDetector;
