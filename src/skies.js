// Living Skies: accelerated day/night cycle + dynamic weather fronts for Wallet World.
// Pure logic (no DOM), so it can be unit tested and shared by the renderer and UI.

export const DAY_LENGTH_SEC = 300; // one full island day = 5 real minutes
export const WEATHER_BLEND_SEC = 6;

export const PHASES = {
  dawn: { id: "dawn", name: "Dawn", icon: "🌅" },
  day: { id: "day", name: "Day", icon: "☀️" },
  golden: { id: "golden", name: "Golden Hour", icon: "🌇" },
  sunset: { id: "sunset", name: "Sunset", icon: "🌆" },
  dusk: { id: "dusk", name: "Dusk", icon: "🌒" },
  night: { id: "night", name: "Night", icon: "🌙" },
};

export const WEATHER = {
  clear: { id: "clear", name: "Clear", icon: "☀️", cloud: 0.15, rain: 0, storm: 0, fog: 0, wind: 0.2 },
  cloudy: { id: "cloudy", name: "Cloudy", icon: "⛅", cloud: 0.7, rain: 0, storm: 0, fog: 0.08, wind: 0.45 },
  rain: { id: "rain", name: "Rain", icon: "🌧️", cloud: 0.9, rain: 0.75, storm: 0.15, fog: 0.12, wind: 0.6 },
  storm: { id: "storm", name: "Thunderstorm", icon: "⛈️", cloud: 1, rain: 1, storm: 1, fog: 0.1, wind: 1 },
  fog: { id: "fog", name: "Sea Fog", icon: "🌫️", cloud: 0.5, rain: 0, storm: 0, fog: 1, wind: 0.15 },
};

export const WEATHER_ORDER = ["clear", "cloudy", "rain", "storm", "fog"];

// Weighted transitions so storms are events, not the default.
const TRANSITIONS = {
  clear: [["clear", 3], ["cloudy", 4], ["fog", 1.2]],
  cloudy: [["clear", 3], ["rain", 3], ["fog", 1.2], ["cloudy", 1]],
  rain: [["cloudy", 3], ["storm", 2.2], ["clear", 1.5]],
  storm: [["rain", 4], ["cloudy", 2]],
  fog: [["clear", 3], ["cloudy", 2]],
};

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSkyState(options = {}) {
  const seed = Number.isFinite(options.seed) ? options.seed : Math.floor(Math.random() * 1e9);
  return {
    seed,
    rngState: seed >>> 0,
    time: typeof options.time === "number" ? wrap01(options.time) : 0.3, // mid-morning start
    weather: WEATHER[options.weather] ? options.weather : "clear",
    prevWeather: WEATHER[options.weather] ? options.weather : "clear",
    blend: 1,
    weatherAge: 0,
    weatherDur: 26,
    locked: null, // weather id when player forces weather, null = auto
    cyclePaused: false,
    elapsed: 0,
    daysPassed: 0,
    lightning: 0,
    lightningTimer: 3,
    lightningX: 0.5,
    seen: { night: false, storm: false, fog: false, sunset: false, rain: false },
  };
}

function wrap01(t) {
  return ((t % 1) + 1) % 1;
}

