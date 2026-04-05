const MENU_DISHES = Array.isArray(window.DISHES) ? window.DISHES : [];

const FILTER_OPTIONS = {
  season: ["春", "夏", "秋", "冬"],
  mainIngredient: ["魚介", "豚肉", "牛肉", "鶏肉", "野菜メイン"],
  staple: ["麺", "ご飯"],
  exclude: [
    { value: "うどん", label: "うどん" },
    { value: "鶏肉", label: "鶏肉" },
    { value: "豚肉", label: "豚肉" },
    { value: "牛肉", label: "牛肉" },
    { value: "魚介", label: "魚介" },
    { value: "鍋", label: "鍋もの" }
  ]
};

const EXCLUDE_MATCHERS = {
  うどん: (dish) => dish.dishTypes.includes("うどん"),
  鶏肉: (dish) => dish.mainIngredients.includes("鶏肉"),
  豚肉: (dish) => dish.mainIngredients.includes("豚肉"),
  牛肉: (dish) => dish.mainIngredients.includes("牛肉"),
  魚介: (dish) => dish.mainIngredients.includes("魚介"),
  鍋: (dish) => dish.dishTypes.includes("鍋")
};

const activeFilters = {
  season: new Set(),
  mainIngredient: new Set(),
  staple: new Set(),
  exclude: new Set(),
  includeAllYear: false
};

const dishesById = new Map(MENU_DISHES.map((dish) => [dish.id, dish]));
const history = [];

function intersects(values, selected) {
  return values.some((value) => selected.has(value));
}

function renderChipGroup(containerId, type, options) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  options.forEach((option) => {
    const value = typeof option === "string" ? option : option.value;
    const label = typeof option === "string" ? option : option.label;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `chip${type === "exclude" ? " exclude" : ""}`;
    chip.dataset.type = type;
    chip.dataset.val = value;
    chip.textContent = label;
    chip.addEventListener("click", () => toggleFilter(type, value, chip));
    container.appendChild(chip);
  });
}

function toggleFilter(type, value, chip) {
  const set = activeFilters[type];
  if (set.has(value)) {
    set.delete(value);
    chip.classList.remove("active");
  } else {
    set.add(value);
    chip.classList.add("active");
  }
  updateCount();
}

function applyFilters(dish) {
  for (const exclude of activeFilters.exclude) {
    const matcher = EXCLUDE_MATCHERS[exclude];
    if (matcher && matcher(dish)) return false;
  }

  if (activeFilters.season.size > 0) {
    const matchesSeason = intersects(dish.seasons, activeFilters.season)
      || (activeFilters.includeAllYear && dish.allYear);
    if (!matchesSeason) return false;
  }

  if (activeFilters.mainIngredient.size > 0 && !intersects(dish.mainIngredients, activeFilters.mainIngredient)) {
    return false;
  }

  if (activeFilters.staple.size > 0 && !intersects(dish.staples, activeFilters.staple)) {
    return false;
  }

  return true;
}

function getFiltered() {
  return MENU_DISHES.filter(applyFilters);
}

function updateCount() {
  const count = getFiltered().length;
  document.getElementById("count-badge").textContent = `${count} 件が候補`;
}

function getBadges(dish) {
  const badges = [];

  if (dish.seasons.length > 0) {
    badges.push(...dish.seasons);
  } else if (dish.allYear) {
    badges.push("通年");
  }

  badges.push(...dish.mainIngredients);
  badges.push(...dish.staples.map((staple) => (staple === "ご飯" ? "ご飯もの" : "麺類")));

  return [...new Set(badges)].slice(0, 4);
}

function showResult(dish, filtered = []) {
  const card = document.getElementById("result-card");
  const altTitle = document.getElementById("alt-title");
  const altContainer = document.getElementById("alternatives");

  if (!dish) {
    card.innerHTML = '<div class="result-placeholder">😢 条件に合う料理が見つかりませんでした</div>';
    altTitle.style.display = "none";
    altContainer.innerHTML = "";
    return;
  }

  const badges = getBadges(dish);
  card.innerHTML = `
    <div class="result-dish">${dish.name}</div>
    <div class="result-badges">
      ${badges.map((badge) => `<span class="badge">${badge}</span>`).join("")}
    </div>
  `;

  const others = filtered.filter((candidate) => candidate.id !== dish.id);
  const shuffled = [...others].sort(() => Math.random() - 0.5).slice(0, 4);

  if (shuffled.length > 0) {
    altTitle.style.display = "block";
    altContainer.innerHTML = shuffled.map((candidate) => (
      `<button type="button" class="alt-card" data-id="${candidate.id}">${candidate.name}</button>`
    )).join("");

    altContainer.querySelectorAll(".alt-card").forEach((button) => {
      button.addEventListener("click", () => {
        const selected = dishesById.get(button.dataset.id);
        selectAlternative(selected);
      });
    });
  } else {
    altTitle.style.display = "none";
    altContainer.innerHTML = "";
  }
}

function updateHistory() {
  const section = document.getElementById("history-section");
  const list = document.getElementById("history-list");

  if (history.length === 0) {
    section.style.display = "none";
    return;
  }

  section.style.display = "block";
  list.innerHTML = history.map((dishId) => {
    const dish = dishesById.get(dishId);
    return `<span class="history-item">${dish ? dish.name : dishId}</span>`;
  }).join("");
}

function rememberDish(dish) {
  const existingIndex = history.indexOf(dish.id);
  if (existingIndex >= 0) history.splice(existingIndex, 1);
  history.unshift(dish.id);
  if (history.length > 10) history.pop();
  updateHistory();
}

function pickRandom() {
  const filtered = getFiltered();
  if (filtered.length === 0) {
    showResult(null);
    return;
  }

  const picked = filtered[Math.floor(Math.random() * filtered.length)];
  showResult(picked, filtered);
  rememberDish(picked);
}

function selectAlternative(dish) {
  if (!dish) return;
  const filtered = getFiltered();
  showResult(dish, filtered);
  rememberDish(dish);
}

function initAllYearToggle() {
  const input = document.getElementById("include-all-year");
  input.checked = activeFilters.includeAllYear;
  input.addEventListener("change", () => {
    activeFilters.includeAllYear = input.checked;
    updateCount();
  });
}

function init() {
  renderChipGroup("season-chips", "season", FILTER_OPTIONS.season);
  renderChipGroup("main-ingredient-chips", "mainIngredient", FILTER_OPTIONS.mainIngredient);
  renderChipGroup("staple-chips", "staple", FILTER_OPTIONS.staple);
  renderChipGroup("exclude-chips", "exclude", FILTER_OPTIONS.exclude);
  initAllYearToggle();
  updateCount();

  window.pickRandom = pickRandom;
}

init();
