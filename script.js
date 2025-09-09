// ====== Utilidades ======
const $ = (sel) => document.querySelector(sel);
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ====== Estado ======
const state = {
  order: [],
  idx: 0,
  scores: { chanelle: 0, moka: 0, athena: 0, minju: 0, wonhee: 0 },
  lastChoice: null,
  data: null,
};

// ====== Referencias UI ======
const screenStart = $("#screen-start");
const screenQuiz = $("#screen-quiz");
const screenResult = $("#screen-result");
const qText = $("#q-text");
const optionsWrap = $("#options");
const btnNext = $("#btn-next");
const progressBar = $("#progress-bar");
const progressText = $("#progress-text");

// ====== Inicio ======
$("#btn-start").addEventListener("click", startQuiz);
$("#btn-retry").addEventListener("click", resetQuiz);

// Cargar JSON
fetch("data.json")
  .then((res) => res.json())
  .then((json) => (state.data = json));

function startQuiz() {
  screenStart.classList.add("d-none");
  screenQuiz.classList.remove("d-none");
  prepareOrder();
  renderQuestion();
}

function resetQuiz() {
  state.idx = 0;
  state.scores = { chanelle: 0, moka: 0, athena: 0, minju: 0, wonhee: 0 };
  state.lastChoice = null;
  screenResult.classList.add("d-none");
  screenQuiz.classList.remove("d-none");
  prepareOrder();
  renderQuestion();
}

function prepareOrder() {
  state.order = state.data.questions.map((q) => ({
    ...q,
    options: shuffle(q.options.slice()),
  }));
  shuffle(state.order);
}

function renderQuestion() {
  btnNext.disabled = true;
  const total = state.order.length;
  const q = state.order[state.idx];
  qText.textContent = q.text;
  optionsWrap.innerHTML = "";

  q.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-outline-secondary option-btn";
    btn.textContent = opt.label;
    btn.setAttribute("data-target", opt.target);
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => selectOption(btn));
    optionsWrap.appendChild(btn);
  });

  progressText.textContent = `Pregunta ${state.idx + 1}/${total}`;
  progressBar.style.width = `${(state.idx / total) * 100}%`;
}

function selectOption(btn) {
  optionsWrap.querySelectorAll("button").forEach((b) => {
    b.disabled = true;
    b.classList.toggle("btn-outline-secondary", b !== btn);
    b.classList.toggle("btn-secondary", b === btn);
    b.setAttribute("aria-pressed", b === btn ? "true" : "false");
  });

  const target = btn.getAttribute("data-target");
  state.scores[target] = (state.scores[target] || 0) + 1;
  state.lastChoice = target;

  btnNext.disabled = false;
}

btnNext.addEventListener("click", () => {
  const total = state.order.length;
  if (state.idx < total - 1) {
    state.idx++;
    renderQuestion();
  } else {
    showResult();
  }
});

function showResult() {
  screenQuiz.classList.add("d-none");
  screenResult.classList.remove("d-none");

  const entries = Object.entries(state.scores);
  const max = Math.max(...entries.map(([, v]) => v));
  let tied = entries.filter(([, v]) => v === max).map(([k]) => k);

  let winner = tied[0];
  if (tied.length > 1 && tied.includes(state.lastChoice)) {
    winner = state.lastChoice;
  }

  const totalPoints = entries.reduce((a, [, v]) => a + v, 0);
  const c = state.data.characters[winner];

  $("#result-sub").textContent = `Tu compatibilidad más alta es con`;
  $("#result-title").textContent = c.name;
  $("#result-img").src = c.img;
  $("#result-text").textContent = c.blurb;
  document.getElementById("spotifyLink").href = c.playlist;

  // Cambiar color de fondo de la card
  $("#result-card").style.background = c.color;

  // Barras porcentuales
  const bars = document.createElement("div");
  for (const [key, val] of entries) {
    const char = state.data.characters[key];
    const pct = totalPoints ? Math.round((val / totalPoints) * 100) : 0;
    const row = document.createElement("div");
    row.className = "mb-2";
    row.innerHTML = `
      <div class="d-flex justify-content-between small mb-1">
        <span>${char.name}</span>
        <span>${pct}%</span>
      </div>
      <div class="progress" style="height:8px">
        <div class="progress-bar" style="width:${pct}%; background:${char.color}"></div>
      </div>
    `;
    bars.appendChild(row);
  }
  const barsWrap = $("#result-bars");
  barsWrap.innerHTML = "";
  barsWrap.appendChild(bars);

  const shareTxt = encodeURIComponent(
    `Mi match del Test de compatibilidad (Dating Sim) es ${c.name} — ¿y el tuyo?`
  );
  const shareUrl = encodeURIComponent(location.href);
  $(
    "#btn-share"
  ).href = `https://twitter.com/intent/tweet?text=${shareTxt}&url=${shareUrl}`;

  progressBar.style.width = "100%";
}
