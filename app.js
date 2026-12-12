const I18N = {
  en: {
    subtitle: "English Class Edition",
    rulesBtn: "Rules",
    newGame: "New Game",
    hintLabel: "Hint:",
    answerLabel: "Answer",
    showHint: "Show Hint",
    showAnswer: "Show Answer",
    whoScored: "Who answered correctly?",
    noOne: "No one / Skip",
    setupTitle: "Game Setup",
    teamCountLabel: "Number of teams",
    startGame: "Start Game",
    settingsTitle: "Settings",
    languageLabel: "Language",
    categoriesLabel: "Active Categories",
    selectAll: "Select All",
    minOneCategory: "Please keep at least one category active.",
    customCsvLabel: "Load another CSV file (optional)",
    customCsvHelp: "By default, the app loads questions.csv from GitHub. You can also test a local semicolon-separated (;) CSV file here.",
    resetBoard: "Reset Current Board",
    teamDefault: "Team",
    loadError: "Could not load questions.csv. Please check that the file exists.",
    rulesTitle: "How to Play",
    rule1: "Form 2 to 5 teams and choose a team name.",
    rule2: "On their turn, a team picks a category and a point value (100 to 500).",
    rule3: "Read the question aloud. If they miss, other teams can buzz in to steal! Teams can use a hint if needed.",
    rule4: "Click \"Show Answer\" to reveal the solution, then award the points to the winning team (they keep/take control of the board). If no one answers, the initial team keeps control.",
    rule5: "The team with the most points when the board is cleared wins.",
    gotIt: "Got it, let's play!",
    yourTurn: "🎲 Your turn"
  },
  fr: {
    subtitle: "Édition Cours d'Anglais",
    rulesBtn: "Règles",
    newGame: "Nouvelle partie",
    hintLabel: "Indice :",
    answerLabel: "Réponse",
    showHint: "Voir l'indice",
    showAnswer: "Voir la réponse",
    whoScored: "Qui a trouvé la bonne réponse ?",
    noOne: "Personne / Passer",
    setupTitle: "Configuration de la partie",
    teamCountLabel: "Nombre d'équipes",
    startGame: "Lancer la partie",
    settingsTitle: "Paramètres",
    languageLabel: "Langue",
    categoriesLabel: "Catégories actives",
    selectAll: "Tout cocher",
    minOneCategory: "Veuillez garder au moins une catégorie active.",
    customCsvLabel: "Charger un autre fichier CSV (optionnel)",
    customCsvHelp: "Par défaut, l'application charge questions.csv depuis GitHub. Vous pouvez aussi tester un fichier CSV local (séparateur point-virgule ;) ici.",
    resetBoard: "Réinitialiser le plateau",
    teamDefault: "Équipe",
    loadError: "Impossible de charger questions.csv. Vérifiez que le fichier existe.",
    rulesTitle: "Règles du jeu",
    rule1: "Formez de 2 à 5 équipes et choisissez un nom d'équipe.",
    rule2: "À tour de rôle, une équipe choisit un thème et un nombre de points (100 à 500).",
    rule3: "Lisez la question à voix haute. Si l'équipe se trompe, les autres peuvent buzzer pour tenter de répondre ! Un indice peut être utilisé si besoin.",
    rule4: "Cliquez sur « Voir la réponse » pour révéler la solution, puis attribuez les points à l'équipe gagnante (elle garde/prend la main). Si personne ne trouve, l'équipe initiale garde la main.",
    rule5: "L'équipe avec le plus de points à la fin du plateau remporte la partie.",
    gotIt: "C'est compris, on joue !",
    yourTurn: "🎲 À vous"
  }
};

let state = {
  lang: localStorage.getItem("jeopardize_lang") || "en",
  teams: [
    { name: "Team 1", score: 0 },
    { name: "Team 2", score: 0 },
    { name: "Team 3", score: 0 }
  ],
  currentTurn: 0,
  questions: [],
  activeCategories: [],
  boardIds: [],
  usedIds: [],
  currentQuestion: null
};

