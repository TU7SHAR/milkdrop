import * as THREE from "three";
import { gsap } from "gsap";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass";

import {
  setupSource,
  getFrequencyData,
  getFFTAsFloat,
} from "./audioHandler.js";
import { vertexShader, fragmentShader } from "./older_codes/shaders.js";
import "./style.css";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
);
camera.position.z = 4;

const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector("#visualizer"),
  antialias: true,
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const fftWidth = 256;
const fftData = new Float32Array(fftWidth * 4);
const fftTexture = new THREE.DataTexture(
  fftData,
  fftWidth,
  1,
  THREE.RGBAFormat,
  THREE.FloatType,
);
fftTexture.needsUpdate = true;

const geometry = new THREE.PlaneGeometry(16, 1.5, 1024, 32);

const mainMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uAudioTexture: { value: fftTexture },
    uAmplitude: { value: 2.5 },
    uBrightness: { value: 1.2 },
  },
  vertexShader,
  fragmentShader,
  transparent: true,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});

const wave = new THREE.Mesh(geometry, mainMaterial);
wave.position.y = 0.5;
scene.add(wave);

const reflectionMaterial = mainMaterial.clone();
reflectionMaterial.uniforms.uAmplitude.value = 1.0;
reflectionMaterial.uniforms.uBrightness.value = 0.4;

const reflection = new THREE.Mesh(geometry, reflectionMaterial);
reflection.position.y = -2.5;
reflection.scale.y = -0.6;
scene.add(reflection);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  2.5,
  0.4,
  0.2,
);
composer.addPass(bloomPass);

window.startVisualizer = async (sourceType) => {
  const menu = document.getElementById("ui-menu");
  if (menu) menu.style.display = "none";

  const { audioContext } = await setupSource(sourceType, "/test.wav");

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  initLoop();
};

function initLoop() {
  gsap.ticker.add((time) => {
    const data = getFrequencyData();

    if (data) {
      const floatFFT = getFFTAsFloat();
      for (let i = 0; i < fftWidth; i++) {
        const val = floatFFT[i] || 0;
        fftData[i * 4] = val;
        fftData[i * 4 + 1] = val;
        fftData[i * 4 + 2] = val;
        fftData[i * 4 + 3] = 1.0;
      }
      fftTexture.needsUpdate = true;
    }

    mainMaterial.uniforms.uTime.value = time;
    reflectionMaterial.uniforms.uTime.value = time;

    composer.render();
  });
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});
