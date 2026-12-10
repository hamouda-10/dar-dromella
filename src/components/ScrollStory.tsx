import React, { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { NavTheme, ShopCategory } from '../types/shop';

const CLIP_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261210_171916_9f530c06-4809-4ecf-9052-1e9b716f0c8e.mp4';
const STILL_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261210_171720_a6fb38d4-4bf8-4a45-b2ae-01b97577a138.png&w=810&q=85';

const CAR = 1440 / 1080; // 4/3 vertical aspect ratio
const TOTAL_FRAMES = 306;
const FPS = 25;

// Helpers from spec §6
const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (t: number) => t * t * (3 - 2 * t);
const eo3 = (t: number) => 1 - Math.pow(1 - t, 3);
const eio = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// Exact Web Worker source per spec §9.1 (mp4box 0.5.2 + WebCodecs VideoDecoder + OffscreenCanvas)
const WORKER_SRC = `
importScripts('https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js');

self.onmessage = async (e) => {
  const url = e.data.url;
  try {
    if (typeof VideoDecoder === 'undefined' || typeof OffscreenCanvas === 'undefined') {
      self.postMessage({ err: 'WebCodecs unsupported' });
      return;
    }
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buf = await res.arrayBuffer();
    buf.fileStart = 0;

    const mp4 = MP4Box.createFile();
    const canvas = new OffscreenCanvas(810, 1080);
    const ctx = canvas.getContext('2d');
    let decoder = null;
    let pendingBlobs = [];
    let codecTrack = null;

    mp4.onError = (err) => {
      self.postMessage({ err: String(err) });
    };

    mp4.onReady = (info) => {
      const track = info.videoTracks[0];
      if (!track) {
        self.postMessage({ err: 'No video track' });
        return;
      }
      codecTrack = track;
      const trak = mp4.getTrackById(track.id);
      const entry = trak.mdia.minf.stbl.stsd.entries[0];
      const box = entry.avcC || entry.hvcC || entry.vpcC || entry.av1C;
      let description;
      if (box) {
        const stream = new DataStream(undefined, 0, DataStream.BIG_ENDIAN);
        box.write(stream);
        description = new Uint8Array(stream.buffer, 8);
      }

      decoder = new VideoDecoder({
        output: (frame) => {
          const idx = Math.round((frame.timestamp / 1e6) * 25);
          ctx.drawImage(frame, 0, 0, 810, 1080);
          frame.close();
          const p = canvas
            .convertToBlob({ type: 'image/jpeg', quality: 0.9 })
            .then((blob) => {
              self.postMessage({ i: idx, blob });
            })
            .catch(() => {});
          pendingBlobs.push(p);
        },
        error: (err) => {
          self.postMessage({ err: String(err) });
        },
      });

      decoder.configure({
        codec: track.codec,
        codedWidth: track.video ? track.video.width : track.track_width,
        codedHeight: track.video ? track.video.height : track.track_height,
        description,
      });

      mp4.setExtractionOptions(track.id, null, { nbSamples: 100000 });
      mp4.start();
    };

    mp4.onSamples = (id, user, samples) => {
      if (!decoder || !codecTrack) return;
      const ts = codecTrack.timescale;
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        decoder.decode(
          new EncodedVideoChunk({
            type: s.is_sync ? 'key' : 'delta',
            timestamp: (s.cts * 1e6) / ts,
            duration: (s.duration * 1e6) / ts,
            data: s.data,
          })
        );
      }
    };

    mp4.appendBuffer(buf);
    mp4.flush();

    if (decoder) {
      await decoder.flush();
      await Promise.all(pendingBlobs);
      decoder.close();
      self.postMessage({ done: true });
    }
  } catch (err) {
    self.postMessage({ err: err && err.message ? err.message : String(err) });
  }
};
`;

const VERT_SRC = `#version 300 es
precision highp float;
in vec2 aPos;
in vec2 aUv;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Exact chroma-key fragment shader from spec §9.2
const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uA, uB;
uniform float uMix, uExt, uDark;
vec4 key(vec3 c){
  float d = c.g - max(c.r, c.b);
  float a = 1.0 - smoothstep(0.07, 0.24, d);
  c.g = min(c.g, (c.r * 0.62 + c.b * 0.38) * 1.02);
  return vec4(c, a);
}
void main(){
  vec2 uv = vec2(vUv.x, max(vUv.y, 0.0));
  vec4 k = mix(key(texture(uA, uv).rgb), key(texture(uB, uv).rgb), uMix);
  float edge = smoothstep(0.0, 0.012, vUv.x)
             * smoothstep(1.0, 0.988, vUv.x)
             * smoothstep(1.0, 0.95, vUv.y)
             * (uExt > 0.0 ? 1.0 : smoothstep(0.0, 0.04, vUv.y));
  vec3 c = k.rgb * vec3(1.05, 0.96, 0.92);
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  c = mix(vec3(l), c, 1.12);
  c *= mix(1.0, 0.9, uDark);
  float al = k.a * edge;
  o = vec4(c * al, al);
}
`;

export interface ScrollStoryHandle {
  scrollToTop: () => void;
  jumpToSection: (sectionIndex: number) => void;
}

interface ScrollStoryProps {
  active: boolean;
  onNavThemeChange: (theme: NavTheme) => void;
  onOpenShop: (category?: ShopCategory) => void;
  onOpenProduct: (productId: string) => void;
  onQuickAddHeroBar: () => void;
  onOpenConcierge: () => void;
  storyRef?: React.MutableRefObject<ScrollStoryHandle | null>;
}

const ChatIcon: React.FC<{ withDots?: boolean; dotColor?: string }> = ({
  withDots,
  dotColor = '#2A0F0D',
}) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 3.5c-5 0-9 3.3-9 7.5 0 2.3 1.2 4.3 3.1 5.7L5.4 20.5l4.3-2.3c.7.2 1.5.3 2.3.3 5 0 9-3.4 9-7.5S17 3.5 12 3.5z" />
    {withDots && (
      <>
        <circle cx="8" cy="11" r="1.2" fill={dotColor} />
        <circle cx="12" cy="11" r="1.2" fill={dotColor} />
        <circle cx="16" cy="11" r="1.2" fill={dotColor} />
      </>
    )}
  </svg>
);

