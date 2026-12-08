import { BIKE_SILHOUETTE } from "@/lib/assembly";
import { ASSEMBLY_VIEWBOX } from "@/lib/assembly-art";
import { CARBON_WEAVE_GLSL } from "@/lib/carbon-weave-glsl";

/**
 * WebGL for the hero's liquid carbon reveal (components/carbon-reveal.tsx). Two passes a frame:
 * 1. trail: a half-resolution mask that fades a little each frame and gets a soft capsule stamped
 *    from the previous to the current pointer position (so fast moves leave no gaps);
 * 2. composite: blur + threshold the mask for a gooey edge, then swap the bike's painted fills
 *    for the carbon weave inside the bike's silhouette. Texture coordinates run bottom-up.
 */
const VERTEX = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";

const TRAIL = `
  precision mediump float;
  varying vec2 v;
  uniform sampler2D uPrev;
  uniform float uFade;
  uniform vec2 uA;
  uniform vec2 uB;
  uniform float uR;
  uniform float uAspect;
  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
  }
  void main() {
    vec2 k = vec2(uAspect, 1.0);
    float previous = max(texture2D(uPrev, v).r - uFade, 0.0);
    float stamp = 1.0 - smoothstep(uR * 0.3, uR, segment(v * k, uA * k, uB * k));
    gl_FragColor = vec4(max(previous, stamp), 0.0, 0.0, 1.0);
  }
`;

const COMPOSITE = `
  precision highp float;
  varying vec2 v;
  uniform sampler2D uTrail;
  uniform sampler2D uFills;
  uniform sampler2D uShape;
  uniform vec2 uTexel;
  uniform vec2 uRes;
  uniform vec2 uLight;
  uniform float uCell;
  ${CARBON_WEAVE_GLSL}
  void main() {
    float m = 0.0;
    for (int x = -1; x <= 1; x++) {
      for (int y = -1; y <= 1; y++) m += texture2D(uTrail, v + vec2(float(x), float(y)) * uTexel * 2.0).r;
    }
    m /= 9.0;
    float goo = smoothstep(0.4, 0.5, m);
    float rim = goo * (1.0 - smoothstep(0.5, 0.6, m));
    float k = goo * texture2D(uShape, v).a;
    vec4 fill = texture2D(uFills, v); // premultiplied
    if (k < 0.002) { gl_FragColor = fill; return; }
    vec2 fc = gl_FragCoord.xy;
    vec2 uv = fc / uRes.y;
    // Key light on the blob, plus a broad one overhead so the weave reads across the whole reveal.
    vec3 carbon = carbonWeave(fc, uv, uLight, uCell, 0.0, 1.8, 1.0)
      + carbonWeave(fc, uv, uLight + vec2(0.0, 0.9), uCell, 0.0, 2.4, 1.0);
    carbon = pow(carbon, vec3(0.92)) + vec3(0.95, 0.94, 0.91) * rim * 0.3; // a wet bone edge on the liquid
    gl_FragColor = vec4(fill.rgb * (1.0 - k) + carbon * k, fill.a * (1.0 - k) + k);
  }
`;

export type RevealFrame = {
  /** Segment to stamp, in texture space (0..1, y up); null stamps nothing. */
  from: [number, number] | null;
  to: [number, number] | null;
  /** Mask units to subtract this frame (the heal). */
  fade: number;
  /** Stamp radius as a fraction of the canvas height. */
  radius: number;
  /** Light position in texture space. */
  light: [number, number];
};

type Target = { texture: WebGLTexture; buffer: WebGLFramebuffer };

function compile(gl: WebGLRenderingContext, fragment: string) {
  const shaders = [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const;
  const program = gl.createProgram();
  const compiled = shaders.map(([type, source]) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : (gl.deleteShader(shader), null);
  });
  if (!program || compiled.some((shader) => !shader)) return null;
  compiled.forEach((shader) => { if (shader) gl.attachShader(program, shader); });
  gl.linkProgram(program);
  compiled.forEach((shader) => gl.deleteShader(shader));
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

function texture(gl: WebGLRenderingContext) {
  const created = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, created);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return created;
}

