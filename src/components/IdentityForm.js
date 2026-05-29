import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';

const STEPS = [
  { id: 1, title: 'Basic Information' },
  { id: 2, title: 'Contact Details' },
  { id: 3, title: 'Review & Submit' }
];

// ============================================================
//  3D Noise (value noise) for organic particle swarming
// ============================================================
class Noise3D {
  constructor() {
    this.grad = [
      [1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],
      [1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],
      [0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]
    ];
    this.perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }
  fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  lerp(a, b, t) { return a + t * (b - a); }
  dot(g, x, y, z) { return g[0] * x + g[1] * y + g[2] * z; }
  noise(x, y, z) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    const dx = x - Math.floor(x);
    const dy = y - Math.floor(y);
    const dz = z - Math.floor(z);
    const u = this.fade(dx);
    const v = this.fade(dy);
    const w = this.fade(dz);
    const p = this.perm;
    const A = p[X] + Y;
    const AA = p[A] + Z;
    const AB = p[A + 1] + Z;
    const B = p[X + 1] + Y;
    const BA = p[B] + Z;
    const BB = p[B + 1] + Z;
    const g = this.grad;
    return this.lerp(
      this.lerp(
        this.lerp(this.dot(g[p[AA] % 12], dx, dy, dz), this.dot(g[p[BA] % 12], dx - 1, dy, dz), u),
        this.lerp(this.dot(g[p[AB] % 12], dx, dy - 1, dz), this.dot(g[p[BB] % 12], dx - 1, dy - 1, dz), u),
        v
      ),
      this.lerp(
        this.lerp(this.dot(g[p[AA + 1] % 12], dx, dy, dz - 1), this.dot(g[p[BA + 1] % 12], dx - 1, dy, dz - 1), u),
        this.lerp(this.dot(g[p[AB + 1] % 12], dx, dy - 1, dz - 1), this.dot(g[p[BB + 1] % 12], dx - 1, dy - 1, dz - 1), u),
        v
      ),
      w
    );
  }
  fbm(x, y, z, octaves = 3) {
    let value = 0;
    let amplitude = 0.5;
    let frequency = 1;
    for (let i = 0; i < octaves; i++) {
      value += amplitude * this.noise(x * frequency, y * frequency, z * frequency);
      amplitude *= 0.5;
      frequency *= 2;
    }
    return value;
  }
}

