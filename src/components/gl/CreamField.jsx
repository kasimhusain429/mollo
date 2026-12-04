'use client';

import { useEffect, useRef } from 'react';
import { FRAGMENT_PRECISION, FULLSCREEN_VS, NOISE_GLSL, createGL, createProgram, prefersReducedMotion, qualityTier } from './gl';
import { fieldState } from '@/lib/field';
import styles from './CreamField.module.css';

const FRAG = `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
${FRAGMENT_PRECISION}
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uStir;
${NOISE_GLSL}

// two smooth octaves only: broad pools of colour, no fine marbling
float soft(vec2 p) { return snoise(p) * 0.66 + snoise(p * 2.03 + 7.1) * 0.34; }

void main() {
  float minDim = max(1.0, min(uRes.x, uRes.y));
  vec2 aspect = uRes / minDim;
  vec2 p = vUv * aspect * 0.62;
  p.y -= uScroll;

  // the cursor or touch nudges the cream aside
  vec2 m = uMouse * aspect * 0.62;
  m.y -= uScroll;
  vec2 dm = p - m;
  // smooth push away from the pointer (no normalize, so no pinch under the cursor)
  float fall = exp(-dot(dm, dm) * 9.0);
  p += dm * fall * 0.35;

  float t = uTime * (0.045 + 0.08 * uStir);
  // one gentle warp, like a spoon folding a ripple through
  vec2 q = vec2(soft(p + vec2(0.0, t)), soft(p + vec2(5.2, 1.3) - t * 0.8));
  float h = soft(p + 0.55 * q + vec2(1.7, 9.2) + 0.2 * t);
  float g = soft(p * 0.8 + 0.4 * q + vec2(8.3, 2.8) - 0.15 * t);

  vec3 col = mix(uC2, uC0, smoothstep(-0.55, 0.35, h));
  col = mix(col, uC1, smoothstep(-0.1, 0.75, g) * 0.85);

#ifdef GL_OES_standard_derivatives
  // a soft sheen across the folds, kept subtle
  vec3 n = normalize(vec3(-dFdx(h) * 28.0, -dFdy(h) * 28.0, 1.0));
  vec3 L = normalize(vec3(-0.45, 0.65, 0.62));
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 10.0);
  col += spec * 0.06;
#endif

  col += (hash(gl_FragCoord.xy + fract(uTime * 7.0)) - 0.5) * 0.022; // grain
  gl_FragColor = vec4(col, 1.0);
}`;

/**
 * Fixed, full-viewport WebGL "cream field". Sections marked with [data-field]
 * let it show through; when none of them is on screen the loop idles.
 */
export default function CreamField() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = createGL(canvas);
    if (!gl) {
      canvas.dataset.fallback = 'true';
      return undefined;
    }

    let prog;
    let u;
    const initProgram = () => {
      gl.getExtension('OES_standard_derivatives');
      prog = createProgram(gl, FULLSCREEN_VS, FRAG);
      u = prog.uniforms;
    };

    try {
      initProgram();
    } catch (err) {
      console.warn('[CreamField] shader unavailable, using CSS fallback', err);
      canvas.dataset.fallback = 'true';
      return undefined;
    }

    const tier = qualityTier();
    const reduced = prefersReducedMotion();
    const scale = tier === 0 ? 0.42 : 0.5;
    const idleFrameMs = tier === 0 ? 1000 / 30 : 0;

    const colors = fieldState.target.map((c) => [...c]);
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    let visibleCount = 1;
    let contextLost = false;
    let raf = 0;
    let last = performance.now();
    let lastDraw = 0;
    let time = Math.random() * 100;
    let baseVh = Math.max(1, window.innerHeight);

    const resize = () => {
      const cw = canvas.clientWidth || window.innerWidth;
      const ch = canvas.clientHeight || window.innerHeight;
      baseVh = Math.max(1, ch);
      const w = Math.max(1, Math.round(cw * scale));
      const h = Math.max(1, Math.round(ch * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        if (!contextLost) gl.viewport(0, 0, w, h);
      }
    };

    const setPointer = (x, y) => {
      const cw = Math.max(1, window.innerWidth);
      const ch = Math.max(1, window.innerHeight);
      mouse.tx = Math.min(1, Math.max(0, x / cw));
      mouse.ty = Math.min(1, Math.max(0, 1 - y / ch));
    };

    const onPointer = (e) => setPointer(e.clientX, e.clientY);
    const onTouch = (e) => {
      const t = e.touches?.[0];
      if (t) setPointer(t.clientX, t.clientY);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // colours keep easing even when hidden, so the field is right when it reappears
      const ease = 1 - Math.exp(-dt * 2.4);
      let colorDelta = 0;
      for (let i = 0; i < 3; i += 1) {
        for (let j = 0; j < 3; j += 1) {
          const d = fieldState.target[i][j] - colors[i][j];
          colors[i][j] += d * ease;
          colorDelta = Math.max(colorDelta, Math.abs(d));
        }
      }
      fieldState.stir = Math.max(0, fieldState.stir - dt * 0.6);
      if (contextLost || !visibleCount || document.hidden) return;

      // Run full framerate on mobile while swirling or shifting palettes; save battery when calm
      const isTransitioning = fieldState.stir > 0.02 || colorDelta > 0.004;
      if (idleFrameMs && !isTransitioning && now - lastDraw < idleFrameMs) return;
      lastDraw = now;

      if (!reduced) time += dt;
      mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 3));
      mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 3));

      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, time);
      gl.uniform3fv(u.uC0, colors[0]);
      gl.uniform3fv(u.uC1, colors[1]);
      gl.uniform3fv(u.uC2, colors[2]);
      gl.uniform2f(u.uMouse, mouse.x, mouse.y);
      gl.uniform1f(u.uScroll, (window.scrollY / baseVh) * 0.12);
      gl.uniform1f(u.uStir, fieldState.stir);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const onContextLost = (e) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      try {
        initProgram();
        contextLost = false;
        resize();
      } catch {
        canvas.dataset.fallback = 'true';
      }
    };

    // only draw while at least one field-revealing section is on screen
    const seen = new Set();
    const observed = new WeakSet();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => (en.isIntersecting ? seen.add(en.target) : seen.delete(en.target)));
        visibleCount = seen.size;
      },
      { rootMargin: '10% 0px' },
    );
    const observeAll = () => {
      document.querySelectorAll('[data-field]').forEach((el) => {
        if (!observed.has(el)) {
          observed.add(el);
          io.observe(el);
        }
      });
    };
    observeAll();
    const mo = new MutationObserver(observeAll);
    mo.observe(document.body, { childList: true, subtree: true });

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    canvas.dataset.ready = 'true';
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mo.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('touchmove', onTouch);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return <canvas ref={ref} className={styles.field} aria-hidden="true" />;
}