const ChevIcon: React.FC = () => (
  <svg
    width="16"
    height="34"
    viewBox="0 0 16 34"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M14 2L2 17l12 15" />
  </svg>
);

export const ScrollStory: React.FC<ScrollStoryProps> = ({
  active,
  onNavThemeChange,
  onOpenShop,
  onOpenProduct,
  onQuickAddHeroBar,
  onOpenConcierge,
  storyRef,
}) => {
  const spacerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  const bg1Ref = useRef<HTMLDivElement>(null);
  const bg2Ref = useRef<HTMLDivElement>(null);
  const bg3Ref = useRef<HTMLDivElement>(null);
  const bg4Ref = useRef<HTMLDivElement>(null);

  const t1Ref = useRef<HTMLDivElement>(null);
  const t2Ref = useRef<HTMLDivElement>(null);
  const t3Ref = useRef<HTMLDivElement>(null);
  const t4Ref = useRef<HTMLDivElement>(null);

  const g4Ref = useRef<HTMLDivElement>(null);
  const g5Ref = useRef<HTMLDivElement>(null);
  const h5aRef = useRef<HTMLHeadingElement>(null);
  const h5bRef = useRef<HTMLHeadingElement>(null);

  const activeRef = useRef(active);
  activeRef.current = active;

  const navThemeCbRef = useRef(onNavThemeChange);
  navThemeCbRef.current = onNavThemeChange;

  // Store imperative handlers to wire into buttons
  const nextSectionRef = useRef<() => void>(() => {});
  const jumpToSectionRef = useRef<(idx: number) => void>(() => {});

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = window.innerWidth;
    let H = window.innerHeight;
    let isPhone = W <= 820 || (W <= 1100 && H > W);
    let U = Math.min(W / 1440, H / 900);
    let NAVH = isPhone ? 64 : Math.round(74 * U);
    let H2 = isPhone ? H : Math.round(H * 0.65);
    let MAXA = H + H2;

    const applyLayoutVars = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      isPhone = W <= 820 || (W <= 1100 && H > W);
      U = Math.min(W / 1440, H / 900);
      NAVH = isPhone ? 64 : Math.round(74 * U);
      H2 = isPhone ? H : Math.round(H * 0.65);
      MAXA = H + H2;

      document.documentElement.style.setProperty('--u', `${U}px`);
      document.documentElement.style.setProperty('--navh', `${NAVH}px`);
      document.documentElement.classList.toggle('is-phone', isPhone);

      if (spacerRef.current) {
        spacerRef.current.style.height = `${MAXA + H}px`;
      }

      const setPanelVars = (
        el: HTMLDivElement | null,
        vars: { hy: number; cb: number; db: number; chb: number; cy: number; height?: number }
      ) => {
        if (!el) return;
        el.style.setProperty('--hy', `${vars.hy}px`);
        el.style.setProperty('--cb', `${vars.cb}px`);
        el.style.setProperty('--db', `${vars.db}px`);
        el.style.setProperty('--chb', `${vars.chb}px`);
        el.style.setProperty('--cy', `${vars.cy}px`);
        if (vars.height !== undefined) {
          el.style.height = `${vars.height}px`;
        }
      };

      if (isPhone) {
        const pv = {
          hy: Math.round(Math.max(84, H * 0.115)),
          cb: Math.round(H * 0.095),
          db: Math.round(H * 0.045),
          chb: Math.round(H * 0.03),
          cy: Math.round(H * 0.5 - 24),
          height: H,
        };
        setPanelVars(t1Ref.current, pv);
        setPanelVars(t2Ref.current, pv);
        setPanelVars(t3Ref.current, pv);
        setPanelVars(t4Ref.current, pv);
        if (bg2Ref.current) bg2Ref.current.style.height = `${H}px`;
      } else {
        const std = {
          hy: Math.round(H * 0.165),
          cb: Math.round(53 * U + H * 0.02),
          db: Math.round(42 * U),
          chb: Math.round(26 * U + H * 0.02),
          cy: Math.round(H * 0.165 + 160 * U - 24 * U),
          height: H,
        };
        const s2 = {
          hy: Math.round(H2 * 0.2 + NAVH * 0.2),
          cb: Math.round(H2 * 0.085),
          db: Math.round(H2 * 0.045),
          chb: Math.round(H2 * 0.045),
          cy: Math.round(H2 * 0.2 + NAVH * 0.2 + 136 * U),
          height: H2,
        };
        setPanelVars(t1Ref.current, std);
        setPanelVars(t2Ref.current, s2);
        setPanelVars(t3Ref.current, std);
        setPanelVars(t4Ref.current, std);
        if (bg2Ref.current) bg2Ref.current.style.height = `${H2}px`;
      }

      // Resize WebGL canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
    };

    applyLayoutVars();

    // Initialize Lenis 1.1.13 per spec §6 (driven manually via lenis.raf(now))
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 1,
      virtualScroll: () => activeRef.current,
      prevent: () => !activeRef.current,
    });
    lenis.stop();

    // Story state machine (spec §7)
    let state = 3; // 3 = Phase A (free scroll sections 1-3), 4 = section 4, 5 = section 5
    let Q1 = 0; // pour 2.04 -> 4.4
    let Q2 = 0; // curls 4.4 -> 5.9
    let P3 = 0; // dark drop & lid seal 5.9 -> 7.6
    let P4 = 0; // plate rise & snap 7.6 -> 11.8

    let introStarted = false;
    let introDone = false;
    let introT = 0;
    let introCT = 0;

    if (reduced) {
      introStarted = true;
      introDone = true;
      introCT = 2.04;
      if (activeRef.current) lenis.start();
    }

    // Active animation for Phase B steps
    interface StepAnim {
      which: 'P3' | 'P4';
      from: number;
      to: number;
      dur: number;
      startTime: number;
      targetState: number;
    }
    let anim: StepAnim | null = null;
    let lastStep = -9999;
    let pending: number | null = null;
    let pendingTimer: number | null = null;
    let atBottomSince = 0;
    let lastNavTheme: NavTheme = 'cream';

    const startIntro = () => {
      if (introStarted) return;
      introStarted = true;
      if (reduced) {
        introDone = true;
        introCT = 2.04;
        if (activeRef.current) lenis.start();
      }
    };

    // Section 1 text reveal on fonts.ready + 2.5s failsafe (spec §7.5)
    let revealed = false;
    const triggerReveal = () => {
      if (revealed || !t1Ref.current) return;
      revealed = true;
      const items = t1Ref.current.querySelectorAll<HTMLElement>('.reveal');
      items.forEach((el, i) => {
        if (reduced) {
          el.style.opacity = '1';
          el.style.transform = 'none';
        } else {
          el.style.animationDelay = `${120 + i * 70}ms`;
          el.classList.add('is-revealed');
        }
      });
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(triggerReveal);
    } else {
      triggerReveal();
    }
    const revealFailsafe = window.setTimeout(() => {
      if (!t1Ref.current) return;
      const items = t1Ref.current.querySelectorAll<HTMLElement>('.reveal');
      items.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    }, 2500);

    // Failsafe timers for intro (spec §7.5: 12s guarantees intro starts, 20s failsafe)
    const intro12s = window.setTimeout(() => {
      if (!introStarted) startIntro();
    }, 12000);
    const intro20s = window.setTimeout(() => {
      if (!introDone) {
        introStarted = true;
        introDone = true;
        introCT = 2.04;
        if (activeRef.current && state === 3) lenis.start();
      }
    }, 20000);

    // WebGL2 Setup (exact spec §9.2)
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', {
      premultipliedAlpha: true,
      alpha: true,
      antialias: false,
    });

    let prog: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let posBuf: WebGLBuffer | null = null;
    let uvBuf: WebGLBuffer | null = null;
    let texA: WebGLTexture | null = null;
    let texB: WebGLTexture | null = null;
    let uALoc: WebGLUniformLocation | null = null;
    let uBLoc: WebGLUniformLocation | null = null;
    let uMixLoc: WebGLUniformLocation | null = null;
    let uExtLoc: WebGLUniformLocation | null = null;
    let uDarkLoc: WebGLUniformLocation | null = null;

    const createTex = (glCtx: WebGL2RenderingContext) => {
      const t = glCtx.createTexture();
      glCtx.bindTexture(glCtx.TEXTURE_2D, t);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_S, glCtx.CLAMP_TO_EDGE);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_T, glCtx.CLAMP_TO_EDGE);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MIN_FILTER, glCtx.LINEAR);
      glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MAG_FILTER, glCtx.LINEAR);
      // 1x1 green placeholder so texture is always complete & keyed transparent
      glCtx.texImage2D(
        glCtx.TEXTURE_2D,
        0,
        glCtx.RGB,
        1,
        1,
        0,
        glCtx.RGB,
        glCtx.UNSIGNED_BYTE,
        new Uint8Array([0, 177, 64])
      );
      return t;
    };

    if (gl) {
      const compile = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      prog = gl.createProgram()!;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.useProgram(prog);

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);

      posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(8), gl.DYNAMIC_DRAW);
      const posLoc = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      uvBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(8), gl.DYNAMIC_DRAW);
      const uvLoc = gl.getAttribLocation(prog, 'aUv');
      gl.enableVertexAttribArray(uvLoc);
      gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);

      texA = createTex(gl);
      texB = createTex(gl);

      uALoc = gl.getUniformLocation(prog, 'uA');
      uBLoc = gl.getUniformLocation(prog, 'uB');
      uMixLoc = gl.getUniformLocation(prog, 'uMix');
      uExtLoc = gl.getUniformLocation(prog, 'uExt');
      uDarkLoc = gl.getUniformLocation(prog, 'uDark');

      gl.uniform1i(uALoc, 0);
      gl.uniform1i(uBLoc, 1);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    // Frame storage + 48-entry ImageBitmap LRU cache (spec §9.1)
    const frames: (Blob | undefined)[] = new Array(TOTAL_FRAMES);
    let decodedCount = 0;
    const bitmapLRU = new Map<number, ImageBitmap>();
    const decodingBitmap = new Set<number>();
    let lastDecodedIdx = -1;

    let stillImg: HTMLImageElement | null = null;
    let stillReady = false;
    let fallbackVideo: HTMLVideoElement | null = null;
    let fallbackVideoReady = false;
    let usingVideoFallback = false;

    // Load still image with crossOrigin="anonymous" (spec §1.2)
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      stillImg = img;
      stillReady = true;
    };
    img.src = STILL_URL;

    // Fallback HTML5 <video> only activated if WebCodecs worker errors
    const startVideoFallback = () => {
      if (usingVideoFallback) return;
      usingVideoFallback = true;
      const vid = document.createElement('video');
      vid.crossOrigin = 'anonymous';
      vid.muted = true;
      vid.playsInline = true;
      vid.preload = 'auto';
      vid.src = CLIP_URL;
      vid.addEventListener('loadeddata', () => {
        fallbackVideo = vid;
        fallbackVideoReady = true;
        if (!introStarted) startIntro();
      });
      vid.load();
    };

    const requestBitmap = (idx: number) => {
      if (idx < 0 || idx >= TOTAL_FRAMES) return;
      if (bitmapLRU.has(idx)) {
        // Touch LRU
        const bmp = bitmapLRU.get(idx)!;
        bitmapLRU.delete(idx);
        bitmapLRU.set(idx, bmp);
        return;
      }
      const blob = frames[idx];
      if (!blob || decodingBitmap.has(idx)) return;
      decodingBitmap.add(idx);
      createImageBitmap(blob)
        .then((bmp) => {
          decodingBitmap.delete(idx);
          if (bitmapLRU.size >= 48) {
            const oldestKey = bitmapLRU.keys().next().value;
            if (oldestKey !== undefined) {
              const old = bitmapLRU.get(oldestKey);
              bitmapLRU.delete(oldestKey);
              old?.close();
            }
          }
          bitmapLRU.set(idx, bmp);
          lastDecodedIdx = idx;
        })
        .catch(() => {
          decodingBitmap.delete(idx);
        });
    };

    const getBestBitmap = (targetIdx: number): { id: string; src: TexImageSource } | null => {
      if (bitmapLRU.has(targetIdx)) {
        const bmp = bitmapLRU.get(targetIdx)!;
        bitmapLRU.delete(targetIdx);
        bitmapLRU.set(targetIdx, bmp);
        return { id: `f_${targetIdx}`, src: bmp };
      }
      // Look for closest cached bitmap
      let bestKey = -1;
      let bestDist = 9999;
      bitmapLRU.forEach((_, k) => {
        const d = Math.abs(k - targetIdx);
        if (d < bestDist) {
          bestDist = d;
          bestKey = k;
        }
      });
      if (bestKey >= 0) {
        return { id: `f_${bestKey}`, src: bitmapLRU.get(bestKey)! };
      }
      if (lastDecodedIdx >= 0 && bitmapLRU.has(lastDecodedIdx)) {
        return { id: `f_${lastDecodedIdx}`, src: bitmapLRU.get(lastDecodedIdx)! };
      }
      if (stillReady && stillImg) {
        return { id: 'still', src: stillImg };
      }
      return null;
    };

    // Launch Web Worker for mp4box + WebCodecs decoding (spec §9.1)
    let worker: Worker | null = null;
    let workerUrl: string | null = null;
    try {
      const blob = new Blob([WORKER_SRC], { type: 'application/javascript' });
      workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);
      worker.onmessage = (e: MessageEvent) => {
        const d = e.data;
        if (d.err) {
          startVideoFallback();
          return;
        }
        if (typeof d.i === 'number' && d.blob) {
          if (!frames[d.i]) decodedCount++;
          frames[d.i] = d.blob;
          if (d.i < 12) requestBitmap(d.i);
          if (decodedCount >= 56 && !introStarted) {
            startIntro();
          }
        }
        if (d.done && !introStarted) {
          startIntro();
        }
      };
      worker.onerror = () => {
        startVideoFallback();
      };
      worker.postMessage({ url: CLIP_URL });
    } catch {
      startVideoFallback();
    }

    // Track currently uploaded sources to avoid redundant texImage2D uploads
    let uploadedA = '';
    let uploadedB = '';

    // Phase B Step Controller (spec §7.2 & §7.4)
    const isAtBottom = () => {
      const sc = lenis.scroll;
      return !anim && sc >= MAXA - 2 && Math.abs(lenis.velocity) < 0.5;
    };

    const canStepForwardFrom3 = (now: number) => {
      return introDone && Q2 >= 1 && isAtBottom() && atBottomSince > 0 && now - atBottomSince > 250;
    };

    const schedulePending = (dir: number, waitMs: number) => {
      pending = dir;
      if (pendingTimer !== null) window.clearTimeout(pendingTimer);
      pendingTimer = window.setTimeout(() => {
        pendingTimer = null;
        if (pending !== null) {
          const d = pending;
          pending = null;
          step(d);
        }
      }, Math.max(waitMs, 120));
    };

    const step = (dir: number) => {
      if (!activeRef.current) return;
      const now = performance.now();

      if (state === 3 && dir < 0) return; // Page scroll handles backward in state 3
      if (state === 5 && dir > 0) return;

      const animLeft = anim ? Math.max(0, anim.dur - (now - anim.startTime)) : 0;
      const wait = Math.max(lastStep + 1100 - now, animLeft);

      if (state === 3) {
        if (!isAtBottom()) return; // Only queue in state 3 once at bottom
        if (wait > 0 || !canStepForwardFrom3(now)) {
          const bottomWait =
            atBottomSince > 0 ? Math.max(0, 260 - (now - atBottomSince)) : 260;
          schedulePending(dir, Math.max(wait, bottomWait));
          return;
        }
      } else if (wait > 0) {
        schedulePending(dir, wait);
        return;
      }

      lastStep = now;
      pending = null;

      if (state === 3 && dir > 0) {
        lenis.stop();
        const baseDur = reduced ? 500 : 1750;
        anim = {
          which: 'P3',
          from: P3,
          to: 1,
          dur: Math.max(120, baseDur * Math.abs(1 - P3)),
          startTime: now,
          targetState: 4,
        };
        state = 4;
      } else if (state === 4 && dir > 0) {
        lenis.stop();
        const baseDur = reduced ? 500 : 3200;
        anim = {
          which: 'P4',
          from: P4,
          to: 1,
          dur: Math.max(120, baseDur * Math.abs(1 - P4)),
          startTime: now,
          targetState: 5,
        };
        state = 5;
      } else if (state === 5 && dir < 0) {
        lenis.stop();
        const baseDur = reduced ? 500 : 3200 * 0.7;
        anim = {
          which: 'P4',
          from: P4,
          to: 0,
          dur: Math.max(120, baseDur * Math.abs(0 - P4)),
          startTime: now,
          targetState: 4,
        };
        state = 4;
      } else if (state === 4 && dir < 0) {
        lenis.stop();
        const baseDur = reduced ? 500 : 1750 * 0.7;
        anim = {
          which: 'P3',
          from: P3,
          to: 0,
          dur: Math.max(120, baseDur * Math.abs(0 - P3)),
          startTime: now,
          targetState: 3,
        };
        state = 3;
      }
    };

    // Chevron nextSection() per spec §7.4
    const nextSection = () => {
      if (!activeRef.current || !introDone) return;
      if (state === 4) {
        step(1);
        return;
      }
      if (state === 5) {
        onOpenShop('all');
        return;
      }
      const sc = lenis.scroll;
      if (sc < H - NAVH - 4) {
        const target = isPhone ? H : H - Math.round(0.28 * H);
        lenis.scrollTo(target, { duration: 1.3 });
      } else if (sc < MAXA - 4) {
        lenis.scrollTo(MAXA, { duration: 1.1 });
      } else {
        step(1);
      }
    };
    nextSectionRef.current = nextSection;

    const jumpToSection = (idx: number) => {
      if (!introDone) {
        introStarted = true;
        introDone = true;
        introCT = 2.04;
      }
      anim = null;
      if (idx <= 3) {
        P3 = 0;
        P4 = 0;
        state = 3;
        lenis.start();
        if (idx === 1) {
          lenis.scrollTo(0, { duration: 1.0 });
        } else if (idx === 2) {
          lenis.scrollTo(isPhone ? H : H - Math.round(0.28 * H), { duration: 1.0 });
        } else {
          lenis.scrollTo(MAXA, { duration: 1.0 });
        }
      } else if (idx === 4) {
        Q1 = 1;
        Q2 = 1;
        lenis.scrollTo(MAXA, { immediate: true });
        lenis.stop();
        state = 4;
        P4 = 0;
        const now = performance.now();
        lastStep = now;
        anim = {
          which: 'P3',
          from: P3,
          to: 1,
          dur: reduced ? 500 : 1200,
          startTime: now,
          targetState: 4,
        };
      } else if (idx === 5) {
        Q1 = 1;
        Q2 = 1;
        P3 = 1;
        lenis.scrollTo(MAXA, { immediate: true });
        lenis.stop();
        state = 5;
        const now = performance.now();
        lastStep = now;
        anim = {
          which: 'P4',
          from: P4,
          to: 1,
          dur: reduced ? 500 : 2400,
          startTime: now,
          targetState: 5,
        };
      }
    };
    jumpToSectionRef.current = jumpToSection;

    if (storyRef) {
      storyRef.current = {
        scrollToTop: () => jumpToSection(1),
        jumpToSection,
      };
    }

    // Wheel impulse + sustained detector (exact spec §7.4)
    let lastEvt = 0;
    let hist: number[] = [];
    let armed = true;

    const onWheel = (e: WheelEvent) => {
      if (!activeRef.current) return;
      if ((e.target as HTMLElement | null)?.closest?.('[data-lenis-prevent]')) return;
      if (state > 3 || !introDone) {
        e.preventDefault();
      }
      let d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (e.deltaMode === 1) d *= 33;
      else if (e.deltaMode === 2) d *= window.innerHeight;

      const now = performance.now();
      const gap = now - lastEvt;
      lastEvt = now;

      const mag = Math.abs(d);
      if (mag < 1) return;

      if (gap > 180) {
        hist = [];
        armed = true;
      }

      const prevSlice = hist.slice(-4);
      const avg =
        prevSlice.length > 0
          ? prevSlice.reduce((s, v) => s + v, 0) / prevSlice.length
          : 0;
      const previous = hist.length > 0 ? hist[hist.length - 1] : 0;

      hist.push(mag);
      if (hist.length > 8) hist.shift();

      if (previous > 0 && mag < previous * 0.97) {
        armed = true;
      }

      const impulse = armed && (prevSlice.length === 0 || mag > avg * 1.35 + 2);
      if (impulse) armed = false;

      const sustained =
        hist.length >= 2 && mag >= avg * 0.98 && mag >= 8 && now - lastStep >= 1100;

      if (state === 3) {
        if (d > 0 && impulse && isAtBottom()) {
          step(1);
        }
      } else {
        if (impulse || sustained) {
          step(d > 0 ? 1 : -1);
        }
      }
    };

    // Touch swipe handler (spec §7.4)
    let touchStartX = 0;
    let touchStartY = 0;
    let touchMoved = false;

    const onTouchStart = (e: TouchEvent) => {
      if (!activeRef.current || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchMoved = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!activeRef.current) return;
      if ((e.target as HTMLElement | null)?.closest?.('[data-lenis-prevent]')) return;
      if (state > 3 || !introDone) {
        e.preventDefault();
      }
      touchMoved = true;
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!activeRef.current || !touchMoved || e.changedTouches.length === 0) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) {
        const dir = dy < 0 ? 1 : -1; // swipe up = forward (+1)
        if (state > 3) {
          step(dir);
        } else if (dir > 0 && isAtBottom()) {
          step(1);
        }
      }
    };

    // Keyboard handler (spec §7.4)
    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeRef.current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const fwd = e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ';
      const bwd = e.key === 'ArrowUp' || e.key === 'PageUp';
      if (!fwd && !bwd) return;

      if (state > 3) {
        e.preventDefault();
        step(fwd ? 1 : -1);
      } else if (fwd && isAtBottom()) {
        e.preventDefault();
        step(1);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', applyLayoutVars);

    // Main rAF loop
    let rafId = 0;
    let prevNow = performance.now();
    let wasActive = activeRef.current;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - prevNow) / 1000, 0.1);
      prevNow = now;

      // Handle pause/resume when switching between Story and Shop
      if (activeRef.current !== wasActive) {
        wasActive = activeRef.current;
        if (!activeRef.current) {
          lenis.stop();
          document.documentElement.classList.remove('lenis-stopped');
        } else {
          applyLayoutVars();
          lenis.resize();
          if (introDone && state === 3) {
            lenis.start();
          } else {
            lenis.stop();
          }
        }
      }

      if (!activeRef.current) return;

      lenis.raf(now);

      // 1. Intro progression (spec §7.5)
      if (introStarted && !introDone) {
        introT += dt;
        const s = seg(introT, 0.35, 2.1);
        introCT = lerp(0, 2.04, eio(s) * 0.25 + s * 0.75);
        if (introT >= 2.1) {
          introDone = true;
          introCT = 2.04;
          if (state === 3 && activeRef.current) {
            lenis.start();
          }
        }
      }

      // 2. Active Phase B animation
      if (anim) {
        const t = clamp((now - anim.startTime) / anim.dur, 0, 1);
        const val = lerp(anim.from, anim.to, t);
        if (anim.which === 'P3') P3 = val;
        else P4 = val;

        if (t >= 1) {
          const finished = anim;
          anim = null;
          if (finished.which === 'P3' && finished.to === 0) {
            state = 3;
            if (activeRef.current) lenis.start();
          }
        }
      }

      // 3. Scroll geometry & Phase A beats (spec §6 & §7.1)
      const sc = lenis.scroll;
      const top2 = H - sc;
      const top3 = H + H2 - sc;

      if (introDone) {
        const want1 = top2 < 0.5 * H;
        const want2 = top3 < 0.45 * H;

        if (reduced) {
          if (want1 && Q2 <= 0) Q1 = 1;
          else if (!want1 && Q2 <= 0) Q1 = 0;
          if (want2 && Q1 >= 1) Q2 = 1;
          else if (!want2 && P3 <= 0) Q2 = 0;
        } else {
          if (want1 && Q1 < 1 && Q2 <= 0) Q1 += dt / 1.9;
          if (!want1 && Q2 <= 0 && Q1 > 0) Q1 -= dt / (1.9 * 0.6);
          if (want2 && Q1 >= 1 && Q2 < 1) Q2 += dt / 1.0;
          if (!want2 && Q2 > 0 && P3 <= 0) Q2 -= dt / (1.0 * 0.6);
          Q1 = clamp(Q1, 0, 1);
          Q2 = clamp(Q2, 0, 1);
        }
      }

      // Track atBottomSince for state 3 -> 4 gating
      if (state === 3 && isAtBottom()) {
        if (atBottomSince === 0) atBottomSince = now;
      } else {
        atBottomSince = 0;
      }

      // 4. Panel transforms & visibility (spec §6 & §7.2)
      const c = eio(seg(P3, 0, 0.38));

      const movePanel = (el: HTMLDivElement | null, y: number, visible: boolean) => {
        if (!el) return;
        el.style.visibility = visible ? 'visible' : 'hidden';
        if (visible) {
          el.style.transform = `translate3d(0, ${y}px, 0)`;
        }
      };

      const v1 = sc < H;
      const v2 = top2 < H && top2 > -H2;
      const v3 = top3 < H && c < 1;
      const v4 = c > 0;

      movePanel(bg1Ref.current, -sc, v1);
      movePanel(t1Ref.current, -sc, v1);

      movePanel(bg2Ref.current, top2, v2);
      movePanel(t2Ref.current, top2, v2);

      movePanel(bg3Ref.current, top3 + c * H, v3);
      movePanel(t3Ref.current, top3 + c * H, v3);

      movePanel(bg4Ref.current, -H + c * H, v4);
      movePanel(t4Ref.current, -H + c * H, v4);

      // Section 4 -> 5 internal cross-fades (spec §7.2)
      if (v4) {
        const xo = seg(P4, 0, 0.15);
        const xi = seg(P4, 0.09, 0.2);
        const hyCross = ss(seg(P4, 0.92, 1));

        if (g4Ref.current) {
          g4Ref.current.style.opacity = String(1 - ss(xo));
          g4Ref.current.style.transform = `translate3d(0, ${-xo * xo * H * 0.3}px, 0)`;
          g4Ref.current.style.visibility = xo >= 1 ? 'hidden' : 'visible';
        }
        if (g5Ref.current) {
          g5Ref.current.style.visibility = xi === 0 ? 'hidden' : 'visible';
          g5Ref.current.style.opacity = String(ss(xi));
          g5Ref.current.style.transform = `translate3d(0, ${(1 - eo3(xi)) * H * 0.06}px, 0)`;
        }
        if (h5aRef.current) {
          h5aRef.current.style.opacity = String(1 - hyCross);
        }
        if (h5bRef.current) {
          h5bRef.current.style.opacity = String(hyCross);
        }
      }

      // 5. Nav instant colour switch (spec §8)
      const navDark = c * H > NAVH * 0.5;
      const nextTheme: NavTheme = navDark ? 'dark' : top3 < NAVH ? 'cream2' : 'cream';
      if (nextTheme !== lastNavTheme) {
        lastNavTheme = nextTheme;
        navThemeCbRef.current(nextTheme);
      }

      // 6. Clip time from state (exact spec §7.3)
      let ct = introCT;
      if (P4 > 0) {
        ct =
          P4 < 0.62
            ? lerp(7.6, 9.85, seg(P4, 0.2, 0.6))
            : lerp(9.85, 11.8, seg(P4, 0.63, 0.9));
      } else if (P3 > 0) {
        ct = lerp(5.9, 7.6, seg(P3, 0.38, 1));
      } else if (Q2 > 0) {
        ct = lerp(4.4, 5.9, Q2);
      } else if (Q1 > 0) {
        ct = lerp(2.04, 4.4, Q1);
      }

      // 7. Bar & Plate placement (exact spec §9.3)
      const barCx = isPhone ? 0.5 * W : 0.4 * W;
      const barCy = isPhone ? 0.47 * H : 0.53 * H;
      const barTw = isPhone ? Math.min(0.78 * W, 0.34 * H) : Math.min(0.39 * W, 0.65 * H);

      const plateCx = isPhone ? 0.5 * W : 0.37 * W;
      const plateCy = isPhone ? 0.55 * H : 0.585 * H;
      const plateTw = isPhone ? Math.min(0.96 * W, 0.5 * H) : Math.min(0.6 * W, 0.99 * H);

      const barFw = barTw / 0.75;
      const barX = barCx - 0.5 * barFw;
      const barY = barCy - 0.47 * barFw * CAR;

      const plateFw = plateTw / 0.88;
      const plateX = plateCx - 0.49 * plateFw;
      const plateY = plateCy - 0.52 * plateFw * CAR;

      const m = eio(seg(P4, 0.2, 0.58));
      const fx = lerp(barX, plateX, m);
      const fy = lerp(barY, plateY, m);
      const fw = lerp(barFw, plateFw, m);
      const fh = fw * CAR;

      // 8. Floor shadow (exact spec §9.4)
      if (shadowRef.current) {
        const sw = barTw * 1.05;
        const sh = barTw * 0.13;
        const sx = barCx - sw / 2 + barTw * 0.04;
        const sy = barCy + barTw * 0.36;
        const onRed = clamp(1 - Math.abs(top2 + H2 / 2 - 0.55 * H) / (0.6 * H), 0, 1);
        const op =
          (1 - seg(P4, 0.2, 0.45)) *
          (introStarted || stillReady ? 1 : 0) *
          lerp(1, 0.25, c) *
          lerp(1, 0.8, onRed);

        shadowRef.current.style.width = `${sw}px`;
        shadowRef.current.style.height = `${sh}px`;
        shadowRef.current.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
        shadowRef.current.style.opacity = String(op);
      }

      // 9. WebGL2 Draw (exact spec §9.1 & §9.2)
      if (gl && prog && vao && canvas) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        // Determine source textures & mix
        let mixVal = 0;
        let readyToDraw = false;

        if (usingVideoFallback && fallbackVideo && fallbackVideoReady) {
          if (Math.abs(fallbackVideo.currentTime - ct) > 0.03) {
            try {
              fallbackVideo.currentTime = ct;
            } catch {
              // ignore seek race
            }
          }
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, texA);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fallbackVideo);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, texB);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fallbackVideo);
          uploadedA = 'vid';
          uploadedB = 'vid';
          mixVal = 0;
          readyToDraw = true;
        } else {
          const f = ct * FPS;
          const idxA = clamp(Math.floor(f), 0, TOTAL_FRAMES - 1);
          const idxB = clamp(idxA + 1, 0, TOTAL_FRAMES - 1);
          mixVal = f - Math.floor(f);

          // Look-ahead i-3 .. i+8 (spec §9.1)
          for (let k = idxA - 3; k <= idxA + 8; k++) {
            if (k >= 0 && k < TOTAL_FRAMES) requestBitmap(k);
          }

          const srcA = getBestBitmap(idxA);
          const srcB = getBestBitmap(idxB);

          if (srcA) {
            readyToDraw = true;
            if (uploadedA !== srcA.id) {
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, texA);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, srcA.src);
              uploadedA = srcA.id;
            }
            const effectiveB = srcB || srcA;
            if (uploadedB !== effectiveB.id) {
              gl.activeTexture(gl.TEXTURE1);
              gl.bindTexture(gl.TEXTURE_2D, texB);
              gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.RGB,
                gl.RGB,
                gl.UNSIGNED_BYTE,
                effectiveB.src
              );
              uploadedB = effectiveB.id;
            }
            if (srcA.id === effectiveB.id) mixVal = 0;
          }
        }

        if (readyToDraw) {
          // Stream extension uExt during pour (2.08 < ct < 4.4)
          const uExt = ct > 2.08 && ct < 4.4 ? Math.max(0, (fy - NAVH) / fh) : 0;
          const drawTop = uExt > 0 ? NAVH : fy;
          const drawBottom = fy + fh;
          const uvTop = uExt > 0 ? -uExt : 0;

          const x0 = (fx / W) * 2 - 1;
          const x1 = ((fx + fw) / W) * 2 - 1;
          const yTop = 1 - (drawTop / H) * 2;
          const yBot = 1 - (drawBottom / H) * 2;

          gl.useProgram(prog);
          gl.bindVertexArray(vao);

          gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
          gl.bufferSubData(
            gl.ARRAY_BUFFER,
            0,
            new Float32Array([x0, yTop, x1, yTop, x0, yBot, x1, yBot])
          );

          gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
          gl.bufferSubData(
            gl.ARRAY_BUFFER,
            0,
            new Float32Array([0, uvTop, 1, uvTop, 0, 1, 1, 1])
          );

          gl.uniform1f(uMixLoc, mixVal);
          gl.uniform1f(uExtLoc, uExt);
          gl.uniform1f(uDarkLoc, c);

          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(revealFailsafe);
      window.clearTimeout(intro12s);
      window.clearTimeout(intro20s);
      if (pendingTimer !== null) window.clearTimeout(pendingTimer);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', applyLayoutVars);
      lenis.destroy();
      worker?.terminate();
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      bitmapLRU.forEach((bmp) => bmp.close());
      bitmapLRU.clear();
    };
  }, []);

  const renderDashes = (activeIdx: number) => (
    <div className="mh-dash" role="tablist" aria-label="فصول القصة">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="tab"
          aria-selected={n === activeIdx}
          aria-label={`الفصل ${n}`}
          data-active={n === activeIdx ? 'true' : 'false'}
          onClick={() => jumpToSectionRef.current(n)}
        >
          <span />
        </button>
      ))}
    </div>
  );

  return (
    <div
      style={{
        display: active ? 'block' : 'none',
      }}
    >
      {/* In-flow spacer that gives Lenis scroll height (MAXA + H) */}
      <div id="spacer" ref={spacerRef} style={{ width: '1px', pointerEvents: 'none' }} />

      {/* z-index 0: Four radial background panels */}
      <div id="bgs">
        <div ref={bg1Ref} className="mh-panel mh-bg1" />
        <div ref={bg2Ref} className="mh-panel mh-bg2" style={{ visibility: 'hidden' }} />
        <div ref={bg3Ref} className="mh-panel mh-bg3" style={{ visibility: 'hidden' }} />
        <div ref={bg4Ref} className="mh-panel mh-bg4" style={{ visibility: 'hidden' }} />
      </div>

      {/* z-index 1: Floor shadow */}
      <div id="shadow" ref={shadowRef} />

      {/* z-index 2: WebGL2 chroma-keyed chocolate bar canvas */}
      <canvas id="gl" ref={canvasRef} />

      {/* z-index 3: Four text panels (#t1-#t4, where #t4 hosts sections 4 & 5) */}
      <div id="texts">
        {/* Section 1: Cream, Ink — Solid bar breaks open into hollow shell */}
        <div
          id="t1"
          ref={t1Ref}
          className="mh-panel"
          style={{ color: '#2A0F0D', ['--hov' as string]: '#F2E8DA' }}
        >
          <h1 className="mh-h1 reveal">
            اكسر
            <br />
            المألوف
          </h1>
          <div className="mh-copy reveal">
            <p>
              قشرة شوكولاتة مجوّفة،
              <br />
              صُنعت بإتقان لتُكسر بيديك.
              <br />
              شوكولاتة نقية.. وبداية لا تُنسى.
            </p>
            <button
              type="button"
              className="mh-btn"
              onClick={() => onOpenShop('all')}
            >
              تسوّق الآن
            </button>
          </div>
          <div className="reveal">{renderDashes(1)}</div>
          <button
            type="button"
            className="mh-chev reveal"
            aria-label="الفصل التالي"
            onClick={() => nextSectionRef.current()}
          >
            <ChevIcon />
          </button>
          <button
            type="button"
            className="mh-chat reveal"
            aria-label="مساعد دار موريلو"
            style={{ backgroundColor: '#2A0F0D', color: '#F2E8DA' }}
            onClick={onOpenConcierge}
          >
            <ChatIcon withDots dotColor="#2A0F0D" />
          </button>
        </div>

        {/* Section 2: Red (#8E2A2C), Light (#F6EADB) — Kirsch cherries & syrup pour */}
        <div
          id="t2"
          ref={t2Ref}
          className="mh-panel"
          style={{ color: '#F6EADB', ['--hov' as string]: '#8E2A2C', visibility: 'hidden' }}
        >
          <h1 className="mh-h1">
            قلبٌ من
            <br />
            الكرز الداكن
          </h1>
          <div className="mh-copy">
            <p>
              ذات القشرة المجوّفة، نغمرها
              <br />
              بحبات كرز موريلو وشرابها الغني.
              <br />
              نكهة جريئة ومكونات طبيعية ١٠٠٪.
            </p>
            <button
              type="button"
              className="mh-btn"
              onClick={() => onOpenProduct('morello-cherry-bar')}
            >
              اكتشف المزيد
            </button>
          </div>
          {renderDashes(2)}
          <button
            type="button"
            className="mh-chev"
            aria-label="الفصل التالي"
            onClick={() => nextSectionRef.current()}
          >
            <ChevIcon />
          </button>
          <button
            type="button"
            className="mh-chat"
            aria-label="مساعد دار موريلو"
            style={{ backgroundColor: '#F8EDE3', color: '#2A0F0D' }}
            onClick={onOpenConcierge}
          >
            <ChatIcon />
          </button>
        </div>

        {/* Section 3: Cream2 (#F8F1E7), Ink (#2A0F0D) — Dark chocolate curls fall */}
        <div
          id="t3"
          ref={t3Ref}
          className="mh-panel"
          style={{ color: '#2A0F0D', ['--hov' as string]: '#F8F1E7', visibility: 'hidden' }}
        >
          <h1 className="mh-h1">
            رقائق
            <br />
            داكنة بالداخل
          </h1>
          <div className="mh-copy">
            <p>
              كل حبة كرز تتوسّد طبقة
              <br />
              من رقائق الشوكولاتة الداكنة.
              <br />
              تناغم القوام وسحر المذاق.
            </p>
            <button
              type="button"
              className="mh-btn mh-btn-filled"
              onClick={() => onOpenShop('filled-bars')}
            >
              تصفّح التشكيلة
            </button>
          </div>
          {renderDashes(3)}
          <button
            type="button"
            className="mh-chev"
            aria-label="الفصل التالي"
            onClick={() => nextSectionRef.current()}
          >
            <ChevIcon />
          </button>
          <button
            type="button"
            className="mh-chat"
            aria-label="مساعد دار موريلو"
            style={{ backgroundColor: '#8E2A2C', color: '#F8EDE3' }}
            onClick={onOpenConcierge}
          >
            <ChatIcon />
          </button>
        </div>

        {/* Section 4 & 5 shared panel (#t4): Dark (#1A0807), Light (#F6EADB) */}
        <div
          id="t4"
          ref={t4Ref}
          className="mh-panel"
          style={{ color: '#F6EADB', ['--hov' as string]: '#1A0807', visibility: 'hidden' }}
        >
          {/* Group 4: Sealed in Chocolate */}
          <div
            id="g4"
            ref={g4Ref}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <h1 className="mh-h1">
              مُحكمة
              <br />
              بالشوكولاتة
            </h1>
            <div className="mh-copy">
              <p>
                غطاء من الشوكولاتة الفاخرة
                <br />
                يحتضن كل طبقة بإحكام تام.
                <br />
                لا شيء يبوح بسرّه.. حتى تكسره.
              </p>
              <button
                type="button"
                className="mh-btn"
                onClick={onQuickAddHeroBar}
              >
                أضف للسلة — ٣٨٥ ج.م
              </button>
            </div>
            {renderDashes(4)}
          </div>

          {/* Group 5: Made to Crack -> Cherry Inside */}
          <div
            id="g5"
            ref={g5Ref}
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              visibility: 'hidden',
              opacity: 0,
            }}
          >
            <h1 id="h5a" ref={h5aRef} className="mh-h1" style={{ opacity: 1 }}>
              صُنعت
              <br />
              لتُكسر
            </h1>
            <h1 id="h5b" ref={h5bRef} className="mh-h1" style={{ opacity: 0 }}>
              الكرز
              <br />
              في القلب
            </h1>
            <div className="mh-copy">
              <p>
                كرز طبيعي وشراب داكن فاخر،
                <br />
                في قلب شوكولاتة بلجيكية نقية.
                <br />
                قليل من الفخامة يصنع كل الفرق.
              </p>
              <button
                type="button"
                className="mh-btn"
                onClick={() => onOpenShop('all')}
              >
                تسوّق المتجر الكامل
              </button>
            </div>
            {renderDashes(5)}
          </div>

          {/* Shared chevron and chat outside both groups (spec §5) */}
          <button
            type="button"
            className="mh-chev"
            aria-label="التالي"
            onClick={() => nextSectionRef.current()}
          >
            <ChevIcon />
          </button>
          <button
            type="button"
            className="mh-chat"
            aria-label="مساعد دار موريلو"
            style={{ backgroundColor: '#F8EDE3', color: '#2A0F0D' }}
            onClick={onOpenConcierge}
          >
            <ChatIcon />
          </button>
        </div>
      </div>
    </div>
  );
};
