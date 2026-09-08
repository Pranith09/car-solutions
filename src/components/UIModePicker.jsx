import React from 'react';
import './UIModePicker.css';

export default function UIModePicker({ mode, setMode }) {
  const modes = [
    { id: 'visualization', label: 'Overview' },
    { id: 'drunk', label: 'Alcohol Interlock' },
    { id: 'drowsy', label: 'Fatigue Prevention' },
    { id: 'fuel', label: 'Fuel Efficiency' },
    { id: 'engineCooling', label: 'Engine Cooling' },
    { id: 'cabinCooling', label: 'Interior Cooling' }
  ];

  return (
    <div className="mode-picker">
      <div className="mode-picker-btns">
        {modes.map((m) => (
          <button 
            key={m.id}
            className={mode === m.id ? 'active' : ''} 
            onClick={() => setMode(m.id)}
          >
            <span>[</span>{m.label}<span>]</span>
          </button>
        ))}
      </div>
    </div>
  );
}
