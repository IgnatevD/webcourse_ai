/* WebStart interactions */
const STORAGE_KEY = "webstart-progress-v1";

const menuToggle = document.querySelector("#menuToggle");
const mainNav = document.querySelector("#mainNav");

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  mainNav.classList.toggle("is-open", !isExpanded);
});

mainNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

// Accordion: click to expand/collapse; only one section stays open at a time.
const accordionItems = [...document.querySelectorAll(".accordion-item")];

accordionItems.forEach((item) => {
  const trigger = item.querySelector(".accordion-trigger");
  trigger.addEventListener("click", () => {
    const willOpen = !item.classList.contains("open");
    accordionItems.forEach((other) => {
      other.classList.remove("open");
      other.querySelector(".accordion-trigger").setAttribute("aria-expanded", "false");
    });
    if (willOpen) {
      item.classList.add("open");
      trigger.setAttribute("aria-expanded", "true");
    }
  });
});

const checkboxes = [...document.querySelectorAll('.checklist input[type="checkbox"]')];
const progressBar = document.querySelector("#progressBar");
const progressText = document.querySelector("#progressText");
const progressPercent = document.querySelector("#progressPercent");

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function updateProgress(save = true) {
  const completed = checkboxes.filter((checkbox) => checkbox.checked).length;
  const percent = Math.round((completed / checkboxes.length) * 100);

  progressBar.style.width = `${percent}%`;
  progressText.textContent = `${completed} із ${checkboxes.length} етапів завершено`;
  progressPercent.textContent = `${percent}%`;

  checkboxes.forEach((checkbox) => {
    const step = Number(checkbox.dataset.step);
    const status = document.querySelector(`#panel-${step + 1}`)
      ?.closest(".accordion-item")
      ?.querySelector(".step-status");
    if (status) status.textContent = checkbox.checked ? "✓" : String(step + 1).padStart(2, "0");
  });

  if (save) {
    const state = checkboxes
      .filter((checkbox) => checkbox.checked)
      .map((checkbox) => Number(checkbox.dataset.step));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // The checklist still works if browser storage is unavailable.
    }
  }
}

const savedProgress = readProgress();
checkboxes.forEach((checkbox) => {
  checkbox.checked = savedProgress.includes(Number(checkbox.dataset.step));
  checkbox.addEventListener("change", () => updateProgress());
});
updateProgress(false);

document.querySelector("#resetProgress").addEventListener("click", () => {
  checkboxes.forEach((checkbox) => { checkbox.checked = false; });
  updateProgress();
});

const copyButton = document.querySelector("#copyPrompt");
const promptText = document.querySelector("#promptText");
const copyHint = document.querySelector("#copyHint");

copyButton.addEventListener("click", async () => {
  const text = promptText.textContent.trim();
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = "Скопійовано ✓";
    copyHint.textContent = "Промт скопійовано. Можеш вставити його в ChatGPT.";
  } catch {
    copyHint.textContent = "Не вдалося скопіювати автоматично. Виділи текст промту та скопіюй вручну.";
  }
  window.setTimeout(() => { copyButton.textContent = "Копіювати ↗"; }, 2200);
});

document.querySelector("#year").textContent = new Date().getFullYear();
