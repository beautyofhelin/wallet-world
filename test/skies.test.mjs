import test from "node:test";
import assert from "node:assert/strict";
import {
  createSkyState, stepSky, skyLook, skyEffects, lockWeather, setWeather, phaseFor,
  clockLabel, sunElevation, pickNextWeather, DAY_LENGTH_SEC, WEATHER_ORDER,
} from "../src/skies.js";
import { gradePalette, celestialPosition, computeHorizonY, clampWaterPosition } from "../src/render.js";

test("living sky clock, phases and sun elevation line up", () => {
  assert.equal(clockLabel(0), "00:00");
  assert.equal(clockLabel(0.5), "12:00");
  assert.equal(clockLabel(0.75), "18:00");
  assert.equal(phaseFor(0.1), "night");
  assert.equal(phaseFor(0.24), "dawn");
  assert.equal(phaseFor(0.4), "day");
  assert.equal(phaseFor(0.6), "golden");
  assert.equal(phaseFor(0.7), "sunset");
  assert.equal(phaseFor(0.8), "dusk");
  assert.equal(phaseFor(0.95), "night");
  assert.ok(sunElevation(0.5) > 0.99);
  assert.ok(sunElevation(0) < -0.99);
  assert.ok(Math.abs(sunElevation(0.25)) < 1e-9);
});

test("day/night cycle advances and wraps into the next day, pause freezes it", () => {
  const s = createSkyState({ seed: 1, time: 0.3 });
  stepSky(s, 0.2);
  assert.ok(s.time > 0.3);
  s.time = 0.999;
  stepSky(s, 0.25);
  stepSky(s, 0.25);
  assert.equal(s.daysPassed, 1);
  assert.ok(s.time < 0.01);
  s.cyclePaused = true;
  const before = s.time;
  for (let i = 0; i < 50; i++) stepSky(s, 0.2);
  assert.equal(s.time, before);
  assert.equal(DAY_LENGTH_SEC, 300);
});

test("weather fronts change over time, blend smoothly, and never jump to unknown weather", () => {
  const s = createSkyState({ seed: 42 });
  const seen = new Set([s.weather]);
  let changes = 0;
  for (let i = 0; i < 6000; i++) {
    const ev = stepSky(s, 0.1);
    for (const e of ev) if (e.startsWith("weather:")) changes++;
    assert.ok(WEATHER_ORDER.includes(s.weather));
    assert.ok(s.blend >= 0 && s.blend <= 1);
    seen.add(s.weather);
  }
  assert.ok(changes >= 4, "expected several weather changes, got " + changes);
  assert.ok(seen.size >= 3, "expected variety of weather, got " + [...seen]);
  const look = skyLook(s);
  for (const k of ["night", "cloud", "rain", "storm", "fog", "wind"]) {
    assert.ok(look[k] >= 0 && look[k] <= 1.0001, k + " out of range: " + look[k]);
  }
});

test("locked weather stays put and auto mode releases it", () => {
  const s = createSkyState({ seed: 7 });
  lockWeather(s, "storm");
  for (let i = 0; i < 2000; i++) stepSky(s, 0.1);
  assert.equal(s.weather, "storm");
  const look = skyLook(s);
  assert.ok(look.storm > 0.95);
  assert.ok(look.rain > 0.95);
  lockWeather(s, "auto");
  assert.equal(s.locked, null);
  lockWeather(s, "not-a-weather");
  assert.equal(s.locked, null);
  assert.equal(setWeather(s, "storm"), false);
});

test("storms produce lightning flashes that decay", () => {
  const s = createSkyState({ seed: 3 });
  lockWeather(s, "storm");
  let flashes = 0;
  for (let i = 0; i < 600; i++) {
    const ev = stepSky(s, 0.1);
    flashes += ev.filter((e) => e === "lightning").length;
  }
  assert.ok(flashes >= 5, "expected lightning, got " + flashes);
  const c = createSkyState({ seed: 3 });
  lockWeather(c, "clear");
  let clearFlashes = 0;
  for (let i = 0; i < 600; i++) clearFlashes += stepSky(c, 0.1).filter((e) => e === "lightning").length;
  assert.equal(clearFlashes, 0);
});

