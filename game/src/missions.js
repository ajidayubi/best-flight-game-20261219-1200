// Three postal sorties over the archipelago. Each one changes what a good
// flight means: thread every ring, race the dawn with a light tank, or nurse
// a storm-battered airframe home with the wind shoving you sideways.

export const MISSIONS = [
  {
    id: "dawn-post",
    title: "1 · The Dawn Post",
    brief: "Thread all six postal rings and land on Lantern Isle. A gentle first sortie: full tank, kind wind.",
    fuel: 100, damage: 0, wind: 0.25, par: 210,
    goal: "rings",
  },
  {
    id: "express",
    title: "2 · Express to Lantern Isle",
    brief: "The mail boat is waiting. Beat the par time through the rings on half a tank — throttle discipline is everything.",
    fuel: 46, damage: 0, wind: 0.5, par: 150,
    goal: "time",
  },
  {
    id: "storm-return",
    title: "3 · Storm Return",
    brief: "You clipped a mast leaving Brine Town. The airframe is hurt, the crosswind is rude, and every hard turn costs you. Get her home.",
    fuel: 70, damage: 55, wind: 1.6, par: 240,
    goal: "survive",
  },
];

export function gradeSortie(mission, s) {
  const ringPts = s.ringsHit * 1000 + Math.round(s.ringAccuracy);
  const timePts = Math.max(0, Math.round((mission.par * 1.6 - s.time) * 6));
  const carePts = Math.max(0, Math.round((100 - s.damage) * 8));
  const fuelPts = Math.max(0, Math.round(s.fuel * 5));
  const landPts = s.landed ? 1200 + Math.round(s.landingQuality * 800) : 0;
  const total = ringPts + timePts + carePts + fuelPts + landPts;
  const stamp = !s.landed ? "RETURN TO SENDER"
    : total >= 8200 ? "FIRST-CLASS POST"
    : total >= 6400 ? "DELIVERED WITH HONOURS"
    : total >= 4600 ? "DELIVERED"
    : "DELIVERED, BARELY";
  return { ringPts, timePts, carePts, fuelPts, landPts, total, stamp };
}
