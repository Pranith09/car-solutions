import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function CabinCoolingSimulation({ isActive }) {
  const cabinAirRef = useRef();

  // 4 Dashboard AC Vent positions
  const ventPositions = useMemo(() => [
    [-0.8, 2.45, -2.1], // Driver Left
    [-0.2, 2.45, -2.1], // Center Left
    [0.2, 2.45, -2.1],  // Center Right
    [0.8, 2.45, -2.1]   // Passenger Right
  ], []);

  // Frosty cabin air stream particles
  const airCount = 200;
  const airData = useMemo(() => {
    const pos = new Float32Array(airCount * 3);
    const ventIndex = new Uint8Array(airCount);
    const progress = new Float32Array(airCount);
    const speeds = new Float32Array(airCount);
    const spreads = new Float32Array(airCount * 3);

    for (let i = 0; i < airCount; i++) {
      ventIndex[i] = i % 4;
      progress[i] = Math.random();
      speeds[i] = 0.35 + Math.random() * 0.45;
      spreads[i * 3] = (Math.random() - 0.5) * 0.4;
      spreads[i * 3 + 1] = (Math.random() - 0.5) * 0.3;
      spreads[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
    }
    return { pos, ventIndex, progress, speeds, spreads };
  }, [airCount]);

  useFrame((state, delta) => {
    if (!isActive) return;

    const time = state.clock.elapsedTime;

    if (cabinAirRef.current) {
      const positions = cabinAirRef.current.geometry.attributes.position.array;

      for (let i = 0; i < airCount; i++) {
        airData.progress[i] += delta * airData.speeds[i];
        if (airData.progress[i] > 1.0) airData.progress[i] = 0;

        const p = airData.progress[i];
        const vent = ventPositions[airData.ventIndex[i]];

        // Air streams blow backward (+Z into cabin), gently descending and circulating around seats
        const flowZ = vent[2] + p * 3.8;
        const flowY = vent[1] - Math.sin(p * Math.PI * 0.5) * 0.5 + airData.spreads[i * 3 + 1] * p;
        const flowX = vent[0] + airData.spreads[i * 3] * p * 1.5 + Math.sin(time * 2 + i) * 0.08 * p;

        positions[i * 3] = flowX;
        positions[i * 3 + 1] = flowY;
        positions[i * 3 + 2] = flowZ;
      }
      cabinAirRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  if (!isActive) return null;

  return (
    <group>
      {/* 1. DASHBOARD AC AIR VENTS */}
      {ventPositions.map((vPos, idx) => (
        <group key={idx} position={vPos}>
          <mesh>
            <boxGeometry args={[0.16, 0.08, 0.04]} />
            <meshStandardMaterial color="#1a1e24" metalness={0.8} />
          </mesh>
          {/* Vent Air Grid Slats */}
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.14, 0.06]} />
            <meshBasicMaterial color="#00e5ff" wireframe />
          </mesh>
        </group>
      ))}

      {/* 2. FROSTY CABIN LAMINAR AIRFLOW STREAM PARTICLES */}
      <points ref={cabinAirRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={airCount}
            array={airData.pos}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial 
          size={0.16} 
          color="#a0e8ff" 
          transparent 
          opacity={0.75} 
          blending={THREE.AdditiveBlending} 
          depthWrite={false} 
        />
      </points>
    </group>
  );
}
