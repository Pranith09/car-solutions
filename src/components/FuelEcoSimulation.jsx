import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function FuelEcoSimulation({ isActive }) {
  const streamlinesRef = useRef();
  const regenFlowRef = useRef();

  // 1. Aerodynamic Streamline Curves over Car Silhouette
  const streamlineCount = 14;
  const { streamlineCurves, streamlineGeometries } = useMemo(() => {
    const curves = [];
    const geoms = [];

    for (let i = 0; i < streamlineCount; i++) {
      const xOffset = ((i / (streamlineCount - 1)) - 0.5) * 3.2;
      const heightBonus = 1.0 - Math.abs(xOffset) / 1.8;

      // 3D aerodynamic profile: Front bumper -> Hood -> Windshield -> Roof -> Rear
      const p1 = new THREE.Vector3(xOffset * 0.9, 0.4, -6.5);
      const p2 = new THREE.Vector3(xOffset * 0.95, 1.3, -4.5);
      const p3 = new THREE.Vector3(xOffset * 0.85, 2.5 + heightBonus * 0.4, -1.8);
      const p4 = new THREE.Vector3(xOffset * 0.85, 3.2 + heightBonus * 0.4, 0.5);
      const p5 = new THREE.Vector3(xOffset * 0.9, 2.7, 3.2);
      const p6 = new THREE.Vector3(xOffset * 0.95, 1.4, 5.5);

      const curve = new THREE.CatmullRomCurve3([p1, p2, p3, p4, p5, p6]);
      curves.push(curve);
      geoms.push(new THREE.TubeGeometry(curve, 32, 0.015, 6, false));
    }
    return { streamlineCurves: curves, streamlineGeometries: geoms };
  }, [streamlineCount]);

  // Streamline Particle Flow
  const particleCount = 180;
  const particleData = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const curveIndices = new Uint8Array(particleCount);
    const progress = new Float32Array(particleCount);
    const speeds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      curveIndices[i] = Math.floor(Math.random() * streamlineCount);
      progress[i] = Math.random();
      speeds[i] = 0.45 + Math.random() * 0.35;
    }
    return { pos, curveIndices, progress, speeds };
  }, [particleCount, streamlineCount]);

  // 2. Regenerative Braking Power Flow (Front Wheels -> Battery)
  const regenCount = 40;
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

    // --- A. AERODYNAMIC AIRFLOW STREAMLINE PARTICLES ---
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

    // --- B. REGENERATIVE BRAKING KINETIC POWER FLOW ---
    if (regenFlowRef.current) {
      const rPositions = regenFlowRef.current.geometry.attributes.position.array;
      // Front wheel hubs to Battery at [-1.05, 1.8 + 0.45, -4.8 - 0.85]
      const leftWheel = [-1.6, 0.6, -3.8];
      const rightWheel = [1.6, 0.6, -3.8];
      const battery = [-1.05, 2.25, -5.65];

      for (let i = 0; i < regenCount; i++) {
        regenData.progress[i] += delta * 1.5;
        if (regenData.progress[i] > 1.0) regenData.progress[i] = 0;

        const p = regenData.progress[i];
        const isLeft = i % 2 === 0;
        const origin = isLeft ? leftWheel : rightWheel;

        rPositions[i * 3] = origin[0] + (battery[0] - origin[0]) * p;
        rPositions[i * 3 + 1] = origin[1] + (battery[1] - origin[1]) * p + Math.sin(p * Math.PI) * 0.3;
        rPositions[i * 3 + 2] = origin[2] + (battery[2] - origin[2]) * p;
      }
      regenFlowRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  if (!isActive) return null;

  return (
    <group>
      {/* 1. AERODYNAMIC AIRFLOW STREAMLINE TUBES */}
      {streamlineGeometries.map((geom, idx) => (
        <mesh key={idx} geometry={geom}>
          <meshBasicMaterial color="#00ffcc" transparent opacity={0.25} wireframe={false} />
        </mesh>
      ))}

      {/* 2. FLOWING LAMINAR STREAMLINE PARTICLES */}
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

      {/* 3. REGENERATIVE POWER LOOP PARTICLES */}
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
          color="#00ff66" 
          transparent 
          opacity={0.95} 
          blending={THREE.AdditiveBlending} 
          depthWrite={false} 
        />
      </points>
    </group>
  );
}
