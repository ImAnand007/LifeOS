// A very small WebGL2 renderer: flat-shaded triangles, one light with soft shadows. No libraries.
export type V3 = [number, number, number];
export type Mat = Float32Array;

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function multiply(a: Mat, b: Mat): Mat {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}
export function lookAt(eye: V3, at: V3): Mat {
  const z = unit(sub(eye, at)), x = unit(cross(Math.abs(z[1]) > .999 ? [0, 0, 1] : [0, 1, 0], z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
export function perspective(fov: number, aspect: number, near: number, far: number): Mat {
  const f = 1 / Math.tan(fov / 2);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
}
/** The direction from the eye through a point on screen, where x and y run from -1 to 1. */
export function castRay(eye: V3, aim: number, fov: number, x: number, y: number, aspect: number): V3 {
  const k = Math.tan(fov / 2), z = unit([eye[0], eye[1] - aim, eye[2]]), right = unit([z[2], 0, -z[0]]), up: V3 = [z[1] * right[2] - z[2] * right[1], z[2] * right[0] - z[0] * right[2], z[0] * right[1] - z[1] * right[0]];
  return unit([0, 1, 2].map(n => -z[n] + right[n] * x * k * aspect + up[n] * y * k) as V3);
}
/** Where a point in the model lands on screen, in pixels, and how far away it is. */
export function screen(v: Mat, p: V3, width: number, tall: number): V3 {
  const w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15];
  return [((v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / w * .5 + .5) * width, (.5 - (v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / w * .5) * tall, w];
}
const ortho = (r: number, near: number, far: number): Mat => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (near - far), 0, 0, 0, (far + near) / (near - far), 1]);

// Colours are written as #rrggbb and shaded in linear light.
const cache = new Map<string, V3>();
export function rgb(hex: string): V3 {
  let c = cache.get(hex);
  if (!c) { c = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as V3; cache.set(hex, c); }
  return c;
}

/** Collects triangles. Each vertex holds position, normal, colour and glow (0 = lit normally, 1 = its own light). */
export class Mesh {
  data: number[] = [];
  tri(a: V3, b: V3, c: V3, color: V3, glow = 0): void {
    const n = unit(cross(sub(b, a), sub(c, a)));
    for (const p of [a, b, c]) this.data.push(...p, ...n, ...color, glow);
  }
  /** Boxes (4 sides), cylinders, cones and pyramids. `at` is the middle of the base. */
  prism(at: V3, bottom: number, top: number, height: number, sides: number, hex: string, turn = 0, glow = 0, wobble = 0): void {
    const c = rgb(hex), ring = (r: number, y: number, seed: number): V3[] => Array.from({ length: sides }, (_, i) => {
      const a = turn + (i + .5) / sides * Math.PI * 2, k = r * (1 + wobble * Math.sin(i * 12.9 + seed * 7.3));
      return [at[0] + Math.sin(a) * k, at[1] + y, at[2] + Math.cos(a) * k];
    });
    const lo = ring(bottom, 0, bottom), hi = ring(top, height, top);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      if (bottom) this.tri(lo[i], lo[j], hi[j], c, glow);
      if (top) this.tri(lo[i], hi[j], hi[i], c, glow); else if (!bottom) continue;
      if (top) this.tri([at[0], at[1] + height, at[2]], hi[i], hi[j], c, glow);
      if (bottom) this.tri([at[0], at[1], at[2]], lo[j], lo[i], c, glow);
    }
  }
  /** A box with its own width and depth, given as distances from the middle. `at` is the middle of the base. */
  box(at: V3, wide: number, height: number, deep: number, hex: string, turn = 0, glow = 0): void {
    const c = rgb(hex), cos = Math.cos(turn), sin = Math.sin(turn), ring = (y: number) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, z]): V3 => [at[0] + x * wide * cos + z * deep * sin, at[1] + y, at[2] - x * wide * sin + z * deep * cos]);
    const lo = ring(0), hi = ring(height);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.tri(lo[i], lo[j], hi[j], c, glow); this.tri(lo[i], hi[j], hi[i], c, glow); }
    this.tri(hi[0], hi[1], hi[2], c, glow); this.tri(hi[0], hi[2], hi[3], c, glow); this.tri(lo[2], lo[1], lo[0], c, glow); this.tri(lo[3], lo[2], lo[0], c, glow);
  }
  /** The side of a cylinder without its ends, such as a drinking glass. */
  tube(at: V3, bottom: number, top: number, height: number, sides: number, hex: string): void {
    const c = rgb(hex), p = (i: number, r: number, y: number): V3 => { const a = i / sides * Math.PI * 2; return [at[0] + Math.sin(a) * r, at[1] + y, at[2] + Math.cos(a) * r]; };
    for (let i = 0; i < sides; i++) { this.tri(p(i, bottom, 0), p(i + 1, bottom, 0), p(i + 1, top, height), c); this.tri(p(i, bottom, 0), p(i + 1, top, height), p(i, top, height), c); }
  }
  /** A smooth ball. */
  ball(at: V3, r: number, hex: string, glow = 0, squash = 1, detail = 14): void {
    const c = rgb(hex), rows = Math.max(4, Math.round(detail * .6));
    const put = (i: number, j: number) => { const u = i / rows * Math.PI, v = j / detail * Math.PI * 2, n: V3 = [Math.sin(u) * Math.sin(v), Math.cos(u), Math.sin(u) * Math.cos(v)]; this.data.push(at[0] + r * n[0], at[1] + r * squash * n[1], at[2] + r * n[2], ...n, ...c, glow); };
    for (let i = 0; i < rows; i++) for (let j = 0; j < detail; j++) {
      if (i < rows - 1) { put(i, j); put(i + 1, j); put(i + 1, j + 1); }
      if (i) { put(i, j); put(i + 1, j + 1); put(i, j + 1); }
    }
  }
  /** A flat curved strip on the ground, between two clock angles. */
  band(from: number, to: number, inner: number, outer: number, y: number, hex: string, glow = 0): void {
    const c = rgb(hex), n = Math.max(1, Math.ceil((to - from) / .06)), p = (a: number, r: number): V3 => [Math.sin(a) * r, y, -Math.cos(a) * r];
    for (let i = 0; i < n; i++) {
      const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n;
      this.tri(p(a, inner), p(b, inner), p(b, outer), c, glow);
      this.tri(p(a, inner), p(b, outer), p(a, outer), c, glow);
    }
  }
}

