import React from 'react';
import { ParticleShape } from '../types';

interface ControlsProps {
  currentShape: ParticleShape;
  setShape: (s: ParticleShape) => void;
  color: string;
  setColor: (c: string) => void;
  status: string;
}

const Controls: React.FC<ControlsProps> = ({ currentShape, setShape, color, setColor, status }) => {
  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none p-6 flex flex-col justify-between z-10">
      
      {/* Header */}
      <header className="flex justify-between items-start pointer-events-auto">
        <div>
           <h1 className="text-4xl font-light text-white tracking-widest uppercase drop-shadow-md">Genesis</h1>
           <p className="text-gray-400 text-xs mt-1 tracking-widest">WebGPU Particle System // MediaPipe Tracking</p>
           <div className="mt-4 flex items-center space-x-2">
             <div className={`w-2 h-2 rounded-full ${status === 'Tracking' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
             <span className="text-xs text-gray-300 font-mono uppercase">{status}</span>
           </div>
        </div>

        {/* Color Picker */}
        <div className="bg-black/30 backdrop-blur-md p-2 rounded-xl border border-white/10">
          <input 
            type="color" 
            value={color} 
            onChange={(e) => setColor(e.target.value)}
            className="w-10 h-10 rounded cursor-pointer bg-transparent border-none outline-none"
            title="Choose Particle Color"
          />
        </div>
      </header>

      {/* Instructional Hints */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none opacity-60">
        <p className="text-white/50 text-sm font-light tracking-widest mb-2">GESTURES</p>
        <div className="flex space-x-8 text-xs text-white/80 font-mono">
           <div className="flex flex-col items-center">
             <span className="text-xl mb-1">↔</span>
             <span>HAND DISTANCE</span>
             <span className="text-[10px] text-gray-500">SCALE</span>
           </div>
           <div className="flex flex-col items-center">
             <span className="text-xl mb-1">✊</span>
             <span>FIST CLOSE</span>
             <span className="text-[10px] text-gray-500">TENSION</span>
           </div>
        </div>
      </div>

      {/* Shape Selector Footer */}
      <footer className="pointer-events-auto overflow-x-auto pb-2 scrollbar-hide">
        <div className="flex space-x-4 bg-black/40 backdrop-blur-lg p-4 rounded-2xl border border-white/10 w-max mx-auto">
          {Object.values(ParticleShape).map((shape) => (
            <button
              key={shape}
              onClick={() => setShape(shape)}
              className={`
                px-6 py-2 rounded-lg text-sm font-semibold transition-all duration-300 border
                ${currentShape === shape 
                  ? 'bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.5)] scale-105' 
                  : 'bg-transparent text-gray-400 border-gray-700 hover:border-gray-400 hover:text-white'}
              `}
            >
              {shape}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
};

export default Controls;
