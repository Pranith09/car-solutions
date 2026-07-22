import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import './DrunkSimulation.css';

export default function DrunkSimulation({ isActive, dummyPosition, sensorPosition }) {
  const sensorRef = useRef();
  const particlesRef = useRef();
  
  // Create continuous particle system for smoke
  const particleCount = 200; // Increased count for continuous flow
  
  const { positions, velocities, ages, lifespans } = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    const vel = new Float32Array(particleCount * 3);
    const ags = new Float32Array(particleCount);
    const lsp = new Float32Array(particleCount);
    
    for (let i = 0; i < particleCount; i++) {
      // Initialize particles uniformly across their lifespan so they don't all burst at once
      ags[i] = Math.random() * 2.0; 
      lsp[i] = 1.0 + Math.random() * 1.5; // Lifespan between 1.0s and 2.5s
      
      // Starting positions near dummy mouth
      pos[i * 3] = dummyPosition[0] + (Math.random() - 0.5) * 0.1;
      pos[i * 3 + 1] = dummyPosition[1] + (Math.random() - 0.5) * 0.1;
      pos[i * 3 + 2] = dummyPosition[2] + (Math.random() - 0.5) * 0.1;
      
      // Velocities pointing towards sensor roughly
      const dirX = sensorPosition[0] - dummyPosition[0];
      const dirY = sensorPosition[1] - dummyPosition[1];
      const dirZ = sensorPosition[2] - dummyPosition[2];
      
      // Normalize and add spread
      const length = Math.sqrt(dirX*dirX + dirY*dirY + dirZ*dirZ);
      vel[i * 3] = (dirX / length) * 0.5 + (Math.random() - 0.5) * 0.2;
      vel[i * 3 + 1] = (dirY / length) * 0.5 + (Math.random() - 0.5) * 0.2;
      vel[i * 3 + 2] = (dirZ / length) * 0.5 + (Math.random() - 0.5) * 0.2;
    }
    return { positions: pos, velocities: vel, ages: ags, lifespans: lsp };
  }, [dummyPosition, sensorPosition]);

  useFrame((state, delta) => {
    // Sensor glowing effect
    if (sensorRef.current) {
      if (isActive) {
        sensorRef.current.material.emissive.lerp(new THREE.Color('#ff0000'), 0.1);
        sensorRef.current.material.emissiveIntensity = 1 + Math.sin(state.clock.elapsedTime * 10) * 0.5;
      } else {
        sensorRef.current.material.emissive.lerp(new THREE.Color('#000000'), 0.1);
        sensorRef.current.material.emissiveIntensity = 0;
      }
    }

    // Continuous Particle emission
    if (particlesRef.current && isActive) {
      const pos = particlesRef.current.geometry.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        ages[i] += delta;
        
        let ix = i * 3;
        let iy = i * 3 + 1;
        let iz = i * 3 + 2;

        if (ages[i] >= lifespans[i]) {
          // Reset particle
          ages[i] = 0;
          pos[ix] = dummyPosition[0] + (Math.random() - 0.5) * 0.1;
          pos[iy] = dummyPosition[1] + (Math.random() - 0.5) * 0.1;
          pos[iz] = dummyPosition[2] + (Math.random() - 0.5) * 0.1;
          
          const dirX = sensorPosition[0] - dummyPosition[0];
          const dirY = sensorPosition[1] - dummyPosition[1];
          const dirZ = sensorPosition[2] - dummyPosition[2];
          const length = Math.sqrt(dirX*dirX + dirY*dirY + dirZ*dirZ);
          velocities[ix] = (dirX / length) * 0.5 + (Math.random() - 0.5) * 0.2;
          velocities[iy] = (dirY / length) * 0.5 + (Math.random() - 0.5) * 0.2;
          velocities[iz] = (dirZ / length) * 0.5 + (Math.random() - 0.5) * 0.2;
        } else {
          // Move particle
          pos[ix] += velocities[ix] * delta;
          pos[iy] += velocities[iy] * delta;
          pos[iz] += velocities[iz] * delta;
        }
      }
      particlesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* The Electrochemical Sensor */}
      <mesh ref={sensorRef} position={sensorPosition} rotation={[0.5, 0, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.2, 16]} />
        <meshStandardMaterial color="#888" emissive="#000000" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Flashing Dashboard Warning */}
      {isActive && (
        <Html position={[0, -0.5, -2]} center>
          <div className="dashboard-warning">
            SYSTEM LOCK INITIATED: Ignition Interlock Enabled.
          </div>
        </Html>
      )}

      {/* Continuous Burp Cloud Particles */}
      {isActive && (
        <points ref={particlesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={particleCount}
              array={positions}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial size={0.08} color="#33ff77" transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
        </points>
      )}
    </group>
  );
}
