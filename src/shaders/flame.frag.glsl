precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform float uIntensity;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float pnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  vec2 uv = vUv;
  float t = uTime;
  vec2 warp = vec2(pnoise(uv * 3.0 + t * 0.6), pnoise(uv * 3.0 - t * 0.4));
  float n = pnoise(uv * 4.0 + warp * 1.4 + vec2(0.0, -t * 1.8));
  n += 0.5 * pnoise(uv * 8.0 + vec2(0.0, -t * 2.6));

  float flame = smoothstep(0.15, 1.0, n) * smoothstep(1.0, 0.2, uv.y);
  float edgeFade = smoothstep(0.0, 0.25, uv.x) * smoothstep(1.0, 0.75, uv.x);
  flame *= edgeFade;
  flame *= mix(0.6, 1.25, uIntensity);

  vec3 core = vec3(1.00, 0.94, 0.55);
  vec3 mid  = vec3(1.00, 0.55, 0.12);
  vec3 edge = vec3(0.80, 0.12, 0.04);
  vec3 col = mix(edge, mid, smoothstep(0.2, 0.55, flame));
  col = mix(col, core, smoothstep(0.55, 0.95, flame));

  float alpha = clamp(flame, 0.0, 1.0);
  gl_FragColor = vec4(col * alpha, alpha);
}
