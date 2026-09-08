import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function CoolingSimulation({ 
  isActive, 
  enginePosition = [0, 1.8, -4.8] 
}) {
  const coolantFlowRef = useRef();
  const fanVortexRef = useRef();

  // Closed-loop Coolant Circuit Path (Radiator -> Lower Hose -> Water Pump -> Engine Jackets -> Upper Hose -> Radiator)
  const { coolantCurve, coolantTubeGeom } = useMemo(() => {
    // Engine relative positions
    const eX = enginePosition[0];
    const eY = enginePosition[1];
    const eZ = enginePosition[2];

    const radTop = new THREE.Vector3(eX - 0.7, eY + 0.45, eZ + 1.25);
    const engHead = new THREE.Vector3(eX - 0.4, eY + 0.55, eZ + 0.2);
    const engBlock = new THREE.Vector3(eX, eY + 0.1, eZ - 0.2);
    const waterPump = new THREE.Vector3(eX + 0.1, eY + 0.15, eZ + 0.62);
    const radBottom = new THREE.Vector3(eX + 0.7, eY - 0.4, eZ + 1.25);

    const curve = new THREE.CatmullRomCurve3([radTop, engHead, engBlock, waterPump, radBottom, radTop], true);
    const geom = new THREE.TubeGeometry(curve, 48, 0.04, 8, true);
    return { coolantCurve: curve, coolantTubeGeom: geom };
  }, [enginePosition]);

  // Coolant particle fluid flow
  const coolantCount = 80;
  const coolantData = useMemo(() => {
    const pos = new Float32Array(coolantCount * 3);
    const progress = new Float32Array(coolantCount);
    for (let i = 0; i < coolantCount; i++) {
      progress[i] = i / coolantCount;
    }
    return { pos, progress };
  }, [coolantCount]);

  useFrame((state, delta) => {
    if (!isActive) return;

    // --- CIRCULATING COOLANT FLOW ---
    if (coolantFlowRef.current) {
      const positions = coolantFlowRef.current.geometry.attributes.position.array;

      for (let i = 0; i < coolantCount; i++) {
        coolantData.progress[i] += delta * 0.45;
        if (coolantData.progress[i] > 1.0) coolantData.progress[i] = 0;

        const pt = coolantCurve.getPoint(coolantData.progress[i]);
        positions[i * 3] = pt.x + (Math.random() - 0.5) * 0.02;
        positions[i * 3 + 1] = pt.y + (Math.random() - 0.5) * 0.02;
        positions[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 0.02;
      }
      coolantFlowRef.current.geometry.attributes.position.needsUpdate = true;
    }

    if (fanVortexRef.current) {
      fanVortexRef.current.rotation.z -= delta * 12;
    }
  });

  if (!isActive) return null;

  return (
    <group>
      {/* 1. CLOSED-LOOP COOLANT TUBE CONDUIT */}
      <mesh geometry={coolantTubeGeom}>
        <meshStandardMaterial 
          color="#00aaff" 
          emissive="#00e5ff" 
          emissiveIntensity={1.2} 
          transparent 
          opacity={0.7} 
          wireframe={false} 
        />
      </mesh>

      {/* 2. CIRCULATING NEON-CYAN COOLANT PARTICLES */}
      <points ref={coolantFlowRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={coolantCount}
            array={coolantData.pos}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial 
          size={0.18} 
          color="#00ffee" 
          transparent 
          opacity={0.95} 
          blending={THREE.AdditiveBlending} 
          depthWrite={false} 
        />
      </points>

      {/* 3. RADIATOR ACTIVE COOLING AIR INTAKE VORTEX */}
      <group position={[enginePosition[0], enginePosition[1], enginePosition[2] + 1.4]} ref={fanVortexRef}>
        <mesh>
          <ringGeometry args={[0.35, 0.55, 16]} />
          <meshBasicMaterial color="#00ffff" transparent opacity={0.3} side={THREE.DoubleSide} wireframe />
        </mesh>
      </group>
    </group>
  );
}