function nextRand(state) {
  state.rngState = (state.rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(state.rngState ^ (state.rngState >>> 15), 1 | state.rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function pickNextWeather(state) {
  const table = TRANSITIONS[state.weather] || TRANSITIONS.clear;
  const total = table.reduce((s, [, w]) => s + w, 0);
  let r = nextRand(state) * total;
  for (const [id, w] of table) {
    r -= w;
    if (r <= 0) return id;
  }
  return table[table.length - 1][0];
}

export function setWeather(state, id, immediate = false) {
  if (!WEATHER[id] || id === state.weather) {
    if (immediate) state.blend = 1;
    return false;
  }
  state.prevWeather = immediate ? id : state.blend < 1 ? state.prevWeather : state.weather;
  state.weather = id;
  state.blend = immediate ? 1 : 0;
  state.weatherAge = 0;
  state.weatherDur = 38 + nextRand(state) * 30;
  return true;
}

export function lockWeather(state, id) {
  if (id === null || id === "auto") {
    state.locked = null;
    return;
  }
  if (!WEATHER[id]) return;
  state.locked = id;
  setWeather(state, id);
}

export function skipTime(state, delta) {
  state.time = wrap01(state.time + delta);
}

// Returns list of event names that happened this step ("weather:storm", "phase:night", ...)
export function stepSky(state, dt) {
  const events = [];
  const safe = Math.max(0, Math.min(0.25, Number(dt) || 0));
  state.elapsed += safe;
  if (!state.cyclePaused) {
    const before = state.time;
    state.time = wrap01(state.time + safe / DAY_LENGTH_SEC);
    if (state.time < before) state.daysPassed += 1;
  }

  if (state.blend < 1) state.blend = Math.min(1, state.blend + safe / WEATHER_BLEND_SEC);

  if (!state.locked) {
    state.weatherAge += safe;
    if (state.weatherAge >= state.weatherDur && state.blend >= 1) {
      const next = pickNextWeather(state);
      if (setWeather(state, next)) events.push("weather:" + next);
      else {
        state.weatherAge = 0;
        state.weatherDur = 30 + nextRand(state) * 25;
      }
    }
  }

  const look = skyLook(state);
  if (look.storm > 0.35) {
    state.lightningTimer -= safe;
    if (state.lightning > 0) state.lightning = Math.max(0, state.lightning - safe * 3.2);
    if (state.lightningTimer <= 0) {
      state.lightning = 0.55 + nextRand(state) * 0.45;
      state.lightningTimer = 1.8 + nextRand(state) * 4.2;
      state.lightningX = 0.1 + nextRand(state) * 0.8;
      events.push("lightning");
    }
  } else {
    state.lightning = Math.max(0, state.lightning - safe * 3.2);
  }

  const phase = phaseFor(state.time);
  if (phase === "night" && !state.seen.night) { state.seen.night = true; events.push("phase:night"); }
  if (phase === "sunset" && !state.seen.sunset) { state.seen.sunset = true; events.push("phase:sunset"); }
  if (look.storm > 0.6 && !state.seen.storm) { state.seen.storm = true; events.push("seen:storm"); }
  if (look.fog > 0.6 && !state.seen.fog) { state.seen.fog = true; events.push("seen:fog"); }
  if (look.rain > 0.5 && !state.seen.rain) { state.seen.rain = true; events.push("seen:rain"); }
  return events;
}

export function phaseFor(t) {
  const x = wrap01(t);
  if (x < 0.2 || x >= 0.86) return "night";
  if (x < 0.28) return "dawn";
  if (x < 0.56) return "day";
  if (x < 0.66) return "golden";
  if (x < 0.74) return "sunset";
  if (x < 0.86) return "dusk";
  return "night";
}

export function clockLabel(t) {
  const mins = Math.floor(wrap01(t) * 24 * 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

// Sun elevation: -1 (midnight) .. 1 (noon). Sunrise at 0.25, sunset at 0.75.
export function sunElevation(t) {
  return Math.sin((wrap01(t) - 0.25) * Math.PI * 2);
}

function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Mixed weather channels, blended across transitions.
export function weatherMix(state) {
  const a = WEATHER[state.prevWeather] || WEATHER.clear;
  const b = WEATHER[state.weather] || WEATHER.clear;
  const k = Math.max(0, Math.min(1, state.blend));
  const e = k * k * (3 - 2 * k);
  const mix = {};
  for (const key of ["cloud", "rain", "storm", "fog", "wind"]) mix[key] = a[key] + (b[key] - a[key]) * e;
  return mix;
}

export function skyLook(state) {
  const t = wrap01(state.time);
  const elev = sunElevation(t);
  const night = 1 - smooth(-0.22, 0.08, elev);
  const twilight = Math.max(0, 1 - Math.abs(elev - 0.02) / 0.34) * (1 - night * 0.35);
  const golden = Math.max(0, 1 - Math.abs(elev - 0.18) / 0.3) * (elev > -0.05 ? 1 : 0);
  const mix = weatherMix(state);
  const phase = phaseFor(t);
  return {
    time: t,
    phase,
    phaseName: PHASES[phase].name,
    phaseIcon: PHASES[phase].icon,
    clock: clockLabel(t),
    elevation: elev,
    night,
    twilight,
    golden,
    cloud: mix.cloud,
    rain: mix.rain,
    storm: mix.storm,
    fog: mix.fog,
    wind: mix.wind,
    weather: state.weather,
    weatherName: WEATHER[state.weather].name,
    weatherIcon: WEATHER[state.weather].icon,
    // daylight left after clouds/storms
    light: Math.max(0.08, (1 - night * 0.85) * (1 - mix.cloud * 0.35 - mix.storm * 0.2)),
    lightning: state.lightning || 0,
    lightningX: state.lightningX ?? 0.5,
  };
}

// Gameplay effects. Kept modest so weather is exciting, never punishing.
export function skyEffects(state) {
  const look = skyLook(state);
  let harbor = 1;
  let bounty = 1;
  let raiderPace = 1;
  const notes = [];
  if (look.rain > 0.3) {
    harbor += 0.25 * Math.min(1, look.rain / 0.75);
    notes.push("Rain: harbor +" + Math.round(25 * Math.min(1, look.rain / 0.75)) + "%");
  }
  if (look.night > 0.5) {
    harbor += 0.15 * look.night;
    notes.push("Night lanterns: harbor +" + Math.round(15 * look.night) + "%");
  }
  if (look.storm > 0.3) {
    bounty += 0.5 * Math.min(1, look.storm);
    raiderPace += 0.45 * Math.min(1, look.storm);
    notes.push("Storm: raiders attack faster, +" + Math.round(50 * Math.min(1, look.storm)) + "% bounty");
  } else if (look.fog > 0.4) {
    bounty += 0.2 * look.fog;
    raiderPace += 0.2 * look.fog;
    notes.push("Fog: raiders sneak in, +" + Math.round(20 * look.fog) + "% bounty");
  }
  return {
    harbor: Math.round(harbor * 100) / 100,
    bounty: Math.round(bounty * 100) / 100,
    raiderPace: Math.round(raiderPace * 100) / 100,
    notes,
  };
}

export function forecastLabel(state) {
  if (state.locked) return "Held: " + WEATHER[state.locked].name;
  const left = Math.max(0, state.weatherDur - state.weatherAge);
  return "Next front in ~" + Math.max(1, Math.round(left)) + "s";
}
