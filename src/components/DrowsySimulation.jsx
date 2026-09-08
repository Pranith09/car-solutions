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
  const hapticRingRef1 = useRef();
  const hapticRingRef2 = useRef();
  const alertLightRef = useRef();
  const irScanLineRef = useRef();

  // Ray target from steering column to driver face
  const facePos = useMemo(() => {
    return [dummyPosition[0], dummyPosition[1] + 0.6, dummyPosition[2]];
  }, [dummyPosition]);

  // Compute direction and orientation for IR Camera Cone
  const { coneLength, conePosition, coneRotation } = useMemo(() => {
    const v1 = new THREE.Vector3(...sensorPosition);
    const v2 = new THREE.Vector3(...facePos);
    const len = v1.distanceTo(v2);
    const mid = new THREE.Vector3().addVectors(v1, v2).multiplyScalar(0.5);

    // Orientation looking from sensor to face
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

  useFrame((state) => {
    if (!isActive) return;

    const time = state.clock.elapsedTime;
    const cycleTime = (time * 0.4) % 6.0; // 6-second fatigue cycle

    // Fatigue Timeline:
    // 0.0s - 2.5s: Normal Driving (Attentive)
    // 2.5s - 4.5s: Drowsiness onset (Head nodding down, eyes closing)
    // 4.5s - 6.0s: EMERGENCY ALERT (Haptic steering vibration, buzzer flash, head snaps up)

    let isNodding = false;
    let isAlarm = false;
    let nodAngle = 0;

    if (cycleTime < 2.5) {
      nodAngle = 0.05 * Math.sin(time * 1.5);
    } else if (cycleTime < 4.5) {
      isNodding = true;
      const progress = (cycleTime - 2.5) / 2.0;
      nodAngle = progress * 0.45; // Head nods down 25 degrees
    } else {
      isAlarm = true;
      // Head abruptly snaps back upright
      nodAngle = Math.max(0, 0.45 - (cycleTime - 4.5) * 2.0);
    }

    if (onDrowsyUpdate) {
      onDrowsyUpdate({ isNodding, isAlarm, nodAngle });
    }

    // IR Scanning Beam Sweep Animation
    if (irConeRef.current) {
      const scanColor = isAlarm ? '#ff1133' : (isNodding ? '#ffaa00' : '#00e5ff');
      irConeRef.current.material.color.set(scanColor);
      irConeRef.current.material.opacity = isAlarm ? 0.45 + Math.sin(time * 25) * 0.25 : 0.22;
    }

    if (irScanLineRef.current) {
      irScanLineRef.current.position.y = (Math.sin(time * 6) * 0.5) * coneLength;
    }

    // Haptic Steering Vibration Shockwave Rings
    if (hapticRingRef1.current && hapticRingRef2.current) {
      if (isAlarm) {
        const pulse1 = (time * 5) % 1.0;
        const pulse2 = (time * 5 + 0.5) % 1.0;
        hapticRingRef1.current.scale.setScalar(1.0 + pulse1 * 1.2);
        hapticRingRef1.current.material.opacity = 1.0 - pulse1;
        hapticRingRef2.current.scale.setScalar(1.0 + pulse2 * 1.2);
        hapticRingRef2.current.material.opacity = 1.0 - pulse2;
      } else {
        hapticRingRef1.current.material.opacity = 0;
        hapticRingRef2.current.material.opacity = 0;
      }
    }

    if (alertLightRef.current) {
      alertLightRef.current.intensity = isAlarm ? 4.0 + Math.sin(time * 30) * 3.0 : 0;
    }
  });

  if (!isActive) return null;

  return (
    <group>
      {/* 1. IR EYE-TRACKING CAMERA HARDWARE ON STEERING COLUMN */}
      <group position={sensorPosition}>
        <mesh rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.18, 0.08, 0.12]} />
          <meshStandardMaterial color="#1a1c22" metalness={0.9} roughness={0.1} />
        </mesh>
        {/* Dual Infrared Emitter Lenses */}
        <mesh position={[-0.05, 0.02, 0.06]}>
          <cylinderGeometry args={[0.02, 0.02, 0.02, 16]} rotation={[Math.PI / 2, 0, 0]} />
          <meshBasicMaterial color="#00e5ff" />
        </mesh>
        <mesh position={[0.05, 0.02, 0.06]}>
          <cylinderGeometry args={[0.02, 0.02, 0.02, 16]} rotation={[Math.PI / 2, 0, 0]} />
          <meshBasicMaterial color="#00e5ff" />
        </mesh>
      </group>

      {/* 2. IR FACIAL EYE-TRACKING SCAN CONE */}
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
        {/* Scanning Sweep Plane */}
        <mesh ref={irScanLineRef}>
          <ringGeometry args={[0.05, 0.35, 24]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 3. STEERING WHEEL HAPTIC VIBRATION SHOCKWAVE RINGS */}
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

      {/* 4. EMERGENCY ALERT COCKPIT STROBE */}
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
