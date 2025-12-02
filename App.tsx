import React, { useState, useEffect, useRef } from 'react';
import ParticleScene from './components/ParticleScene';
import Controls from './components/Controls';
import { HandTrackingService } from './services/handTracking';
import { ParticleShape, HandData } from './types';

const App: React.FC = () => {
  const [shape, setShape] = useState<ParticleShape>(ParticleShape.Sphere);
  const [color, setColor] = useState<string>('#4fd1c5'); // Teal default
  const [status, setStatus] = useState<string>('Initializing Model...');
  
  // Hand Data State
  const [handData, setHandData] = useState<HandData>({
    leftHand: { present: false, wrist: { x: 0, y: 0, z: 0 }, closed: 0 },
    rightHand: { present: false, wrist: { x: 0, y: 0, z: 0 }, closed: 0 },
    distance: 0
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const handTrackerRef = useRef<HandTrackingService | null>(null);

  useEffect(() => {
    // Initialize Camera and Tracker
    const init = async () => {
      // Setup Camera
      if (videoRef.current) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480 } 
          });
          videoRef.current.srcObject = stream;
          await new Promise((resolve) => {
            if (videoRef.current) videoRef.current.onloadedmetadata = resolve;
          });
          videoRef.current.play();
        } catch (e) {
          setStatus('Camera Error');
          console.error(e);
          return;
        }
      }

      // Setup Tracker
      handTrackerRef.current = new HandTrackingService((results) => {
        processResults(results);
      });
      
      setStatus('Loading Model...');
      await handTrackerRef.current.initialize();
      
      if (videoRef.current) {
        handTrackerRef.current.start(videoRef.current);
        setStatus('Tracking');
      }
    };

    init();

    return () => {
      if (handTrackerRef.current) {
        handTrackerRef.current.stop();
      }
    };
  }, []);

  // Process MediaPipe results
  const processResults = (results: any) => {
    if (!results.landmarks) return;

    const newHandData: HandData = {
      leftHand: { present: false, wrist: { x: 0, y: 0, z: 0 }, closed: 0 },
      rightHand: { present: false, wrist: { x: 0, y: 0, z: 0 }, closed: 0 },
      distance: 0
    };

    // MediaPipe Hands often swaps handedness in mirrored video, 
    // but here we just care that we have up to two hands.
    // For simplicity, if 1 hand, it's right. If 2, we assign based on x.
    
    const landmarks = results.landmarks;
    if (landmarks.length > 0) {
      // Identify hands
      let h1 = landmarks[0];
      let h2 = landmarks.length > 1 ? landmarks[1] : null;

      // Calculate logic for Hand 1
      const updateHand = (handPoints: any[], target: any) => {
        target.present = true;
        target.wrist = handPoints[0]; // Wrist is index 0
        
        // Calculate "closedness" (Fist)
        // Average distance from tips (4,8,12,16,20) to wrist (0)
        const tips = [4, 8, 12, 16, 20];
        let totalDist = 0;
        tips.forEach(idx => {
          const dx = handPoints[idx].x - handPoints[0].x;
          const dy = handPoints[idx].y - handPoints[0].y;
          const dz = handPoints[idx].z - handPoints[0].z;
          totalDist += Math.sqrt(dx*dx + dy*dy + dz*dz);
        });
        const avgDist = totalDist / 5;
        
        // Empirical threshold: Open hand ~0.3-0.4, Closed ~0.1-0.15 (normalized coords)
        // Map 0.15 -> 1 (closed), 0.35 -> 0 (open)
        target.closed = Math.max(0, Math.min(1, (0.35 - avgDist) * 5)); 
      };

      // Assign to left/right based on x position if two hands exist
      if (h2) {
         if (h1[0].x < h2[0].x) {
           updateHand(h1, newHandData.leftHand);
           updateHand(h2, newHandData.rightHand);
         } else {
           updateHand(h2, newHandData.leftHand);
           updateHand(h1, newHandData.rightHand);
         }
         
         // Calculate Distance between wrists
         const dx = newHandData.leftHand.wrist.x - newHandData.rightHand.wrist.x;
         const dy = newHandData.leftHand.wrist.y - newHandData.rightHand.wrist.y;
         // No Z usually reliable enough in simple 2d projection for distance
         newHandData.distance = Math.sqrt(dx*dx + dy*dy);
      } else {
        // Just one hand
        updateHand(h1, newHandData.rightHand); // Treat single as right for ease
      }
    }

    setHandData(newHandData);
  };

  return (
    <div className="w-full h-screen relative bg-black overflow-hidden font-sans">
      {/* Hidden Video for processing */}
      <video 
        ref={videoRef} 
        className="absolute top-0 left-0 opacity-0 pointer-events-none w-px h-px" 
        playsInline 
        muted 
        autoPlay 
      />
      
      <ParticleScene shape={shape} color={color} handData={handData} />
      
      <Controls 
        currentShape={shape} 
        setShape={setShape} 
        color={color} 
        setColor={setColor}
        status={status}
      />
    </div>
  );
};

export default App;