export default function IdentityForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '', nationalId: ''
  });

  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // ============================================================
  //  Tripo AI Particle Effect with Orange Theme
  // ============================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 500;

    // --- Scene ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#121214');

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.set(0, 0, 8);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    // --- 3D Geometry (Torus Knot) ---
    const geometry = new THREE.TorusKnotGeometry(1.6, 0.5, 256, 64);
    const positionAttribute = geometry.getAttribute('position');
    const vertexCount = positionAttribute.count;

    const targetPositions = new Float32Array(vertexCount * 3);
    for (let i = 0; i < vertexCount; i++) {
      targetPositions[i * 3]     = positionAttribute.array[i * 3];
      targetPositions[i * 3 + 1] = positionAttribute.array[i * 3 + 1];
      targetPositions[i * 3 + 2] = positionAttribute.array[i * 3 + 2];
    }

    // --- ORANGE Particle System (5,000) ---
    const PARTICLE_COUNT = 5000;
    const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
    const particleColors = new Float32Array(PARTICLE_COUNT * 3);
    const particleSizes = new Float32Array(PARTICLE_COUNT);
    const particlePhase = new Float32Array(PARTICLE_COUNT);
    const particleStartPos = new Float32Array(PARTICLE_COUNT * 3);
    const particleTarget = new Float32Array(PARTICLE_COUNT * 3);

    const orangePalette = [
      [1.0, 0.6, 0.1],   // bright orange
      [1.0, 0.4, 0.0],   // deep orange
      [1.0, 0.75, 0.2],  // golden orange
      [1.0, 0.85, 0.4],  // light orange
      [0.9, 0.5, 0.1],   // burnt orange
      [0.8, 0.3, 0.0]    // dark orange
    ];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const targetIdx = Math.floor(Math.random() * vertexCount) * 3;
      const tx = targetPositions[targetIdx];
      const ty = targetPositions[targetIdx + 1];
      const tz = targetPositions[targetIdx + 2];

      particleTarget[i * 3]     = tx;
      particleTarget[i * 3 + 1] = ty;
      particleTarget[i * 3 + 2] = tz;

      const radius = 2.5 + Math.random() * 3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      particleStartPos[i * 3]     = Math.sin(phi) * Math.cos(theta) * radius;
      particleStartPos[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * radius;
      particleStartPos[i * 3 + 2] = Math.cos(phi) * radius;

      particlePositions[i * 3]     = particleStartPos[i * 3];
      particlePositions[i * 3 + 1] = particleStartPos[i * 3 + 1];
      particlePositions[i * 3 + 2] = particleStartPos[i * 3 + 2];

      // Orange palette
      const c = orangePalette[Math.floor(Math.random() * orangePalette.length)];
      particleColors[i * 3]     = c[0];
      particleColors[i * 3 + 1] = c[1];
      particleColors[i * 3 + 2] = c[2];

      particleSizes[i] = 0.03 + Math.random() * 0.06;
      particlePhase[i] = Math.random() * Math.PI * 2;
    }

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
    particleGeometry.setAttribute('size', new THREE.BufferAttribute(particleSizes, 1));

    const particleMaterial = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        void main() {
          vColor = color;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          vec2 center = gl_PointCoord - vec2(0.5);
          float dist = length(center);
          if (dist > 0.5) discard;
          float glow = 1.0 - smoothstep(0.0, 0.5, dist);
          float core = smoothstep(0.2, 0.0, dist);
          vec3 color = vColor * (glow * 0.6 + core * 1.4);
          gl_FragColor = vec4(color, glow * 0.9);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // --- Solid Mesh with Orange Holographic Shader ---
    const meshMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uColor1: { value: new THREE.Color('#f2994a') },
        uColor2: { value: new THREE.Color('#ff6b35') }
      },
      vertexShader: `
        uniform float uReveal;
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying float vHeight;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vPosition = worldPos.xyz;
          vHeight = position.y;
          vec3 pos = position;
          float breathe = sin(uTime * 1.5 + position.x * 2.0 + position.y * 2.0) * 0.003;
          pos += normal * breathe;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uReveal;
        uniform float uTime;
        uniform vec3 uColor1;
        uniform vec3 uColor2;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying float vHeight;
        void main() {
          float clipHeight = mix(-2.5, 2.5, uReveal);
          if (vHeight > clipHeight) discard;
          vec3 viewDir = normalize(cameraPosition - vPosition);
          float fresnel = 1.0 - max(0.0, dot(vNormal, viewDir));
          fresnel = pow(fresnel, 2.5);
          float gridX = abs(sin(vPosition.x * 20.0 + uTime * 0.5));
          float gridY = abs(sin(vPosition.y * 20.0 + uTime * 0.5));
          float gridZ = abs(sin(vPosition.z * 20.0 + uTime * 0.5));
          float grid = max(max(gridX, gridY), gridZ);
          grid = smoothstep(0.85, 0.95, grid);
          float mixVal = vHeight * 0.25 + 0.5;
          vec3 baseColor = mix(uColor1, uColor2, mixVal);
          vec3 color = baseColor * 0.3 + vec3(1.0, 0.6, 0.3) * fresnel * 0.8 + vec3(1.0, 0.5, 0.1) * grid * 0.5;
          float edgeGlow = 1.0 - abs(vHeight - clipHeight) * 2.0;
          edgeGlow = clamp(edgeGlow, 0.0, 1.0);
          color += vec3(1.0, 0.4, 0.0) * edgeGlow * 0.6;
          float alpha = 0.85 + fresnel * 0.15;
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    const mesh = new THREE.Mesh(geometry, meshMaterial);
    scene.add(mesh);

    // --- Lights ---
    const ambientLight = new THREE.AmbientLight(0xff8844, 0.3);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0xf2994a, 2, 20);
    pointLight.position.set(3, 4, 5);
    scene.add(pointLight);
    const pointLight2 = new THREE.PointLight(0xff6b35, 2, 20);
    pointLight2.position.set(-3, -2, 4);
    scene.add(pointLight2);

    // --- Animation State ---
    const noise = new Noise3D();
    const PHASE_DURATION = 6.0;
    let animTime = 0;
    const posAttr = particleGeometry.getAttribute('position');
    const posArray = posAttr.array;

    const animate = (time) => {
      requestAnimationFrame(animate);

      const dt = 0.016;
      animTime += dt;

      const cycleTime = animTime % (PHASE_DURATION * 2);
      const phase = cycleTime < PHASE_DURATION ? 0 : 1;
      const localTime = phase === 0
        ? cycleTime / PHASE_DURATION
        : (cycleTime - PHASE_DURATION) / PHASE_DURATION;

      const revealProgress = phase === 0 ? 0 : Math.min(localTime * 1.2, 1.0);

      particleMaterial.uniforms.uTime.value = time * 0.001;
      meshMaterial.uniforms.uTime.value = time * 0.001;
      meshMaterial.uniforms.uReveal.value = revealProgress;

      const rotSpeed = 0.15 + (1 - revealProgress) * 0.2;
      mesh.rotation.y += dt * rotSpeed * 0.3;
      particles.rotation.y += dt * rotSpeed * 0.25;

      // Update positions
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const phase_offset = particlePhase[i];

        if (phase === 0) {
          // Phase 1: Swarming
          const t = time * 0.0003;
          const nx = particleStartPos[i3] * 0.8 + t + i * 0.001;
          const ny = particleStartPos[i3 + 1] * 0.8 + t + i * 0.002;
          const nz = particleStartPos[i3 + 2] * 0.8 + t + i * 0.003;
          const noiseVal = noise.fbm(nx, ny, nz, 3);
          const noiseVal2 = noise.fbm(nx + 100, ny + 100, nz + 100, 2);
          const orbitRadius = 2.0 + noiseVal * 2.0;
          const angle = t * 0.5 + phase_offset + noiseVal2 * 3.0;
          const verticalOffset = noiseVal2 * 2.0;
          const orbitX = Math.cos(angle) * orbitRadius;
          const orbitZ = Math.sin(angle) * orbitRadius;
          const orbitY = Math.sin(angle * 1.3 + phase_offset) * 1.5 + verticalOffset;
          const blend = 0.4 + 0.6 * (Math.sin(t + phase_offset) * 0.5 + 0.5);
          posArray[i3]     = particleStartPos[i3] * (1 - blend) + orbitX * blend;
          posArray[i3 + 1] = particleStartPos[i3 + 1] * (1 - blend) + orbitY * blend;
          posArray[i3 + 2] = particleStartPos[i3 + 2] * (1 - blend) + orbitZ * blend;
        } else {
          // Phase 2: Assembling
          const lerpSpeed = 0.04 + localTime * 0.03;
          posArray[i3]     += (particleTarget[i3]     - posArray[i3])     * lerpSpeed;
          posArray[i3 + 1] += (particleTarget[i3 + 1] - posArray[i3 + 1]) * lerpSpeed;
          posArray[i3 + 2] += (particleTarget[i3 + 2] - posArray[i3 + 2]) * lerpSpeed;
        }
      }
      posAttr.needsUpdate = true;

      // Pulse particle sizes near target during assembly
      if (phase === 1) {
        const sizes = particleGeometry.getAttribute('size').array;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          const dist = Math.sqrt(
            Math.pow(particleTarget[i3] - posArray[i3], 2) +
            Math.pow(particleTarget[i3 + 1] - posArray[i3 + 1], 2) +
            Math.pow(particleTarget[i3 + 2] - posArray[i3 + 2], 2)
          );
          const nearness = 1.0 - Math.min(dist * 2, 1.0);
          sizes[i] = (0.03 + Math.random() * 0.02) + nearness * 0.08;
        }
        particleGeometry.getAttribute('size').needsUpdate = true;
      }

      // Reset on new cycle
      if (phase === 0 && localTime < 0.02) {
        const sizes = particleGeometry.getAttribute('size').array;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          sizes[i] = 0.03 + Math.random() * 0.06;
          const i3 = i * 3;
          posArray[i3]     = particleStartPos[i3];
          posArray[i3 + 1] = particleStartPos[i3 + 1];
          posArray[i3 + 2] = particleStartPos[i3 + 2];
        }
        posAttr.needsUpdate = true;
        particleGeometry.getAttribute('size').needsUpdate = true;
      }

      renderer.render(scene, camera);
    };
    animate(0);

    // --- Resize ---
    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // ============================================================
  //  Form Logic
  // ============================================================
  const validateNationalId = (id) => {
    return /^\d{2}-\d{6,7}[A-Z]-\d{2}$/.test(id);
  };

  const [nationalIdError, setNationalIdError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'nationalId') {
      setNationalIdError('');
    }
  };

  const handleNationalIdBlur = () => {
    if (formData.nationalId && !validateNationalId(formData.nationalId)) {
      setNationalIdError('Enter a valid Zim ID (e.g. 12-3456789-A-01)');
    } else {
      setNationalIdError('');
    }
  };

  const formatNationalId = (e) => {
    const raw = e.target.value.replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
    let formatted = '';
    if (raw.length > 0) formatted = raw.substring(0, 2);
    if (raw.length > 2) formatted = raw.substring(0, 2) + '-' + raw.substring(2, 9);
    if (raw.length > 9) formatted = raw.substring(0, 2) + '-' + raw.substring(2, 9) + '-' + raw.substring(9, 10);
    if (raw.length > 10) formatted = raw.substring(0, 2) + '-' + raw.substring(2, 9) + '-' + raw.substring(9, 10) + '-' + raw.substring(10, 12);
    setFormData((prev) => ({ ...prev, nationalId: formatted }));
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (currentStep < STEPS.length) setCurrentStep((prev) => prev + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep((prev) => prev - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        access_key: '90a6a245-36b9-456a-8ee4-352d48d6c9a2',
        subject: `New Registration: ${formData.firstName} ${formData.lastName}`,
        name: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        phone: formData.phone,
        message: `New registration submitted:
