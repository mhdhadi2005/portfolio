import { useEffect, useRef } from "react";

/**
 * Liquid cursor trail over the hero portrait that uncovers the helmet-on version.
 * A small 2D canvas collects soft blobs along the pointer path and fades every frame;
 * a WebGL pass thresholds it into a gooey edge with a bit of noise and refraction.
 * No WebGL → the plain photo stays, nothing else changes.
 */
const MASK = 200;
const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision mediump float;
varying vec2 v;
uniform sampler2D uHelmet;
uniform sampler2D uBase;
uniform sampler2D uMask;
uniform float uTime;
uniform float uWobble;
uniform float uFill;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
  float e=3./${MASK}.;
  float m=texture2D(uMask,v).r;
  float n=noise(v*9.+vec2(uTime*.7,-uTime*.5))-.5;
  float f=m+n*uWobble*smoothstep(0.,.45,m);
  float a=smoothstep(.40,.48,f);
  // scroll fill: a liquid front pours down from the top, with drips running ahead of it
  float y=1.-v.y;
  float drip=pow(noise(vec2(v.x*7.,uTime*.15)),3.)*.22+(noise(vec2(v.x*18.,1.7))-.5)*.05;
  float front=uFill*1.35-.2+drip*smoothstep(0.,.15,uFill)*smoothstep(1.,.85,uFill)+n*.04;
  a=max(a,smoothstep(front+.012,front-.012,y));
  vec2 g=vec2(texture2D(uMask,v+vec2(e,0.)).r-texture2D(uMask,v-vec2(e,0.)).r,
              texture2D(uMask,v+vec2(0.,e)).r-texture2D(uMask,v-vec2(0.,e)).r);
  // both photos are cut-outs with premultiplied alpha: swap one for the other inside the trail
  gl_FragColor=mix(texture2D(uBase,v),texture2D(uHelmet,v-g*.03),a);
}`;

export default function HelmetReveal({ base, src }: { base: string; src: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const host = cv?.parentElement;
    if (!cv || !host) return;
    const gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Mask canvas: white blobs on black, faded a little each frame
    const mask = document.createElement("canvas");
    mask.width = mask.height = MASK;
    const mg = mask.getContext("2d")!;
    mg.fillStyle = "#000";
    mg.fillRect(0, 0, MASK, MASK);

    const sh = (type: number, code: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const tex = (unit: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    tex(0);
    tex(1);
    tex(2);
    gl.uniform1i(gl.getUniformLocation(prog, "uHelmet"), 0);
    gl.uniform1i(gl.getUniformLocation(prog, "uMask"), 1);
    gl.uniform1i(gl.getUniformLocation(prog, "uBase"), 2);
    const uTime = gl.getUniformLocation(prog, "uTime");
    gl.uniform1f(gl.getUniformLocation(prog, "uWobble"), reduce ? 0 : 0.24);
    const uFill = gl.getUniformLocation(prog, "uFill");
    let fill = 0;

    let alive = true;
    let ready = false;
    let raf = 0;
    let idle = 0;
    let inside = false;
    let pos: [number, number] | null = null; // mask coords
    let last: [number, number] | null = null;
    let teased = false;
    let teaseTimer = 0;

    const size = () => {
      // layout size, not the on-screen box: a CSS zoom on a parent must not blow up the canvas
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(cv.clientWidth * dpr));
      cv.height = Math.max(1, Math.round(cv.clientHeight * dpr));
      gl.viewport(0, 0, cv.width, cv.height);
      if (ready && !raf) draw(performance.now());
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);

    // Brush is ~60 CSS px whatever the portrait size
    const brush = () => MASK * Math.min(0.2, Math.max(0.1, 60 / Math.max(1, cv.clientWidth)));
    const stamp = (x: number, y: number, r = brush()) => {
      const grd = mg.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, "rgba(255,255,255,0.9)");
      grd.addColorStop(1, "rgba(255,255,255,0)");
      mg.fillStyle = grd;
      mg.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const trail = (a: [number, number], b: [number, number]) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(1, Math.ceil(d / (brush() * 0.3)));
      for (let i = 1; i <= steps; i++) stamp(a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps);
    };

    const draw = (now: number) => {
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      gl.uniform1f(uTime, now / 1000);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const frame = (now: number) => {
      if (!alive) return;
      // fade
      mg.globalCompositeOperation = "source-over";
      mg.fillStyle = "rgba(0,0,0,0.022)";
      mg.fillRect(0, 0, MASK, MASK);
      // paint
      mg.globalCompositeOperation = "lighter";
      if (pos) {
        if (last) trail(last, pos);
        else stamp(pos[0], pos[1]);
        last = pos;
        idle = 0;
      }
      if (fill > 0.001 && fill < 0.999 && !reduce) idle = 0; // keep the pouring edge alive
      if (!inside) {
        pos = null;
        last = null;
      }
      draw(now);
      if (++idle > 200) {
        // fully faded: reset and sleep until the next pointer move
        mg.globalCompositeOperation = "source-over";
        mg.fillStyle = "#000";
        mg.fillRect(0, 0, MASK, MASK);
        draw(now);
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (alive && ready && !raf) raf = requestAnimationFrame(frame);
    };
    // The page can pour the helmet on (Paddock hero scroll): 0 = none, 1 = fully on
    const onFill = (e: Event) => {
      fill = Math.min(1, Math.max(0, (e as CustomEvent<number>).detail));
      gl.uniform1f(uFill, fill);
      if (!ready) return;
      if (fill > 0.001 && fill < 0.999) wake();
      else if (!raf) draw(performance.now());
    };
    window.addEventListener("helmet:fill", onFill);

    const toMask = (e: PointerEvent): [number, number] => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * MASK, ((e.clientY - r.top) / r.height) * MASK];
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" && e.buttons === 0 && e.type === "pointermove") return;
      inside = true;
      pos = toMask(e);
      teased = true; // they found it themselves
      wake();
    };
    const leave = () => {
      inside = false;
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerdown", move);
    host.addEventListener("pointerleave", leave);
    const up = (e: PointerEvent) => e.pointerType === "touch" && leave();
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", leave);

    // One scripted swipe the first time the portrait is on screen, so people know it's there
    const tease = () => {
      if (teased || reduce) return;
      teased = true;
      const t0 = performance.now();
      const D = 1100;
      const step = (now: number) => {
        if (!alive || inside) return;
        const k = Math.min(1, (now - t0) / D);
        const ease = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        const x = (0.12 + 0.76 * ease) * MASK;
        const y = (0.34 + 0.09 * Math.sin(ease * Math.PI * 2)) * MASK;
        pos = [x, y];
        wake();
        if (k < 1) requestAnimationFrame(step);
        else {
          pos = null;
          last = null;
        }
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(
      ([en]) => {
        if (en.isIntersecting && ready && !teased) teaseTimer = window.setTimeout(tease, 1400);
        else clearTimeout(teaseTimer);
      },
      { threshold: 0.6 },
    );

    // The canvas draws the plain photo too, so it can be hidden where the helmet is;
    // until both images are in, the <img> underneath stays visible.
    const imgs = [src, base].map((u) => {
      const im = new Image();
      im.decoding = "async";
      im.src = u;
      return im;
    });
    let loaded = 0;
    imgs.forEach((im, i) => {
      im.onload = () => {
        if (!alive) return;
        gl.activeTexture(i === 0 ? gl.TEXTURE0 : gl.TEXTURE2);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        if (++loaded < 2) return;
        ready = true;
        draw(performance.now());
        cv.dataset.ready = "1";
        io.observe(cv);
        if (pos) wake();
      };
    });

    cv.addEventListener("webglcontextlost", () => {
      cancelAnimationFrame(raf);
      ready = false;
      delete cv.dataset.ready;
    });

    return () => {
      alive = false;
      imgs.forEach((im) => (im.onload = null));
      delete cv.dataset.ready;
      cancelAnimationFrame(raf);
      clearTimeout(teaseTimer);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerdown", move);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", leave);
      window.removeEventListener("helmet:fill", onFill);
    };
  }, [src, base]);

  return <canvas ref={ref} aria-hidden="true" className="helmet-canvas pointer-events-none absolute inset-0 size-full" />;
}
