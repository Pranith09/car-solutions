import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function CoolingSimulation({ 
  isActive, 
  enginePosition = [0, 1.8, -4.8] 
}) {
  const hotLoopRef = useRef();
  const coldLoopRef = useRef();
  const fanVortexRef = useRef();
  const heatShimmerRef = useRef();
  const thermostatValveRef = useRef();

  const eX = enginePosition[0];
  const eY = enginePosition[1];
  const eZ = enginePosition[2];

  // 1. High-Temp Engine Circuit (Engine block -> Cylinder head -> Thermostat housing)
  const { hotCurve, hotGeom } = useMemo(() => {
    const p1 = new THREE.Vector3(eX - 0.4, eY + 0.1, eZ - 0.2);
    const p2 = new THREE.Vector3(eX + 0.4, eY + 0.2, eZ + 0.1);
    const p3 = new THREE.Vector3(eX + 0.35, eY + 0.65, eZ + 0.2);
    const p4 = new THREE.Vector3(eX - 0.45, eY + 0.65, eZ + 0.2); // Thermostat

    const curve = new THREE.CatmullRomCurve3([p1, p2, p3, p4, p1], true);
    const geom = new THREE.TubeGeometry(curve, 32, 0.038, 8, true);
    return { hotCurve: curve, hotGeom: geom };
  }, [eX, eY, eZ]);

  // 2. Low-Temp Radiator & Turbo Loop (Thermostat -> Radiator Top -> Radiator Fins -> Water Pump -> Turbo Jacket)
  const { coldCurve, coldGeom } = useMemo(() => {
    const p1 = new THREE.Vector3(eX - 0.45, eY + 0.65, eZ + 0.2); // From Thermostat
    const p2 = new THREE.Vector3(eX - 0.75, eY + 0.5, eZ + 1.25); // Radiator Top
    const p3 = new THREE.Vector3(eX + 0.75, eY - 0.35, eZ + 1.25); // Radiator Bottom
    const p4 = new THREE.Vector3(eX + 0.1, eY + 0.15, eZ + 0.62); // Water Pump
    const p5 = new THREE.Vector3(eX - 0.88, eY + 0.05, eZ - 0.1); // Turbo Liquid Jacket

    const curve = new THREE.CatmullRomCurve3([p1, p2, p3, p4, p5, p1], true);
    const geom = new THREE.TubeGeometry(curve, 48, 0.042, 8, true);
    return { coldCurve: curve, coldGeom: geom };
  }, [eX, eY, eZ]);

  // Hot coolant particles (Orange/Red 90°C)
  const hotCount = 50;
  const hotData = useMemo(() => {
    const pos = new Float32Array(hotCount * 3);
    const progress = new Float32Array(hotCount);
    for (let i = 0; i < hotCount; i++) progress[i] = i / hotCount;
    return { pos, progress };
  }, [hotCount]);

  // Cold coolant particles (Ice-Cyan 45°C)
  const coldCount = 70;
  const coldData = useMemo(() => {
    const pos = new Float32Array(coldCount * 3);
    const progress = new Float32Array(coldCount);
    for (let i = 0; i < coldCount; i++) progress[i] = i / coldCount;
    return { pos, progress };
  }, [coldCount]);

  // Thermal Heat Extraction Plume particles rising from hood
  const heatCount = 45;
  const heatData = useMemo(() => {
    const pos = new Float32Array(heatCount * 3);
    const progress = new Float32Array(heatCount);
    const offsets = new Float32Array(heatCount * 3);
    for (let i = 0; i < heatCount; i++) {
      progress[i] = Math.random();
      offsets[i * 3] = (Math.random() - 0.5) * 1.6;
      offsets[i * 3 + 1] = 0;
      offsets[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
    }
    return { pos, progress, offsets };
  }, [heatCount]);

  useFrame((state, delta) => {
    if (!isActive) return;

    const time = state.clock.elapsedTime;

    // --- A. HOT ENGINE BLOCK COOLANT FLOW ---
    if (hotLoopRef.current) {
      const positions = hotLoopRef.current.geometry.attributes.position.array;
      for (let i = 0; i < hotCount; i++) {
        hotData.progress[i] += delta * 0.55;
        if (hotData.progress[i] > 1.0) hotData.progress[i] = 0;
        const pt = hotCurve.getPoint(hotData.progress[i]);
        positions[i * 3] = pt.x + (Math.random() - 0.5) * 0.02;
        positions[i * 3 + 1] = pt.y + (Math.random() - 0.5) * 0.02;
        positions[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 0.02;
      }
      hotLoopRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // --- B. SUB-COOLED RADIATOR COOLANT FLOW ---
    if (coldLoopRef.current) {
      const positions = coldLoopRef.current.geometry.attributes.position.array;
      for (let i = 0; i < coldCount; i++) {
        coldData.progress[i] += delta * 0.65;
        if (coldData.progress[i] > 1.0) coldData.progress[i] = 0;
        const pt = coldCurve.getPoint(coldData.progress[i]);
        positions[i * 3] = pt.x + (Math.random() - 0.5) * 0.02;
        positions[i * 3 + 1] = pt.y + (Math.random() - 0.5) * 0.02;
        positions[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 0.02;
      }
      coldLoopRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // --- C. THERMAL HEAT PLUMES RISING OFF HOOD ---
    if (heatShimmerRef.current) {
      const positions = heatShimmerRef.current.geometry.attributes.position.array;
      for (let i = 0; i < heatCount; i++) {
        heatData.progress[i] += delta * 0.45;
        if (heatData.progress[i] > 1.0) heatData.progress[i] = 0;
        const p = heatData.progress[i];
        positions[i * 3] = eX + heatData.offsets[i * 3] + Math.sin(time * 3 + i) * 0.1 * p;
        positions[i * 3 + 1] = eY + 0.8 + p * 1.5;
        positions[i * 3 + 2] = eZ + heatData.offsets[i * 3 + 2];
      }
      heatShimmerRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // Thermostat valve modulation
    if (thermostatValveRef.current) {
      thermostatValveRef.current.material.emissiveIntensity = 0.8 + Math.sin(time * 8) * 0.4;
    }

    if (fanVortexRef.current) {
      fanVortexRef.current.rotation.z -= delta * 15;
    }
  });

  if (!isActive) return null;

  return (
    <group>
      {/* 1. HIGH-TEMP ENGINE BLOCK COOLANT TUBE */}
      <mesh geometry={hotGeom}>
        <meshStandardMaterial 
          color="#ff3300" 
          emissive="#ff3300" 
          emissiveIntensity={1.2} 
          transparent 
          opacity={0.65} 
        />
      </mesh>
      <points ref={hotLoopRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={hotCount} array={hotData.pos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.18} color="#ffaa00" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>

      {/* 2. SUB-COOLED RADIATOR & TURBO TUBE */}
      <mesh geometry={coldGeom}>
        <meshStandardMaterial 
          color="#0088ff" 
          emissive="#00e5ff" 
          emissiveIntensity={1.4} 
          transparent 
          opacity={0.7} 
        />
      </mesh>
      <points ref={coldLoopRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={coldCount} array={coldData.pos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.18} color="#00ffff" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>

      {/* 3. ELECTRONIC THERMOSTAT HOUSING ACTUATOR */}
      <mesh ref={thermostatValveRef} position={[eX - 0.45, eY + 0.65, eZ + 0.2]}>
        <cylinderGeometry args={[0.08, 0.08, 0.12, 16]} />
        <meshStandardMaterial color="#2a303c" emissive="#ffaa00" emissiveIntensity={0.8} metalness={0.9} />
      </mesh>

      {/* 4. ACTIVE RADIATOR FAN AIR VORTEX */}
      <group position={[eX, eY, eZ + 1.4]} ref={fanVortexRef}>
        <mesh>
          <ringGeometry args={[0.35, 0.55, 16]} />
          <meshBasicMaterial color="#00ffff" transparent opacity={0.35} side={THREE.DoubleSide} wireframe />
        </mesh>
      </group>

      {/* 5. THERMAL HEAT SHIMMER PLUMES */}
      <points ref={heatShimmerRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={heatCount} array={heatData.pos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial size={0.24} color="#ff6600" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>
    </group>
  );
}
