import React, { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import RealisticEngine from './RealisticEngine';
import './DrunkSimulation.css';

export default function DrunkSimulation({ 
  isActive, 
  dummyPosition, 
  sensorPosition, 
  enginePosition = [0, 1.8, -4.8],
  onPhaseUpdate
}) {
  const sensorRef = useRef();
  const vaporParticlesRef = useRef();
  const signalParticlesRef = useRef();
  const sparkParticlesRef = useRef();
  const sensorGlowRingRef = useRef();

  // Physics & Particle State
  const [isTriggered, setIsTriggered] = useState(false);
  const [triggerPhase, setTriggerPhase] = useState(0); // 0: Exhaling/Dispersing, 1: Sensor Threshold Breach, 2: Signal Pulse to ECU, 3: Engine Halted
  const triggerTimeRef = useRef(0);
  const sensorConcentrationRef = useRef(0); // Live accumulated gas particle concentration

  // Procedural Soft Volumetric Smoke Particle Alpha Texture
  const smokeTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.25, 'rgba(255, 255, 255, 0.7)');
    gradient.addColorStop(0.65, 'rgba(255, 255, 255, 0.2)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
  }, []);

  // 1. Natural Fluid Gas Cloud Particles (420 soft billow particles)
  const vaporCount = 420;
  const { vaporData, vaporAges, vaporLifespans } = useMemo(() => {
    const pos = new Float32Array(vaporCount * 3);
    const vels = new Float32Array(vaporCount * 3);
    const ages = new Float32Array(vaporCount);
    const lifespans = new Float32Array(vaporCount);
    const coneAngles = new Float32Array(vaporCount);
    const coneRadii = new Float32Array(vaporCount);
    const turbulenceSeeds = new Float32Array(vaporCount * 3);

    for (let i = 0; i < vaporCount; i++) {
      // Stagger initial particle ages for continuous natural flow
      ages[i] = Math.random() * 2.8;
      lifespans[i] = 2.0 + Math.random() * 1.5; // 2.0s - 3.5s lifespan
      coneAngles[i] = Math.random() * Math.PI * 2;
      coneRadii[i] = 0.2 + Math.random() * 0.8;
      turbulenceSeeds[i * 3] = (Math.random() - 0.5) * 3;
      turbulenceSeeds[i * 3 + 1] = (Math.random() - 0.5) * 3;
      turbulenceSeeds[i * 3 + 2] = (Math.random() - 0.5) * 3;
    }
    return { 
      vaporData: { pos, vels, coneAngles, coneRadii, turbulenceSeeds }, 
      vaporAges: ages, 
      vaporLifespans: lifespans 
    };
  }, [vaporCount]);

  // 2. High-Voltage Electrical Conduit Curve (Sensor -> Firewall -> Engine ECU)
  const conduitCurve = useMemo(() => {
    const p1 = new THREE.Vector3(...sensorPosition);
    const p2 = new THREE.Vector3(
      sensorPosition[0] * 0.6,
      sensorPosition[1] - 0.6,
      -2.4
    );
    const p3 = new THREE.Vector3(
      enginePosition[0] - 1.15,
      enginePosition[1] + 0.85,
      enginePosition[2] - 0.3
    );
    return new THREE.CatmullRomCurve3([p1, p2, p3]);
  }, [sensorPosition, enginePosition]);

  const conduitGeometry = useMemo(() => {
    return new THREE.TubeGeometry(conduitCurve, 40, 0.035, 8, false);
  }, [conduitCurve]);

  // 3. Signal Pulse particles along conduit curve
  const signalPulseCount = 35;
  const signalPulseData = useMemo(() => {
    const pos = new Float32Array(signalPulseCount * 3);
    const progress = new Float32Array(signalPulseCount);
    const speeds = new Float32Array(signalPulseCount);
    for (let i = 0; i < signalPulseCount; i++) {
      progress[i] = (i / signalPulseCount);
      speeds[i] = 1.6 + Math.random() * 0.5;
    }
    return { pos, progress, speeds };
  }, [signalPulseCount]);

  // 4. Spark particles for Engine shutdown effect
  const sparkCount = 45;
  const sparkData = useMemo(() => {
    const pos = new Float32Array(sparkCount * 3);
    const vels = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      vels[i * 3] = (Math.random() - 0.5) * 2.5;
      vels[i * 3 + 1] = Math.random() * 2.5;
      vels[i * 3 + 2] = (Math.random() - 0.5) * 2.5;
    }
    return { pos, vels };
  }, [sparkCount]);

  // Mouth position slightly offset from dummy head
  const mouthPos = useMemo(() => {
    return [dummyPosition[0], dummyPosition[1] + 0.35, dummyPosition[2] - 0.2];
  }, [dummyPosition]);

  useFrame((state, delta) => {
    if (!isActive) {
      sensorConcentrationRef.current = 0;
      setIsTriggered(false);
      setTriggerPhase(0);
      return;
    }

    const time = state.clock.elapsedTime;
    let particlesInSensorZone = 0;
    const sensorRadius = 0.52; // Sensor detection intake threshold

    // --- A. NATURAL FLUID GAS DISPERSION & REAL-TIME COLLISION TRACKING ---
    if (vaporParticlesRef.current) {
      const positions = vaporParticlesRef.current.geometry.attributes.position.array;

      // Base vector from mouth towards steering column
      const dirX = sensorPosition[0] - mouthPos[0];
      const dirY = sensorPosition[1] - mouthPos[1];
      const dirZ = sensorPosition[2] - mouthPos[2];
      const distToSensor = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ);
      const normX = dirX / distToSensor;
      const normY = dirY / distToSensor;
      const normZ = dirZ / distToSensor;

      // Orthogonal vectors for smooth 3D aerodynamic conical spread
      const perpX = -normZ;
      const perpY = 0;
      const perpZ = normX;
      const upX = -normY * perpZ;
      const upY = normX * perpZ - normZ * perpX;
      const upZ = normY * perpX;

      for (let i = 0; i < vaporCount; i++) {
        vaporAges[i] += delta;
        if (vaporAges[i] >= vaporLifespans[i]) {
          vaporAges[i] = 0;
        }

        // Normalized lifespan progression: p from 0.0 (birth at mouth) to 1.0 (diffusion)
        const p = vaporAges[i] / vaporLifespans[i];

        // Natural forward momentum with aerodynamic air drag deceleration
        // Fast exit at mouth, gently slowing down and expanding into cabin air
        const travelDist = Math.sin(p * Math.PI * 0.5) * distToSensor * 1.35;

        // Smooth expanding conical plume radius
        const radialSpread = Math.pow(p, 1.3) * 0.85 * vaporData.coneRadii[i];
        const angle = vaporData.coneAngles[i] + time * 0.3;
        const radX = Math.cos(angle) * radialSpread;
        const radY = Math.sin(angle) * radialSpread;

        // Realistic 3D turbulent curl eddies + gentle warm breath thermal buoyancy (+Y lift)
        const seedX = vaporData.turbulenceSeeds[i * 3];
        const seedY = vaporData.turbulenceSeeds[i * 3 + 1];
        const seedZ = vaporData.turbulenceSeeds[i * 3 + 2];

        const curlX = Math.sin(time * 1.8 + p * 4.0 + seedX) * 0.14 * p;
        const curlY = (Math.cos(time * 1.5 + p * 3.5 + seedY) * 0.12 + 0.22) * p; // Buoyant upward lift
        const curlZ = Math.cos(time * 1.9 + p * 4.5 + seedZ) * 0.14 * p;

        // Calculate final continuous 3D coordinate
        const px = mouthPos[0] + normX * travelDist + perpX * radX + upX * radY + curlX;
        const py = mouthPos[1] + normY * travelDist + perpY * radX + upY * radY + curlY;
        const pz = mouthPos[2] + normZ * travelDist + perpZ * radX + upZ * radY + curlZ;

        positions[i * 3] = px;
        positions[i * 3 + 1] = py;
        positions[i * 3 + 2] = pz;

        // Check proximity to steering sensor
        const dx = px - sensorPosition[0];
        const dy = py - sensorPosition[1];
        const dz = pz - sensorPosition[2];
        const distFromSensor = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (distFromSensor < sensorRadius) {
          particlesInSensorZone++;
        }
      }
      vaporParticlesRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // --- B. CONCENTRATION ACCUMULATION & THRESHOLD BREACH TRIGGER ---
    if (!isTriggered) {
      // Accumulate concentration when particles naturally reach sensor zone
      const adsorptionRate = particlesInSensorZone * 0.018;
      const dissipationRate = delta * 0.09;
      sensorConcentrationRef.current = Math.min(1.0, Math.max(0, sensorConcentrationRef.current + adsorptionRate - dissipationRate));

      // CRITICAL THRESHOLD TRIGGER: Limit reached!
      if (sensorConcentrationRef.current >= 0.70) {
        setIsTriggered(true);
        triggerTimeRef.current = time;
        setTriggerPhase(1); // Phase 1: Sensor triggered!
        if (onPhaseUpdate) onPhaseUpdate(1, time);
      }
    } else {
      // Triggered state machine sequence
      const elapsedSinceTrigger = time - triggerTimeRef.current;

      if (elapsedSinceTrigger < 1.4) {
        if (triggerPhase !== 1) {
          setTriggerPhase(1);
          if (onPhaseUpdate) onPhaseUpdate(1, time);
        }
      } else if (elapsedSinceTrigger < 2.8) {
        if (triggerPhase !== 2) {
          setTriggerPhase(2);
          if (onPhaseUpdate) onPhaseUpdate(2, time);
        }
      } else if (elapsedSinceTrigger < 7.5) {
        if (triggerPhase !== 3) {
          setTriggerPhase(3);
          if (onPhaseUpdate) onPhaseUpdate(3, time);
        }
      } else {
        // Cooldown reset after complete cutoff cycle
        sensorConcentrationRef.current = 0;
        setIsTriggered(false);
        setTriggerPhase(0);
        if (onPhaseUpdate) onPhaseUpdate(0, time);
      }
    }

    // --- C. SENSOR GLOW & ADSORPTION RING REACTION ---
    if (sensorRef.current) {
      const sensorMat = sensorRef.current.material;
      if (isTriggered) {
        sensorMat.emissive.lerp(new THREE.Color('#ff1133'), 0.2);
        sensorMat.emissiveIntensity = 2.5 + Math.sin(time * 18) * 1.2;
      } else {
        const standbyIntensity = 0.3 + sensorConcentrationRef.current * 1.5;
        sensorMat.emissive.lerp(new THREE.Color('#00ffff'), 0.1);
        sensorMat.emissiveIntensity = standbyIntensity;
      }
    }

    // Adsorption shockwave wave expansion ring
    if (sensorGlowRingRef.current) {
      if (isTriggered) {
        const ringScale = 1.0 + (Math.sin(time * 12) * 0.5 + 0.5) * 0.8;
        sensorGlowRingRef.current.scale.setScalar(ringScale);
        sensorGlowRingRef.current.material.opacity = 0.85;
      } else {
        sensorGlowRingRef.current.material.opacity = sensorConcentrationRef.current * 0.4;
      }
    }

    // --- D. ELECTRICAL CONDUIT SIGNAL PULSE (Sensor -> Engine ECU) ---
    if (signalParticlesRef.current) {
      const pulsePositions = signalParticlesRef.current.geometry.attributes.position.array;
      const isTransmitting = isTriggered && (triggerPhase === 2 || triggerPhase === 3);

      for (let i = 0; i < signalPulseCount; i++) {
        if (isTransmitting) {
          signalPulseData.progress[i] += delta * signalPulseData.speeds[i];
          if (signalPulseData.progress[i] > 1.0) {
            signalPulseData.progress[i] = triggerPhase === 2 ? 0.0 : 1.0;
          }
          const pt = conduitCurve.getPoint(Math.min(1.0, Math.max(0.0, signalPulseData.progress[i])));
          pulsePositions[i * 3] = pt.x + (Math.random() - 0.5) * 0.04;
          pulsePositions[i * 3 + 1] = pt.y + (Math.random() - 0.5) * 0.04;
          pulsePositions[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 0.04;
        } else {
          pulsePositions[i * 3] = sensorPosition[0];
          pulsePositions[i * 3 + 1] = sensorPosition[1];
          pulsePositions[i * 3 + 2] = sensorPosition[2];
        }
      }
      signalParticlesRef.current.geometry.attributes.position.needsUpdate = true;
    }

    // --- E. SPARK EFFECT AT ENGINE IGNITION CUTOFF ---
    if (sparkParticlesRef.current) {
      const sparkPos = sparkParticlesRef.current.geometry.attributes.position.array;
      const isSparking = triggerPhase === 3 && (time - triggerTimeRef.current) < 4.0;

      for (let i = 0; i < sparkCount; i++) {
        if (isSparking) {
          const age = time - triggerTimeRef.current - 2.8;
          sparkPos[i * 3] = enginePosition[0] - 1.15 + sparkData.vels[i * 3] * age * 0.8;
          sparkPos[i * 3 + 1] = enginePosition[1] + 0.85 + sparkData.vels[i * 3 + 1] * age * 0.8 - 0.5 * 9.8 * age * age * 0.1;
          sparkPos[i * 3 + 2] = enginePosition[2] - 0.3 + sparkData.vels[i * 3 + 2] * age * 0.8;
        } else {
          sparkPos[i * 3] = enginePosition[0];
          sparkPos[i * 3 + 1] = enginePosition[1];
          sparkPos[i * 3 + 2] = enginePosition[2];
        }
      }
      sparkParticlesRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 1. ELECTROCHEMICAL SENSOR ON STEERING COLUMN */}
      <group position={sensorPosition}>
        <mesh ref={sensorRef} rotation={[0.5, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.25, 24]} />
          <meshStandardMaterial 
            color="#222" 
            emissive="#00ffff" 
            emissiveIntensity={0.5} 
            metalness={0.9} 
            roughness={0.1} 
          />
        </mesh>
        
        {/* Sensor Intake Grid Mesh */}
        <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.02, 0.11, 16]} />
          <meshBasicMaterial color={isTriggered ? '#ff2244' : '#00ffee'} wireframe />
        </mesh>

        {/* Adsorption Shockwave Wave Ring */}
        <mesh ref={sensorGlowRingRef} position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.12, 0.22, 24]} />
          <meshBasicMaterial 
            color={isTriggered ? '#ff1133' : '#00ffff'} 
            transparent 
            opacity={0} 
            side={THREE.DoubleSide} 
          />
        </mesh>
      </group>

      {/* 2. ELECTRICAL WIRING CONDUIT (Sensor -> Engine ECU) */}
      <group>
        {/* Base Wiring Conduit Tube */}
        <mesh geometry={conduitGeometry}>
          <meshStandardMaterial 
            color="#0e1726" 
            emissive={isTriggered && triggerPhase >= 2 ? '#ff0055' : '#0077ff'}
            emissiveIntensity={isTriggered && triggerPhase >= 2 ? 2.0 : 0.4}
            transparent
            opacity={0.88}
            wireframe={false}
          />
        </mesh>

        {/* High-Voltage Signal Pulse Sparks */}
        {isActive && (
          <points ref={signalParticlesRef}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                count={signalPulseCount}
                array={signalPulseData.pos}
                itemSize={3}
              />
            </bufferGeometry>
            <pointsMaterial 
              size={0.2} 
              color={triggerPhase >= 2 ? '#ff3366' : '#00ffff'} 
              transparent 
              opacity={triggerPhase >= 2 ? 0.95 : 0.0} 
              blending={THREE.AdditiveBlending} 
              depthWrite={false} 
            />
          </points>
        )}
      </group>

      {/* 3. VOLUMETRIC SOFT GAS CLOUD PARTICLES (Dummy Mouth -> Cockpit & Sensor) */}
      {isActive && (
        <points ref={vaporParticlesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={vaporCount}
              array={vaporData.pos}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial 
            map={smokeTexture}
            size={0.42} 
            color={isTriggered ? '#ffaa00' : '#44ff88'} 
            transparent 
            opacity={0.45} 
            blending={THREE.AdditiveBlending} 
            depthWrite={false} 
          />
        </points>
      )}

      {/* 4. REALISTIC MECHANICAL ENGINE ASSEMBLY */}
      <RealisticEngine 
        position={enginePosition} 
        isRunning={!isActive || triggerPhase < 3}
        isCutoff={isActive && triggerPhase === 3}
        rpm={isActive && triggerPhase === 3 ? 0 : 2200}
      />

      {/* 5. CUTOFF SPARK PARTICLES AT ENGINE ECU */}
      {isActive && (
        <points ref={sparkParticlesRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={sparkCount}
              array={sparkData.pos}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial 
            size={0.18} 
            color="#ffcc00" 
            transparent 
            opacity={triggerPhase === 3 ? 0.95 : 0.0} 
            blending={THREE.AdditiveBlending} 
            depthWrite={false} 
          />
        </points>
      )}
    </group>
  );
}
