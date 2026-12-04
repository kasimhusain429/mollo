'use client';

import { useEffect, useRef } from 'react';
import { FRAGMENT_PRECISION, FULLSCREEN_VS, NOISE_GLSL, createGL, createProgram, prefersReducedMotion, qualityTier } from './gl';
import { hexToRgb } from '@/lib/field';
import styles from './MeltWordmark.module.css';

const SMEAR_TAPS = 18;

const FRAG = `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
${FRAGMENT_PRECISION}
varying vec2 vUv;
uniform sampler2D uText;
uniform vec2 uRes;
uniform float uTime;
uniform float uMelt;     // 0..1 scroll-driven melt
uniform float uFill;     // 0..1 intro: cream fills the letters from the bottom
uniform float uHeat;     // 0..1 cursor warmth
uniform vec2 uMouse;     // uv space
uniform vec3 uInk;
uniform vec3 uShine;
uniform float uBlur;     // blur radius in px, for the relief normal
${NOISE_GLSL}

float dripLen(float x) {
  float n1 = snoise(vec2(x * 7.0, 3.7)) * 0.5 + 0.5;
  float n2 = snoise(vec2(x * 11.0, 8.1)) * 0.5 + 0.5;
  float profile = pow(n1, 3.0) * 0.75 + pow(n2, 7.0) * 0.55;
  float sag = 0.018 + 0.01 * sin(uTime * 0.7 + x * 13.0);
  float dx = (x - uMouse.x) * 6.0;
  float heat = uHeat * exp(-dx * dx) * (0.05 + 0.18 * pow(n2, 2.0));
  return sag + uMelt * profile * 0.62 + heat;
}

float field(vec2 uv) {
  float L = dripLen(uv.x);
  float a = 0.0;
  for (int i = 0; i < ${SMEAR_TAPS}; i++) {
    float t = float(i) / ${(SMEAR_TAPS - 1).toFixed(1)};
    float s = texture2D(uText, uv + vec2(0.0, t * L)).a;
    a = max(a, s * (1.0 - t * 0.52));
  }
  return a;
}

void main() {
  vec2 uv = vUv;
  float f = field(uv);

  // fill line rises through the letters on load, with a wobbling surface
  float level = mix(-0.08, 1.12, uFill);
  float wob = snoise(vec2(uv.x * 5.0, uTime * 0.8)) * 0.025 + sin(uv.x * 22.0 - uTime * 3.0) * 0.008;
  float filled = smoothstep(level + wob + 0.01, level + wob - 0.01, uv.y);
  float meniscus = smoothstep(0.035, 0.0, abs(uv.y - (level + wob))) * (1.0 - smoothstep(0.98, 1.0, uFill));

  float w = 0.035;
#ifdef GL_OES_standard_derivatives
  w = max(fwidth(f) * 0.9, 0.004);
#endif
  float alpha = smoothstep(0.5 - w, 0.5 + w, f) * filled;

  vec3 col = uInk;
#ifdef GL_OES_standard_derivatives
  // rounded relief from the blurred field: glossy, like a fresh dip
  float h = smoothstep(0.38, 0.95, f);
  vec3 n = normalize(vec3(-dFdx(h) * uBlur * 1.4, -dFdy(h) * uBlur * 1.4, 1.0));
  vec3 L = normalize(vec3(-0.5, 0.7, 0.55));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 26.0);
  col = uInk * (0.78 + 0.32 * diff) + uShine * spec * 0.55;
#endif
  col = mix(col, uShine, meniscus * 0.5 * alpha);

  gl_FragColor = vec4(col * alpha, alpha);
}`;

/**
 * Hero wordmark drawn by a shader so it can pour in and melt. The real heading
 * stays in the DOM for screen readers and as the no-WebGL fallback.
 *
 * `motion` is a ref to { melt: 0..1, fill: 0..1 } that the parent animates.
 */
