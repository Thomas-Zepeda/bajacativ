const SHEETS_URL =
  "https://script.google.com/macros/s/AKfycby8wn21roUBOn4WkLtVvjIjzXN-4X5ubnnyQAQodbKw8Chf9HcZhlwn6CMdhPPib0v7/exec";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Menú ---------- */
const header = document.querySelector(".site-header");
const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("site-nav");
const toTop = document.querySelector(".to-top");

const setMenu = (open) => {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  nav.classList.toggle("is-open", open);
};

toggle.addEventListener("click", () =>
  setMenu(toggle.getAttribute("aria-expanded") !== "true"),
);

// en celular, cerrar el menú al elegir una sección
nav
  .querySelectorAll("a")
  .forEach((a) => a.addEventListener("click", () => setMenu(false)));

// Títulos de sección: el fondo es fijo (azul arriba, claro abajo), así que cada título
// pasa de blanco a café según qué tan abajo está en la pantalla.
const adaptiveTitles = [
  ...document.querySelectorAll(
    ".panel .page-title, .panel .page-subtitle, .fact, .speakers .section-title, .speaker__name, .speaker__role",
  ),
];
const WHITE = [255, 255, 255];
const BROWN = [107, 68, 40];

// El degradado se mide en svh (altura de pantalla más baja, que no cambia con la barra
// del navegador); los títulos usan la misma medida para coincidir con él.
const svhProbe = document.createElement("div");
svhProbe.style.cssText = "position:fixed;top:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
document.body.appendChild(svhProbe);
let svh = svhProbe.offsetHeight || window.innerHeight;
window.addEventListener("resize", () => (svh = svhProbe.offsetHeight || window.innerHeight));

const paintTitles = () => {
  const vh = window.innerHeight;
  adaptiveTitles.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const center = (r.top + r.bottom) / 2 / svh; // posición respecto al degradado
    const t = Math.min(Math.max((center - 0.4) / 0.15, 0), 1); // blanco hasta 40 %, café desde 55 %
    const rgb = WHITE.map((w, i) => Math.round(w + (BROWN[i] - w) * t));
    el.style.setProperty("--title-color", `rgb(${rgb.join(",")})`);
    // sombra suave mientras el título es blanco, para que se lea sobre el azul claro
    el.style.setProperty("--title-shadow", `rgba(25, 55, 95, ${(0.45 * (1 - t)).toFixed(2)})`);
  });
};

// al bajar: fondo azul en el menú, barra de progreso y botón "volver arriba"
let ticking = false;
const onScroll = () => {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  header.classList.toggle("is-scrolled", y > 20);
  header.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
  toTop.classList.toggle("is-shown", y > 700);
  paintTitles();
  ticking = false;
};
onScroll();
window.addEventListener("resize", paintTitles);window.addEventListener(
  "scroll",
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  },
  { passive: true },
);

// marcar en el menú la sección que se está viendo
const links = new Map(
  [...nav.querySelectorAll('a[href^="#"]')].map((a) => [
    a.getAttribute("href").slice(1),
    a,
  ]),
);

const spy = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.removeAttribute("aria-current"));
      links.get(entry.target.id)?.setAttribute("aria-current", "true");
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }, // la sección que cruza el centro de la pantalla
);

document.querySelectorAll("section[id]").forEach((s) => spy.observe(s));

/* ---------- Animaciones al hacer scroll ----------
   Cualquier elemento con data-reveal aparece suavemente cuando entra en pantalla.
   El retraso de cada uno se controla con style="--d: 0.2s". */
const revealed = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      revealed.unobserve(entry.target);
      entry.target.querySelectorAll("[data-count]").forEach(countUp);
    });
  },
  { threshold: 0.1, rootMargin: "0px 0px -30px 0px" },
);

document.querySelectorAll("[data-reveal]").forEach((el) => revealed.observe(el));

