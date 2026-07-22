import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import Scene from './components/Scene';
import UIModePicker from './components/UIModePicker';
import './components/DrunkSimulation.css';

function App() {
  const [mode, setMode] = useState('visualization'); // 'visualization' or 'drunk'

  return (
    <>
      <Canvas camera={{ position: [6, 3, 12], fov: 50 }}>
        <color attach="background" args={['#050505']} />
        <Suspense fallback={null}>
          <Scene mode={mode} />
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

      {mode === 'drunk' && (
        <div className="sensor-ui-fixed">
          <div className="sensor-ui-header">
            ACTIVE SENSOR: Electrochemical Gas Sensor (MQ-3 Variant)
          </div>
          <div className="sensor-ui-data alert">
            Detection: High Alcohol Presence detected.
          </div>
          <div className="sensor-ui-desc">
            How it Works: Adsorbs breath-borne alcohol vapor onto its surface; changes resistance of tin dioxide semiconductor, altering circuit voltage proportionally to BAC.
          </div>
        </div>
      )}
    </>
  );
}

export default App;
