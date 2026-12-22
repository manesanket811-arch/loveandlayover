// The homepage notice for a date (YYYY-MM-DD): the first alert running that day, with the text that applies.
function pickAlert(alerts, date) {
  const a = alerts.find((x) => x.from <= date && date <= x.to);
  if (!a) return null;
  const text = a.texts.filter((t) => t.from <= date).pop().text;
  return { ...a, text };
}
module.exports = { pickAlert };
