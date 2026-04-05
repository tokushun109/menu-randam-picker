const { DISHES } = require("../data/dishes.js");

const KNOWN = {
  seasons: new Set(["春", "夏", "秋", "冬"]),
  mainIngredients: new Set(["魚介", "豚肉", "牛肉", "鶏肉", "野菜メイン"]),
  staples: new Set(["麺", "ご飯"]),
  dishTypes: new Set(["うどん", "鍋", "ラーメン", "そば", "パスタ", "丼", "寿司", "カレー", "サラダ"])
};

const errors = [];

function assert(condition, message) {
  if (!condition) errors.push(message);
}

function includesAll(values, expected) {
  return expected.every((value) => values.includes(value));
}

function excludesAll(values, unexpected) {
  return unexpected.every((value) => !values.includes(value));
}

const seenIds = new Set();
const seenNames = new Set();

for (const dish of DISHES) {
  assert(typeof dish.id === "string" && dish.id.length > 0, "Dish id must be a non-empty string");
  assert(typeof dish.name === "string" && dish.name.length > 0, `Dish name is missing for ${dish.id}`);
  assert(!seenIds.has(dish.id), `Duplicate dish id: ${dish.id}`);
  assert(!seenNames.has(dish.name), `Duplicate dish name: ${dish.name}`);
  seenIds.add(dish.id);
  seenNames.add(dish.name);

  assert(Array.isArray(dish.seasons), `${dish.name}: seasons must be an array`);
  assert(Array.isArray(dish.mainIngredients), `${dish.name}: mainIngredients must be an array`);
  assert(Array.isArray(dish.staples), `${dish.name}: staples must be an array`);
  assert(Array.isArray(dish.dishTypes), `${dish.name}: dishTypes must be an array`);

  for (const season of dish.seasons) {
    assert(KNOWN.seasons.has(season), `${dish.name}: unknown season ${season}`);
  }
  for (const tag of dish.mainIngredients) {
    assert(KNOWN.mainIngredients.has(tag), `${dish.name}: unknown main ingredient ${tag}`);
  }
  for (const staple of dish.staples) {
    assert(KNOWN.staples.has(staple), `${dish.name}: unknown staple ${staple}`);
  }
  for (const dishType of dish.dishTypes) {
    assert(KNOWN.dishTypes.has(dishType), `${dish.name}: unknown dish type ${dishType}`);
  }

  assert(Boolean(dish.allYear) === (dish.seasons.length === 0), `${dish.name}: allYear must match seasons`);
}

const expectedCases = [
  {
    name: "鮭とキノコの豆乳煮込み",
    includes: { seasons: ["秋", "冬"], mainIngredients: ["魚介"] },
    excludes: { mainIngredients: ["豚肉"] }
  },
  {
    name: "春雨サラダ",
    includes: { mainIngredients: ["野菜メイン"] },
    excludes: { seasons: ["春"] }
  },
  {
    name: "冷やし中華",
    includes: { seasons: ["夏"], staples: ["麺"] }
  },
  {
    name: "ジャージャー麺",
    includes: { staples: ["麺"] }
  },
  {
    name: "冷麺",
    includes: { seasons: ["夏"], staples: ["麺"] }
  },
  {
    name: "味噌煮込みうどん",
    includes: { seasons: ["冬"], staples: ["麺"], dishTypes: ["うどん"] }
  },
  {
    name: "かぼちゃサラダ",
    includes: { seasons: ["秋"], mainIngredients: ["野菜メイン"], dishTypes: ["サラダ"] }
  },
  {
    name: "ハンバーグ",
    includes: { mainIngredients: ["牛肉", "豚肉"] },
    excludes: { mainIngredients: ["野菜メイン"] }
  },
  {
    name: "サーモンサラダ",
    includes: { mainIngredients: ["魚介"], dishTypes: ["サラダ"] },
    excludes: { mainIngredients: ["野菜メイン"] }
  },
  {
    name: "焼き魚",
    includes: { mainIngredients: ["魚介"] }
  },
  {
    name: "ホイル焼き(白身魚)",
    includes: { mainIngredients: ["魚介"] }
  }
];

for (const testCase of expectedCases) {
  const dish = DISHES.find((item) => item.name === testCase.name);
  assert(Boolean(dish), `Missing expected dish: ${testCase.name}`);
  if (!dish) continue;

  if (testCase.includes?.seasons) {
    assert(includesAll(dish.seasons, testCase.includes.seasons), `${dish.name}: missing expected seasons`);
  }
  if (testCase.includes?.mainIngredients) {
    assert(includesAll(dish.mainIngredients, testCase.includes.mainIngredients), `${dish.name}: missing expected main ingredients`);
  }
  if (testCase.includes?.staples) {
    assert(includesAll(dish.staples, testCase.includes.staples), `${dish.name}: missing expected staples`);
  }
  if (testCase.includes?.dishTypes) {
    assert(includesAll(dish.dishTypes, testCase.includes.dishTypes), `${dish.name}: missing expected dish types`);
  }

  if (testCase.excludes?.seasons) {
    assert(excludesAll(dish.seasons, testCase.excludes.seasons), `${dish.name}: has unexpected seasons`);
  }
  if (testCase.excludes?.mainIngredients) {
    assert(excludesAll(dish.mainIngredients, testCase.excludes.mainIngredients), `${dish.name}: has unexpected main ingredients`);
  }
}

if (errors.length > 0) {
  console.error("Validation failed:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

const summary = {
  total: DISHES.length,
  seasonalTagged: DISHES.filter((dish) => dish.seasons.length > 0).length,
  allYear: DISHES.filter((dish) => dish.allYear).length,
  vegetableMain: DISHES.filter((dish) => dish.mainIngredients.includes("野菜メイン")).length
};

console.log("Validation passed.");
console.log(summary);
