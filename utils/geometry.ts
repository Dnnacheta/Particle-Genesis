import { ParticleShape } from '../types';
import * as THREE from 'three';

const COUNT = 30000;

export const generateGeometry = (shape: ParticleShape): Float32Array => {
  const positions = new Float32Array(COUNT * 3);

  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    let x = 0, y = 0, z = 0;

    switch (shape) {
      case ParticleShape.Heart: {
        // Parametric Heart
        const phi = Math.random() * Math.PI * 2;
        const theta = Math.random() * Math.PI;
        // A variation of heart shape in 3D
        const r = 10 * (1 - Math.abs(theta - Math.PI/2)); // Density bias
        // Using a simpler heart equation
        const t = Math.random() * Math.PI * 2;
        const u = Math.random() * Math.PI; // Density distribution
        // Heart curve
        x = 16 * Math.pow(Math.sin(t), 3);
        y = 13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t);
        z = (Math.random() - 0.5) * 5; 
        
        // Spread it out a bit to make it 3D
        const scale = 0.5;
        x *= scale;
        y *= scale;
        z *= scale * 2;
        break;
      }
      case ParticleShape.Flower: {
        const u = Math.random() * Math.PI * 2;
        const v = Math.random() * Math.PI;
        const r = 5 + Math.cos(5 * u) * 2 + Math.sin(3 * v) * 2;
        x = r * Math.sin(v) * Math.cos(u);
        y = r * Math.sin(v) * Math.sin(u);
        z = r * Math.cos(v);
        break;
      }
      case ParticleShape.Saturn: {
        // Planet + Ring
        const isRing = Math.random() > 0.4;
        if (isRing) {
          const angle = Math.random() * Math.PI * 2;
          const radius = 12 + Math.random() * 6;
          x = Math.cos(angle) * radius;
          z = Math.sin(angle) * radius;
          y = (Math.random() - 0.5) * 0.5;
        } else {
          // Sphere
          const r = 6;
          const u = Math.random();
          const v = Math.random();
          const theta = 2 * Math.PI * u;
          const phi = Math.acos(2 * v - 1);
          x = r * Math.sin(phi) * Math.cos(theta);
          y = r * Math.sin(phi) * Math.sin(theta);
          z = r * Math.cos(phi);
        }
        break;
      }
      case ParticleShape.Crucifix: {
        const isVertical = Math.random() > 0.3;
        if (isVertical) {
          x = (Math.random() - 0.5) * 4;
          y = (Math.random() - 0.5) * 24;
          z = (Math.random() - 0.5) * 4;
        } else {
          x = (Math.random() - 0.5) * 16;
          y = (Math.random() - 0.5) * 4 + 4; // Shift up
          z = (Math.random() - 0.5) * 4;
        }
        break;
      }
      case ParticleShape.Fireworks: {
         // Explosion vectors
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos((Math.random() * 2) - 1);
        const r = Math.pow(Math.random(), 1/3) * 15; // Uniform sphere
        x = r * Math.sin(phi) * Math.cos(theta);
        y = r * Math.sin(phi) * Math.sin(theta);
        z = r * Math.cos(phi);
        break;
      }
      case ParticleShape.Spiral: {
         const t = i / COUNT * 20 * Math.PI;
         const r = i / COUNT * 10;
         x = r * Math.cos(t);
         z = r * Math.sin(t);
         y = (Math.random() - 0.5) * 5;
         break;
      }
      default: { // Sphere
        const r = 10;
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        x = r * Math.sin(phi) * Math.cos(theta);
        y = r * Math.sin(phi) * Math.sin(theta);
        z = r * Math.cos(phi);
      }
    }

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;
  }
  return positions;
};
