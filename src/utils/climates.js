// Everything that makes a climate look different lives here.
// - land:      island colours
// - materials: recolours for the Kenney models, by the material name inside the .glb
// - park:      what grows on days without submissions
// - scenery:   models scattered over the countryside (radius = space kept clear around each)
// - animals:   species from animalModels.js and how many of each
// - weather:   falling particles; with streak (a length) they are drawn as rain
// - daylight:  optional changes to the light of a normal day
// - umbrellas: whether people carry one
// - storm:     whether there is lightning and thunder
export const CLIMATES = {
  winter: {
    label: "Winter",
    sky: { top: "#5d9bd8", horizon: "#dcecf7" },
    water: { shallow: "#a5dbe8", deep: "#3c7fae" },
    land: { grass: ["#f4f8fd", "#e6eff8"], sand: "#dfe5ea", rock: "#8795a8", snowLine: 2 },
    streets: { lawn: "#eaf2f8", paving: "#d5dbe4", walk: "#e9ecf1", asphalt: "#626b7d" },
    facades: ["#e98f7e", "#f3cf8e", "#8fb5df", "#b9a5e0", "#f7efe4", "#7fc1b4"],
    roof: "#f8fbff",
    sign: "#7d96bd",
    materials: { leafsDark: "#cfe4e4", grass: "#f7fbff", dirt: "#8995a8", woodBark: "#8a6552", woodBarkDark: "#775548" },
    park: {
      trees: [{ models: ["tree_pineTallA", "tree_pineRoundA"], scale: [1.7, 2.4] }, { models: ["tree_pineDefaultA"], scale: [1.6, 2.2], tint: { leafsDark: "#4f8f7c" } }],
      plants: { models: ["rock_smallA", "stump_round"], scale: [0.6, 1] },
    },
    scenery: [
      { models: ["tree_pineTallA", "tree_pineDefaultA", "tree_pineRoundA"], count: 110, scale: [2, 3.4], radius: 1.1 },
      { models: ["tree_pineTallA", "tree_pineDefaultA"], count: 50, scale: [2, 3], radius: 1.1, tint: { leafsDark: "#4f8f7c" } },
      { models: ["rock_tallB", "rock_largeA"], count: 16, scale: [1.2, 2], radius: 1.3 },
    ],
    animals: { penguin: 16, polarBear: 4, arcticFox: 5 },
    weather: { count: 1500, colors: ["#ffffff"], size: 0.42, fall: 3, drift: 1.2 },
  },
  spring: {
    label: "Spring",
    sky: { top: "#4aa3ea", horizon: "#d9f1fb" },
    water: { shallow: "#7fe3d8", deep: "#2b8fc4" },
    land: { grass: ["#9bd873", "#86cc66"], sand: "#fbe6b8", rock: "#9b98a3", snowLine: 14 },
    streets: { lawn: "#8fd36c", paving: "#eadfce", walk: "#f3ece0", asphalt: "#6a7184" },
    facades: ["#ffb3b8", "#ffe0a0", "#a9dcf0", "#c4b7f2", "#fff4e4", "#a8e0c0"],
    roof: "#f0806c",
    materials: { leafsGreen: "#62bf62", grass: "#5fb95a", dirt: "#a39a98" },
    park: {
      trees: [{ models: ["tree_default", "tree_oak"], scale: [1.4, 2], tint: { leafsGreen: "#ffa8c9" } }, { models: ["tree_detailed", "tree_oak"], scale: [1.4, 2] }],
      plants: { models: ["flower_redA", "flower_yellowB", "flower_purpleA", "plant_bush"], scale: [1.4, 2] },
    },
    scenery: [
      { models: ["tree_default", "tree_oak", "tree_detailed"], count: 90, scale: [1.9, 3], radius: 1.2 },
      { models: ["tree_default", "tree_oak"], count: 60, scale: [1.8, 2.8], radius: 1.2, tint: { leafsGreen: "#ffa8c9" } },
      { models: ["flower_redA", "flower_yellowB", "flower_purpleA"], count: 220, scale: [1.6, 2.4], radius: 0.25 },
      { models: ["plant_bush", "grass_large"], count: 80, scale: [1.4, 2.2], radius: 0.4 },
    ],
    animals: { rabbit: 10, sheep: 9, deer: 6, butterfly: 20 },
    weather: { count: 320, colors: ["#ffb7d2", "#ffe0ec"], size: 0.34, fall: 1.1, drift: 2 },
  },
  summer: {
    label: "Summer",
    sky: { top: "#3f9fdd", horizon: "#ffeccb" },
    water: { shallow: "#76ead9", deep: "#1590b4" },
    land: { grass: ["#f0cd8c", "#e8c07c"], sand: "#fbe7bd", rock: "#c9835a", snowLine: 99 },
    streets: { lawn: "#ecc988", paving: "#f0dfc2", walk: "#f8ecd6", asphalt: "#7a7480" },
    facades: ["#f6a27a", "#fff1da", "#f7cd7d", "#7cc9c4", "#ef8a72", "#f3e0c0"],
    roof: "#d96f4c",
    materials: { leafsGreen: "#5cab58", grass: "#e2b36e", dirt: "#c47d52" },
    park: {
      trees: [{ models: ["tree_palmTall", "tree_palmBend", "tree_palmDetailedTall"], scale: [1.8, 2.6] }, { models: ["cactus_tall"], scale: [2, 3] }],
      plants: { models: ["cactus_short", "rock_smallA", "flower_redA"], scale: [1, 1.7] },
    },
    scenery: [
      { models: ["tree_palmTall", "tree_palmBend", "tree_palmDetailedTall"], count: 60, scale: [2.2, 3.4], radius: 1.4 },
      { models: ["cactus_tall", "cactus_short"], count: 70, scale: [2, 3.6], radius: 0.9 },
      { models: ["rock_tallB", "rock_largeA", "rock_smallA"], count: 40, scale: [1.4, 2.6], radius: 1.3 },
    ],
    animals: { camel: 9, fennecFox: 8, tortoise: 5, bird: 8 },
    weather: { count: 200, colors: ["#fff0cc", "#f1cf94"], size: 0.2, fall: 0.3, drift: 5 },
  },
  rainy: {
    label: "Rainy",
    sky: { top: "#71879c", horizon: "#b9c7d0" },
    daylight: { sunColor: "#dfe8f0", sunPower: 1.15, skyLight: "#c3d2de", groundLight: "#7f8f86", ambient: 1.9 },
    water: { shallow: "#76b3ab", deep: "#386f86" },
    land: { grass: ["#5fae58", "#509d50"], sand: "#d3c096", rock: "#7c828d", snowLine: 99 },
    streets: { lawn: "#57a854", paving: "#b9b9b8", walk: "#c9cac8", asphalt: "#3f4859" },
    facades: ["#f08a78", "#f5c66b", "#6fb6d6", "#a994e0", "#f4ead9", "#6fc3a2"],
    roof: "#b4503f",
    materials: { leafsGreen: "#3f9a4e", leafsDark: "#2f7f4a", grass: "#46a04c", dirt: "#7b6a5c" },
    park: {
      trees: [{ models: ["tree_default", "tree_oak"], scale: [1.4, 2.1] }, { models: ["tree_palmBend", "tree_detailed"], scale: [1.5, 2.2] }],
      plants: { models: ["plant_bushLarge", "mushroom_redGroup", "flower_purpleA", "grass_leafsLarge"], scale: [1.3, 1.9] },
    },
    scenery: [
      { models: ["tree_default", "tree_oak", "tree_detailed"], count: 110, scale: [2, 3.2], radius: 1.2 },
      { models: ["tree_palmTall", "tree_palmBend"], count: 35, scale: [2.2, 3.2], radius: 1.4 },
      { models: ["plant_bushLarge", "plant_bush", "grass_leafsLarge", "grass_large"], count: 170, scale: [1.6, 2.6], radius: 0.4 },
      { models: ["mushroom_redGroup", "flower_purpleA"], count: 60, scale: [1.5, 2.2], radius: 0.3 },
    ],
    animals: { frog: 18, peacock: 8, deer: 5, tortoise: 5 },
    weather: { count: 2600, colors: ["#dcebf8"], fall: 30, drift: 4, streak: 1.3 },
    umbrellas: true,
    storm: true,
  },
  autumn: {
    label: "Autumn",
    sky: { top: "#5a9fd6", horizon: "#fde6cd" },
    water: { shallow: "#86d3cf", deep: "#2f7ea3" },
    land: { grass: ["#d9c06a", "#c9b35e"], sand: "#f6deb0", rock: "#94868a", snowLine: 13 },
    streets: { lawn: "#cdb85f", paving: "#e8d8c2", walk: "#f2e7d6", asphalt: "#696a7a" },
    facades: ["#e8775c", "#f6c56d", "#fbeeda", "#7fb0a8", "#d99a6c", "#f2a58c"],
    roof: "#8c4a43",
    materials: { leafsFall: "#f0913c", grass: "#b3a04b", dirt: "#9a8a86" },
    park: {
      trees: [{ models: ["tree_default_fall", "tree_oak_fall"], scale: [1.4, 2] }, { models: ["tree_oak_fall", "tree_fat_fall"], scale: [1.4, 2], tint: { leafsFall: "#dc4b35" } }],
      plants: { models: ["crop_pumpkin", "mushroom_redGroup", "grass_large"], scale: [1, 1.5] },
    },
    scenery: [
      { models: ["tree_default_fall", "tree_oak_fall", "tree_fat_fall"], count: 80, scale: [1.9, 3], radius: 1.2 },
      { models: ["tree_default_fall", "tree_oak_fall"], count: 60, scale: [1.9, 2.9], radius: 1.2, tint: { leafsFall: "#dc4b35" } },
      { models: ["tree_oak_fall", "tree_fat_fall"], count: 30, scale: [1.9, 2.7], radius: 1.2, tint: { leafsFall: "#f7c948" } },
      { models: ["mushroom_redGroup", "crop_pumpkin", "log", "grass_large"], count: 90, scale: [1.3, 2], radius: 0.6 },
    ],
    animals: { redFox: 7, brownBear: 4, deer: 8, bird: 8 },
    weather: { count: 320, colors: ["#f0913c", "#dc4b35", "#f7c948"], size: 0.4, fall: 1.7, drift: 2.4 },
  },
}

// Jan-Mar, Apr-Jun, Jul-Sep, Oct-Dec
export const QUARTER_CLIMATES = ["spring", "summer", "rainy", "winter"]

// Light for each time of day. During the day the sky colour comes from the climate.
const TIMES = {
  day: { sun: [48, 70, 46], sunColor: "#fff2dc", sunPower: 3, skyLight: "#dcebff", groundLight: "#cbb99c", ambient: 1.7, night: 0 },
  sunset: { sky: { top: "#5a68b8", horizon: "#ffb98f" }, sun: [-78, 30, 42], sunColor: "#ffa866", sunPower: 3.4, skyLight: "#c8b2ea", groundLight: "#c98f77", ambient: 1.35, night: 0.45 },
  night: { sky: { top: "#0a1236", horizon: "#34437f" }, sun: [-40, 70, 40], sunColor: "#9db8ff", sunPower: 0.9, skyLight: "#5d74c4", groundLight: "#2c2f55", ambient: 1.0, night: 1 },
}

export function atmosphereFor(climate, time) {
  return { sky: climate.sky, ...TIMES[time], ...(time === "day" && climate.daylight), water: climate.water }
}
