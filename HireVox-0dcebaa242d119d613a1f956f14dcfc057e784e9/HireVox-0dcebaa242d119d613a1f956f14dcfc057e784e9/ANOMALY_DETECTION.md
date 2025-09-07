# AI Interview Anomaly Detection System

This system uses face-api.js to detect anomalies during AI interviews, ensuring interview integrity by monitoring for unusual activities such as multiple people, objects, or inappropriate positioning.

## Features

- **Multiple Face Detection**: Detects when more than one person is in the camera frame
- **Presence Monitoring**: Alerts when the interviewee leaves the camera view
- **Position Tracking**: Monitors if the interviewee is properly centered in the frame
- **Real-time Alerts**: Provides immediate feedback for anomalies
- **Violation Limits**: Automatically terminates interview after reaching violation threshold (default: 2)
- **Tab Switching Detection**: Already implemented - monitors for tab switching behavior

## Components

### 1. `useFaceDetection` Hook (`/hooks/useFaceDetection.js`)

A custom React hook that handles:

- Loading face-api.js models
- Real-time face detection from video stream
- Anomaly analysis and classification
- Callback management for detected violations

**Parameters:**

- `videoRef`: Reference to video element
- `options.enableDetection`: Boolean to enable/disable detection
- `options.detectionInterval`: Milliseconds between detections (default: 1000)
- `options.maxAnomalies`: Maximum violations before triggering action (default: 2)
- `options.onAnomalyDetected`: Callback for individual anomalies
- `options.onMaxAnomaliesReached`: Callback when limit is reached
- `options.enableDebugCanvas`: Show visual debugging overlay

**Returns:**

- `isModelLoaded`: Boolean indicating if models are ready
- `faceDetections`: Array of current face detections
- `anomalies`: Array of all detected anomalies
- `anomalyCount`: Count of significant anomalies
- `canvasRef`: Reference for debug visualization

### 2. `AnomalyDetector` Component (`/components/AnomalyDetector.jsx`)

React component that provides:

- Camera setup and management
- Visual status indicators
- Real-time anomaly notifications
- Warning history display
- Debug visualization (when enabled)

**Props:**

- `onAnomalyLimitReached`: Callback when violation limit is reached
- `isInterviewActive`: Boolean to start/stop monitoring
- `maxAnomalies`: Maximum violations threshold (default: 2)
- `enableDebugMode`: Show debug information and canvas

## Anomaly Types

### High Severity

- **Multiple Faces**: More than one person detected in frame
  - Triggers immediate warning
  - Counts toward violation limit

### Medium Severity

- **No Face**: Interviewee not visible in camera
  - Triggers warning to return to view
  - Counts toward violation limit

### Low Severity

- **Face Position**: Interviewee too far from center
  - Triggers positioning guidance
  - Does not count toward violation limit

## Installation & Setup

### 1. Install Dependencies

The required packages are already in package.json:

```json
{
  "face-api.js": "^0.22.2"
}
```

### 2. Download AI Models

Run the setup script to download required face-api.js models:

```bash
npm run setup
```

Or manually:

```bash
npm run download-models
```

This downloads models to `/public/models/`:

- Tiny Face Detector (lightweight, fast detection)
- Face Landmarks (68-point facial landmarks)
- Face Recognition (face encoding)
- Face Expression (emotion detection)

### 3. Integration

The system is already integrated into the interview start page:

```jsx
import AnomalyDetector from "@/components/AnomalyDetector";

// In your interview component
<AnomalyDetector
  onAnomalyLimitReached={handleAnomalyViolation}
  isInterviewActive={interviewStarted}
  maxAnomalies={2}
  enableDebugMode={false}
/>;
```

## Usage

### During Interview

1. **Starting Interview**: Anomaly detection automatically begins when interview starts
2. **Real-time Monitoring**: System continuously monitors video stream every 2 seconds
3. **Immediate Feedback**: Users receive toast notifications for violations
4. **Status Display**: Visual indicator shows current monitoring status
5. **Automatic Termination**: Interview ends after 2 significant violations

