import React, { useState, Suspense, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import Scene from './components/Scene';
import UIModePicker from './components/UIModePicker';
import './components/DrunkSimulation.css';

function App() {
  const [mode, setMode] = useState('visualization'); // 'visualization' or 'drunk'
  const [simPhase, setSimPhase] = useState(0);

  const handlePhaseUpdate = useCallback((phase) => {
    setSimPhase(phase);
  }, []);

  return (
    <>
      <Canvas camera={{ position: [6, 3, 12], fov: 50 }}>
        <color attach="background" args={['#050505']} />
        <Suspense fallback={null}>
          <Scene mode={mode} onPhaseUpdate={handlePhaseUpdate} />
        </Suspense>
        <OrbitControls 
          enablePan={true} 
          target={[0, 1.5, 0]}
          minDistance={2} 
          maxDistance={30}
          maxPolarAngle={Math.PI / 2 + 0.1}
        />
      </Canvas>
      <UIModePicker mode={mode} setMode={setMode} />
    </>
  );
}

export default App;
