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
  const layer = (name, content, delay = 0) =>
    `<g class="${name}" style="--wait:${delay}ms">${content}</g>`;
  const number = n => n.toLocaleString(ar ? "ar-OM" : "en", {useGrouping:false});
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  const scenarios = [t("Baseline","الخطة الأصلية"),t("+1 day","يوم إضافي"),t("+3 days","٣ أيام إضافية")];
  const control = {name:t("Make day 5 a day off","اعتبار اليوم الخامس عطلة")};
  function illustrate(i, dayOff) {
    const shift = [0,1,3][i];
    const names = [t("Survey","المسح"),t("Design","التصميم"),t("Review","المراجعة"),t("Handover","التسليم")];
    // Zero-based working-day indices. The baseline never moves.
    const calendar = day => dayOff && day >= 4 ? day+1 : day;
    const grid = (dayOff ? rect(270,16,34,245,tone,6,"none",.12)+
      repeat(22,k=>path(`M273 ${62+k*9}l25 -8`,tone,1,"none","",.35)) : "") +
      repeat(11,n => label(151+34*n,38,String(n+1).padStart(2,"0"),dayOff&&n===4?"number bright":"number") +
        path(`M${134+n*34} 54V260`,line,1));
    const bars = repeat(4,n => {
      const y=68+n*50, start=shift+2*n, last=n===3, x=137+calendar(start)*34;
      const end=137+calendar(start+(last?0:1))*34+27;
      const next=137+calendar(start+2)*34;
      const blocks = repeat(last?1:2,k=>rect(137+calendar(start+k)*34,y,27,29,tone,5,tone,1-n*.12));
      return label(72,y+20,names[n])+rect(137+68*n,y,last?27:61,29,"none",6,sub,.5)+
        (last?"":layer("draw",path(`M${end} ${y+15}H${next+13}v34`,tone,1.7),n*175+120))+
        layer("grow",blocks+(last?path(`M${x+13} ${y+6}l8 8 -8 8 -8 -8Z`,bg,1,bg):""),n*175);
    });
    const handover=calendar(6+shift)+1;
    return [grid+path("M26 54H508",line)+bars,
      t("Handover on day "+handover+".","التسليم في اليوم "+number(handover)+"."),
      dayOff?t("Work skips day 5. Each outlined task keeps its original baseline.",
        "تتجاوز المهام عطلة اليوم الخامس وتظل الحدود عند المواعيد الأصلية."):
        t("Each task follows the previous one. The outlines mark the original dates.",
          "تتبع كل مهمة سابقتها. تُبيّن الحدود مواعيد الخطة الأصلية.")];
  }

  const choices = lab.querySelector(".switch");
  const view = lab.querySelector(".lab-view");
  const result = lab.querySelector(".readout");
  const controls = document.createElement("div");
  controls.className = "lab-controls";
  const caption = document.createElement("label");
  const input = document.createElement("input");
  const measure = document.createElement("bdi");
  measure.className = "setting";
  input.type = control.steps ? "range" : "checkbox";
  input.id = "lab-input";
  if (control.steps) {
    [input.min, input.max, input.step] = control.steps;
    input.value = control.initial;
  }
  caption.textContent = control.name;
  caption.htmlFor = input.id;
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "restart";
  reset.title = t("Reset example", "إعادة ضبط المثال");
  reset.setAttribute("aria-label", reset.title);
  reset.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/></svg>';
  if (control.steps) controls.append(caption, input, measure, reset);
  else controls.append(input, caption, reset);
  choices.after(controls);

  const buttons = scenarios.map((name, index) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.addEventListener("click", () => select(index));
    b.addEventListener("keydown", event => {
      const forward = ar ? "ArrowLeft" : "ArrowRight";
      const backward = ar ? "ArrowRight" : "ArrowLeft";
      const key = event.key;
      if (![forward, backward, "Home", "End"].includes(key)) return;
      event.preventDefault();
      const next = key === "Home" ? 0 : key === "End" ? scenarios.length - 1 :
        (index + (key === forward ? 1 : -1) + scenarios.length) % scenarios.length;
      buttons[next].focus();
      select(next);
    });
    choices.append(b);
    return b;
  });

  let current = 1;
  function select(index, scrubbing = false) {
    current = index;
    const value = control.steps ? input.valueAsNumber : input.checked;
    if (control.steps) {
      const amount = control.describe(value);
      measure.textContent = amount;
      input.setAttribute("aria-valuetext", amount);
      input.style.setProperty("--fill", (value-input.min)/(input.max-input.min)*100+"%");
    }
    const [drawing, title, detail] = illustrate(index, value);
    const motion = !reduce.matches && !scrubbing;
    view.innerHTML = `<svg class="${motion ? "story" : ""}" aria-hidden="true" viewBox="0 0 540 286">${drawing}</svg>`;
    if (motion) {
      for (const stroke of view.querySelectorAll(".draw path")) stroke.setAttribute("pathLength", "1");
    }
    const lead = document.createElement("strong");
    lead.textContent = scenarios[index] + " · " + title + " ";
    result.replaceChildren(lead, detail);
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(index === i)));
  }
  reset.addEventListener("click", () => {
    if (control.steps) input.value = control.initial;
    else input.checked = false;
    select(1);
  });
  input.addEventListener("input", () => select(current, !!control.steps));
  select(1);
  lab.hidden = false;
  const demo = document.querySelector("[data-demo]");
  demo.href = "#example";
  demo.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    requestAnimationFrame(() => buttons[current].focus({preventScroll:true}));
  });
})();
