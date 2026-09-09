import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function FuelEcoSimulation({ isActive }) {
  const streamlinesRef = useRef();
  const regenFlowRef = useRef();
  const batteryRef = useRef();
  const shutterRefs = [useRef(), useRef(), useRef(), useRef()];

  // 1. Aerodynamic Streamline Curves over Car Silhouette
  const streamlineCount = 18;
  const { streamlineCurves, streamlineGeometries } = useMemo(() => {
    const curves = [];
    const geoms = [];

    for (let i = 0; i < streamlineCount; i++) {
      const xOffset = ((i / (streamlineCount - 1)) - 0.5) * 3.4;
      const heightBonus = 1.0 - Math.abs(xOffset) / 1.9;

      const p1 = new THREE.Vector3(xOffset * 0.9, 0.4, -6.5);
      const p2 = new THREE.Vector3(xOffset * 0.95, 1.3, -4.5);
      const p3 = new THREE.Vector3(xOffset * 0.85, 2.5 + heightBonus * 0.4, -1.8);
      const p4 = new THREE.Vector3(xOffset * 0.85, 3.2 + heightBonus * 0.4, 0.5);
      const p5 = new THREE.Vector3(xOffset * 0.9, 2.7, 3.2);
      const p6 = new THREE.Vector3(xOffset * 0.95, 1.4, 5.5);

      const curve = new THREE.CatmullRomCurve3([p1, p2, p3, p4, p5, p6]);
      curves.push(curve);
      geoms.push(new THREE.TubeGeometry(curve, 32, 0.016, 6, false));
    }
    return { streamlineCurves: curves, streamlineGeometries: geoms };
  }, [streamlineCount]);

  // Streamline Particle Flow
  const particleCount = 220;
  const particleData = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const curveIndices = new Uint8Array(particleCount);
    const progress = new Float32Array(particleCount);
    const speeds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      curveIndices[i] = Math.floor(Math.random() * streamlineCount);
      progress[i] = Math.random();
      speeds[i] = 0.5 + Math.random() * 0.4;
    }
    return { pos, curveIndices, progress, speeds };
  }, [particleCount, streamlineCount]);

  // 2. Hybrid Tri-Node Regenerative Energy Flow (Wheels -> Inverter -> Floorboard Battery Pack)
  const regenCount = 60;
  const regenData = useMemo(() => {
    const pos = new Float32Array(regenCount * 3);
    const progress = new Float32Array(regenCount);
    for (let i = 0; i < regenCount; i++) {
      progress[i] = Math.random();
    }
    return { pos, progress };
  }, [regenCount]);

  useFrame((state, delta) => {
    if (!isActive) return;

    const time = state.clock.elapsedTime;

    // --- A. ACTIVE GRILLE SHUTTER MOTORS ---
    shutterRefs.forEach((sRef, idx) => {
      if (sRef.current) {
        // Active shutters cycle closed at speed to reduce drag
        const shutterAngle = Math.sin(time * 0.8) * 0.45;
        sRef.current.rotation.x = shutterAngle;
      }
    });

    // --- B. AERODYNAMIC AIRFLOW STREAMLINE PARTICLES ---
    if (streamlinesRef.current) {
      const positions = streamlinesRef.current.geometry.attributes.position.array;

      for (let i = 0; i < particleCount; i++) {
        particleData.progress[i] += delta * particleData.speeds[i];
        if (particleData.progress[i] > 1.0) particleData.progress[i] = 0;

        const curve = streamlineCurves[particleData.curveIndices[i]];
        const pt = curve.getPoint(particleData.progress[i]);
        positions[i * 3] = pt.x;
        positions[i * 3 + 1] = pt.y;
        positions[i * 3 + 2] = pt.z;
      }
      streamlinesRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // --- C. FLOORBOARD TRACTION BATTERY & REGENERATIVE POWER LOOPS ---
    if (regenFlowRef.current) {
      const rPositions = regenFlowRef.current.geometry.attributes.position.array;

      // 4 Wheels to Undercarriage Battery at [0, 0.45, 0]
      const wheels = [
        [-1.7, 0.5, -3.8], // FL
        [1.7, 0.5, -3.8],  // FR
        [-1.7, 0.5, 3.2],  // RL
        [1.7, 0.5, 3.2]   // RR
      ];
      const battery = [0, 0.45, 0];

      for (let i = 0; i < regenCount; i++) {
        regenData.progress[i] += delta * 1.8;
        if (regenData.progress[i] > 1.0) regenData.progress[i] = 0;

        const p = regenData.progress[i];
        const wheelIdx = i % 4;
        const origin = wheels[wheelIdx];

        rPositions[i * 3] = origin[0] + (battery[0] - origin[0]) * p;
        rPositions[i * 3 + 1] = origin[1] + (battery[1] - origin[1]) * p + Math.sin(p * Math.PI) * 0.25;
        rPositions[i * 3 + 2] = origin[2] + (battery[2] - origin[2]) * p;
      }
      regenFlowRef.current.geometry.attributes.position.needsUpdate = true;
    }

    if (batteryRef.current) {
      batteryRef.current.material.emissiveIntensity = 0.6 + Math.sin(time * 6) * 0.3;
    }
  });

  if (!isActive) return null;

  return (
    <group>
      {/* 1. ACTIVE AERODYNAMIC GRILLE SHUTTERS IN FRONT BUMPER */}
      <group position={[0, 0.4, -6.1]}>
        {[ -0.15, -0.05, 0.05, 0.15 ].map((y, idx) => (
          <group key={idx} ref={shutterRefs[idx]} position={[0, y, 0]}>
            <mesh>
              <boxGeometry args={[1.8, 0.08, 0.02]} />
              <meshStandardMaterial color="#00e5ff" metalness={0.9} roughness={0.1} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 2. AERODYNAMIC AIRFLOW STREAMLINE TUBES */}
      {streamlineGeometries.map((geom, idx) => (
        <mesh key={idx} geometry={geom}>
          <meshBasicMaterial color="#00ffcc" transparent opacity={0.22} wireframe={false} />
        </mesh>
      ))}

      {/* 3. FLOWING LAMINAR STREAMLINE PARTICLES */}
      <points ref={streamlinesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particleCount}
            array={particleData.pos}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial 
          size={0.16} 
          color="#33ff88" 
          transparent 
          opacity={0.85} 
          blending={THREE.AdditiveBlending} 
          depthWrite={false} 
        />
      </points>

      {/* 4. UNDERCARRIAGE LITHIUM TRACTION BATTERY PACK */}
      <mesh ref={batteryRef} position={[0, 0.42, 0]}>
        <boxGeometry args={[2.2, 0.18, 3.2]} />
        <meshStandardMaterial 
          color="#102027" 
          emissive="#00ff88" 
          emissiveIntensity={0.6} 
          metalness={0.9} 
          roughness={0.2} 
        />
      </mesh>

      {/* 5. REGENERATIVE POWER LOOP ENERGY PULSES */}
      <points ref={regenFlowRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={regenCount}
            array={regenData.pos}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial 
          size={0.22} 
          color="#00ff88" 
          transparent 
          opacity={0.95} 
          blending={THREE.AdditiveBlending} 
          depthWrite={false} 
        />
      </points>
    </group>
  );
}
