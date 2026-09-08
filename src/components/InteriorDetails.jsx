import React from 'react';
import * as THREE from 'three';

export default function InteriorDetails({ 
  steeringPos = [1.25, 2.85, -1.9], 
  isCutoff = false 
}) {
  return (
    <group>
      {/* ================= 1. DIGITAL INSTRUMENT CLUSTER ================= */}
      <group position={[steeringPos[0], steeringPos[1] + 0.35, steeringPos[2] - 0.25]} rotation={[0.3, 0, 0]}>
        {/* Gauge Binnacle Housing */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.7, 0.32, 0.15]} />
          <meshStandardMaterial color="#1a1c22" roughness={0.7} />
        </mesh>

        {/* Digital OLED Gauge Screen */}
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[0.62, 0.26]} />
          <meshBasicMaterial 
            color={isCutoff ? '#ff1133' : '#00e5ff'} 
            toneMapped={false}
          />
        </mesh>

        {/* Tachometer & Speedometer Indicator Lines */}
        <mesh position={[-0.15, 0, 0.085]}>
          <ringGeometry args={[0.06, 0.08, 16, 1, 0, Math.PI * 1.4]} />
          <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.15, 0, 0.085]}>
          <ringGeometry args={[0.06, 0.08, 16, 1, 0, Math.PI * 1.4]} />
          <meshBasicMaterial color="#ffffff" side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* ================= 2. STEERING COLUMN SHAFT & PEDAL BOX ================= */}
      {/* Steering Shaft extending to Firewall */}
      <mesh position={[steeringPos[0], steeringPos[1] - 0.5, steeringPos[2] - 0.4]} rotation={[0.75, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.2, 12]} />
        <meshStandardMaterial color="#3a3e47" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Accelerator Pedal */}
      <group position={[steeringPos[0] - 0.18, 1.25, -2.1]} rotation={[0.4, 0, 0]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.08, 0.22, 0.03]} />
          <meshStandardMaterial color="#d0d7de" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.1, -0.08]} rotation={[-0.4, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.2, 8]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      </group>

      {/* Brake Pedal */}
      <group position={[steeringPos[0] + 0.05, 1.35, -2.05]} rotation={[0.4, 0, 0]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.11, 0.16, 0.03]} />
          <meshStandardMaterial color="#d0d7de" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.1, -0.08]} rotation={[-0.4, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.2, 8]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      </group>

      {/* ================= 3. BRAKE MASTER CYLINDER & VACUUM BOOSTER ================= */}
      <group position={[steeringPos[0] + 0.05, 2.3, -2.55]}>
        {/* Brake Vacuum Booster Drum */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.18, 20]} />
          <meshStandardMaterial color="#1a1c22" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Master Cylinder Reservoir (Amber Fluid) */}
        <group position={[0, 0.22, -0.12]}>
          <mesh>
            <boxGeometry args={[0.18, 0.18, 0.24]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.4} />
          </mesh>
          <mesh position={[0, -0.03, 0]}>
            <boxGeometry args={[0.15, 0.12, 0.2]} />
            <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={0.6} transparent opacity={0.7} />
          </mesh>
        </group>
      </group>

      {/* ================= 4. CENTER CONSOLE & GEAR SHIFTER ================= */}
      <group position={[0, 1.4, -0.6]}>
        {/* Transmission Tunnel Console Bridge */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.65, 0.45, 2.2]} />
          <meshStandardMaterial color="#1f232b" roughness={0.6} />
        </mesh>

        {/* Shifter Base Plate */}
        <mesh position={[0, 0.23, -0.4]}>
          <boxGeometry args={[0.26, 0.03, 0.38]} />
          <meshStandardMaterial color="#d0d7de" metalness={0.8} roughness={0.2} />
        </mesh>

        {/* Shift Lever & Leather Knob */}
        <mesh position={[0, 0.38, -0.4]} rotation={[0.1, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.3, 12]} />
          <meshStandardMaterial color="#e0e6ed" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.52, -0.38]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial color="#111" roughness={0.8} />
        </mesh>

        {/* Dual Cup Holders */}
        <mesh position={[0, 0.23, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.06, 0.1, 16]} />
          <meshStandardMaterial color="#111" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.23, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.06, 0.1, 16]} />
          <meshStandardMaterial color="#111" side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* ================= 5. FIREWALL STRUCTURAL BULKHEAD ================= */}
      <mesh position={[0, 2.0, -2.4]}>
        <boxGeometry args={[3.2, 1.8, 0.08]} />
        <meshStandardMaterial color="#1e2229" metalness={0.7} roughness={0.5} />
      </mesh>
    </group>
  );
}