// Elements
const scoreboardEl = document.getElementById("scoreboard");
const boardEl = document.getElementById("game-board");
const questionModal = document.getElementById("question-modal");
const setupModal = document.getElementById("setup-modal");
const settingsModal = document.getElementById("settings-modal");
const rulesModal = document.getElementById("rules-modal");

// Init
document.addEventListener("DOMContentLoaded", async () => {
  loadSavedState();
  applyLanguage(state.lang);
  document.getElementById("lang-select").value = state.lang;
  setupEventListeners();
  await loadDefaultCSV();
  syncActiveCategories();
  if (!state.boardIds.length) {
    pickRandomBoard();
  }
  renderScoreboard();
  renderBoard();

  if (state.usedIds.length === 0 && !sessionStorage.getItem("jeopardize_rules_seen")) {
    rulesModal.classList.remove("hidden");
  }
});

function loadSavedState() {
  const saved = localStorage.getItem("jeopardize_state");
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed.teams) state.teams = parsed.teams;
      if (typeof parsed.currentTurn === "number") state.currentTurn = parsed.currentTurn;
      if (Array.isArray(parsed.activeCategories)) state.activeCategories = parsed.activeCategories;
      if (parsed.boardIds) state.boardIds = parsed.boardIds;
      if (parsed.usedIds) state.usedIds = parsed.usedIds;
    } catch (_) {}
  }
}

function saveState() {
  localStorage.setItem("jeopardize_state", JSON.stringify({
    teams: state.teams,
    currentTurn: state.currentTurn,
    activeCategories: state.activeCategories,
    boardIds: state.boardIds,
    usedIds: state.usedIds
  }));
}

async function loadDefaultCSV() {
  try {
    const res = await fetch("questions.csv?t=" + Date.now());
    if (!res.ok) throw new Error("HTTP " + res.status);
    const text = await res.text();
    state.questions = parseSemicolonCSV(text);
  } catch (err) {
    alert(I18N[state.lang].loadError);
  }
}

function getAllCategories() {
  return [...new Set(state.questions.map(q => q.category))];
}

function syncActiveCategories() {
  const allCats = getAllCategories();
  const validSaved = state.activeCategories.filter(cat => allCats.includes(cat));
  state.activeCategories = validSaved.length > 0 ? validSaved : [...allCats];
}

function pickRandomBoard() {
  const categories = state.activeCategories.length > 0 ? state.activeCategories : getAllCategories();
  const pointsList = [...new Set(state.questions.map(q => q.points))].sort((a, b) => a - b);
  const selected = [];

  categories.forEach(cat => {
    pointsList.forEach(pts => {
      const pool = state.questions.filter(q => q.category === cat && q.points === pts);
      if (pool.length > 0) {
        const randomItem = pool[Math.floor(Math.random() * pool.length)];
        selected.push(randomItem.id);
      }
    });
  });

  state.boardIds = selected;
  saveState();
}

function pickRandomStartingTeam() {
  if (state.teams.length > 0) {
    state.currentTurn = Math.floor(Math.random() * state.teams.length);
  } else {
    state.currentTurn = 0;
  }
}

function applyLanguage(lang) {
  state.lang = lang;
  localStorage.setItem("jeopardize_lang", lang);
  document.documentElement.lang = lang;
  const dict = I18N[lang] || I18N.en;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });
  renderScoreboard();
}

function parseSemicolonCSV(csvText) {
  const cleanText = csvText.replace(/^\uFEFF/, "").trim();
  const lines = cleanText.split(/\r?\n/);
  if (lines.length < 2) return [];

  const splitLine = (line) => {
    const result = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ";" && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const questions = [];
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const cols = splitLine(lines[i]);
    if (cols.length >= 4) {
      questions.push({
        id: `q_${i}`,
        category: cols[0],
        points: parseInt(cols[1], 10) || 100,
        question: cols[2],
        answer: cols[3],
        hint: cols[4] || ""
      });
    }
  }
  return questions;
}

