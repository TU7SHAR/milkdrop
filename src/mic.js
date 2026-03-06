import * as THREE from "three";
import { gsap } from "gsap";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass";
import { initMic, getAudioData, getFullFrequencyData } from "./mic.js";

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
);
camera.position.z = 5;

const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector("#visualizer"),
  antialias: true,
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const vertexShader = `
  uniform float uTime;
  uniform float uAudioData[64];
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Map horizontal UV to the audio data array
    int index = int(uv.x * 63.0);
    float freq = uAudioData[index] / 255.0;

    // Create the "Electric" jagged movement
    float noise = sin(pos.x * 10.0 + uTime * 5.0) * 0.5;
    float jagged = fract(sin(pos.x * 150.0 + uTime * 10.0) * 43758.5453) * 0.2;
    
    // Displace Y based on audio frequency
    pos.y += (noise + jagged) * freq * 3.0;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = `
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    // Fade out the edges of the line
    float alpha = smoothstep(0.5, 0.0, abs(vUv.y - 0.5));
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const geometry = new THREE.PlaneGeometry(12, 2, 128, 1);
const material = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uAudioData: { value: new Float32Array(64) },
    uColor: { value: new THREE.Color(0x9333ea) },
  },
  vertexShader,
  fragmentShader,
  transparent: true,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

const wave = new THREE.Mesh(geometry, material);
scene.add(wave);

const reflectionWave = wave.clone();
reflectionWave.position.y = -2.5;
reflectionWave.scale.y = -1;
reflectionWave.material = material.clone();
reflectionWave.material.transparent = true;
reflectionWave.material.opacity = 0.3;
scene.add(reflectionWave);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  2.5,
  0.1,
  0.1,
);
composer.addPass(bloomPass);

document.addEventListener("click", () => {
  initMic();
  const colors = [0x9333ea, 0x22c55e, 0xeab308, 0x3b82f6];
  let i = 0;
  setInterval(() => {
    gsap.to(material.uniforms.uColor.value, {
      r: new THREE.Color(colors[i]).r,
      g: new THREE.Color(colors[i]).g,
      b: new THREE.Color(colors[i]).b,
      duration: 2,
    });
    i = (i + 1) % colors.length;
  }, 4000);
});

gsap.ticker.add((time) => {
  const data = getFullFrequencyData();
  if (data) {
    material.uniforms.uAudioData.value = data;
    reflectionWave.material.uniforms.uAudioData.value = data;
  }

  material.uniforms.uTime.value = time;
  reflectionWave.material.uniforms.uTime.value = time;

  composer.render();
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});
