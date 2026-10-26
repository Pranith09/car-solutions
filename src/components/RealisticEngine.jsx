import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const ENGINE_SCALE = 3.25;

// 3D Engine Model Loader from public/car_engine.glb
function CarEngine3DModel({ isCutoff = false }) {
  const { scene } = useGLTF('/car_engine.glb');

  // Traverse and tune materials for photorealistic metallic rendering
  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child.isMesh && child.material) {
        child.castShadow = true;
        child.receiveShadow = true;

        const updateMat = (mat) => {
          const m = mat.clone();
          m.side = THREE.DoubleSide;
          // Ensure metallic engine block & components pop with reflections
          if (m.metalness === undefined || m.metalness === 0) {
            m.metalness = 0.85;
          }
          if (m.roughness === undefined || m.roughness > 0.6) {
            m.roughness = 0.25;
          }
          m.needsUpdate = true;
          return m;
        };

        if (Array.isArray(child.material)) {
          child.material = child.material.map(updateMat);
        } else {
          child.material = updateMat(child.material);
        }
      }
    });
    return clone;
  }, [scene]);

  // Update emissive alert state on ignition cutoff
  useMemo(() => {
    clonedScene.traverse((child) => {
      if (child.isMesh && child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((mat) => {
            if (isCutoff) {
              mat.emissive = new THREE.Color('#ff1122');
              mat.emissiveIntensity = 0.45;
            } else {
              mat.emissive = new THREE.Color('#000000');
              mat.emissiveIntensity = 0.0;
            }
          });
        } else {
          if (isCutoff) {
            child.material.emissive = new THREE.Color('#ff1122');
            child.material.emissiveIntensity = 0.45;
          } else {
            child.material.emissive = new THREE.Color('#000000');
            child.material.emissiveIntensity = 0.0;
          }
        }
      }
    });
  }, [clonedScene, isCutoff]);

  return (
    // Centering & orienting the enlarged 3D Twin-Turbo V6 model:
    // Raw center is [0, -0.023, 0.182]. Rotated by 180° around Y so front belt faces forward (-Z).
    <primitive 
      object={clonedScene} 
      position={[0, 0.023 * ENGINE_SCALE, 0.182 * ENGINE_SCALE]} 
      rotation={[0, Math.PI, 0]} 
      scale={[ENGINE_SCALE, ENGINE_SCALE, ENGINE_SCALE]} 
    />
  );
}

