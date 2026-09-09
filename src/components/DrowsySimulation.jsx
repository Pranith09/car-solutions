import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function DrowsySimulation({
  isActive,
  sensorPosition = [1.25, 2.85, -1.9],
  dummyPosition = [1.3, 2.4, -0.3],
  onDrowsyUpdate
}) {
  const irConeRef = useRef();
  const irScanLineRef = useRef();
  const hapticRingRef1 = useRef();
  const hapticRingRef2 = useRef();
  const alertLightRef = useRef();
  const leftLaneRef = useRef();
  const rightLaneRef = useRef();
  const brakeCalipersRef = useRef();

  // Face position
  const facePos = useMemo(() => {
    return [dummyPosition[0], dummyPosition[1] + 0.6, dummyPosition[2]];
  }, [dummyPosition]);

  // Compute orientation for IR Eye-Tracking Sensor Cone
  const { coneLength, conePosition, coneRotation } = useMemo(() => {
    const v1 = new THREE.Vector3(...sensorPosition);
    const v2 = new THREE.Vector3(...facePos);
    const len = v1.distanceTo(v2);
    const mid = new THREE.Vector3().addVectors(v1, v2).multiplyScalar(0.5);

    const dir = new THREE.Vector3().subVectors(v2, v1).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
    const euler = new THREE.Euler().setFromQuaternion(quat);

    return {
      coneLength: len,
      conePosition: [mid.x, mid.y, mid.z],
      coneRotation: [euler.x, euler.y, euler.z]
    };
  }, [sensorPosition, facePos]);

  // 4 Wheel Caliper Positions for AEB Braking visualization
  const wheelCalipers = useMemo(() => [
    [-1.7, 0.45, -3.8], // Front Left
    [1.7, 0.45, -3.8],  // Front Right
    [-1.7, 0.45, 3.2],  // Rear Left
    [1.7, 0.45, 3.2]   // Rear Right
  ], []);

  useFrame((state) => {
    if (!isActive) return;

    const time = state.clock.elapsedTime;
    const cycleTime = (time * 0.4) % 6.5; // 6.5-second comprehensive fatigue cycle

    // Stage 1 (0.0s - 2.5s): Attentive Driving (Cyan Biometrics, Centered)
    // Stage 2 (2.5s - 4.8s): Microsleep & Lane Drift (Head nods, Car drifts right, Yellow LKA Warning)
    // Stage 3 (4.8s - 6.5s): Active Intervention (AEB Braking, Haptic Pulse, Red Warning, Re-centering)

    let isNodding = false;
    let isAlarm = false;
    let nodAngle = 0;
    let driftOffset = 0;

    if (cycleTime < 2.5) {
      nodAngle = 0.04 * Math.sin(time * 1.5);
      driftOffset = 0;
    } else if (cycleTime < 4.8) {
      isNodding = true;
      const progress = (cycleTime - 2.5) / 2.3;
      nodAngle = progress * 0.5; // Head nods down 28 degrees
      driftOffset = progress * 0.35; // Vehicle drifts toward right lane boundary
    } else {
      isAlarm = true;
      // Head snaps upright and vehicle re-centers
      const recovery = Math.min(1.0, (cycleTime - 4.8) * 2.5);
      nodAngle = (1.0 - recovery) * 0.5;
      driftOffset = (1.0 - recovery) * 0.35;
    }

    if (onDrowsyUpdate) {
      onDrowsyUpdate({ isNodding, isAlarm, nodAngle, driftOffset });
    }

    // --- A. IR BIOMETRIC SCANNER VISUALS ---
    if (irConeRef.current) {
      const scanColor = isAlarm ? '#ff1133' : (isNodding ? '#ffaa00' : '#00e5ff');
      irConeRef.current.material.color.set(scanColor);
      irConeRef.current.material.opacity = isAlarm ? 0.45 + Math.sin(time * 25) * 0.25 : 0.22;
    }
    if (irScanLineRef.current) {
      irScanLineRef.current.position.y = (Math.sin(time * 7) * 0.5) * coneLength;
    }

    // --- B. HOLOGRAPHIC LANE KEEP ASSIST (LKA) ROAD GUIDES ---
    if (leftLaneRef.current && rightLaneRef.current) {
      if (isAlarm) {
        leftLaneRef.current.material.color.set('#ff0044');
        rightLaneRef.current.material.color.set('#ff0044');
        leftLaneRef.current.material.opacity = 0.8 + Math.sin(time * 20) * 0.2;
        rightLaneRef.current.material.opacity = 0.8 + Math.sin(time * 20) * 0.2;
      } else if (isNodding) {
        leftLaneRef.current.material.color.set('#00e5ff');
        rightLaneRef.current.material.color.set('#ffaa00'); // Right lane boundary alerted
        leftLaneRef.current.material.opacity = 0.4;
        rightLaneRef.current.material.opacity = 0.85;
      } else {
        leftLaneRef.current.material.color.set('#00e5ff');
        rightLaneRef.current.material.color.set('#00e5ff');
        leftLaneRef.current.material.opacity = 0.35;
        rightLaneRef.current.material.opacity = 0.35;
      }
    }

    // --- C. HAPTIC STEERING SHOCKWAVE PULSES ---
    if (hapticRingRef1.current && hapticRingRef2.current) {
      if (isAlarm) {
        const pulse1 = (time * 6) % 1.0;
        const pulse2 = (time * 6 + 0.5) % 1.0;
        hapticRingRef1.current.scale.setScalar(1.0 + pulse1 * 1.3);
        hapticRingRef1.current.material.opacity = 1.0 - pulse1;
        hapticRingRef2.current.scale.setScalar(1.0 + pulse2 * 1.3);
        hapticRingRef2.current.material.opacity = 1.0 - pulse2;
      } else {
        hapticRingRef1.current.material.opacity = 0;
        hapticRingRef2.current.material.opacity = 0;
      }
    }

    // --- D. AUTOMATED EMERGENCY BRAKING (AEB) GLOWING CALIPERS ---
    if (brakeCalipersRef.current) {
      brakeCalipersRef.current.children.forEach((caliper) => {
        if (isAlarm) {
          caliper.material.emissive.set('#ff1122');
          caliper.material.emissiveIntensity = 2.0 + Math.sin(time * 15) * 1.0;
        } else {
          caliper.material.emissive.set('#000000');
          caliper.material.emissiveIntensity = 0.0;
        }
      });
    }

    if (alertLightRef.current) {
      alertLightRef.current.intensity = isAlarm ? 4.5 + Math.sin(time * 25) * 3.5 : 0;
    }
  });

  if (!isActive) return null;

  return (
    <group>
      {/* 1. IR BIOMETRIC EYE-TRACKING CAMERA HARDWARE */}
      <group position={sensorPosition}>
        <mesh rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.18, 0.08, 0.12]} />
          <meshStandardMaterial color="#1a1c22" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[-0.05, 0.02, 0.06]}>
          <cylinderGeometry args={[0.02, 0.02, 0.02, 16]} rotation={[Math.PI / 2, 0, 0]} />
          <meshBasicMaterial color="#00e5ff" />
        </mesh>
        <mesh position={[0.05, 0.02, 0.06]}>
          <cylinderGeometry args={[0.02, 0.02, 0.02, 16]} rotation={[Math.PI / 2, 0, 0]} />
          <meshBasicMaterial color="#00e5ff" />
        </mesh>
      </group>

      {/* 2. IR EYE-TRACKING SCAN CONE */}
      <group position={conePosition} rotation={coneRotation}>
        <mesh ref={irConeRef}>
          <cylinderGeometry args={[0.38, 0.06, coneLength, 24, 1, true]} />
          <meshBasicMaterial 
            color="#00e5ff" 
            transparent 
            opacity={0.25} 
            side={THREE.DoubleSide} 
            depthWrite={false} 
          />
        </mesh>
        <mesh ref={irScanLineRef}>
          <ringGeometry args={[0.05, 0.35, 24]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 3. HOLOGRAPHIC LANE KEEP ASSIST (LKA) ROAD PROJECTIONS */}
      <group position={[0, -0.95, 0]}>
        {/* Left Road Lane Guide */}
        <mesh ref={leftLaneRef} position={[-2.4, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 14]} />
          <meshBasicMaterial color="#00e5ff" transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
        {/* Right Road Lane Guide */}
        <mesh ref={rightLaneRef} position={[2.4, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 14]} />
          <meshBasicMaterial color="#00e5ff" transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 4. STEERING WHEEL HAPTIC FORCE FEEDBACK RINGS */}
      <group position={[sensorPosition[0], sensorPosition[1] + 0.15, sensorPosition[2] + 0.15]} rotation={[0.5, 0, 0]}>
        <mesh ref={hapticRingRef1}>
          <ringGeometry args={[0.35, 0.38, 32]} />
          <meshBasicMaterial color="#ff1133" transparent opacity={0} side={THREE.DoubleSide} />
        </mesh>
        <mesh ref={hapticRingRef2}>
          <ringGeometry args={[0.35, 0.38, 32]} />
          <meshBasicMaterial color="#ff9900" transparent opacity={0} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 5. AUTOMATED EMERGENCY BRAKING (AEB) BRAKE CALIPERS */}
      <group ref={brakeCalipersRef}>
        {wheelCalipers.map((pos, idx) => (
          <mesh key={idx} position={pos}>
            <boxGeometry args={[0.12, 0.28, 0.22]} />
            <meshStandardMaterial color="#222" metalness={0.8} />
          </mesh>
        ))}
      </group>

      {/* 6. EMERGENCY COCKPIT ALERT STROBE */}
      <pointLight 
        ref={alertLightRef} 
        position={[sensorPosition[0], sensorPosition[1] + 0.4, sensorPosition[2]]} 
        color="#ff1133" 
        distance={3.5} 
        intensity={0} 
      />
    </group>
  );
}
