import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Html, Environment } from '@react-three/drei';
import { useControls } from 'leva';
import DrunkSimulation from './DrunkSimulation';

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

function CarModelLoader() {
  const { scene } = useGLTF('/scene.gltf');
  return <primitive object={scene} position={[0, -1, 0]} scale={[3, 3, 3]} />;
}

function SafeCarModel() {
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
        <CarModelLoader />
      </React.Suspense>
    </ErrorBoundary>
  );
}

export default function Scene({ mode }) {
  const dummyRef = useRef();

  // Add Leva UI Controls so the user can perfectly place the dummy inside their specific car model
  const { dummyX, dummyY, dummyZ, dummyScale, dummyRotX, dummyRotY, dummyRotZ, sensorX, sensorY, sensorZ } = useControls('Align Dummy & Sensor', {
    dummyX: { value: -0.8, min: -5, max: 5, step: 0.05 },
    dummyY: { value: 0.3, min: -5, max: 5, step: 0.05 },
    dummyZ: { value: 0.3, min: -5, max: 5, step: 0.05 },
    dummyScale: { value: 1, min: 0.1, max: 3, step: 0.05 },
    dummyRotX: { value: 0.1, min: -Math.PI, max: Math.PI, step: 0.05 },
    dummyRotY: { value: Math.PI, min: -Math.PI, max: Math.PI, step: 0.05 },
    dummyRotZ: { value: 0, min: -Math.PI, max: Math.PI, step: 0.05 },
    sensorX: { value: -0.8, min: -5, max: 5, step: 0.05 },
    sensorY: { value: 0.3, min: -5, max: 5, step: 0.05 },
    sensorZ: { value: 1.6, min: -5, max: 5, step: 0.05 }
  });

  useFrame((state) => {
    if (dummyRef.current) {
      // Bobbing motion relative to base Y
      dummyRef.current.position.y = dummyY + Math.sin(state.clock.elapsedTime * 2) * 0.05;
      dummyRef.current.rotation.z = dummyRotZ + Math.sin(state.clock.elapsedTime * 0.5) * 0.05;
    }
  });

  return (
    <group>
      <ambientLight intensity={0.2} />
      <directionalLight position={[5, 10, 5]} intensity={1.5} />
      <Environment preset="city" />
      
      {/* Photorealistic GLTF Car Model */}
      <SafeCarModel />

      {/* The Dummy (Driver) */}
      <group ref={dummyRef} position={[dummyX, dummyY, dummyZ]} rotation={[dummyRotX, dummyRotY, dummyRotZ]} scale={dummyScale}>
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[0.8, 1.2, 0.4]} />
          <meshStandardMaterial color="#444" />
        </mesh>
        <mesh position={[0, 0.6, 0]} rotation={[0.2, 0.1, 0]}>
          <sphereGeometry args={[0.25, 32, 32]} />
          <meshStandardMaterial color="#666" />
        </mesh>
      </group>

      {/* Drunk Simulation Overlay & Interactions */}
      <DrunkSimulation 
        isActive={mode === 'drunk'} 
        dummyPosition={[dummyX, dummyY + 0.3 * dummyScale, dummyZ]} 
        sensorPosition={[sensorX, sensorY, sensorZ]} 
      />
    </group>
  );
}
