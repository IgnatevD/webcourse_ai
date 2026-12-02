/* ==========================================================
   WebCourse — інтерактивність без фреймворків
   - меню на телефоні
   - теми-акордеони з плавним розгортанням
   - кнопки «Скопіювати» для коду й промту
   - прогрес навчання (зберігається в браузері)
   - світла / темна тема (перемикач у шапці)
   ========================================================== */

const STORAGE_KEY = "webcourse-progress-v1";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ---------- Сповіщення ---------- */
const toast = $("#toast");
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

/* ---------- Світла / темна тема ---------- */
const THEME_KEY = "webcourse-theme";
const root = document.documentElement;
const themeToggle = $("#themeToggle");
const themeMeta = $('meta[name="theme-color"]');
const systemDark = matchMedia("(prefers-color-scheme: dark)");

// Поточна тема: обрана вручну або системна
const currentTheme = () => root.dataset.theme || (systemDark.matches ? "dark" : "light");

function paintTheme() {
  const theme = currentTheme();
  root.dataset.theme = theme;
  themeToggle.setAttribute("aria-label", theme === "dark" ? "Увімкнути світлу тему" : "Увімкнути темну тему");
  themeToggle.title = themeToggle.getAttribute("aria-label");
  themeMeta.content = theme === "dark" ? "#0f1420" : "#eef1f6";
}

themeToggle.addEventListener("click", () => {
  const next = currentTheme() === "dark" ? "light" : "dark";
  root.classList.add("theme-anim");
  root.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* приватний режим — тема діятиме до перезавантаження */
  }
  paintTheme();
  setTimeout(() => root.classList.remove("theme-anim"), 450);
});

// Поки користувач нічого не обрав — стежимо за системною темою
systemDark.addEventListener("change", () => {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch {}
  if (!saved) {
    delete root.dataset.theme;
    paintTheme();
  }
});

paintTheme();

/* ---------- Меню ---------- */
const burger = $("#burger");
const nav = $("#nav");

function setMenu(open) {
  burger.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("is-open", open);
}
burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
$$("a", nav).forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
document.addEventListener("click", (e) => {
  if (!nav.contains(e.target) && !burger.contains(e.target)) setMenu(false);
});

/* ---------- Теми-акордеони ---------- */
const topics = $$(".topic");
const toggleAllBtn = $("#toggleAll");

function setTopic(topic, open) {
  const btn = $(".topic__btn", topic);
  const panel = $(".topic__panel", topic);
  topic.classList.toggle("is-open", open);
  btn.setAttribute("aria-expanded", String(open));
  // Згорнута тема не повинна ловити фокус клавіатури
  panel.inert = !open;
}

topics.forEach((topic, i) => {
  const btn = $(".topic__btn", topic);
  const panel = $(".topic__panel", topic);
  const id = `topic-panel-${i}`;
  panel.id = id;
  btn.setAttribute("aria-controls", id);
  setTopic(topic, false);
  btn.addEventListener("click", () => {
    setTopic(topic, !topic.classList.contains("is-open"));
    syncToggleAll();
  });
});

function syncToggleAll() {
  const allOpen = topics.every((t) => t.classList.contains("is-open"));
  toggleAllBtn.textContent = allOpen ? "Згорнути все" : "Розгорнути все";
  toggleAllBtn.setAttribute("aria-pressed", String(allOpen));
}
toggleAllBtn.addEventListener("click", () => {
  const open = !topics.every((t) => t.classList.contains("is-open"));
  topics.forEach((t) => setTopic(t, open));
  syncToggleAll();
});

// Перехід за посиланням на розділ — відкриваємо його першу тему
$$('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => {
    const section = document.getElementById(link.getAttribute("href").slice(1));
    const first = section && $(".topic", section);
    if (first && !first.classList.contains("is-open")) {
      setTopic(first, true);
      syncToggleAll();
    }
  });
});

/* ---------- Копіювання ---------- */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Запасний варіант для старих браузерів і file://
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

// Кнопка «Копіювати» на кожному блоці коду
$$(".code").forEach((block) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "copy-btn";
  btn.textContent = "Копіювати";
  btn.addEventListener("click", async () => {
    const ok = await copyText($("code", block).innerText);
    btn.textContent = ok ? "Скопійовано ✓" : "Не вдалося";
    btn.classList.toggle("is-copied", ok);
    setTimeout(() => {
      btn.textContent = "Копіювати";
      btn.classList.remove("is-copied");
    }, 1800);
  });
  block.append(btn);
});

// Кнопки з data-copy="#selector" (промт)
$$("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const source = $(btn.dataset.copy);
    const ok = source && (await copyText(source.innerText.trim()));
    showToast(ok ? "Промт скопійовано — встав його в ChatGPT" : "Не вдалося скопіювати");
  });
});

/* ---------- Демо-кнопка з прикладу script.js ---------- */
$("#helloBtn").addEventListener("click", () => showToast("Вітаю! Ви створили свій перший сайт 🚀"));

/* ---------- Прогрес ---------- */
const progressBar = $("#progressBar");
const progressText = $("#progressText");
const progressRole = $(".progress");
const checkboxes = $$(".done input");

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}
function saveProgress(done) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...done]));
  } catch {
    /* приватний режим — прогрес просто не збережеться */
  }
}

const done = loadProgress();

function renderProgress() {
  const total = checkboxes.length;
  const count = checkboxes.filter((c) => c.checked).length;
  const percent = total ? Math.round((count / total) * 100) : 0;
  progressBar.style.width = `${percent}%`;
  progressRole.setAttribute("aria-valuenow", String(percent));
  progressText.textContent = `${count} з ${total} тем виконано · ${percent}%`;

  topics.forEach((topic) => {
    const box = $(".done input", topic);
    topic.classList.toggle("is-done", !!box?.checked);
  });

  // Етап у верхній смузі позначається, коли виконано всі його теми
  $$(".steps a").forEach((link) => {
    const section = document.getElementById(link.getAttribute("href").slice(1));
    const boxes = $$(".done input", section);
    link.parentElement.classList.toggle("is-done", boxes.length > 0 && boxes.every((b) => b.checked));
  });
}

checkboxes.forEach((box) => {
  const key = box.closest(".topic").dataset.topic;
  box.checked = done.has(key);
  box.addEventListener("change", () => {
    if (box.checked) done.add(key);
    else done.delete(key);
    saveProgress(done);
    renderProgress();
    if (checkboxes.every((c) => c.checked)) showToast("🎉 Усі теми пройдено!");
  });
});

$("#resetProgress").addEventListener("click", () => {
  done.clear();
  checkboxes.forEach((c) => (c.checked = false));
  saveProgress(done);
  renderProgress();
  showToast("Прогрес скинуто");
});

renderProgress();

/* ---------- Активний пункт меню під час прокрутки ---------- */
const navLinks = $$("a", nav);
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${entry.target.id}`));
    });
  },
  { rootMargin: "-40% 0px -55% 0px" }
);
$$(".section").forEach((section) => observer.observe(section));

/* ---------- Рік у футері ---------- */
$("#year").textContent = new Date().getFullYear();