const VERTEX = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in float g;
uniform mat4 view, light; out vec3 vn, vc; out float vg; out vec4 vl;
void main(){ vn=n; vc=c; vg=g; vl=light*vec4(p,1.); gl_Position=view*vec4(p,1.); }`;
const FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vn, vc; in float vg; in vec4 vl; uniform vec3 dir, sun, sky, ground; uniform sampler2DShadow map; uniform float alpha; out vec4 o;
void main(){
  vec3 n=normalize(vn), s=vl.xyz*.5+.5; float d=max(dot(n,dir),0.), lit=0.;
  float bias=.0018+.005*(1.-d);
  for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++) lit+=texture(map,vec3(s.xy+vec2(x,y)/1100.,s.z-bias));
  vec3 l=sun*d*lit/25.+mix(ground,sky,n.y*.5+.5);
  o=vec4(pow(mix(vc*l,vc,vg),vec3(1./2.2))*alpha,alpha);
}`;
const DEPTH = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 light; void main(){ gl_Position=light*vec4(p,1.); }`;
const NOTHING = `#version 300 es
precision mediump float; void main(){}`;

export type Light = { dir: V3; sun: V3; sky: V3; ground: V3 };

export class Renderer {
  private gl: WebGL2RenderingContext;
  private main: WebGLProgram;
  private depth: WebGLProgram;
  private shadow: WebGLFramebuffer;
  private slots: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number }[] = [];
  private at: Record<string, WebGLUniformLocation | null> = {};

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
    if (!gl) throw Error('WebGL2 is not available');
    this.gl = gl;
    const program = (v: string, f: string) => {
      const out = gl.createProgram()!;
      for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) { const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(out, s); }
      gl.linkProgram(out);
      if (!gl.getProgramParameter(out, gl.LINK_STATUS)) throw Error('Shader: ' + gl.getProgramInfoLog(out));
      return out;
    };
    this.main = program(VERTEX, FRAGMENT);
    this.depth = program(DEPTH, NOTHING);
    for (const name of ['view', 'light', 'dir', 'sun', 'sky', 'ground', 'map', 'alpha']) this.at[name] = gl.getUniformLocation(this.main, name);
    this.at.depthLight = gl.getUniformLocation(this.depth, 'light');
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1536, 1536);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shadow = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
    gl.enable(gl.DEPTH_TEST);
  }

  /** Slot 0 casts shadows; slot 1 (sky objects and markers) does not; slot 2 is glass and is drawn last. */
  upload(slot: number, mesh: Mesh): void {
    const gl = this.gl;
    let s = this.slots[slot];
    if (!s) {
      s = this.slots[slot] = { vao: gl.createVertexArray()!, buffer: gl.createBuffer()!, count: 0 };
      gl.bindVertexArray(s.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.buffer);
      [3, 3, 3, 1].reduce((offset, size, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, offset * 4); return offset + size; }, 0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, s.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.data), gl.DYNAMIC_DRAW);
    s.count = mesh.data.length / 10;
  }

  draw(view: Mat, l: Light): void {
    const gl = this.gl, light = multiply(ortho(7, 1, 40), lookAt([l.dir[0] * 20, l.dir[1] * 20, l.dir[2] * 20], [0, 0, 0]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow);
    gl.viewport(0, 0, 1536, 1536);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.depth);
    gl.uniformMatrix4fv(this.at.depthLight, false, light);
    this.paint(0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.main);
    gl.uniformMatrix4fv(this.at.view, false, view);
    gl.uniformMatrix4fv(this.at.light, false, light);
    for (const k of ['dir', 'sun', 'sky', 'ground'] as const) gl.uniform3fv(this.at[k], l[k]);
    gl.uniform1f(this.at.alpha, 1);
    this.paint(0);
    this.paint(1);
    if (this.slots[2]?.count) {
      gl.uniform1f(this.at.alpha, .3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      this.paint(2);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
  }
  private paint(slot: number): void {
    const s = this.slots[slot];
    if (s?.count) { this.gl.bindVertexArray(s.vao); this.gl.drawArrays(this.gl.TRIANGLES, 0, s.count); }
  }
}
