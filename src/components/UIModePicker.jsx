import React from 'react';
import './UIModePicker.css';

export default function UIModePicker({ mode, setMode }) {
  return (
    <div className="mode-picker">
      <div className="mode-picker-header">
        <h1>[05] Formula Simulator</h1>
      </div>
      <div className="mode-picker-btns">
        <button 
          className={mode === 'visualization' ? 'active' : ''} 
          onClick={() => setMode('visualization')}
        >
          <span>[</span>Visualization<span>]</span>
        </button>
        <button 
          className={mode === 'drunk' ? 'active' : ''} 
          onClick={() => setMode('drunk')}
        >
          <span>[</span>Drunk & Drive Solution<span>]</span>
        </button>
      </div>
    </div>
  );
}