First Name: ${formData.firstName}
Last Name: ${formData.lastName}
Email: ${formData.email}
Phone: ${formData.phone}
National ID: ${formData.nationalId}`
      };

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.success) {
        setIsSubmitted(true);
      } else {
        alert('Failed to send. Please try again.');
      }
    } catch (error) {
      console.error('Submission error:', error);
      alert('An error occurred. Please try again.');
    }
  };

  // ============================================================
  //  Render
  // ============================================================
  return React.createElement(
    'div',
    { className: 'flex flex-col md:flex-row min-h-screen bg-[#121214] text-white overflow-hidden' },

    // LEFT: ORANGE TRIpo AI 3D ANIMATION
    React.createElement(
      'div',
      { className: 'w-full md:w-1/2 h-[50vh] md:h-screen bg-[#121214] relative overflow-hidden' },
      React.createElement(
        'div',
        { ref: containerRef, className: 'w-full h-full flex items-center justify-center' },
        React.createElement('canvas', { ref: canvasRef, className: 'block w-full h-full' })
      ),
      // Orange gradient overlay
      React.createElement('div', { className: 'absolute inset-0 bg-gradient-to-br from-[#f2994a]/20 to-transparent pointer-events-none' }),

      // Step indicators
      React.createElement(
        'div',
        { className: 'absolute top-4 sm:top-6 left-4 sm:left-6 flex gap-2 sm:gap-3 z-10' },
        STEPS.map((step) =>
          React.createElement('div', {
            key: step.id,
            className: `h-2 rounded-full transition-all duration-500 ease-in-out transform ${
              currentStep >= step.id
                ? 'bg-[#f2994a] w-10 sm:w-14 scale-100'
                : 'bg-white/30 w-6 sm:w-8 scale-90 hover:scale-100 hover:bg-white/50'
            }`
          })
        )
      )
    ),

    // RIGHT: FORM
    React.createElement(
      'div',
      { className: 'w-full md:w-1/2 flex flex-col justify-center px-6 sm:px-8 py-10 md:p-16 bg-[#121214] border-l border-white/5 overflow-y-auto' },
      isSubmitted
        ? React.createElement(
            'div',
            { className: 'max-w-md w-full mx-auto text-center animate-fadeIn' },
            React.createElement('div', { className: 'w-20 h-20 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6' },
              React.createElement('svg', { className: 'w-10 h-10', fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' },
                React.createElement('path', { strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 2, d: 'M5 13l4 4L19 7' })
              )
            ),
            React.createElement('h2', { className: 'text-3xl font-bold mb-4' }, 'Registration Complete!'),
            React.createElement('p', { className: 'text-gray-400 mb-8' }, 'Your information has been successfully processed.'),
            React.createElement('button', {
              onClick: () => window.location.reload(),
              className: 'px-8 py-3 bg-[#f2994a] text-black font-bold rounded-lg hover:bg-[#e67e3a] transition-colors'
            }, 'Start Over')
          )
        : React.createElement(
            'div',
            { className: 'max-w-md w-full mx-auto' },
            React.createElement('span', { className: 'text-xs sm:text-sm font-semibold tracking-wider text-[#f2994a] uppercase' }, `Step ${currentStep} of ${STEPS.length}`),
            React.createElement('h2', { className: 'text-2xl sm:text-3xl font-bold mt-1 mb-6 sm:mb-8' }, STEPS[currentStep - 1].title),

            React.createElement(
              'form',
              { onSubmit: currentStep === STEPS.length ? handleSubmit : handleNext, className: 'space-y-5 sm:space-y-6' },

              currentStep === 1 && React.createElement(
                'div',
                { className: 'space-y-4 animate-fadeIn' },
                React.createElement('div', null,
                  React.createElement('label', { className: 'block text-xs sm:text-sm text-gray-400 mb-1.5 sm:mb-2 font-medium' }, 'First Name'),
                  React.createElement('input', { type: 'text', name: 'firstName', value: formData.firstName, onChange: handleInputChange, className: 'w-full bg-[#1e1e24] border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#f2994a] focus:ring-2 focus:ring-[#f2994a]/30 transition-all duration-300 hover:border-gray-500', required: true })
                ),
                React.createElement('div', null,
                  React.createElement('label', { className: 'block text-xs sm:text-sm text-gray-400 mb-1.5 sm:mb-2 font-medium' }, 'Last Name'),
                  React.createElement('input', { type: 'text', name: 'lastName', value: formData.lastName, onChange: handleInputChange, className: 'w-full bg-[#1e1e24] border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#f2994a] focus:ring-2 focus:ring-[#f2994a]/30 transition-all duration-300 hover:border-gray-500', required: true })
                ),
                React.createElement('div', null,
                  React.createElement('label', { className: 'block text-xs sm:text-sm text-gray-400 mb-1.5 sm:mb-2 font-medium' }, 'National ID (Zimbabwe)'),
                  React.createElement('input', { type: 'text', name: 'nationalId', value: formData.nationalId, onChange: formatNationalId, onBlur: handleNationalIdBlur, placeholder: 'e.g. 12-3456789-A-01', className: `w-full bg-[#1e1e24] border rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 transition-all duration-300 hover:border-gray-500 ${nationalIdError ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30' : 'border-gray-700 focus:border-[#f2994a] focus:ring-[#f2994a]/30'}`, required: true }),
                  nationalIdError && React.createElement('p', { className: 'text-red-400 text-xs mt-1' }, nationalIdError)
                )
              ),

              currentStep === 2 && React.createElement(
                'div',
                { className: 'space-y-4 animate-fadeIn' },
                React.createElement('div', null,
                  React.createElement('label', { className: 'block text-xs sm:text-sm text-gray-400 mb-1.5 sm:mb-2 font-medium' }, 'Email Address'),
                  React.createElement('input', { type: 'email', name: 'email', value: formData.email, onChange: handleInputChange, className: 'w-full bg-[#1e1e24] border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#f2994a] focus:ring-2 focus:ring-[#f2994a]/30 transition-all duration-300 hover:border-gray-500', required: true })
                ),
                React.createElement('div', null,
                  React.createElement('label', { className: 'block text-xs sm:text-sm text-gray-400 mb-1.5 sm:mb-2 font-medium' }, 'Phone Number'),
                  React.createElement('input', { type: 'tel', name: 'phone', value: formData.phone, onChange: handleInputChange, className: 'w-full bg-[#1e1e24] border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#f2994a] focus:ring-2 focus:ring-[#f2994a]/30 transition-all duration-300 hover:border-gray-500' })
                )
              ),

              currentStep === 3 && React.createElement(
                'div',
                { className: 'space-y-4 animate-fadeIn' },
                React.createElement('div', { className: 'bg-[#1e1e24] border border-gray-700 rounded-lg p-4 sm:p-5 hover:border-gray-600 transition-colors duration-300' },
                  React.createElement('h3', { className: 'font-semibold mb-3 text-base sm:text-lg' }, 'Review Your Information'),
                  React.createElement('div', { className: 'space-y-2 text-sm text-gray-400' },
                    React.createElement('p', { className: 'flex justify-between py-1 border-b border-gray-700/50' }, React.createElement('span', { className: 'text-gray-500' }, 'First Name'), React.createElement('span', { className: 'text-white font-medium' }, formData.firstName || '—')),
                    React.createElement('p', { className: 'flex justify-between py-1 border-b border-gray-700/50' }, React.createElement('span', { className: 'text-gray-500' }, 'Last Name'), React.createElement('span', { className: 'text-white font-medium' }, formData.lastName || '—')),
                    React.createElement('p', { className: 'flex justify-between py-1 border-b border-gray-700/50' }, React.createElement('span', { className: 'text-gray-500' }, 'Email'), React.createElement('span', { className: 'text-white font-medium' }, formData.email || '—')),
                    React.createElement('p', { className: 'flex justify-between py-1 border-b border-gray-700/50' }, React.createElement('span', { className: 'text-gray-500' }, 'Phone'), React.createElement('span', { className: 'text-white font-medium' }, formData.phone || '—')),
                    React.createElement('p', { className: 'flex justify-between py-1' }, React.createElement('span', { className: 'text-gray-500' }, 'National ID'), React.createElement('span', { className: 'text-white font-medium' }, formData.nationalId || '—'))
                  )
                )
              ),

              React.createElement(
                'div',
                { className: 'flex gap-3 sm:gap-4 mt-6 sm:mt-8' },
                currentStep > 1 && React.createElement('button', { type: 'button', onClick: handleBack, className: 'flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 active:bg-gray-500 rounded-lg font-medium transition-all duration-200 text-sm sm:text-base hover:shadow-lg hover:shadow-gray-700/30' }, 'Back'),
                React.createElement('button', { type: 'submit', className: 'flex-1 px-6 py-3 bg-[#f2994a] hover:bg-[#e67e3a] active:bg-[#d46e2a] text-black font-medium rounded-lg transition-all duration-200 text-sm sm:text-base hover:shadow-lg hover:shadow-[#f2994a]/30 focus:ring-2 focus:ring-[#f2994a]/50' }, currentStep === STEPS.length ? 'Submit' : 'Next')
              )
            )
          )
    )
  );
}