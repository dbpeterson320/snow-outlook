// Snow-to-liquid ratio from the Kuchera method (used widely by forecasters): the ratio comes from the warmest
// temperature between the ground and 500 hPa (about 18,000 ft). Colder air makes fluffier snow.
//   Tmax at or below 271.16 K (-2 C):  ratio = 12 + (271.16 - Tmax)
//   Tmax above 271.16 K:               ratio = 12 + 2 * (271.16 - Tmax)
// Clamped to 3..30 so one odd sounding can't run away.
// Open-Meteo's own "snowfall" uses a fixed 7:1 (10 mm of water -> 7 cm of snow), so Kuchera snow in inches is
// snowfall * ratio / 7 (the same water, a realistic ratio).
export function kucheraRatio(tempsC) {
  const t = tempsC.filter((v) => v != null && isFinite(v));
  if (!t.length) return null;
  const tmax = Math.max(...t) + 273.15, d = 271.16 - tmax;
  return Math.max(3, Math.min(30, d >= 0 ? 12 + d : 12 + 2 * d));
}
export const KUCHERA_LEVELS = ['temperature_2m', 'temperature_925hPa', 'temperature_850hPa', 'temperature_700hPa', 'temperature_500hPa'];
export function kucheraSnow(snowfall7to1, tempsC) {
  if (snowfall7to1 == null) return null;
  if (snowfall7to1 === 0) return 0;
  const r = kucheraRatio(tempsC);
  return r == null ? null : (snowfall7to1 * r) / 7;
}