### Status Indicators

- 🟢 **Monitoring**: All clear, normal operation
- 🟡 **Warning**: Some violations detected, monitoring continues
- 🔴 **Violated**: Maximum violations reached, interview terminated
- ⚫ **Inactive**: Detection not running
- 🔴 **Error**: Camera access issues

## Configuration

### Adjusting Sensitivity

Edit the detection parameters in `useFaceDetection.js`:

```javascript
// Detection frequency (milliseconds)
detectionInterval: 2000, // Check every 2 seconds

// Position sensitivity
const maxDistance = Math.min(video.videoWidth, video.videoHeight) * 0.3;

// Violation threshold
maxAnomalies: 2 // Terminate after 2 violations
```

### Debug Mode

Enable debug mode to see face detection overlay:

```jsx
<AnomalyDetector
  enableDebugMode={true} // Shows detection canvas and stats
/>
```

## Security Considerations

### Privacy

- Video processing is done locally in the browser
- No video data is transmitted to external servers
- Only anomaly metadata is logged for review

### Performance

- Uses TinyFaceDetector for optimal performance
- Configurable detection intervals to balance accuracy vs. performance
- Automatic canvas cleanup and memory management

### Reliability

- Graceful handling of camera access issues
- Fallback behavior when models fail to load
- Comprehensive error logging and user feedback

## Troubleshooting

### Common Issues

1. **Camera Permission Denied**

   - Ensure browser has camera permissions
   - Check system privacy settings
   - Try refreshing the page

2. **Models Not Loading**

   - Run `npm run download-models` to re-download
   - Check `/public/models/` directory exists
   - Verify network connectivity during initial setup

3. **False Positives**

   - Adjust position sensitivity in detection logic
   - Increase detection interval for less frequent checks
   - Consider lighting conditions and camera quality

4. **Performance Issues**
   - Increase detection interval (default: 2000ms)
   - Reduce video resolution in camera constraints
   - Disable debug mode in production

### Debug Information

Enable debug mode to see:

- Real-time face detection overlay
- Detection statistics
- Model loading status
- Anomaly classification details

## Future Enhancements

### Planned Features

- **Object Detection**: Identify unauthorized objects (phones, papers, etc.)
- **Audio Anomalies**: Detect background voices or suspicious sounds
- **Gaze Tracking**: Monitor if interviewee is looking at screen
- **Lighting Analysis**: Detect unusual lighting changes
- **Background Analysis**: Identify inappropriate backgrounds

### Integration Possibilities

- **Analytics Dashboard**: Aggregate anomaly data across interviews
- **ML Training**: Use anomaly data to improve detection accuracy
- **Custom Rules**: Allow admins to configure specific violation types
- **Reporting**: Generate detailed security reports for HR teams

## API Reference

### Hook Usage

```javascript
const {
  isModelLoaded,
  faceDetections,
  anomalies,
  anomalyCount,
  canvasRef,
  resetAnomalies,
} = useFaceDetection(videoRef, {
  enableDetection: true,
  detectionInterval: 2000,
  maxAnomalies: 2,
  onAnomalyDetected: (anomaly, count) => {
    console.log("Anomaly:", anomaly.type, "Count:", count);
  },
  onMaxAnomaliesReached: (count, allAnomalies) => {
    console.log("Max violations reached:", count);
  },
});
```

### Anomaly Object Structure

```javascript
{
  type: 'multiple_faces' | 'no_face' | 'face_position',
  message: 'Human-readable description',
  timestamp: 1234567890123,
  severity: 'high' | 'medium' | 'low',
  count?: 2, // For multiple_faces
  // Additional metadata based on type
}
```

This system provides comprehensive anomaly detection while maintaining user privacy and system performance. The modular design allows for easy customization and extension based on specific interview requirements.
