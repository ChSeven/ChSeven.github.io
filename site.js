(() => {
  const here = location.pathname.split("/").pop() || "index.html";
  const pages = [["index.html", "Home"], ["2k26.html", "2K26"], ["accessories.html", "Accessories"], ["tips.html", "Running tips"], ["inspiration.html", "Inspiration"], ["sponsor.html", "Sponsors"], ["athlete.html", "Athlete"]];
  const icon = document.createElement("link");
  icon.rel = "icon"; icon.type = "image/svg+xml"; icon.href = "logo.svg";
  document.head.append(icon);
  const bar = document.createElement("header");
  bar.className = "top";
  bar.innerHTML = `<a class="brand" href="index.html" aria-label="Team CZN home"><img src="logo.svg" alt=""><span class="full">Team CZN</span></a>
    <nav aria-label="Pages">${pages.map(([u, t]) => `<a href="${u}"${u === here ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
  document.body.prepend(bar);

  const footer = document.querySelector("body > footer");
  if (footer) footer.innerHTML = `<a class="footer-brand" href="index.html"><img src="logo.svg" alt=""> <span>TEAM CZN</span></a><span>${footer.textContent}</span>`;

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    document.documentElement.dataset.sky = e.target.dataset.sky;
    document.dispatchEvent(new CustomEvent("czn:section", { detail: e.target }));
  }), { rootMargin: "-45% 0px -50% 0px" });
  window.watchSkies = () => document.querySelectorAll("[data-sky]:not(html)").forEach(s => io.observe(s));
  window.watchSkies();
})();