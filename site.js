(() => {
  const here = location.pathname.split("/").pop() || "index.html";
  const pages = [["index.html", "Home"], ["2k26.html", "2K26"], ["accessories.html", "Accessories"], ["tips.html", "Running tips"], ["inspiration.html", "Inspiration"], ["sponsor.html", "Sponsors"], ["athlete.html", "Athlete"]];
  const bar = document.createElement("header");
  bar.className = "top";
  bar.innerHTML = `<a class="brand" href="index.html"><span class="full">Team </span>CZN</a>
    <nav aria-label="Pages">${pages.map(([u, t]) => `<a href="${u}"${u === here ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
  document.body.prepend(bar);

  // the page colour follows whichever section is on screen
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    document.documentElement.dataset.sky = e.target.dataset.sky;
    document.dispatchEvent(new CustomEvent("czn:section", { detail: e.target }));
  }), { rootMargin: "-45% 0px -50% 0px" });
  window.watchSkies = () => document.querySelectorAll("[data-sky]:not(html)").forEach(s => io.observe(s));
  window.watchSkies();
})();
