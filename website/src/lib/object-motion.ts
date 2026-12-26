type Entry = {
  el: HTMLElement;
  inner: HTMLElement;
  visible: boolean;
  tiltX: number;
  tiltY: number;
  spinStart: number;
};

const SPIN_MS = 1100;
const entries = new Set<Entry>();
const byEl = new WeakMap<HTMLElement, Entry>();
let pointer = { x: -1, y: -1 };
let raf = 0;
let listening = false;

const clamp = (n: number) => Math.max(-1, Math.min(1, n));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

function schedule() {
  if (!raf) raf = requestAnimationFrame(frame);
}

// Every visible object leans toward the pointer; a spin adds one eased full turn on top.
function frame() {
  raf = 0;
  const now = performance.now();
  let again = false;

  for (const d of entries) {
    if (!d.visible) continue;
    const r = d.el.getBoundingClientRect();
    const targetY = pointer.x < 0 ? 0 : 0.55 * clamp((pointer.x - (r.left + r.width / 2)) / 500);
    const targetX = pointer.y < 0 ? 0 : 0.35 * clamp((pointer.y - (r.top + r.height / 2)) / 400);
    d.tiltX += (targetX - d.tiltX) * 0.14;
    d.tiltY += (targetY - d.tiltY) * 0.14;
    if (Math.abs(targetX - d.tiltX) > 0.002 || Math.abs(targetY - d.tiltY) > 0.002) again = true;

    let spin = 0;
    if (d.spinStart) {
      const k = Math.min(1, (now - d.spinStart) / SPIN_MS);
      if (k < 1) {
        spin = easeOut(k) * Math.PI * 2;
        again = true;
      } else {
        d.spinStart = 0;
      }
    }
    d.inner.style.transform = `perspective(350cqw) rotateX(${-d.tiltX}rad) rotateY(${d.tiltY + spin}rad)`;
  }

  if (again) schedule();
}

function canAnimate() {
  return (
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !window.matchMedia("(hover: none)").matches
  );
}

export function register(el: HTMLElement, inner: HTMLElement): () => void {
  if (!canAnimate()) return () => {};

  const entry: Entry = { el, inner, visible: false, tiltX: 0, tiltY: 0, spinStart: 0 };
  entries.add(entry);
  byEl.set(el, entry);

  if (!listening) {
    listening = true;
    window.addEventListener(
      "pointermove",
      (e) => {
        pointer = { x: e.clientX, y: e.clientY };
        schedule();
      },
      { passive: true },
    );
    window.addEventListener("scroll", schedule, { passive: true });
  }

  const io = new IntersectionObserver(([e]) => {
    entry.visible = e.isIntersecting;
    if (entry.visible) schedule();
  });
  io.observe(el);

  return () => {
    io.disconnect();
    entries.delete(entry);
    byEl.delete(el);
  };
}

export function spin(el: Element | null) {
  const entry = el instanceof HTMLElement ? byEl.get(el) : undefined;
  if (!entry || entry.spinStart) return;
  entry.spinStart = performance.now();
  schedule();
}