test("weather and night change harbor income, bounty and raider pace modestly", () => {
  const calm = createSkyState({ seed: 1, time: 0.45, weather: "clear" });
  const base = skyEffects(calm);
  assert.equal(base.harbor, 1);
  assert.equal(base.bounty, 1);
  assert.equal(base.raiderPace, 1);

  const storm = createSkyState({ seed: 1, time: 0.45, weather: "storm" });
  const st = skyEffects(storm);
  assert.ok(st.bounty > 1.3 && st.bounty <= 1.5);
  assert.ok(st.raiderPace > 1.3 && st.raiderPace <= 1.45);
  assert.ok(st.harbor > 1.2);

  const night = createSkyState({ seed: 1, time: 0.0, weather: "clear" });
  const nt = skyEffects(night);
  assert.ok(nt.harbor > 1.1 && nt.harbor <= 1.15);

  const fog = createSkyState({ seed: 1, time: 0.45, weather: "fog" });
  const fg = skyEffects(fog);
  assert.ok(fg.bounty > 1.1 && fg.bounty <= 1.2);
});

test("next weather follows transition table and is deterministic for a seed", () => {
  const a = createSkyState({ seed: 99, weather: "storm" });
  const b = createSkyState({ seed: 99, weather: "storm" });
  for (let i = 0; i < 20; i++) assert.equal(pickNextWeather(a), pickNextWeather(b));
  const s = createSkyState({ seed: 5, weather: "storm" });
  for (let i = 0; i < 50; i++) assert.notEqual(pickNextWeather(s), "fog");
});

test("palette grading turns day into sunset and night, and keeps colors valid", () => {
  const day = {
    skyTop: "#1a6fc4", skyMid: "#56a8e8", skyHorizon: "#b8e4f9",
    seaTop: "#1a84b8", seaMid: "#116496", seaDeep: "#093a63",
    foam: "rgba(235, 250, 255, 0.58)", shimmer: "rgba(255, 248, 210, 0.32)",
    sunColor: "#fff4c2", sunGlow: "rgba(255, 224, 130, 0.42)",
    grassTop: "#5cb868", windowLit: "#dff5ff", windowGlow: "rgba(180, 235, 255, 0.25)",
  };
  const noon = gradePalette(day, skyLook(createSkyState({ time: 0.5, weather: "clear" })), "day");
  const sunset = gradePalette(day, skyLook(createSkyState({ time: 0.72, weather: "clear" })), "day");
  const night = gradePalette(day, skyLook(createSkyState({ time: 0.0, weather: "clear" })), "day");
  assert.notEqual(noon.skyTop, sunset.skyTop);
  assert.notEqual(noon.skyTop, night.skyTop);
  for (const pal of [noon, sunset, night]) {
    for (const v of Object.values(pal)) assert.match(v, /^(#|rgb)/);
  }
  const lum = (c) => {
    const m = c.match(/\d+/g).map(Number);
    return m[0] + m[1] + m[2];
  };
  const hexLum = (c) => parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16);
  const L = (c) => (c[0] === "#" ? hexLum(c) : lum(c));
  assert.ok(L(night.skyTop) < L(noon.skyTop), "night sky should be darker than noon");
});

test("sun crosses the sky by day and moon by night", () => {
  const morning = celestialPosition(skyLook(createSkyState({ time: 0.3 })), 1000, 500, 205);
  const evening = celestialPosition(skyLook(createSkyState({ time: 0.7 })), 1000, 500, 205);
  assert.equal(morning.moon, false);
  assert.ok(evening.x > morning.x);
  const midnight = celestialPosition(skyLook(createSkyState({ time: 0.0 })), 1000, 500, 205);
  assert.equal(midnight.moon, true);
  assert.ok(midnight.y < 205);
});

test("horizon height leaves generous ocean behind island and water clamp keeps all 360-degree craft below horizon", () => {
  const desktopH = computeHorizonY(1421, 763);
  const portraitH = computeHorizonY(390, 844);
  assert.ok(desktopH <= 763 * 0.26 && desktopH >= 763 * 0.23);
  assert.ok(portraitH <= 844 * 0.25 && portraitH >= 844 * 0.22);

  // Even for extreme back-orbit projections above the horizon (e.g. zoom 1.85x), craft never cross horizonY + minMargin
  const originY = 763 * 0.63;
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2;
    const rawY = originY + Math.sin(angle) * 420; // far above horizon at sin(angle) = -1
    const res = clampWaterPosition(rawY, originY, desktopH, 26);
    assert.ok(res.y >= desktopH + 26, "ship y crossed horizon: " + res.y + " vs " + (desktopH + 26));
    assert.ok(res.depthScale >= 0.7 && res.depthScale <= 1, "depthScale out of range: " + res.depthScale);
  }
});
