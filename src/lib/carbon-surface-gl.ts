import { CARBON_WEAVE_GLSL } from "@/lib/carbon-weave-glsl";

// Shader and constants are based on the reference mock (~/Projects/manly-prompts/mock.html), softened: a lower uGain, a soft shoulder that rolls off
// the hottest highlights, a warmer highlight tint and a gentler click pulse. Easier on the eyes behind text.
// The weave itself lives in lib/carbon-weave-glsl.ts.

/** Headings the light stays off (uShade). The --text-halo selector in components.css, plus [data-carbon-shade]. */
export const SHADE_SELECTOR = "[data-carbon-shade], .page-head, .shopping-heading, .collection-heading, .product-detail-heading";
export const SHADE_SLOTS = 4;
export const SHADE_FEATHER = 96;
export const TEXT_LIGHT_FEATHER = 80;
const vertexSource = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const fragmentSource = `
  precision highp float;
  uniform vec2 uRes;
  uniform vec2 uLight;
  uniform float uBoost;
  uniform float uCell;
  uniform float uGain;
  uniform float uFeather;
  // Pixel rects (x0, y0, x1, y1; GL origin bottom-left) of headings on screen: the light is kept
  // off them so moving highlights never wash out text. Unused slots sit far off-canvas.
  uniform vec4 uShade[4];
  ${CARBON_WEAVE_GLSL}
  float shadeAt(vec2 fc) {
    float s = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 r = uShade[i];
      vec2 outside = max(max(r.xy - fc, fc - r.zw), 0.0);
      s = max(s, 1.0 - smoothstep(0.0, uFeather, length(outside)));
    }
    return 1.0 - 0.85 * s;
  }
  void main() {
    vec2 fc = gl_FragCoord.xy;
    vec2 uv = fc / uRes.y;
    vec2 lp = vec2(uLight.x * uRes.x / uRes.y, uLight.y);
    vec3 col = carbonWeave(fc, uv, lp, uCell, uBoost, uGain, shadeAt(fc));
    vec2 v = fc / uRes - 0.5;
    col *= mix(1.0, 0.45, smoothstep(0.25, 0.85, length(v)));
    gl_FragColor = vec4(pow(col, vec3(0.92)), 1.0);
  }
`;

export function createRenderer(gl: WebGLRenderingContext) {
  function compile(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (vertex && fragment && program) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  const buffer = program && gl.getProgramParameter(program, gl.LINK_STATUS) ? gl.createBuffer() : null;
  if (!program || !buffer) {
    gl.deleteProgram(program);
    return null;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "uRes");
  const light = gl.getUniformLocation(program, "uLight");
  const cell = gl.getUniformLocation(program, "uCell");
  const boostLocation = gl.getUniformLocation(program, "uBoost");
  const gain = gl.getUniformLocation(program, "uGain");
  const feather = gl.getUniformLocation(program, "uFeather");
  const shade = gl.getUniformLocation(program, "uShade");

  return {
    resize(width: number, height: number, cellSize: number, featherSize: number) {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(cell, cellSize);
      gl.uniform1f(feather, featherSize);
    },
    draw(x: number, y: number, boost: number, intensity: number, shadeRects: Float32Array) {
      gl.uniform2f(light, x, y);
      gl.uniform1f(boostLocation, boost);
      gl.uniform1f(gain, intensity);
      gl.uniform4fv(shade, shadeRects);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
