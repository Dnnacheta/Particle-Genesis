import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ParticleShape, HandData } from '../types';
import { generateGeometry } from '../utils/geometry';

interface ParticleSceneProps {
  shape: ParticleShape;
  color: string;
  handData: HandData;
}

const ParticleScene: React.FC<ParticleSceneProps> = ({ shape, color, handData }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const geometryRef = useRef<THREE.BufferGeometry | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const animationFrameRef = useRef<number>(0);

  // Shader Uniforms
  const uniforms = useRef({
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(color) },
    uScale: { value: 1.0 }, // Controlled by hand distance
    uTension: { value: 0.0 }, // Controlled by hand closing
    uMorphFactor: { value: 0.0 }, // Interpolation
  }).current;

  // Initialize Three.js
  useEffect(() => {
    if (!containerRef.current) return;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);
    scene.fog = new THREE.FogExp2(0x050505, 0.02);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 30;
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Geometry & Material
    const initialPositions = generateGeometry(shape);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(initialPositions, 3));
    // We use a 'target' attribute to interpolate towards
    geometry.setAttribute('target', new THREE.BufferAttribute(initialPositions.slice(), 3)); 
    geometryRef.current = geometry;

    // Shader Material
    const material = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: `
        uniform float uTime;
        uniform float uScale;
        uniform float uTension;
        uniform float uMorphFactor;
        
        attribute vec3 target;
        
        varying float vDistance;

        // Simplex noise function
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
        float snoise(vec3 v) {
          const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
          const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
          vec3 i  = floor(v + dot(v, C.yyy) );
          vec3 x0 = v - i + dot(i, C.xxx) ;
          vec3 g = step(x0.yzx, x0.xyz);
          vec3 l = 1.0 - g;
          vec3 i1 = min( g.xyz, l.zxy );
          vec3 i2 = max( g.xyz, l.zxy );
          vec3 x1 = x0 - i1 + C.xxx;
          vec3 x2 = x0 - i2 + C.yyy; // 2.0*C.x = 1/3 = C.y
          vec3 x3 = x0 - D.yyy;      // -1.0+3.0*C.x = -0.5 = -D.y
          i = mod289(i);
          vec4 p = permute( permute( permute(
                     i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
                   + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
                   + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
          float n_ = 0.142857142857; // 1.0/7.0
          vec3  ns = n_ * D.wyz - D.xzx;
          vec4 j = p - 49.0 * floor(p * ns.z * ns.z);  //  mod(p,7*7)
          vec4 x_ = floor(j * ns.z);
          vec4 y_ = floor(j - 7.0 * x_ );    // mod(j,N)
          vec4 x = x_ *ns.x + ns.yyyy;
          vec4 y = y_ *ns.x + ns.yyyy;
          vec4 h = 1.0 - abs(x) - abs(y);
          vec4 b0 = vec4( x.xy, y.xy );
          vec4 b1 = vec4( x.zw, y.zw );
          vec4 s0 = floor(b0)*2.0 + 1.0;
          vec4 s1 = floor(b1)*2.0 + 1.0;
          vec4 sh = -step(h, vec4(0.0));
          vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
          vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
          vec3 p0 = vec3(a0.xy,h.x);
          vec3 p1 = vec3(a0.zw,h.y);
          vec3 p2 = vec3(a1.xy,h.z);
          vec3 p3 = vec3(a1.zw,h.w);
          vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
          p0 *= norm.x;
          p1 *= norm.y;
          p2 *= norm.z;
          p3 *= norm.w;
          vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
          m = m * m;
          return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1),
                                        dot(p2,x2), dot(p3,x3) ) );
        }

        void main() {
          // Morphing logic
          vec3 mixedPos = mix(position, target, uMorphFactor);
          
          // Noise/Turbulence based on Tension (closed hands)
          float noise = snoise(mixedPos * 0.1 + uTime * 0.5);
          vec3 vibration = vec3(noise) * uTension * 5.0;
          
          // Apply Scale (distance between hands)
          // We apply scale relative to center
          vec3 finalPos = (mixedPos + vibration) * uScale;

          // Rotation effect based on time
          float angle = uTime * 0.1;
          mat3 rotY = mat3(
            cos(angle), 0.0, -sin(angle),
            0.0, 1.0, 0.0,
            sin(angle), 0.0, cos(angle)
          );
          
          finalPos = rotY * finalPos;

          vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          
          // Size attenuation
          gl_PointSize = (4.0 * uScale + (uTension * 2.0)) * (30.0 / -mvPosition.z);
          
          vDistance = length(finalPos);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vDistance;

        void main() {
          // Circle shape for point
          vec2 coord = gl_PointCoord - vec2(0.5);
          if (length(coord) > 0.5) discard;
          
          // Simple depth dimming
          float alpha = 1.0 - smoothstep(10.0, 50.0, vDistance);
          
          gl_FragColor = vec4(uColor, 0.8 * alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    materialRef.current = material;

    // Mesh
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);
    particlesRef.current = particles;

    // Resize Handler
    const handleResize = () => {
      if (cameraRef.current && rendererRef.current) {
        cameraRef.current.aspect = window.innerWidth / window.innerHeight;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    const animate = () => {
      const time = performance.now() * 0.001;
      uniforms.uTime.value = time;
      
      // Update Morph Factor
      // If we recently changed shape, we want to animate uMorphFactor from 0 to 1
      // But for simplicity in this demo, we just rely on updating attributes.
      // However, to make it smooth, we use a simple linear interpolation frame-by-frame on CPU attributes
      // or we can use two attributes and mix in shader.
      // Here we are using a mix in shader: Position is OLD, Target is NEW.
      // We will increment uMorphFactor.
      
      if (uniforms.uMorphFactor.value < 1.0) {
        uniforms.uMorphFactor.value += 0.02;
      }
      
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameRef.current);
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
      if (containerRef.current && rendererRef.current) {
        containerRef.current.removeChild(rendererRef.current.domElement);
      }
    };
  }, []);

  // Handle Prop Updates
  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.uniforms.uColor.value.set(color);
    }
  }, [color]);

  useEffect(() => {
    // When shape changes, we swap buffers
    if (geometryRef.current && particlesRef.current && materialRef.current) {
      const newPos = generateGeometry(shape);
      const geo = geometryRef.current;
      
      // Current positions become the start positions
      // Wait, we can't easily read back from shader mix. 
      // Simplified approach:
      // 1. We keep track of "current visual state" on CPU? No, too expensive.
      // 2. We just set 'position' to what 'target' was, and 'target' to new.
      //    But 'target' was the destination. So 'position' = 'target'.
      
      const currentTarget = geo.getAttribute('target').array;
      geo.setAttribute('position', new THREE.BufferAttribute(currentTarget, 3));
      geo.setAttribute('target', new THREE.BufferAttribute(newPos, 3));
      geo.attributes.position.needsUpdate = true;
      geo.attributes.target.needsUpdate = true;
      
      // Reset morph factor to animate
      materialRef.current.uniforms.uMorphFactor.value = 0.0;
    }
  }, [shape]);

  useEffect(() => {
    if (materialRef.current) {
      // Smooth lerp for scale to avoid jitter
      const currentScale = materialRef.current.uniforms.uScale.value;
      const targetScale = handData.distance > 0 ? 0.5 + (handData.distance * 3) : 1.0; 
      // Default scale 1.0 if no hands. If hands, map distance.
      // Distance is usually 0.1 to 0.8 roughly.
      
      materialRef.current.uniforms.uScale.value += (targetScale - currentScale) * 0.1;

      // Tension
      const leftClosed = handData.leftHand.present ? handData.leftHand.closed : 0;
      const rightClosed = handData.rightHand.present ? handData.rightHand.closed : 0;
      const maxTension = Math.max(leftClosed, rightClosed);
      
      // Smooth lerp for tension
      const currentTension = materialRef.current.uniforms.uTension.value;
      materialRef.current.uniforms.uTension.value += (maxTension - currentTension) * 0.1;
    }
  }, [handData]);

  return <div ref={containerRef} className="absolute inset-0 z-0" />;
};

export default ParticleScene;