function renderScoreboard() {
  scoreboardEl.innerHTML = "";
  const turnLabel = (I18N[state.lang] || I18N.en).yourTurn;
  state.teams.forEach((team, idx) => {
    const isActive = idx === state.currentTurn;
    const card = document.createElement("div");
    card.className = "team-card" + (isActive ? " active-turn" : "");
    card.innerHTML = `
      ${isActive ? `<div class="turn-badge">${turnLabel}</div>` : ""}
      <div class="team-name" title="${escapeHtml(team.name)}">${escapeHtml(team.name)}</div>
      <div class="team-score">${team.score}</div>
    `;
    scoreboardEl.appendChild(card);
  });
}

function renderBoard() {
  boardEl.innerHTML = "";
  if (!state.questions.length) return;

  const boardQuestions = state.questions.filter(q => state.boardIds.includes(q.id));
  const categories = getAllCategories().filter(cat => state.activeCategories.includes(cat));
  const pointsList = [...new Set(state.questions.map(q => q.points))].sort((a, b) => a - b);

  boardEl.style.gridTemplateColumns = `repeat(${Math.max(categories.length, 1)}, minmax(105px, 1fr))`;

  categories.forEach(cat => {
    const header = document.createElement("div");
    header.className = "category-header";
    header.textContent = cat;
    boardEl.appendChild(header);
  });

  pointsList.forEach(pts => {
    categories.forEach(cat => {
      const q = boardQuestions.find(item => item.category === cat && item.points === pts);
      const tile = document.createElement("button");
      tile.className = "tile";
      if (!q) {
        tile.classList.add("used");
        tile.disabled = true;
      } else {
        tile.textContent = q.points;
        if (state.usedIds.includes(q.id)) {
          tile.classList.add("used");
          tile.disabled = true;
        } else {
          tile.addEventListener("click", () => openQuestion(q));
        }
      }
      boardEl.appendChild(tile);
    });
  });
}

function renderCategoryCheckboxes() {
  const container = document.getElementById("categories-list");
  if (!container) return;
  container.innerHTML = "";
  const allCats = getAllCategories();

  allCats.forEach(cat => {
    const label = document.createElement("label");
    label.className = "category-checkbox-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = cat;
    checkbox.checked = state.activeCategories.includes(cat);

    checkbox.addEventListener("change", () => {
      const checked = Array.from(container.querySelectorAll("input[type='checkbox']:checked"))
        .map(cb => cb.value);

      if (checked.length === 0) {
        checkbox.checked = true;
        alert((I18N[state.lang] || I18N.en).minOneCategory);
        return;
      }

      state.activeCategories = checked;
      pickRandomBoard();
      saveState();
      renderBoard();
    });

    const span = document.createElement("span");
    span.textContent = cat;

    label.appendChild(checkbox);
    label.appendChild(span);
    container.appendChild(label);
  });
}

function openQuestion(q) {
  state.currentQuestion = q;
  document.getElementById("q-category").textContent = q.category;
  document.getElementById("q-points").textContent = `${q.points} pts`;
  document.getElementById("q-text").textContent = q.question;
  document.getElementById("q-hint").textContent = q.hint;
  document.getElementById("q-answer").textContent = q.answer;

  document.getElementById("q-hint-box").classList.add("hidden");
  document.getElementById("q-answer-box").classList.add("hidden");
  document.getElementById("award-section").classList.add("hidden");

  const showHintBtn = document.getElementById("btn-show-hint");
  showHintBtn.classList.toggle("hidden", !q.hint);

  const awardButtons = document.getElementById("award-buttons");
  awardButtons.innerHTML = "";
  state.teams.forEach((team, idx) => {
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = `${team.name} (+${q.points})`;
    btn.addEventListener("click", () => {
      state.teams[idx].score += q.points;
      state.currentTurn = idx;
      markQuestionUsed(q.id);
      closeQuestionModal();
    });
    awardButtons.appendChild(btn);
  });

  questionModal.classList.remove("hidden");
}

function markQuestionUsed(id) {
  if (!state.usedIds.includes(id)) {
    state.usedIds.push(id);
  }
  saveState();
  renderScoreboard();
  renderBoard();
}

