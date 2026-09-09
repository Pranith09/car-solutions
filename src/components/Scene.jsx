import React, { useRef, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Html, Environment } from '@react-three/drei';
import DrunkSimulation from './DrunkSimulation';
import DrowsySimulation from './DrowsySimulation';
import FuelEcoSimulation from './FuelEcoSimulation';
import CoolingSimulation from './CoolingSimulation';
import CabinCoolingSimulation from './CabinCoolingSimulation';
import InteriorDetails from './InteriorDetails';

// Positioning and alignment constants
const CAR_OPACITY = 0.25;
const CAR_WIREFRAME = false;
const XRAY_GLOW = true;

const DUMMY_X = 1.3;
const DUMMY_Y = 2.4;
const DUMMY_Z = -0.3;
const DUMMY_SCALE = 2.0;
const DUMMY_ROT_X = 0.25;
const DUMMY_ROT_Y = 3.14;
const DUMMY_ROT_Z = 0.0;

const SENSOR_X = 1.25;
const SENSOR_Y = 2.85;
const SENSOR_Z = -1.9;

const ENGINE_X = 0.0;
const ENGINE_Y = 1.8;
const ENGINE_Z = -4.8;

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function CarModelLoader({ opacity = CAR_OPACITY, isWireframe = CAR_WIREFRAME, xrayGlow = XRAY_GLOW }) {
  const { scene } = useGLTF('/scene.gltf');

  // Traverse and apply translucency / X-ray glass effect to car chassis and panels
  const translucentScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child.isMesh && child.material) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((mat) => {
            const m = mat.clone();
            m.transparent = true;
            m.opacity = opacity;
            m.depthWrite = opacity > 0.85;
            if (isWireframe) m.wireframe = true;
            if (xrayGlow) {
              m.emissive = new THREE.Color('#0066cc');
              m.emissiveIntensity = 0.25;
            }
            return m;
          });
        } else {
          const m = child.material.clone();
          m.transparent = true;
          m.opacity = opacity;
          m.depthWrite = opacity > 0.85;
          if (isWireframe) m.wireframe = true;
          if (xrayGlow) {
            m.emissive = new THREE.Color('#0066cc');
            m.emissiveIntensity = 0.25;
          }
          child.material = m;
        }
      }
    });
    return clone;
  }, [scene, opacity, isWireframe, xrayGlow]);

  return <primitive object={translucentScene} position={[0, -1, 0]} scale={[3, 3, 3]} />;
}

function SafeCarModel({ opacity, isWireframe, xrayGlow }) {
  return (
    <ErrorBoundary fallback={
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[4, 1.5, 7]} />
        <meshBasicMaterial color="#ff3333" wireframe />
        <Html position={[0, 1.5, 0]} center>
          <div style={{ color: 'white', background: 'rgba(255,0,0,0.8)', padding: '15px', borderRadius: '4px', textAlign: 'center', whiteSpace: 'nowrap' }}>
            <strong>Missing 3D Model: scene.gltf</strong><br/><br/>
            Please place <code>scene.gltf</code> and its associated files/folders<br/>
            in the <code>public/</code> folder.
          </div>
        </Html>
      </mesh>
    }>
      <React.Suspense fallback={null}>
        <CarModelLoader opacity={opacity} isWireframe={isWireframe} xrayGlow={xrayGlow} />
      </React.Suspense>
    </ErrorBoundary>
  );
}