/** The bike's painted shapes, white on transparent: the only place carbon may show. */
export function rasterizeSilhouette(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  context.scale(width / ASSEMBLY_VIEWBOX.width, height / ASSEMBLY_VIEWBOX.height);
  context.fillStyle = context.strokeStyle = "white"; // mask channel only, never shown
  context.lineCap = context.lineJoin = "round";
  for (const shape of BIKE_SILHOUETTE) {
    const path = new Path2D(shape.d);
    if (shape.tube) {
      context.lineWidth = shape.tube;
      context.stroke(path);
    } else context.fill(path, shape.evenodd ? "evenodd" : "nonzero");
  }
  return canvas;
}

/** Draws a server-rendered <svg> (the bike's fills) into a canvas at the given pixel size. */
export function rasterizeSvg(svg: SVGSVGElement, width: number, height: number) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  const source = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d")?.drawImage(image, 0, 0, width, height);
      resolve(canvas);
    };
    image.onerror = () => reject(new Error("Bike art did not rasterise"));
    image.src = source;
  });
}

export function createRevealRenderer(gl: WebGLRenderingContext) {
  const trail = compile(gl, TRAIL);
  const composite = compile(gl, COMPOSITE);
  const quad = gl.createBuffer();
  const fills = texture(gl);
  const shape = texture(gl);
  if (!trail || !composite || !quad || !fills || !shape) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const at = (program: WebGLProgram, name: string) => gl.getUniformLocation(program, name);
  const activate = (program: WebGLProgram) => {
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  };
  activate(composite);
  gl.uniform1i(at(composite, "uTrail"), 0);
  gl.uniform1i(at(composite, "uFills"), 1);
  gl.uniform1i(at(composite, "uShape"), 2);

  let targets: Target[] = [];
  let current = 0;
  let size = { width: 1, height: 1, trailWidth: 1, trailHeight: 1, cell: 6 };

  const freeTargets = () => targets.forEach(({ texture: t, buffer }) => { gl.deleteTexture(t); gl.deleteFramebuffer(buffer); });

  return {
    /** Sizes the canvas buffers; the trail runs at half resolution. */
    resize(width: number, height: number, cell: number) {
      freeTargets();
      const trailWidth = Math.max(1, Math.round(width / 2));
      const trailHeight = Math.max(1, Math.round(height / 2));
      targets = [0, 1].flatMap(() => {
        const created = texture(gl);
        const buffer = gl.createFramebuffer();
        if (!created || !buffer) return [];
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, trailWidth, trailHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, created, 0);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return [{ texture: created, buffer }];
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      size = { width, height, trailWidth, trailHeight, cell };
      gl.bindTexture(gl.TEXTURE_2D, shape);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, rasterizeSilhouette(width, height));
    },
    /** Uploads the rasterised fills (rasterizeSvg). */
    setArt(art: HTMLCanvasElement) {
      gl.bindTexture(gl.TEXTURE_2D, fills);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    },
    draw({ from, to, fade, radius, light }: RevealFrame) {
      if (targets.length < 2) return;
      const aspect = size.width / size.height;
      const a = from ?? to ?? [-10, -10];
      const b = to ?? [-10, -10];
      activate(trail);
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[1 - current].buffer);
      gl.viewport(0, 0, size.trailWidth, size.trailHeight);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[current].texture);
      gl.uniform1i(at(trail, "uPrev"), 0);
      gl.uniform1f(at(trail, "uFade"), fade);
      gl.uniform2f(at(trail, "uA"), a[0], a[1]);
      gl.uniform2f(at(trail, "uB"), b[0], b[1]);
      gl.uniform1f(at(trail, "uR"), radius);
      gl.uniform1f(at(trail, "uAspect"), aspect);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      current = 1 - current;

      activate(composite);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, size.width, size.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[current].texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, fills);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, shape);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform2f(at(composite, "uTexel"), 1 / size.trailWidth, 1 / size.trailHeight);
      gl.uniform2f(at(composite, "uRes"), size.width, size.height);
      gl.uniform2f(at(composite, "uLight"), light[0] * aspect, light[1]);
      gl.uniform1f(at(composite, "uCell"), size.cell);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      freeTargets();
      [fills, shape].forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(quad);
      gl.deleteProgram(trail);
      gl.deleteProgram(composite);
    },
  };
}

export type RevealRenderer = NonNullable<ReturnType<typeof createRevealRenderer>>;
