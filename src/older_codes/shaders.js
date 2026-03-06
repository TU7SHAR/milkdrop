export const vertexShader = `
precision highp float;
uniform float uTime;
uniform sampler2D uAudioTexture;
uniform float uAmplitude;
varying vec2 vUv;
varying float vFreq;

float ruggedNoise(float x, float t) {
    return (sin(x * 1.0 + t) + sin(x * 2.2 + t * 1.5) + sin(x * 5.1 + t * 0.8)) / 3.0;
}

void main() {
    vUv = uv;
    float freq = texture2D(uAudioTexture, vec2(uv.x, 0.0)).r;
    vFreq = freq;

    vec3 pos = position;
    
    // Layers for silkiness
    float layer1 = ruggedNoise(uv.x * 10.0, uTime * 2.0) * 0.5;
    float layer2 = ruggedNoise(uv.x * 25.0, uTime * 4.0) * 0.2;
    
    // Displacement logic
    pos.y += (layer1 + layer2) * (freq + 0.1) * uAmplitude;
    pos.z += sin(uv.x * 10.0 + uTime) * 0.1;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

export const fragmentShader = `
precision highp float;
uniform float uTime;
uniform float uBrightness;
varying vec2 vUv;
varying float vFreq;

void main() {
    float dist = abs(vUv.y - 0.5);
    
    // RAZOR SHARP CORE: Higher power = thinner line
    float core = pow(1.0 - dist * 2.0, 60.0); 
    
    // SILKY GLOW: Exponential falloff creates that soft volumetric look
    float glow = exp(-dist * 25.0); 
    
    vec3 colorA = vec3(0.9, 0.1, 0.4); // Neon Pink
    vec3 colorB = vec3(0.1, 0.9, 0.8); // Electric Cyan
    
    vec3 baseColor = mix(colorA, colorB, vUv.x);
    
    vec3 finalColor = baseColor * glow + (vec3(1.0) * core);    
    gl_FragColor = vec4(finalColor * uBrightness * (vFreq + 0.5), core + glow);
}
`;