export default function Scene({ mode, onPhaseUpdate }) {
  const dummyRef = useRef();
  const dummyHeadRef = useRef();
  const carGroupRef = useRef();
  const [drowsyState, setDrowsyState] = useState({ isNodding: false, isAlarm: false, nodAngle: 0, driftOffset: 0 });

  useFrame((state) => {
    if (dummyRef.current) {
      // Bobbing motion relative to base Y
      dummyRef.current.position.y = DUMMY_Y + Math.sin(state.clock.elapsedTime * 2) * 0.05;
      dummyRef.current.rotation.z = DUMMY_ROT_Z + (mode === 'drowsy' ? drowsyState.driftOffset * 0.2 : 0) + Math.sin(state.clock.elapsedTime * 0.5) * 0.05;
    }

    // Driver head nodding kinematics in Fatigue mode
    if (dummyHeadRef.current) {
      if (mode === 'drowsy') {
        dummyHeadRef.current.rotation.x = 0.2 + drowsyState.nodAngle;
      } else {
        dummyHeadRef.current.rotation.x = 0.2;
      }
    }

    // Subtle vehicle drift in Fatigue mode
    if (carGroupRef.current) {
      if (mode === 'drowsy') {
        carGroupRef.current.position.x = drowsyState.driftOffset * 0.6;
        carGroupRef.current.rotation.y = drowsyState.driftOffset * 0.08;
      } else {
        carGroupRef.current.position.x = 0;
        carGroupRef.current.rotation.y = 0;
      }
    }
  });

  return (
    <group ref={carGroupRef}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 10, 5]} intensity={1.8} />
      <Environment preset="city" />
      
      {/* Translucent / X-ray GLTF Car Model */}
      <SafeCarModel opacity={CAR_OPACITY} isWireframe={CAR_WIREFRAME} xrayGlow={XRAY_GLOW} />

      {/* Realistic Interior Mechanical & Cockpit Details */}
      <InteriorDetails 
        steeringPos={[SENSOR_X, SENSOR_Y, SENSOR_Z]} 
        isCutoff={mode === 'drunk'} 
      />

      {/* The Dummy (Driver) */}
      <group ref={dummyRef} position={[DUMMY_X, DUMMY_Y, DUMMY_Z]} rotation={[DUMMY_ROT_X, DUMMY_ROT_Y, DUMMY_ROT_Z]} scale={DUMMY_SCALE}>
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[0.8, 1.2, 0.4]} />
          <meshStandardMaterial color="#444" />
        </mesh>
        <mesh ref={dummyHeadRef} position={[0, 0.6, 0]} rotation={[0.2, 0.1, 0]}>
          <sphereGeometry args={[0.25, 32, 32]} />
          <meshStandardMaterial color={drowsyState.isAlarm && mode === 'drowsy' ? '#ff3344' : '#666'} />
        </mesh>
      </group>

      {/* 1. Alcohol Interlock Simulation & Mechanical Engine Base */}
      <DrunkSimulation 
        isActive={mode === 'drunk'} 
        dummyPosition={[DUMMY_X, DUMMY_Y + 0.3 * DUMMY_SCALE, DUMMY_Z]} 
        sensorPosition={[SENSOR_X, SENSOR_Y, SENSOR_Z]}
        enginePosition={[ENGINE_X, ENGINE_Y, ENGINE_Z]}
        onPhaseUpdate={onPhaseUpdate}
      />

      {/* 2. Driver Fatigue & Drowsiness Prevention */}
      <DrowsySimulation 
        isActive={mode === 'drowsy'}
        sensorPosition={[SENSOR_X, SENSOR_Y, SENSOR_Z]}
        dummyPosition={[DUMMY_X, DUMMY_Y + 0.3 * DUMMY_SCALE, DUMMY_Z]}
        onDrowsyUpdate={setDrowsyState}
      />

      {/* 3. Fuel Efficiency & Eco Dynamics */}
      <FuelEcoSimulation 
        isActive={mode === 'fuel'} 
      />

      {/* 4. Engine Thermal Management (Engine Cooling) */}
      <CoolingSimulation 
        isActive={mode === 'engineCooling'} 
        enginePosition={[ENGINE_X, ENGINE_Y, ENGINE_Z]}
      />

      {/* 5. Interior Cabin HVAC Cooling */}
      <CabinCoolingSimulation 
        isActive={mode === 'cabinCooling'} 
      />
    </group>
  );
}