export default function RealisticEngine({ 
  position = [0, 1.8, -4.8], 
  isRunning = true, 
  isCutoff = false,
  rpm = 2200 
}) {
  const engineGroup = useRef();
  const fanLeftRef = useRef();
  const fanRightRef = useRef();

  // Fine-tuned engine bay placement for the enlarged engine
  const bayPos = useMemo(() => [
    position[0], 
    position[1] - 0.35, 
    position[2] + 0.35
  ], [position]);

  // Strut Tower Brace Bar Curve arched higher to clear the larger engine
  const strutBraceGeometry = useMemo(() => {
    const p1 = new THREE.Vector3(-1.45, 0.85, -0.2);
    const p2 = new THREE.Vector3(-0.75, 1.35, -0.2);
    const p3 = new THREE.Vector3(0.75, 1.35, -0.2);
    const p4 = new THREE.Vector3(1.45, 0.85, -0.2);
    const curve = new THREE.CatmullRomCurve3([p1, p2, p3, p4]);
    return new THREE.TubeGeometry(curve, 24, 0.045, 12, false);
  }, []);

  // Front Radiator Fan blade angles
  const fanBlades = useMemo(() => [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3), []);

  // Multi-colored miniature blade fuses for power distribution box
  const fuseColors = ['#ff2244', '#00e5ff', '#ffcc00', '#33ff77', '#ff2244', '#00e5ff', '#ffcc00', '#33ff77'];

  useFrame((state, delta) => {
    const rotSpeed = isRunning ? (rpm / 60) * Math.PI * 2 * delta * 0.15 : 0;

    // Realistic high-frequency engine idle vibration when running
    if (engineGroup.current) {
      if (isRunning) {
        engineGroup.current.position.y = bayPos[1] + Math.sin(state.clock.elapsedTime * 45) * 0.006;
        engineGroup.current.position.x = bayPos[0] + Math.cos(state.clock.elapsedTime * 35) * 0.003;
        engineGroup.current.rotation.z = Math.sin(state.clock.elapsedTime * 40) * 0.002;
      } else {
        engineGroup.current.position.y = bayPos[1];
        engineGroup.current.position.x = bayPos[0];
        engineGroup.current.rotation.z = 0;
      }
    }

    // Cooling fan rotation
    if (fanLeftRef.current) fanLeftRef.current.rotation.z += rotSpeed * 2.0;
    if (fanRightRef.current) fanRightRef.current.rotation.z -= rotSpeed * 2.0;
  });

  return (
    <group ref={engineGroup} position={bayPos}>
      {/* ================= 1. 3D DOWNLOADED ENGINE MODEL ================= */}
      <ErrorBoundary fallback={
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.5, 1.2, 1.4]} />
          <meshStandardMaterial color="#ff3333" wireframe />
          <Html position={[0, 1.0, 0]} center>
            <div style={{ color: 'white', background: 'rgba(255,0,0,0.85)', padding: '10px', borderRadius: '4px', textAlign: 'center', whiteSpace: 'nowrap' }}>
              <strong>Loading 3D Engine Model (car_engine.glb)...</strong>
            </div>
          </Html>
        </mesh>
      }>
        <React.Suspense fallback={
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[1.4, 1.0, 1.3]} />
            <meshStandardMaterial color="#00e5ff" wireframe transparent opacity={0.3} />
          </mesh>
        }>
          <CarEngine3DModel isCutoff={isCutoff} />
        </React.Suspense>
      </ErrorBoundary>

      {/* ================= 2. FRONT STRUT TOWER BRACE BAR ================= */}
      <mesh geometry={strutBraceGeometry}>
        <meshStandardMaterial color="#dbe2ea" metalness={0.95} roughness={0.15} />
      </mesh>
      <mesh position={[-1.35, 0.72, -0.2]}>
        <cylinderGeometry args={[0.18, 0.22, 0.08, 16]} />
        <meshStandardMaterial color="#b31b1b" metalness={0.8} />
      </mesh>
      <mesh position={[1.35, 0.72, -0.2]}>
        <cylinderGeometry args={[0.18, 0.22, 0.08, 16]} />
        <meshStandardMaterial color="#b31b1b" metalness={0.8} />
      </mesh>

      {/* ================= 3. FRONT RADIATOR & DUAL ELECTRIC COOLING FANS ================= */}
      <group position={[0, 0, -1.65]}>
        {/* Radiator Core Grid */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[2.3, 1.05, 0.08]} />
          <meshStandardMaterial color="#1a1e24" metalness={0.6} roughness={0.6} />
        </mesh>

        {/* Left Cooling Fan */}
        <group position={[-0.52, 0, 0.08]}>
          <mesh>
            <ringGeometry args={[0.3, 0.35, 24]} />
            <meshStandardMaterial color="#111" side={THREE.DoubleSide} />
          </mesh>
          <group ref={fanLeftRef}>
            <mesh>
              <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} rotation={[Math.PI / 2, 0, 0]} />
              <meshStandardMaterial color="#222" />
            </mesh>
            {fanBlades.map((ang, idx) => (
              <mesh key={idx} rotation={[0, 0, ang]} position={[0, 0.18, 0]}>
                <boxGeometry args={[0.06, 0.24, 0.02]} />
                <meshStandardMaterial color="#00adb5" metalness={0.4} roughness={0.4} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Right Cooling Fan */}
        <group position={[0.52, 0, 0.08]}>
          <mesh>
            <ringGeometry args={[0.3, 0.35, 24]} />
            <meshStandardMaterial color="#111" side={THREE.DoubleSide} />
          </mesh>
          <group ref={fanRightRef}>
            <mesh>
              <cylinderGeometry args={[0.09, 0.09, 0.05, 16]} rotation={[Math.PI / 2, 0, 0]} />
              <meshStandardMaterial color="#222" />
            </mesh>
            {fanBlades.map((ang, idx) => (
              <mesh key={idx} rotation={[0, 0, ang]} position={[0, 0.18, 0]}>
                <boxGeometry args={[0.06, 0.24, 0.02]} />
                <meshStandardMaterial color="#00adb5" metalness={0.4} roughness={0.4} />
              </mesh>
            ))}
          </group>
        </group>
      </group>

      {/* ================= 4. FRONT-MOUNT INTERCOOLER (FMIC) ================= */}
      <group position={[0, -0.4, -1.75]}>
        <mesh>
          <boxGeometry args={[2.05, 0.42, 0.12]} />
          <meshStandardMaterial color="#c0c7d0" metalness={0.95} roughness={0.2} />
        </mesh>
        <mesh position={[-1.02, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.15, 16]} rotation={[0, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#0055ff" roughness={0.6} />
        </mesh>
        <mesh position={[1.02, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.15, 16]} rotation={[0, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#0055ff" roughness={0.6} />
        </mesh>
      </group>

      {/* ================= 5. ILLUMINATED FLUID RESERVOIRS ================= */}
      {/* Coolant Expansion Reservoir (Glowing Neon-Green Liquid) */}
      <group position={[1.25, 0.45, -0.6]}>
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
      <group position={[1.25, 0.15, 0.2]}>
        <mesh>
          <boxGeometry args={[0.32, 0.5, 0.3]} />
          <meshStandardMaterial color="#0088ff" emissive="#0088ff" emissiveIntensity={0.4} transparent opacity={0.65} />
        </mesh>
      </group>

      {/* ================= 6. 12V BATTERY & TRANSPARENT FUSE RELAY BOX ================= */}
      <group position={[-1.2, 0.45, 0.85]}>
        <mesh>
          <boxGeometry args={[0.55, 0.42, 0.4]} />
          <meshStandardMaterial color="#14171c" roughness={0.5} />
        </mesh>
        <mesh position={[-0.18, 0.24, 0.1]}>
          <cylinderGeometry args={[0.035, 0.035, 0.07, 12]} />
          <meshStandardMaterial color="#ff2222" />
        </mesh>
        <mesh position={[0.18, 0.24, 0.1]}>
          <cylinderGeometry args={[0.035, 0.035, 0.07, 12]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      </group>

      {/* Transparent Fuse & Relay Power Distribution Center */}
      <group position={[-1.25, 0.85, 0.3]}>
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
        <mesh position={[0, 0.15, 0]}>
          <boxGeometry args={[0.44, 0.04, 0.38]} />
          <meshStandardMaterial color="#00ffff" transparent opacity={0.25} depthWrite={false} />
        </mesh>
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

      {/* ================= 7. TRANSMISSION GEARBOX ================= */}
      <group position={[0, -0.25, 1.35]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.62, 0.52, 0.55, 16]} />
          <meshStandardMaterial color="#4a525d" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.05, 0.45]}>
          <boxGeometry args={[0.75, 0.65, 0.85]} />
          <meshStandardMaterial color="#353b45" metalness={0.8} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

useGLTF.preload('/car_engine.glb');
