// Live fabric: the evpnmcast lab from intentlab, reduced to one flow from source to receiver.
// Traffic only takes leaf-spine-leaf paths, as it would with one AS number on both spines.
(function () {
  const svg = document.getElementById("fabric");
  const status = document.getElementById("fabric-status");
  const reset = document.getElementById("fabric-reset");
  const NS = "http://www.w3.org/2000/svg";

  const nodes = {
    sp01: [150, 40], sp02: [370, 40],
    lf01: [55, 205], lf02: [190, 205], lf03: [330, 205], lf04: [465, 205],
    receiver: [122, 370], source: [398, 370],
  };
  const isHost = (n) => n === "receiver" || n === "source";
  const links = [];
  for (const s of ["sp01", "sp02"]) for (const l of ["lf01", "lf02", "lf03", "lf04"]) links.push([s, l]);
  links.push(["lf01", "receiver"], ["lf02", "receiver"], ["lf03", "source"], ["lf04", "source"]);

  const id = (a, b) => [a, b].sort().join("-");
  const paths = [];
  for (const [out, sp, inn] of [["lf03", "sp01", "lf01"], ["lf04", "sp02", "lf02"], ["lf03", "sp02", "lf01"],
    ["lf04", "sp01", "lf02"], ["lf03", "sp01", "lf02"], ["lf04", "sp02", "lf01"], ["lf03", "sp02", "lf02"],
    ["lf04", "sp01", "lf01"]]) paths.push(["source", out, sp, inn, "receiver"]);

  const down = new Set();
  const items = {};
  let current = paths[0];

  const el = (name, attrs, parent) => {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  };
  const hops = (p) => p.slice(1).map((n, i) => id(p[i], n));
  const works = (p) => !p.some((n) => down.has(n)) && !hops(p).some((h) => down.has(h));

  function control(key, cls, label) {
    const g = el("g", { class: cls, tabindex: 0, role: "button", "aria-label": label, "aria-pressed": "false" }, svg);
    const flip = () => {
      down.has(key) ? down.delete(key) : down.add(key);
      update((down.has(key) ? label + " is down. " : label + " is back up. "));
    };
    g.addEventListener("click", flip);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
    });
    items[key] = g;
    return g;
  }

  for (const [a, b] of links) {
    const [x1, y1] = nodes[a], [x2, y2] = nodes[b];
    const g = control(id(a, b), "link", "Link " + a + " to " + b);
    const line = { x1, y1, x2, y2 };
    el("line", { ...line, class: "hit" }, g);
    el("line", { ...line, class: "wire" }, g);
    g.pulse = el("line", { ...line, class: "pulse" }, g);
    // Off-centre, so the marks of crossing links do not land on each other
    const x = x1 + (x2 - x1) * 0.62, y = y1 + (y2 - y1) * 0.62;
    el("path", { class: "cut", d: `M${x - 8} ${y - 8}l16 16M${x + 8} ${y - 8}l-16 16` }, g);
  }
  for (const n in nodes) {
    const [x, y] = nodes[n];
    const w = isHost(n) ? 108 : 84;
    const g = isHost(n) ? el("g", { class: "node host" }, svg) : control(n, "node", "Switch " + n);
    if (isHost(n)) g.style.cursor = "default";
    items[n] = g;
    el("rect", { x: x - w / 2, y: y - 22, width: w, height: 44, rx: 3, class: "box" }, g);
    el("text", { x, y: y + 1 }, g).textContent = n;
  }

  function update(event) {
    const before = current;
    if (!current || !works(current)) current = paths.find(works) || null;
    const active = new Set(current ? [...current, ...hops(current)] : []);
    for (const key in items) {
      const g = items[key], ends = key.split("-");
      g.classList.toggle("on", active.has(key));
      g.classList.toggle("down", down.has(key));
      g.classList.toggle("dead", down.has(key) || (ends.length > 1 && ends.some((n) => down.has(n))));
      if (g.hasAttribute("aria-pressed")) g.setAttribute("aria-pressed", String(down.has(key)));
    }
    if (current) {
      // Run the pulse in the direction of travel
      hops(current).forEach((h, i) => {
        const [x1, y1] = nodes[current[i]], [x2, y2] = nodes[current[i + 1]];
        const p = items[h].pulse;
        p.setAttribute("x1", x1); p.setAttribute("y1", y1); p.setAttribute("x2", x2); p.setAttribute("y2", y2);
      });
    }
    const via = current && current.slice(1, 4).join(", ");
    status.textContent = !current ? event + "No path left between source and receiver."
      : !event ? "Traffic flows from source to receiver through " + via + "."
      : event + (before === current ? "The flow stays on " : "The flow moved to ") + via + ".";
    reset.hidden = down.size === 0;
  }

  reset.addEventListener("click", () => {
    down.clear();
    current = paths[0];
    update("");
    svg.querySelector("[tabindex]").focus({ preventScroll: true });
  });
  update("");
})();