export default function MeltWordmark({ text = 'mollo', ink = '#2b1510', shine = '#fff4ef', motion, className = '' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const headingRef = useRef(null);
  // latest colours, read when the GL context is set up
  const inkRef = useRef(ink);
  const shineRef = useRef(shine);
  inkRef.current = ink;
  shineRef.current = shine;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const heading = headingRef.current;
    const gl = createGL(canvas, { alpha: true });
    if (!gl) return undefined;

    let prog;
    let u;
    let tex;
    const initGL = () => {
      gl.getExtension('OES_standard_derivatives');
      prog = createProgram(gl, FULLSCREEN_VS, FRAG);
      u = prog.uniforms;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    };

    try {
      initGL();
    } catch (err) {
      console.warn('[MeltWordmark] shader unavailable, keeping the HTML heading', err);
      return undefined;
    }

    const reduced = prefersReducedMotion();
    const tier = qualityTier();
    const dprCap = tier === 0 ? 1.5 : 1.75;
    const off = document.createElement('canvas');
    const ctx = off.getContext('2d');
    const state = motion?.current ?? { melt: 0, fill: 1 };
    const mouse = { x: 0.5, tx: 0.5 };
    let heat = 0;
    let heatTarget = 0;
    let blurPx = 6;
    let visible = true;
    let contextLost = false;
    let raf = 0;
    let last = performance.now();
    let time = 0;
    let disposed = false;

    const inkRgb = hexToRgb(inkRef.current);
    const shineRgb = hexToRgb(shineRef.current);

    function drawText() {
      if (contextLost) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      const w = Math.max(2, Math.round(rect.width * dpr));
      const h = Math.max(2, Math.round(rect.height * dpr));
      canvas.width = w;
      canvas.height = h;
      off.width = w;
      off.height = h;
      gl.viewport(0, 0, w, h);

      const family = getComputedStyle(heading).fontFamily;
      // fit the word to the width, sitting in the upper part so drips have room below
      let size = h;
      ctx.font = `900 ${size}px ${family}`;
      const measured = ctx.measureText(text).width;
      if (!measured) return;
      size = Math.min(size * ((w * 0.97) / measured), h * 0.86);
      ctx.font = `900 ${size}px ${family}`;
      const m = ctx.measureText(text);
      const ascent = m.actualBoundingBoxAscent;
      const descent = m.actualBoundingBoxDescent;
      const glyphH = ascent + descent;
      blurPx = Math.max(2, size * 0.022);

      ctx.clearRect(0, 0, w, h);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'center';
      // draw the glyphs far off-canvas and keep only their blurred shadow: a portable blur
      const top = (h * 0.62 - glyphH) / 2 + h * 0.02;
      const baseline = top + ascent;
      ctx.shadowColor = '#000';
      ctx.shadowBlur = blurPx;
      ctx.shadowOffsetX = w * 2;
      ctx.fillStyle = '#000';
      ctx.fillText(text, w / 2 - w * 2, baseline);
      ctx.shadowColor = 'transparent';

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
      wrap.style.setProperty('--word-top', `${(top / h) * 100}%`);
      wrap.style.setProperty('--word-h', `${(glyphH / h) * 100}%`);
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (contextLost || !visible || document.hidden) return;
      if (!reduced) time += dt;
      heat += (heatTarget - heat) * (1 - Math.exp(-dt * (heatTarget > heat ? 1.8 : 0.9)));
      mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 4));

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uMelt, reduced ? 0 : state.melt);
      gl.uniform1f(u.uFill, reduced ? 1 : state.fill);
      gl.uniform1f(u.uHeat, reduced ? 0 : heat);
      gl.uniform2f(u.uMouse, mouse.x, 0.5);
      gl.uniform3fv(u.uInk, inkRgb);
      gl.uniform3fv(u.uShine, shineRgb);
      gl.uniform1f(u.uBlur, blurPx);
      gl.uniform1i(u.uText, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    const updateHeat = (clientX, clientY) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      const nx = (clientX - r.left) / r.width;
      mouse.tx = Math.min(1, Math.max(0, nx));
      const inside = clientY >= r.top && clientY <= r.bottom && nx >= 0 && nx <= 1;
      heatTarget = inside ? 1 : 0;
    };

    const onMove = (e) => updateHeat(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      const t = e.touches?.[0];
      if (t) updateHeat(t.clientX, t.clientY);
    };
    const onPointerUp = (e) => {
      if (e.pointerType !== 'mouse') heatTarget = 0;
    };
    const onLeave = () => {
      heatTarget = 0;
    };

    const onContextLost = (e) => {
      e.preventDefault();
      contextLost = true;
      delete wrap.dataset.ready;
    };
    const onContextRestored = () => {
      try {
        initGL();
        contextLost = false;
        drawText();
        wrap.dataset.ready = 'true';
      } catch {
        delete wrap.dataset.ready;
      }
    };

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
    });
    io.observe(canvas);

    let resizeTimer = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(drawText, 80);
    });

    // the canvas needs the brand face, not a fallback; wait for it before drawing
    const family = getComputedStyle(heading).fontFamily;
    Promise.race([
      document.fonts.load(`900 100px ${family}`, text),
      new Promise((r) => setTimeout(r, 2500)),
    ]).then(() => {
      if (disposed) return;
      drawText();
      ro.observe(wrap);
      if (!contextLost) wrap.dataset.ready = 'true';
      raf = requestAnimationFrame(frame);
    });

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onLeave, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onLeave);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (tex) gl.deleteTexture(tex);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
    // text/ink are fixed for the life of the hero; colours are read through refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <div ref={wrapRef} className={`${styles.wrap} ${className}`}>
      <h1 ref={headingRef} className={`${styles.heading} display`}>
        {text}
      </h1>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    </div>
  );
}