// números que cuentan desde cero (franja de cifras)
function countUp(el) {
  if (el.dataset.counted) return;
  el.dataset.counted = "1";
  const target = Number(el.dataset.count);
  if (reduceMotion) return;
  const start = performance.now();
  const duration = 900;
  const step = (now) => {
    const p = Math.min((now - start) / duration, 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  el.textContent = "0";
  requestAnimationFrame(step);
}

/* ---------- Cuenta regresiva ---------- */
const countdown = document.querySelector("[data-countdown]");

if (countdown) {
  const target = new Date(countdown.dataset.countdown).getTime();
  const live = document.querySelector(".countdown__live");
  const units = {
    d: countdown.querySelector('[data-unit="d"]'),
    h: countdown.querySelector('[data-unit="h"]'),
    m: countdown.querySelector('[data-unit="m"]'),
    s: countdown.querySelector('[data-unit="s"]'),
  };

  const set = (el, value) => {
    const text = String(value).padStart(2, "0");
    if (el.textContent === text) return;
    el.textContent = text;
    if (!reduceMotion) {
      el.classList.remove("is-ticking");
      void el.offsetWidth; // reinicia la animación
      el.classList.add("is-ticking");
    }
  };

  const update = () => {
    const diff = target - Date.now();
    if (diff <= 0) {
      countdown.hidden = true;
      live.hidden = false;
      clearInterval(timer);
      return;
    }
    const s = Math.floor(diff / 1000);
    set(units.d, Math.floor(s / 86400));
    set(units.h, Math.floor((s % 86400) / 3600));
    set(units.m, Math.floor((s % 3600) / 60));
    set(units.s, s % 60);
  };

  const timer = setInterval(update, 1000);
  update();
}

/* ---------- Agenda: línea de tiempo ----------
   Cada .timeline tiene data-from y data-to (horas, formato 24 h "08:30").
   Cada .slot tiene data-start y data-end. Este código calcula posiciones,
   dibuja las líneas de cada hora y escribe el horario en cada bloque. */
const toHours = (t) => {
  const [h, m = 0] = t.split(":").map(Number);
  return h + m / 60;
};

const label = (h) => {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  const suffix = hh < 12 ? "A.M" : "P.M";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
};

document.querySelectorAll(".timeline").forEach((timeline) => {
  const from = toHours(timeline.dataset.from);
  const to = toHours(timeline.dataset.to);
  const track = timeline.querySelector(".timeline__track");
  const day = timeline.closest(".day");
  track.style.setProperty("--span", to - from);

  for (let h = Math.ceil(from); h <= Math.floor(to); h++) {
    const tick = document.createElement("div");
    tick.className = "tick";
    tick.style.setProperty("--at", h - from);
    tick.setAttribute("aria-hidden", "true");
    tick.innerHTML = `<span>${label(h)}</span>`;
    track.appendChild(tick);
  }

  track.querySelectorAll(".slot").forEach((slot) => {
    const start = toHours(slot.dataset.start);
    const end = toHours(slot.dataset.end);
    slot.style.setProperty("--start", start - from);
    slot.style.setProperty("--length", end - start);
    const time = document.createElement("span");
    time.className = "slot__time";
    time.textContent = `${label(start)} – ${label(end)}`;
    slot.prepend(time);
  });

  // muestra "Desliza para ver el día completo" solo si el horario no cabe
  const checkOverflow = () =>
    day.classList.toggle("has-overflow", timeline.scrollWidth > timeline.clientWidth + 4);
  checkOverflow();
  window.addEventListener("resize", checkOverflow);
  day.addEventListener("toggle", checkOverflow);
  timeline.addEventListener(
    "scroll",
    () => timeline.scrollLeft > 40 && day.classList.add("was-scrolled"),
    { passive: true },
  );
});

/* ---------- Registro → Google Sheets ---------- */
const form = document.getElementById("registro-form");

if (form) {
  const status = form.querySelector(".form__status");
  const button = form.querySelector("button[type=submit]");
  const fields = form.querySelector(".form__fields");
  const success = form.querySelector(".form__success");
  const lead = form.querySelector(".form__lead");

  const show = (type, message) => {
    status.className = `form__status form__status--${type}`;
    status.textContent = message;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    if (!SHEETS_URL) {
      show(
        "error",
        "El formulario aún no está conectado a Google Sheets (falta SHEETS_URL en js/main.js).",
      );
      return;
    }

    button.disabled = true;
    button.classList.add("is-loading");
    button.setAttribute("aria-label", "Enviando…");
    show("info", "");

    try {
      const response = await fetch(SHEETS_URL, {
        method: "POST",
        body: new URLSearchParams(new FormData(form)),
      });
      const data = await response.json();
      if (data.result !== "success") throw new Error(data.message || "Error");
      form.reset();
      fields.hidden = true;
      lead.hidden = true;
      success.hidden = false;
      success.focus();
    } catch (error) {
      show(
        "error",
        "No pudimos enviar tu registro. Revisa tu conexión e inténtalo de nuevo.",
      );
    } finally {
      button.disabled = false;
      button.classList.remove("is-loading");
      button.removeAttribute("aria-label");
    }
  });

  // "Registrar a otra persona"
  form.querySelector('[data-action="otro"]').addEventListener("click", () => {
    success.hidden = true;
    fields.hidden = false;
    lead.hidden = false;
    show("info", "");
    form.querySelector("input").focus();
  });
}
