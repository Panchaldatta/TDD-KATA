import { ReactNode, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  compile,
  coverGLSL,
  disposePhoto,
  fitCanvas,
  frameLoop,
  getGL,
  loadPhoto,
  Photo,
  planeVertices,
  prefersReducedMotion,
  watchContext,
} from '../utils/gl';

export type SmearItem = {
  src: string;
  alt: string;
  title?: string;
  caption?: string;
};

export type SmearCarouselProps = {
  items: SmearItem[];
  /** How far the cards smear out into the edges of the screen, 0 to 1. */
  smear?: number;
  /** How far they open up and down as they smear, 0 to 1. */
  flare?: number;
  /** How far the cards beside the middle one sink back, 0 to 1. */
  depth?: number;
  /** Distance between card centres, as a share of a card's width; under 1 tucks neighbours in. */
  spacing?: number;
  /** Corner radius of a resting card, in CSS pixels. */
  radius?: number;
  /** Seconds between automatic moves; leave out to move only on request. */
  autoplay?: number;
  /** Optional vertical NDC lift so metadata below the centered card has extra room. */
  yOffsetNdc?: number;
  onActiveChange?: (index: number) => void;
  onSelectCenter?: (index: number) => void;
  renderFooter?: (activeIndex: number) => ReactNode;
  className?: string;
};

const COLUMNS = 72;
const ROWS = 12;

const vertex = `#version 300 es
in vec2 aPos;
uniform vec2 uView;
uniform vec2 uCard;
uniform float uCenter;
uniform float uScale;
uniform float uStart;
uniform float uPush;
uniform float uFlare;
uniform float uYOffset;
out vec2 vUv;
out vec2 vLocal;
out float vT;
out float vStretch;
void main() {
  vec2 local = (aPos - 0.5) * uCard * uScale;
  float hw = uView.x * 0.5;
  float nx = (uCenter + local.x) / hw;
  float t = max(0.0, abs(nx) - uStart) / (1.0 - uStart);
  float x = sign(nx) * (abs(nx) + uPush * t * t * t);
  float y = local.y * (1.0 + uFlare * t * t) / (uView.y * 0.5);
  gl_Position = vec4(x, -y + uYOffset, 0.0, 1.0);
  vUv = aPos;
  vLocal = local;
  vT = t;
  vStretch = 1.0 + 3.0 * uPush * t * t / (1.0 - uStart);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vLocal;
in float vT;
in float vStretch;
uniform sampler2D uImage;
uniform vec2 uImageSize;
uniform vec2 uCard;
uniform float uScale;
uniform float uRadius;
uniform float uPx;
uniform float uSmearBlur;
out vec4 outColor;
${coverGLSL}
void main() {
  vec2 uv = cover(vUv, uCard, uImageSize);
  float blur = clamp((vStretch - 1.0) * 0.014, 0.0, 0.2) * uSmearBlur;
  vec2 dx = dFdx(uv);
  vec2 dy = dFdy(uv);
  float autoLod = max(0.0, log2(max(length(dx * uImageSize), length(dy * uImageSize))));
  vec3 c;
  if (blur > 0.0006) {
    c = vec3(0.0);
    float total = 0.0;
    float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    float lod = max(autoLod, log2(blur * uImageSize.x / 15.0) - 1.0);
    for (int k = 0; k < 16; k++) {
      float f = (float(k) + jitter) / 15.0 - 0.5;
      float wgt = 1.0 - abs(f);
      c += textureLod(uImage, uv + vec2(f * blur, 0.0), lod).rgb * wgt;
      total += wgt;
    }
    c /= total;
  } else {
    c = textureGrad(uImage, uv, dx, dy).rgb;
  }
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 1.0 + 0.4 * min(vT, 1.0));
  vec2 q = abs(vLocal) - (uCard * uScale * 0.5 - uRadius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float w = 1.0 / uPx + vT * vT * 70.0;
  float a = clamp((0.5 / uPx - d) / w, 0.0, 1.0);
  outColor = vec4(c * a, a);
}`;

const mod = (n: number, m: number) => ((n % m) + m) % m;

type Engine = { step: (dir: number) => void; go: (index: number) => void };

