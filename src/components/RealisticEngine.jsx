import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function RealisticEngine({ 
  position = [0, 1.8, -4.8], 
  isRunning = true, 
  isCutoff = false,
  rpm = 2200 
}) {
  const engineGroup = useRef();
  const crankPulleyRef = useRef();
  const altPulleyRef = useRef();
  const waterPulleyRef = useRef();
  const tensPulleyRef = useRef();
  const fanLeftRef = useRef();
  const fanRightRef = useRef();
  const turboImpellerRef = useRef();

  // DOHC Camshaft refs
  const intakeCamRef = useRef();
  const exhaustCamRef = useRef();
  const crankShaftGroupRef = useRef();

  // 4 Piston refs, Con-Rods, and Combustion Fire refs
  const pistonRefs = [useRef(), useRef(), useRef(), useRef()];
  const conRodRefs = [useRef(), useRef(), useRef(), useRef()];
  const flameMeshRefs = [useRef(), useRef(), useRef(), useRef()];
  const flameLightRefs = [useRef(), useRef(), useRef(), useRef()];
  const valveRefs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

  // Exhaust manifold material ref for thermal glow animation
  const exhaustMatRef = useRef();

  // Piston Z positions and 1-3-4-2 firing phase offsets
  const pistonData = useMemo(() => [
    { z: -0.36, phase: 0 },
    { z: -0.12, phase: Math.PI * 0.5 },
    { z: 0.12, phase: Math.PI * 1.5 },
    { z: 0.36, phase: Math.PI }
  ], []);

  // 4 Chrome Intake Runner Curves
  const intakeRunners = useMemo(() => {
    return [-0.36, -0.12, 0.12, 0.36].map((zOffset) => {
      const p1 = new THREE.Vector3(0.55, 0.35, zOffset);
      const p2 = new THREE.Vector3(0.85, 0.65, zOffset);
      const p3 = new THREE.Vector3(0.65, 0.85, zOffset);
      const curve = new THREE.CatmullRomCurve3([p1, p2, p3]);
      return new THREE.TubeGeometry(curve, 16, 0.05, 8, false);
    });
  }, []);

  // 4 Exhaust Manifold Runner Curves leading into Turbocharger
  const exhaustRunners = useMemo(() => {
    return [-0.36, -0.12, 0.12, 0.36].map((zOffset) => {
      const p1 = new THREE.Vector3(-0.55, 0.35, zOffset);
      const p2 = new THREE.Vector3(-0.85, 0.20, zOffset);
      const p3 = new THREE.Vector3(-0.88, 0.05, -0.1);
      const curve = new THREE.CatmullRomCurve3([p1, p2, p3]);
      return new THREE.TubeGeometry(curve, 16, 0.055, 8, false);
    });
  }, []);

  // Turbo Intercooler Boost Charge Pipe (Turbo -> Front FMIC Intercooler -> Throttle Body)
  const boostPipeGeometry = useMemo(() => {
    const p1 = new THREE.Vector3(-0.88, 0.05, -0.1);
    const p2 = new THREE.Vector3(-0.95, -0.4, 0.85);
    const p3 = new THREE.Vector3(0.95, -0.4, 0.85);
    const p4 = new THREE.Vector3(0.85, 0.7, -0.5);
    const curve = new THREE.CatmullRomCurve3([p1, p2, p3, p4]);
    return new THREE.TubeGeometry(curve, 32, 0.065, 8, false);
  }, []);

  // Strut Tower Brace Bar Curve
  const strutBraceGeometry = useMemo(() => {
    const p1 = new THREE.Vector3(-1.35, 0.75, -0.2);
    const p2 = new THREE.Vector3(-0.6, 1.05, -0.2);
    const p3 = new THREE.Vector3(0.6, 1.05, -0.2);
    const p4 = new THREE.Vector3(1.35, 0.75, -0.2);
    const curve = new THREE.CatmullRomCurve3([p1, p2, p3, p4]);
    return new THREE.TubeGeometry(curve, 24, 0.045, 12, false);
  }, []);

  // Fan blade angles
  const fanBlades = useMemo(() => [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3), []);

  // Hex Bolt Positions on Valve Cover
  const valveCoverBolts = useMemo(() => {
    const bolts = [];
    [-0.45, -0.15, 0.15, 0.45].forEach((z) => {
      bolts.push([0.5, 0.72, z]);
      bolts.push([-0.5, 0.72, z]);
    });
    return bolts;
  }, []);

  // Fuse blade colors
  const fuseColors = ['#ff2244', '#00e5ff', '#ffcc00', '#33ff77', '#ff2244', '#00e5ff', '#ffcc00', '#33ff77'];

  useFrame((state, delta) => {
    const rotSpeed = isRunning ? (rpm / 60) * Math.PI * 2 * delta * 0.15 : 0;
    const engineTime = state.clock.elapsedTime * (rpm / 60) * 1.8;

    // Engine block subtle vibration when running
    if (engineGroup.current) {
      if (isRunning) {
        engineGroup.current.position.y = position[1] + (Math.random() - 0.5) * 0.015;
      } else {
        engineGroup.current.position.y = position[1];
      }
    }

    // --- 1. ROTATING CRANKSHAFT & INTERNAL COMBUSTION KINEMATICS ---
    if (crankShaftGroupRef.current) {
      crankShaftGroupRef.current.rotation.z -= rotSpeed;
    }

    // DOHC Camshafts (spin at half crank speed)
    if (intakeCamRef.current) intakeCamRef.current.rotation.z -= rotSpeed * 0.5;
    if (exhaustCamRef.current) exhaustCamRef.current.rotation.z -= rotSpeed * 0.5;

    // --- 2. 4 PISTONS & COMBUSTION FLAME EXPLOSIONS ---
    pistonData.forEach((p, idx) => {
      const pRef = pistonRefs[idx].current;
      const cRef = conRodRefs[idx].current;
      const fMesh = flameMeshRefs[idx].current;
      const fLight = flameLightRefs[idx].current;

      if (pRef && cRef) {
        if (isRunning) {
          const stroke = Math.sin(engineTime + p.phase) * 0.14;
          pRef.position.y = 0.22 + stroke;
          cRef.position.y = 0.05 + stroke * 0.5;
          cRef.rotation.z = Math.cos(engineTime + p.phase) * 0.18;

          // Combustion flame flash peaks at top dead center (compression stroke)
          const flameBurst = Math.max(0, Math.sin(engineTime + p.phase)) ** 7;
          if (fMesh) {
            fMesh.scale.setScalar(0.4 + flameBurst * 0.8);
            fMesh.material.opacity = flameBurst * 0.95;
          }
          if (fLight) {
            fLight.intensity = flameBurst * 3.5;
          }
        } else {
          // Freeze upon cutoff & extinguish fire
          const stroke = Math.sin(p.phase) * 0.14;
          pRef.position.y = 0.22 + stroke;
          cRef.position.y = 0.05 + stroke * 0.5;
          if (fMesh) fMesh.material.opacity = 0;
          if (fLight) fLight.intensity = 0;
        }
      }
    });

    // --- 3. DYNAMIC VALVES MOTION ---
    valveRefs.forEach((vRef, idx) => {
      if (vRef.current && isRunning) {
        const valveIdx = Math.floor(idx / 2);
        const p = pistonData[valveIdx];
        const vStroke = Math.max(0, -Math.sin(engineTime + p.phase * 0.5)) * 0.05;
        vRef.current.position.y = 0.58 - vStroke;
      }
    });

    // --- 4. THERMAL GLOWING EXHAUST MANIFOLD ---
    if (exhaustMatRef.current) {
      if (isRunning) {
        exhaustMatRef.current.emissive.lerp(new THREE.Color('#ff4400'), 0.1);
        exhaustMatRef.current.emissiveIntensity = 0.85 + Math.sin(state.clock.elapsedTime * 6) * 0.15;
      } else {
        exhaustMatRef.current.emissive.lerp(new THREE.Color('#3a1805'), 0.03);
        exhaustMatRef.current.emissiveIntensity = 0.2;
      }
    }

    // --- 5. PULLEYS, BELT, & RADIATOR COOLING FANS ---
    if (crankPulleyRef.current) crankPulleyRef.current.rotation.z -= rotSpeed;
    if (altPulleyRef.current) altPulleyRef.current.rotation.z -= rotSpeed * 1.6;
    if (waterPulleyRef.current) waterPulleyRef.current.rotation.z += rotSpeed * 1.2;
    if (tensPulleyRef.current) tensPulleyRef.current.rotation.z += rotSpeed * 1.4;

    if (fanLeftRef.current) fanLeftRef.current.rotation.z += rotSpeed * 2.0;
    if (fanRightRef.current) fanRightRef.current.rotation.z -= rotSpeed * 2.0;

    // --- 6. TURBOCHARGER TURBINE ROTATION ---
    if (turboImpellerRef.current) {
      turboImpellerRef.current.rotation.x += isRunning ? rotSpeed * 4.0 : 0;
    }
  });

  return (
    <group ref={engineGroup} position={position}>
      {/* ================= 1. ENGINE BLOCK & CUTAWAY CYLINDER BANK ================= */}
      {/* Lower Oil Sump Pan */}
      <mesh position={[0, -0.55, 0]}>
        <boxGeometry args={[1.1, 0.3, 1.0]} />
        <meshStandardMaterial color="#1a1c20" metalness={0.8} roughness={0.4} />
      </mesh>

      {/* Main Cast Cylinder Block */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1.25, 0.85, 1.15]} />
        <meshStandardMaterial 
          color="#282c34" 
          metalness={0.85} 
          roughness={0.25} 
          emissive={isCutoff ? '#ff1122' : '#002233'}
          emissiveIntensity={isCutoff ? 0.6 : 0.12}
        />
      </mesh>

      {/* Cutaway Cylinder Inspection Glass Windows (Intake & Exhaust Sides) */}
      {[-0.63, 0.63].map((x, i) => (
        <mesh key={i} position={[x, 0.18, 0]}>
          <boxGeometry args={[0.02, 0.45, 0.95]} />
          <meshStandardMaterial 
            color="#00aaff" 
            transparent 
            opacity={0.28} 
            metalness={0.9} 
            roughness={0.1}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Aluminium Cylinder Head */}
      <mesh position={[0, 0.48, 0]}>
        <boxGeometry args={[1.28, 0.22, 1.18]} />
        <meshStandardMaterial color="#8a929e" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Performance Red Valve Cam Cover with Transparent Top Strip */}
      <mesh position={[0, 0.64, 0]}>
        <boxGeometry args={[1.15, 0.16, 1.08]} />
        <meshStandardMaterial color="#b31b1b" metalness={0.7} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.725, 0]}>
        <boxGeometry args={[0.7, 0.02, 0.9]} />
        <meshStandardMaterial color="#00ffff" transparent opacity={0.25} depthWrite={false} />
      </mesh>

      {/* Hex Bolts along Valve Cover Flange */}
      {valveCoverBolts.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.025, 0.025, 0.03, 6]} />
          <meshStandardMaterial color="#d0d7de" metalness={0.95} roughness={0.1} />
        </mesh>
      ))}

      {/* Oil Filler Cap */}
      <mesh position={[-0.3, 0.76, 0.35]}>
        <cylinderGeometry args={[0.07, 0.07, 0.08, 16]} />
        <meshStandardMaterial color="#111" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* ================= 2. DOHC CAMSHAFTS & POPPET VALVES ================= */}
      {/* Intake Camshaft with Lobes */}
      <group ref={intakeCamRef} position={[0.3, 0.62, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 1.05, 12]} />
          <meshStandardMaterial color="#9aa4b2" metalness={0.95} roughness={0.1} />
        </mesh>
        {[-0.36, -0.12, 0.12, 0.36].map((z, idx) => (
          <mesh key={idx} position={[0, 0.03, z]}>
            <boxGeometry args={[0.04, 0.08, 0.04]} />
            <meshStandardMaterial color="#d0d7de" metalness={0.95} roughness={0.1} />
          </mesh>
        ))}
      </group>

      {/* Exhaust Camshaft with Lobes */}
      <group ref={exhaustCamRef} position={[-0.3, 0.62, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 1.05, 12]} />
          <meshStandardMaterial color="#9aa4b2" metalness={0.95} roughness={0.1} />
        </mesh>
        {[-0.36, -0.12, 0.12, 0.36].map((z, idx) => (
          <mesh key={idx} position={[0, 0.03, z]}>
            <boxGeometry args={[0.04, 0.08, 0.04]} />
            <meshStandardMaterial color="#d0d7de" metalness={0.95} roughness={0.1} />
          </mesh>
        ))}
      </group>

      {/* 8 Poppet Spring Valves */}
      {pistonData.map((p, idx) => (
        <group key={idx}>
          {/* Intake Valve */}
          <group ref={valveRefs[idx * 2]} position={[0.22, 0.58, p.z]}>
            <mesh>
              <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
              <meshStandardMaterial color="#d0d7de" metalness={0.9} />
            </mesh>
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.06, 8]} />
              <meshStandardMaterial color="#ffaa00" wireframe />
            </mesh>
          </group>

          {/* Exhaust Valve */}
          <group ref={valveRefs[idx * 2 + 1]} position={[-0.22, 0.58, p.z]}>
            <mesh>
              <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
              <meshStandardMaterial color="#d0d7de" metalness={0.9} />
            </mesh>
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.06, 8]} />
              <meshStandardMaterial color="#ffaa00" wireframe />
            </mesh>
          </group>
        </group>
      ))}

      {/* ================= 3. INTERNAL CRANKSHAFT & COUNTERWEIGHTS ================= */}
      <group ref={crankShaftGroupRef} position={[0, -0.28, 0]}>
        {/* Main Crankshaft Center Shaft */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 1.08, 16]} />
          <meshStandardMaterial color="#7a828e" metalness={0.9} roughness={0.15} />
        </mesh>
        {/* 4 Counterweight Lobe Webs */}
        {[-0.36, -0.12, 0.12, 0.36].map((z, idx) => (
          <mesh key={idx} position={[0, -0.09, z]}>
            <boxGeometry args={[0.22, 0.14, 0.06]} />
            <meshStandardMaterial color="#555c68" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* ================= 4. 4 MOVING PISTONS & COMBUSTION FIRE FLASHES ================= */}
      {pistonData.map((p, idx) => (
        <group key={idx} position={[0, 0, p.z]}>
          {/* Cylinder Bore Liner Sleeve */}
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.48, 16]} />
            <meshStandardMaterial color="#4a525d" wireframe transparent opacity={0.35} />
          </mesh>

          {/* Internal Combustion Flame Flash Point */}
          <mesh ref={flameMeshRefs[idx]} position={[0, 0.36, 0]}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshBasicMaterial color="#ff6600" transparent opacity={0.0} toneMapped={false} />
          </mesh>
          <pointLight ref={flameLightRefs[idx]} color="#ff7700" distance={1.8} decay={2} intensity={0} position={[0, 0.36, 0]} />

          {/* Reciprocating Aluminium Piston Crown */}
          <group ref={pistonRefs[idx]} position={[0, 0.22, 0]}>
            <mesh>
              <cylinderGeometry args={[0.11, 0.11, 0.12, 16]} />
              <meshStandardMaterial color="#dce4ec" metalness={0.95} roughness={0.1} />
            </mesh>
            {/* Compression Piston Rings */}
            <mesh position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.112, 0.112, 0.015, 16]} />
              <meshStandardMaterial color="#111" metalness={0.8} />
            </mesh>
          </group>

          {/* Steel Connecting Rod */}
          <mesh ref={conRodRefs[idx]} position={[0, 0.05, 0]}>
            <boxGeometry args={[0.035, 0.28, 0.035]} />
            <meshStandardMaterial color="#3a404a" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* ================= 5. BILLET ANODIZED FUEL RAIL & PRESSURE GAUGE ================= */}
      <group position={[0.48, 0.62, 0]}>
        {/* Purple Anodized Billet Fuel Rail */}
        <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.95, 12]} />
          <meshStandardMaterial color="#9900ff" metalness={0.9} roughness={0.1} />
        </mesh>

        {/* 4 Direct Fuel Injector Nozzles */}
        {[-0.36, -0.12, 0.12, 0.36].map((z, idx) => (
          <mesh key={idx} position={[-0.04, -0.06, z]} rotation={[0, 0, -0.5]}>
            <cylinderGeometry args={[0.02, 0.02, 0.09, 8]} />
            <meshStandardMaterial color="#d0d7de" metalness={0.95} />
          </mesh>
        ))}

        {/* Analog Fuel Pressure Gauge */}
        <group position={[0, 0.1, 0.52]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.04, 16]} />
            <meshStandardMaterial color="#111" metalness={0.8} />
          </mesh>
          <mesh position={[0.022, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.048, 16]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      </group>

      {/* ================= 6. FRONT STRUT TOWER BRACE BAR ================= */}
      <mesh geometry={strutBraceGeometry}>
        <meshStandardMaterial color="#dbe2ea" metalness={0.95} roughness={0.15} />
      </mesh>
      {/* Left Strut Tower Bracket */}
      <mesh position={[-1.35, 0.72, -0.2]}>
        <cylinderGeometry args={[0.18, 0.22, 0.08, 16]} />
        <meshStandardMaterial color="#b31b1b" metalness={0.8} />
      </mesh>
      {/* Right Strut Tower Bracket */}
      <mesh position={[1.35, 0.72, -0.2]}>
        <cylinderGeometry args={[0.18, 0.22, 0.08, 16]} />
        <meshStandardMaterial color="#b31b1b" metalness={0.8} />
      </mesh>

      {/* ================= 7. TURBOCHARGER & FRONT-MOUNT INTERCOOLER (FMIC) ================= */}
      <group position={[-0.88, 0.05, -0.1]}>
        {/* Turbo Exhaust Scroll Housing */}
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.18, 0.08, 16, 24]} />
          <meshStandardMaterial color="#7a4b27" metalness={0.85} roughness={0.35} />
        </mesh>

        {/* Turbo Compressor Aluminum Casing */}
        <mesh position={[0, 0, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.16, 0.22, 16]} />
          <meshStandardMaterial color="#d0d7de" metalness={0.9} roughness={0.15} />
        </mesh>

        {/* High-Speed Spinning Compressor Impeller */}
        <group ref={turboImpellerRef} position={[0, 0, 0.22]}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]} position={[0, 0.06, 0]}>
              <boxGeometry args={[0.02, 0.1, 0.02]} />
              <meshStandardMaterial color="#00e5ff" metalness={0.95} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Front-Mount Intercooler Core (FMIC) */}
      <group position={[0, -0.4, 1.32]}>
        <mesh>
          <boxGeometry args={[1.9, 0.38, 0.12]} />
          <meshStandardMaterial color="#c0c7d0" metalness={0.95} roughness={0.2} />
        </mesh>
        {/* Blue Silicone Hose Couplers */}
        <mesh position={[-0.95, 0, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.15, 16]} rotation={[0, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#0055ff" roughness={0.6} />
        </mesh>
        <mesh position={[0.95, 0, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.15, 16]} rotation={[0, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#0055ff" roughness={0.6} />
        </mesh>
      </group>

      {/* Polished Aluminum Boost Charge Pipe */}
      <mesh geometry={boostPipeGeometry}>
        <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
      </mesh>

      {/* ================= 8. CHROME INTAKE RUNNERS & AIR FILTER ================= */}
      {intakeRunners.map((geom, idx) => (
        <mesh key={idx} geometry={geom}>
          <meshStandardMaterial color="#e0e6ed" metalness={0.95} roughness={0.1} />
        </mesh>
      ))}

      {/* Central Intake Plenum */}
      <mesh position={[0.65, 0.85, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 1.0, 16]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#d0d7de" metalness={0.9} roughness={0.15} />
      </mesh>

      {/* Throttle Body & Cold Air Filter Box */}
      <mesh position={[0.65, 0.85, -0.6]}>
        <cylinderGeometry args={[0.14, 0.14, 0.22, 16]} rotation={[Math.PI / 2, 0, 0]} />
        <meshStandardMaterial color="#555" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[1.15, 0.65, -1.2]}>
        <boxGeometry args={[0.55, 0.45, 0.55]} />
        <meshStandardMaterial color="#1a1c22" roughness={0.6} />
      </mesh>

      {/* Thermal Glowing Ceramic Exhaust Headers */}
      {exhaustRunners.map((geom, idx) => (
        <mesh key={idx} geometry={geom}>
          <meshStandardMaterial 
            ref={exhaustMatRef} 
            color="#5a2d12" 
            metalness={0.85} 
            roughness={0.25}
            emissive="#ff4400"
            emissiveIntensity={0.8}
          />
        </mesh>
      ))}

      {/* ================= 9. SERPENTINE PULLEYS & BELT DRIVE ================= */}
      <group position={[0, 0, 0.62]}>
        {/* Crankshaft Main Pulley */}
        <mesh ref={crankPulleyRef} position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.08, 24]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#1e2229" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* Alternator Housing & Pulley */}
        <mesh position={[-0.45, 0.32, -0.15]}>
          <cylinderGeometry args={[0.22, 0.22, 0.35, 16]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#7a828e" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh ref={altPulleyRef} position={[-0.45, 0.32, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.08, 20]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#00adb5" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Water Pump Pulley */}
        <mesh ref={waterPulleyRef} position={[0.1, 0.15, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.08, 20]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#00adb5" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* Belt Tensioner Pulley */}
        <mesh ref={tensPulleyRef} position={[0.42, -0.12, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.08, 16]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#333" metalness={0.7} roughness={0.4} />
        </mesh>

        {/* Serpentine Rubber Belt */}
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[1.05, 0.75, 0.06]} />
          <meshStandardMaterial color="#0a0a0c" roughness={0.9} wireframe />
        </mesh>
      </group>

      {/* ================= 10. RADIATOR & DUAL ELECTRIC COOLING FANS ================= */}
      <group position={[0, 0, 1.25]}>
        {/* Radiator Core Grid */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[2.1, 0.95, 0.08]} />
          <meshStandardMaterial color="#1a1e24" metalness={0.6} roughness={0.6} />
        </mesh>

        {/* Left Cooling Fan */}
        <group position={[-0.48, 0, -0.08]}>
          <mesh>
            <ringGeometry args={[0.28, 0.32, 24]} />
            <meshStandardMaterial color="#111" side={THREE.DoubleSide} />
          </mesh>
          <group ref={fanLeftRef}>
            <mesh>
              <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} rotation={[Math.PI / 2, 0, 0]} />
              <meshStandardMaterial color="#222" />
            </mesh>
            {fanBlades.map((ang, idx) => (
              <mesh key={idx} rotation={[0, 0, ang]} position={[0, 0.16, 0]}>
                <boxGeometry args={[0.06, 0.22, 0.02]} />
                <meshStandardMaterial color="#00adb5" metalness={0.4} roughness={0.4} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Right Cooling Fan */}
        <group position={[0.48, 0, -0.08]}>
          <mesh>
            <ringGeometry args={[0.28, 0.32, 24]} />
            <meshStandardMaterial color="#111" side={THREE.DoubleSide} />
          </mesh>
          <group ref={fanRightRef}>
            <mesh>
              <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} rotation={[Math.PI / 2, 0, 0]} />
              <meshStandardMaterial color="#222" />
            </mesh>
            {fanBlades.map((ang, idx) => (
              <mesh key={idx} rotation={[0, 0, ang]} position={[0, 0.16, 0]}>
                <boxGeometry args={[0.06, 0.22, 0.02]} />
                <meshStandardMaterial color="#00adb5" metalness={0.4} roughness={0.4} />
              </mesh>
            ))}
          </group>
        </group>
      </group>

      {/* ================= 11. ILLUMINATED FLUID RESERVOIRS ================= */}
      {/* Coolant Expansion Reservoir (Glowing Neon-Green Liquid) */}
      <group position={[1.1, 0.45, 0.6]}>
        <mesh>
          <boxGeometry args={[0.38, 0.48, 0.32]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.35} roughness={0.1} />
        </mesh>
        <mesh position={[0, -0.08, 0]}>
          <boxGeometry args={[0.34, 0.3, 0.28]} />
          <meshStandardMaterial 
            color="#00ff66" 
            emissive="#00ff66" 
            emissiveIntensity={0.8} 
            transparent 
            opacity={0.8} 
          />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.06, 16]} />
          <meshStandardMaterial color="#ffcc00" metalness={0.9} />
        </mesh>
      </group>

      {/* Windshield Washer Fluid Reservoir (Translucent Blue) */}
      <group position={[1.1, 0.15, -0.2]}>
        <mesh>
          <boxGeometry args={[0.32, 0.5, 0.3]} />
          <meshStandardMaterial color="#0088ff" emissive="#0088ff" emissiveIntensity={0.4} transparent opacity={0.65} />
        </mesh>
      </group>

      {/* ================= 12. 12V BATTERY & TRANSPARENT FUSE RELAY BOX ================= */}
      <group position={[-1.05, 0.45, -0.85]}>
        <mesh>
          <boxGeometry args={[0.55, 0.42, 0.4]} />
          <meshStandardMaterial color="#14171c" roughness={0.5} />
        </mesh>
        {/* Red Positive Terminal */}
        <mesh position={[-0.18, 0.24, 0.1]}>
          <cylinderGeometry args={[0.035, 0.035, 0.07, 12]} />
          <meshStandardMaterial color="#ff2222" />
        </mesh>
        {/* Black Negative Terminal */}
        <mesh position={[0.18, 0.24, 0.1]}>
          <cylinderGeometry args={[0.035, 0.035, 0.07, 12]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      </group>

      {/* Transparent Fuse & Relay Power Distribution Center */}
      <group position={[-1.15, 0.85, -0.3]}>
        <mesh>
          <boxGeometry args={[0.48, 0.28, 0.42]} />
          <meshStandardMaterial 
            color="#2a303c" 
            metalness={0.9} 
            roughness={0.2}
            emissive={isCutoff ? '#ff1122' : '#00e5ff'}
            emissiveIntensity={isCutoff ? 1.0 : 0.3}
          />
        </mesh>
        {/* Smoky Transparent Cover */}
        <mesh position={[0, 0.15, 0]}>
          <boxGeometry args={[0.44, 0.04, 0.38]} />
          <meshStandardMaterial color="#00ffff" transparent opacity={0.25} depthWrite={false} />
        </mesh>
        {/* 8 Multi-Colored Miniature Blade Fuses */}
        {fuseColors.map((col, idx) => (
          <mesh key={idx} position={[-0.15 + (idx % 4) * 0.1, 0.13, -0.08 + Math.floor(idx / 4) * 0.16]}>
            <boxGeometry args={[0.04, 0.05, 0.04]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.5} />
          </mesh>
        ))}
        {/* ECU Status LED */}
        <mesh position={[0, 0.17, 0.17]}>
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshBasicMaterial color={isCutoff ? '#ff0033' : '#00ff66'} />
        </mesh>
      </group>

      {/* ================= 13. TRANSMISSION GEARBOX ================= */}
      <group position={[0, -0.15, -1.1]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.52, 0.42, 0.45, 16]} />
          <meshStandardMaterial color="#4a525d" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.05, -0.45]}>
          <boxGeometry args={[0.65, 0.55, 0.75]} />
          <meshStandardMaterial color="#353b45" metalness={0.8} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}