function closeQuestionModal() {
  questionModal.classList.add("hidden");
  state.currentQuestion = null;
}

function setupEventListeners() {
  document.getElementById("btn-close-q").addEventListener("click", closeQuestionModal);

  document.getElementById("btn-show-hint").addEventListener("click", () => {
    document.getElementById("q-hint-box").classList.remove("hidden");
  });

  document.getElementById("btn-show-answer").addEventListener("click", () => {
    document.getElementById("q-answer-box").classList.remove("hidden");
    document.getElementById("award-section").classList.remove("hidden");
  });

  document.getElementById("btn-no-one").addEventListener("click", () => {
    if (state.currentQuestion) {
      markQuestionUsed(state.currentQuestion.id);
    }
    closeQuestionModal();
  });

  // Rules
  const closeRules = () => {
    rulesModal.classList.add("hidden");
    sessionStorage.setItem("jeopardize_rules_seen", "1");
  };
  document.getElementById("btn-rules")?.addEventListener("click", () => {
    rulesModal.classList.remove("hidden");
  });
  document.getElementById("btn-close-rules")?.addEventListener("click", closeRules);
  document.getElementById("btn-got-it")?.addEventListener("click", closeRules);

  // New Game / Setup
  const teamCountSelect = document.getElementById("team-count");
  document.getElementById("btn-new-game").addEventListener("click", () => {
    teamCountSelect.value = state.teams.length;
    renderTeamNameInputs(state.teams.length);
    setupModal.classList.remove("hidden");
  });

  document.getElementById("btn-close-setup").addEventListener("click", () => {
    setupModal.classList.add("hidden");
  });

  teamCountSelect.addEventListener("change", (e) => {
    renderTeamNameInputs(parseInt(e.target.value, 10));
  });

  document.getElementById("btn-start-game").addEventListener("click", () => {
    const inputs = document.querySelectorAll(".team-name-input");
    state.teams = Array.from(inputs).map((inp, i) => ({
      name: inp.value.trim() || `${I18N[state.lang].teamDefault} ${i + 1}`,
      score: 0
    }));
    state.usedIds = [];
    pickRandomStartingTeam();
    pickRandomBoard();
    saveState();
    renderScoreboard();
    renderBoard();
    setupModal.classList.add("hidden");
  });

  // Settings
  document.getElementById("btn-settings").addEventListener("click", () => {
    renderCategoryCheckboxes();
    settingsModal.classList.remove("hidden");
  });

  document.getElementById("btn-close-settings").addEventListener("click", () => {
    settingsModal.classList.add("hidden");
  });

  document.getElementById("btn-select-all-cats")?.addEventListener("click", () => {
    state.activeCategories = getAllCategories();
    renderCategoryCheckboxes();
    pickRandomBoard();
    saveState();
    renderBoard();
  });

  document.getElementById("lang-select").addEventListener("change", (e) => {
    applyLanguage(e.target.value);
  });

  document.getElementById("btn-reset-board").addEventListener("click", () => {
    state.usedIds = [];
    state.teams.forEach(t => t.score = 0);
    pickRandomStartingTeam();
    pickRandomBoard();
    saveState();
    renderScoreboard();
    renderBoard();
    settingsModal.classList.add("hidden");
  });

  document.getElementById("csv-upload").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseSemicolonCSV(ev.target.result);
      if (parsed.length > 0) {
        state.questions = parsed;
        state.activeCategories = getAllCategories();
        state.usedIds = [];
        pickRandomStartingTeam();
        pickRandomBoard();
        saveState();
        renderScoreboard();
        renderBoard();
        renderCategoryCheckboxes();
        settingsModal.classList.add("hidden");
      }
    };
    reader.readAsText(file, "UTF-8");
  });
}

function renderTeamNameInputs(count) {
  const container = document.getElementById("team-names-inputs");
  container.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "input team-name-input";
    input.value = state.teams[i]?.name || `${I18N[state.lang].teamDefault} ${i + 1}`;
    container.appendChild(input);
  }
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}