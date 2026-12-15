export const fresh = () => ({
  xp: 0,
  games: 0,
  wins: 0,
  streak: 0,
  best: 0,
  kills: 0,
  assists: 0,
  mastery: [0, 0, 0, 0],
  history: [],
  themes: 0,
  day: "",
  daily: 0,
  badges: [],
});
export const today = () => new Date().toLocaleDateString("sv-SE");
export const level = (c) => 1 + Math.floor(c.xp / 300);
export function settle(c, room, p, won, date = today()) {
  if (
    room.mode === "TRAIN" ||
    !room.matchId ||
    c.history.some((row) => row.id === room.matchId)
  )
    return 0;
  if (c.day !== date) {
    c.day = date;
    c.daily = 0;
  }
  c.games++;
  c.wins += Number(won);
  c.streak = won ? c.streak + 1 : 0;
  c.best = Math.max(c.streak, c.best);
  c.kills += p.kills;
  c.assists += p.assists;
  c.daily++;
  const reward =
    60 +
    (won ? 60 : 0) +
    Math.min(240, Math.floor(p.score / 10)) +
    (c.daily === 1 ? 80 : c.daily === 3 ? 120 : 0);
  c.mastery[p.kit] += Math.max(1, Math.floor(p.score / 20));
  c.xp += reward;
  for (const [ok, name] of [
    [c.wins > 0, "初胜"],
    [p.best >= 3, "三连击"],
    [p.objective >= 50, "控场者"],
    [c.best >= 3, "三连胜"],
    [c.assists >= 10, "默契搭档"],
  ])
    if (ok && !c.badges.includes(name)) c.badges.push(name);
  c.history.unshift({
    id: room.matchId,
    mode: room.mode,
    score: p.score,
    k: p.kills,
    d: p.deaths,
    reward,
  });
  c.history.length = Math.min(c.history.length, 30);
  return reward;
}