export function SmearCarousel({
  items,
  smear = 0.35,
  flare = 0.4,
  depth = 0.15,
  spacing = 1.1,
  radius = 16,
  autoplay,
  yOffsetNdc = 0.22,
  onActiveChange,
  onSelectCenter,
  renderFooter,
  className = '',
}: SmearCarouselProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const [active, setActive] = useState(0);
  const [plain, setPlain] = useState(false);
  const [restored, setRestored] = useState(0);

  const settings = useRef({ smear, flare, depth, spacing, radius, yOffsetNdc });
  const callbacks = useRef({ onActiveChange, onSelectCenter });

  useEffect(() => {
    settings.current = { smear, flare, depth, spacing, radius, yOffsetNdc };
    wakeRef.current?.();
  }, [smear, flare, depth, spacing, radius, yOffsetNdc]);

  useEffect(() => {
    callbacks.current = { onActiveChange, onSelectCenter };
  }, [onActiveChange, onSelectCenter]);

  useEffect(() => {
    const el = canvas.current;
    const host = box.current;
    if (!el || !host || !items.length) return;
    const gl = getGL(el);
    if (!gl || prefersReducedMotion()) {
      setPlain(true);
      return;
    }

    const unwatch = watchContext(el, () => setRestored((n) => n + 1));
    const n = items.length;
    const slots = n * Math.ceil(9 / n);

    const program = compile(gl, vertex, fragment);
    const plane = planeVertices(COLUMNS, ROWS);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, plane, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program.program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    let wake = () => {};
    const warm = (photo: Photo) => {
      gl.useProgram(program.program);
      gl.bindVertexArray(vao);
      gl.viewport(0, 0, 1, 1);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, photo.tex);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
      wake();
    };
    const photos: Photo[] = items.map((it) => {
      const photo = loadPhoto(gl, it.src, () => warm(photo));
      return photo;
    });

    const row = { pos: 0, target: 0, vel: 0 };
    let drag: { x: number; t: number; moved: number; id: number } | null = null;
    let wheelSnap = 0;
    let view = { w: 1, h: 1, dpr: 1 };
    let shown = 0;

    const measure = () => {
      const cardH = Math.min(view.h * 0.56, view.w * 0.58 * 1.25);
      const cardW = cardH * 0.8;
      const pitch = cardW * settings.current.spacing;
      return {
        cardW,
        cardH,
        pitch,
        start: Math.min(0.85, Math.max(0.3, pitch / (view.w / 2) + 0.1)),
      };
    };

    const sink = (off: number) =>
      1 - settings.current.depth * 0.55 * Math.exp(-((Math.abs(off) - 1) ** 2) / 0.22);
    const push = () =>
      settings.current.smear * 1.6 + Math.min(1, Math.abs(row.vel) / 7) * 0.7;

    const bend = (x: number, start: number) => {
      const nx = x / (view.w / 2);
      const t = Math.max(0, Math.abs(nx) - start) / (1 - start);
      return {
        x: Math.sign(nx) * (Math.abs(nx) + push() * t ** 3) * (view.w / 2),
        t,
      };
    };

    const cards = () => {
      const m = measure();
      const list = [];
      for (let k = 0; k < slots; k++) {
        const off = mod(k - row.pos + slots / 2, slots) - slots / 2;
        const center = off * m.pitch;
        if (Math.abs(center) > view.w * 1.2 + m.cardW) continue;
        const s = sink(off);
        const t = Math.max(0, Math.abs(center / (view.w / 2)) - m.start) / (1 - m.start);
        list.push({ k, off, center, s, near: s + t * t });
      }
      return list.sort((a, b) => a.near - b.near);
    };

    const resize = () => {
      fitCanvas(el);
      view = {
        w: el.clientWidth,
        h: el.clientHeight,
        dpr: el.width / Math.max(1, el.clientWidth),
      };
      wake();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(el);
    resize();

    const draw = () => {
      const m = measure();
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program.program);
      gl.bindVertexArray(vao);
      gl.uniform2f(program.u('uView'), view.w, view.h);
      gl.uniform2f(program.u('uCard'), m.cardW, m.cardH);
      gl.uniform1f(program.u('uStart'), m.start);
      gl.uniform1f(program.u('uPush'), push());
      gl.uniform1f(program.u('uFlare'), settings.current.flare * 3);
      gl.uniform1f(program.u('uRadius'), settings.current.radius);
      gl.uniform1f(program.u('uYOffset'), settings.current.yOffsetNdc);
      gl.uniform1f(program.u('uPx'), view.dpr);
      gl.uniform1f(program.u('uSmearBlur'), 0.6 + settings.current.smear * 0.8);
      gl.uniform1i(program.u('uImage'), 0);
      gl.activeTexture(gl.TEXTURE0);
      for (const c of cards()) {
        const photo = photos[c.k % n];
        if (!photo.ready) continue;
        gl.uniform1f(program.u('uCenter'), c.center);
        gl.uniform1f(program.u('uScale'), c.s);
        gl.uniform2f(program.u('uImageSize'), photo.w, photo.h);
        gl.bindTexture(gl.TEXTURE_2D, photo.tex);
        gl.drawArrays(gl.TRIANGLES, 0, plane.length / 2);
      }
      gl.bindVertexArray(null);
    };

    const frame = (dt: number, now: number) => {
      if (wheelSnap && now > wheelSnap) {
        row.target = Math.round(row.target);
        wheelSnap = 0;
      }
      if (!drag) {
        const k = 70;
        const acc = k * (row.target - row.pos) - 2 * Math.sqrt(k) * row.vel;
        row.vel += acc * dt;
        row.pos += row.vel * dt;
      }
      const settled =
        !drag &&
        !wheelSnap &&
        Math.abs(row.target - row.pos) < 0.0004 &&
        Math.abs(row.vel) < 0.002;
      if (settled) {
        row.pos = row.target;
        row.vel = 0;
      }
      const index = mod(Math.round(row.pos), slots) % n;
      if (index !== shown) {
        shown = index;
        setActive(index);
        callbacks.current.onActiveChange?.(index);
      }
      draw();
      return !settled;
    };

    const loop = frameLoop(host, frame);
    wake = loop.wake;
    wakeRef.current = wake;

    engine.current = {
      step: (dir) => {
        row.target = Math.round(row.target) + dir;
        wake();
      },
      go: (index) => {
        const here = Math.round(row.target);
        let best = Infinity;
        for (let k = 0; k < slots; k++) {
          if (k % n !== index) continue;
          const off = mod(k - here + slots / 2, slots) - slots / 2;
          if (Math.abs(off) < Math.abs(best)) best = off;
        }
        row.target = here + best;
        wake();
      },
    };

    const localX = (e: PointerEvent) => e.clientX - el.getBoundingClientRect().left - view.w / 2;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on detached pointers.
      }
      drag = { x: e.clientX, t: performance.now(), moved: 0, id: e.pointerId };
      row.vel = 0;
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = performance.now();
      const dt = Math.max(1, now - drag.t) / 1000;
      const dx = e.clientX - drag.x;
      const d = -dx / measure().pitch;
      row.pos += d;
      row.target = row.pos;
      row.vel = row.vel * 0.5 + (d / dt) * 0.5;
      drag.moved += Math.abs(dx);
      Object.assign(drag, { x: e.clientX, t: now });
      wake();
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const click = drag.moved < 6;
      if (performance.now() - drag.t > 90) row.vel = 0;
      drag = null;
      if (click) {
        const m = measure();
        const x = localX(e);
        const yOffsetPx = -(settings.current.yOffsetNdc * view.h) / 2;
        const y = e.clientY - el.getBoundingClientRect().top - view.h / 2 - yOffsetPx;
        const hit = cards()
          .reverse()
          .find((c) => {
            const left = bend(c.center - (m.cardW * c.s) / 2, m.start).x;
            const right = bend(c.center + (m.cardW * c.s) / 2, m.start).x;
            const t = bend(c.center, m.start).t;
            return (
              x >= Math.min(left, right) &&
              x <= Math.max(left, right) &&
              Math.abs(y) <= ((m.cardH * c.s) / 2) * (1 + settings.current.flare * 3 * t * t)
            );
          });
        if (hit && Math.round(hit.off) === 0) {
          callbacks.current.onSelectCenter?.(hit.k % n);
        }
        row.target = Math.round(row.pos) + (hit ? Math.round(hit.off) : 0);
      } else {
        row.target = Math.round(row.pos + row.vel * 0.32);
      }
      wake();
    };
    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      e.preventDefault();
      row.target += (delta * (e.deltaMode === 1 ? 16 : 1)) / measure().pitch;
      wheelSnap = performance.now() + 160;
      wake();
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      loop.stop();
      ro?.disconnect();
      unwatch();
      engine.current = null;
      wakeRef.current = null;
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      photos.forEach((p) => disposePhoto(gl, p));
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program.program);
    };
  }, [items, restored]);

  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!autoplay || paused) return;
    const id = window.setInterval(() => engine.current?.step(1), autoplay * 1000);
    return () => window.clearInterval(id);
  }, [autoplay, paused]);

  if (!items.length) return null;
  const item = items[active % items.length];

  if (plain) {
    return (
      <div className={`relative flex flex-col justify-center py-6 ${className}`}>
        <div className="mx-auto flex w-full max-w-6xl snap-x snap-mandatory items-center justify-center gap-4 overflow-x-auto px-6">
          {items.map((it, idx) => (
            <button
              key={`${it.src}-${idx}`}
              type="button"
              onClick={() => {
                setActive(idx);
                onActiveChange?.(idx);
                onSelectCenter?.(idx);
              }}
              className="w-52 shrink-0 snap-center cursor-pointer text-left"
            >
              <img
                src={it.src}
                alt={it.alt}
                className="aspect-[4/5] w-full object-cover shadow-md"
                style={{ borderRadius: radius }}
              />
              {it.title && (
                <p className="mt-2.5 truncate text-sm font-bold text-[#131316]">{it.title}</p>
              )}
            </button>
          ))}
        </div>
        {renderFooter ? <div className="mt-4">{renderFooter(active)}</div> : null}
      </div>
    );
  }

  return (
    <div
      ref={box}
      role="region"
      aria-roledescription="carousel"
      aria-label="Spotlight events"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') engine.current?.step(1);
        if (e.key === 'ArrowLeft') engine.current?.step(-1);
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`relative overflow-hidden outline-none select-none ${className}`}
    >
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      />

      {/* Screen-reader navigation */}
      <ul className="sr-only">
        {items.map((it, i) => (
          <li key={`${it.title ?? it.alt}-${i}`}>
            <button type="button" onClick={() => engine.current?.go(i)}>
              Show {it.title ?? it.alt}
            </button>
          </li>
        ))}
      </ul>

      {/* Side Stepper Arrows */}
      {items.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous spotlight event"
            onClick={() => engine.current?.step(-1)}
            className="absolute left-4 top-[38%] z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#E2E2EA] bg-white/90 text-[#131316] shadow-md backdrop-blur-md transition hover:scale-105 hover:bg-[#131316] hover:text-white sm:left-6"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next spotlight event"
            onClick={() => engine.current?.step(1)}
            className="absolute right-4 top-[38%] z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#E2E2EA] bg-white/90 text-[#131316] shadow-md backdrop-blur-md transition hover:scale-105 hover:bg-[#131316] hover:text-white sm:right-6"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}

      {/* Centered Spotlight Title + Action Overlay Below Active Poster */}
      <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 flex flex-col items-center px-6 text-center">
        <div aria-live="polite" className="overflow-hidden">
          <p className="sr-only">{`${item.alt}, ${active + 1} of ${items.length}`}</p>
          <p
            aria-hidden="true"
            key={active}
            className="animate-[smear-title_0.35s_cubic-bezier(0.22,1,0.36,1)_both] text-xl font-extrabold tracking-tight text-[#131316] sm:text-2xl"
          >
            {item.title ?? item.alt}
          </p>
        </div>
        {item.caption && (
          <p
            aria-hidden="true"
            key={`c-${active}`}
            className="mt-1 animate-[smear-caption_0.35s_ease_0.05s_both] text-xs font-medium text-[#545459] sm:text-sm"
          >
            {item.caption}
          </p>
        )}

        {renderFooter && <div className="pointer-events-auto mt-3">{renderFooter(active)}</div>}

        <div className="pointer-events-auto mt-3 flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            {items.map((it, idx) => (
              <button
                key={`${it.title ?? it.alt}-dot-${idx}`}
                type="button"
                aria-label={`Jump to spotlight event ${idx + 1}`}
                onClick={() => engine.current?.go(idx)}
                className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                  idx === active ? 'w-6 bg-[#131316]' : 'w-1.5 bg-[#D4D4DD] hover:bg-[#8E8E98]'
                }`}
              />
            ))}
          </div>
          <span className="ml-2 font-mono text-[11px] font-semibold tabular-nums text-[#6E6E77]">
            {String(active + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
          </span>
        </div>
      </div>

      <style>{`@keyframes smear-title{from{transform:translateY(100%)}}@keyframes smear-caption{from{opacity:0;transform:translateY(6px)}}`}</style>
    </div>
  );
}

export default SmearCarousel;
