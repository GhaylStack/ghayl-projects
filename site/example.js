// All illustrations use fixed examples. Never read workspace records or store choices.
(() => {
  const lab = document.querySelector(".lab");
  const ar = document.documentElement.lang === "ar";
  const t = (en, arabic) => ar ? arabic : en;
  const tone = "var(--tone)", bg = "var(--paper)", panel = "var(--panel)";
  const line = "var(--line)", ink = "var(--ink)", sub = "var(--sub)";
  const rect = (x, y, w, h, fill, r = 6, stroke = "none", opacity = 1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" opacity="${opacity}"/>`;
  const path = (d, stroke = tone, width = 2, fill = "none", dash = "", opacity = 1) =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" stroke-dasharray="${dash}" opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, r, fill = tone, stroke = "none", opacity = 1) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" opacity="${opacity}"/>`;
  const label = (x, y, value, cls = "") =>
    `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle" direction="${/[\u0600-\u06ff]/.test(value) ? "rtl" : "ltr"}">${value}</text>`;
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
  const scenarios = [t("Baseline","الخطة الأصلية"),t("+1 day","يوم إضافي"),t("+3 days","٣ أيام إضافية")];
  function illustrate(i) {
    const shift = [0, 1, 3][i];
    const names = [t("Survey","المسح"),t("Design","التصميم"),t("Review","المراجعة"),t("Handover","التسليم")];
    const dx = 34 * shift;
    const grid = repeat(11, n => label(151 + 34*n, 38, String(n + 1).padStart(2, "0"), "number") +
      path(`M${134+n*34} 54V260`, line, 1));
    const bars = repeat(4, n => {
      const x = 137 + 68*n, y = 68 + n*50;
      const wide = n === 3 ? 27 : 61;
      return label(72, y+20, names[n]) + rect(x, y, wide, 29, "none", 6, sub, .45) +
        (n < 3 ? path(`M${x+dx+wide} ${y+15}h20v34`, tone, 2, "none", "3 4", .8) : "") +
        rect(x+dx, y, wide, 29, tone, 6, tone, 1-n*.15) +
        (n < 3 ? repeat(5, k => path(`M${x+dx+8+k*8} ${y+23}l10 -17`, bg, 2, "none", "", .28)) :
          path(`M${x+dx+13} ${y+6}l8 8 -8 8 -8 -8Z`, bg, 1, bg));
    });
    return [grid + path("M26 54H508", line) + bars,
      t(`Handover on day ${7+shift}.`,`التسليم في اليوم ${7+shift}.`),
      t("Each task follows the previous one. The outlines mark the baseline on this working-day calendar.",
        "تتبع كل مهمة سابقتها. تُبيّن الحدود مواعيد الخطة الأصلية على تقويم أيام العمل.")];
  }
  const choices = lab.querySelector(".switch");
  const view = lab.querySelector(".lab-view");
  const result = lab.querySelector(".readout");
  const buttons = scenarios.map((name, index) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.addEventListener("click", () => select(index));
    choices.append(b);
    return b;
  });
  function select(index) {
    const [drawing, title, detail] = illustrate(index);
    view.innerHTML = `<svg class="play" aria-hidden="true" viewBox="0 0 540 286">${drawing}</svg>`;
    const lead = document.createElement("strong");
    lead.textContent = scenarios[index] + " · " + title + " ";
    result.replaceChildren(lead, detail);
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(index === i)));
  }
  select(1);
  lab.hidden = false;
})();
