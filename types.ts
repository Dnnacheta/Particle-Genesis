export enum ParticleShape {
  Heart = 'Heart',
  Flower = 'Flower',
  Saturn = 'Saturn',
  Crucifix = 'Crucifix',
  Fireworks = 'Fireworks',
  Sphere = 'Sphere',
  Spiral = 'Spiral'
}

export interface HandData {
  leftHand: {
    present: boolean;
    wrist: { x: number; y: number; z: number };
    closed: number; // 0 (open) to 1 (closed)
  };
  rightHand: {
    present: boolean;
    wrist: { x: number; y: number; z: number };
    closed: number;
  };
  distance: number; // Distance between hands (0 to 1 normalized)
}

export interface ParticleConfig {
  shape: ParticleShape;
  color: string;
}
