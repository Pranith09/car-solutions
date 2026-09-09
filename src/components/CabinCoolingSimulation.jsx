import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function CabinCoolingSimulation({ isActive }) {
  const cabinFaceAirRef = useRef();
  const cabinFloorAirRef = useRef();
  const cabinDefrostAirRef = useRef();
  const refrigerantLineRef = useRef();
  const acCompressorRef = useRef();

  // 1. 4 Dashboard Face AC Vents
  const faceVentPositions = useMemo(() => [
    [-0.8, 2.45, -2.1], // Driver Left
    [-0.2, 2.45, -2.1], // Center Left
    [0.2, 2.45, -2.1],  // Center Right
    [0.8, 2.45, -2.1]   // Passenger Right
  ], []);

  // 2. 2 Footwell Floor Vents
  const floorVentPositions = useMemo(() => [
    [-0.6, 1.4, -2.2], // Driver Footwell
    [0.6, 1.4, -2.2]   // Passenger Footwell
  ], []);

  // 3. Face Air Stream Particles
  const faceAirCount = 200;
  const faceAirData = useMemo(() => {
    const pos = new Float32Array(faceAirCount * 3);
    const ventIndex = new Uint8Array(faceAirCount);
    const progress = new Float32Array(faceAirCount);
    const speeds = new Float32Array(faceAirCount);
    const spreads = new Float32Array(faceAirCount * 3);

    for (let i = 0; i < faceAirCount; i++) {
      ventIndex[i] = i % 4;
      progress[i] = Math.random();
      speeds[i] = 0.4 + Math.random() * 0.45;
      spreads[i * 3] = (Math.random() - 0.5) * 0.35;
      spreads[i * 3 + 1] = (Math.random() - 0.5) * 0.25;
      spreads[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
    }
    return { pos, ventIndex, progress, speeds, spreads };
  }, [faceAirCount]);

  // 4. Floor Air Stream Particles
  const floorAirCount = 60;
  const floorAirData = useMemo(() => {
    const pos = new Float32Array(floorAirCount * 3);
    const progress = new Float32Array(floorAirCount);
    const speeds = new Float32Array(floorAirCount);
    for (let i = 0; i < floorAirCount; i++) {
      progress[i] = Math.random();
      speeds[i] = 0.3 + Math.random() * 0.3;
    }
    return { pos, progress, speeds };
  }, [floorAirCount]);

  // 5. Refrigeration Circuit Tube (Compressor -> Front Condenser -> Firewall Evaporator)
  const { refrigCurve, refrigGeom } = useMemo(() => {
    const compressor = new THREE.Vector3(-0.45, 2.12, -4.18);
    const condenser = new THREE.Vector3(0, 1.6, -5.9);
    const expansionValve = new THREE.Vector3(0.5, 2.3, -2.5);
    const evaporator = new THREE.Vector3(0, 2.4, -2.2);

    const curve = new THREE.CatmullRomCurve3([compressor, condenser, expansionValve, evaporator, compressor], true);
    const geom = new THREE.TubeGeometry(curve, 36, 0.025, 8, true);
    return { refrigCurve: curve, refrigGeom: geom };
  }, []);

  useFrame((state, delta) => {
    if (!isActive) return;

    const time = state.clock.elapsedTime;

    // --- A. FACE-LEVEL CRYOGENIC AIR STREAMS ---
    if (cabinFaceAirRef.current) {
      const positions = cabinFaceAirRef.current.geometry.attributes.position.array;

      for (let i = 0; i < faceAirCount; i++) {
        faceAirData.progress[i] += delta * faceAirData.speeds[i];
        if (faceAirData.progress[i] > 1.0) faceAirData.progress[i] = 0;

        const p = faceAirData.progress[i];
        const vent = faceVentPositions[faceAirData.ventIndex[i]];

        const flowZ = vent[2] + p * 3.8;
        const flowY = vent[1] - Math.sin(p * Math.PI * 0.5) * 0.45 + faceAirData.spreads[i * 3 + 1] * p;
        const flowX = vent[0] + faceAirData.spreads[i * 3] * p * 1.5 + Math.sin(time * 2.5 + i) * 0.08 * p;

        positions[i * 3] = flowX;
        positions[i * 3 + 1] = flowY;
        positions[i * 3 + 2] = flowZ;
      }
      cabinFaceAirRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // --- B. FOOTWELL FLOORBOARD COOLING STREAMS ---
    if (cabinFloorAirRef.current) {
      const positions = cabinFloorAirRef.current.geometry.attributes.position.array;

      for (let i = 0; i < floorAirCount; i++) {
        floorAirData.progress[i] += delta * floorAirData.speeds[i];
        if (floorAirData.progress[i] > 1.0) floorAirData.progress[i] = 0;

        const p = floorAirData.progress[i];
        const isLeft = i % 2 === 0;
        const vent = isLeft ? floorVentPositions[0] : floorVentPositions[1];

        positions[i * 3] = vent[0] + (Math.random() - 0.5) * 0.4 * p;
        positions[i * 3 + 1] = vent[1] - p * 0.2;
        positions[i * 3 + 2] = vent[2] + p * 2.5;
      }
      cabinFloorAirRef.current.geometry.attributes.position.needsUpdate = true;
    }

    if (acCompressorRef.current) {
      acCompressorRef.current.rotation.z -= delta * 18;
    }

    if (refrigerantLineRef.current) {
      refrigerantLineRef.current.material.emissiveIntensity = 1.0 + Math.sin(time * 8) * 0.3;
    }
  });

  if (!isActive) return null;

  return (
    <group>
      {/* 1. REFRIGERANT HIGH-PRESSURE PIPING */}
      <mesh ref={refrigerantLineRef} geometry={refrigGeom}>
        <meshStandardMaterial 
          color="#00aaff" 
          emissive="#00ffff" 
          emissiveIntensity={1.2} 
          transparent 
          opacity={0.75} 
        />
      </mesh>

      {/* 2. AC COMPRESSOR PULLEY ROTATION */}
      <mesh ref={acCompressorRef} position={[-0.45, 2.12, -4.18]}>
        <cylinderGeometry args={[0.14, 0.14, 0.08, 16]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#00e5ff" metalness={0.9} />
      </mesh>

      {/* 3. 4 DASHBOARD FACE AC VENTS */}
      {faceVentPositions.map((vPos, idx) => (
        <group key={idx} position={vPos}>
          <mesh>
            <boxGeometry args={[0.16, 0.08, 0.04]} />
            <meshStandardMaterial color="#1a1e24" metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.14, 0.06]} />
            <meshBasicMaterial color="#00e5ff" wireframe />
          </mesh>
        </group>
      ))}

      {/* 4. FROSTY CABIN LAMINAR AIRFLOW STREAM PARTICLES */}
      <points ref={cabinFaceAirRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={faceAirCount}
            array={faceAirData.pos}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial 
          size={0.16} 
          color="#a0e8ff" 
          transparent 
          opacity={0.8} 
          blending={THREE.AdditiveBlending} 
          depthWrite={false} 
        />
      </points>

      {/* 5. FOOTWELL COOLING PARTICLES */}
      <points ref={cabinFloorAirRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={floorAirCount}
            array={floorAirData.pos}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial 
          size={0.18} 
          color="#66ccff" 
          transparent 
          opacity={0.65} 
          blending={THREE.AdditiveBlending} 
          depthWrite={false} 
        />
      </points>
    </group>
  );
}
