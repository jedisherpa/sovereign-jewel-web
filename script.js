const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const chapterLinks = Array.from(document.querySelectorAll("[data-section-link]"));
const sections = Array.from(document.querySelectorAll("[data-section]"));
const revealNodes = Array.from(document.querySelectorAll(".reveal"));
const tiltFrames = Array.from(document.querySelectorAll("[data-tilt]"));
const starfield = document.getElementById("starfield");

document.addEventListener("pointermove", (event) => {
  const x = (event.clientX / window.innerWidth) * 100;
  const y = (event.clientY / window.innerHeight) * 100;
  document.body.style.setProperty("--pointer-x", `${x}%`);
  document.body.style.setProperty("--pointer-y", `${y}%`);
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
      }
    });
  },
  {
    threshold: 0.22,
  },
);

revealNodes.forEach((node) => revealObserver.observe(node));

const updateActiveSection = () => {
  const viewportMidpoint = window.innerHeight * 0.5;
  let closestSection = sections[0];
  let smallestDistance = Number.POSITIVE_INFINITY;

  sections.forEach((section) => {
    const bounds = section.getBoundingClientRect();
    const sectionMidpoint = bounds.top + bounds.height * 0.5;
    const distance = Math.abs(sectionMidpoint - viewportMidpoint);

    if (distance < smallestDistance) {
      smallestDistance = distance;
      closestSection = section;
    }
  });

  const activeSection = closestSection?.getAttribute("data-section");
  chapterLinks.forEach((link) => {
    const isActive = link.getAttribute("data-section-link") === activeSection;
    link.classList.toggle("is-active", isActive);
  });
};

updateActiveSection();
window.addEventListener("scroll", updateActiveSection, { passive: true });
window.addEventListener("resize", updateActiveSection);

tiltFrames.forEach((frame) => {
  frame.addEventListener("pointermove", (event) => {
    if (prefersReducedMotion) {
      return;
    }

    const bounds = frame.getBoundingClientRect();
    const localX = (event.clientX - bounds.left) / bounds.width;
    const localY = (event.clientY - bounds.top) / bounds.height;
    const rotateY = (localX - 0.5) * 12;
    const rotateX = (0.5 - localY) * 10;
    frame.style.transform = `perspective(1600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(0)`;
  });

  frame.addEventListener("pointerleave", () => {
    frame.style.transform = "";
  });
});

if (starfield && !prefersReducedMotion) {
  const context = starfield.getContext("2d");

  if (context) {
    const points = [];
    const pointCount = 84;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let pointerInfluenceX = 0;
    let pointerInfluenceY = 0;

    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      starfield.width = width * pixelRatio;
      starfield.height = height * pixelRatio;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      if (points.length === 0) {
        for (let index = 0; index < pointCount; index += 1) {
          points.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.16,
            vy: (Math.random() - 0.5) * 0.16,
            size: Math.random() * 1.5 + 0.5,
          });
        }
      }
    };

    document.addEventListener("pointermove", (event) => {
      pointerInfluenceX = (event.clientX / width - 0.5) * 0.6;
      pointerInfluenceY = (event.clientY / height - 0.5) * 0.6;
    });

    const draw = () => {
      context.clearRect(0, 0, width, height);

      for (let index = 0; index < points.length; index += 1) {
        const point = points[index];

        point.x += point.vx + pointerInfluenceX * 0.012;
        point.y += point.vy + pointerInfluenceY * 0.012;

        if (point.x < -20) point.x = width + 20;
        if (point.x > width + 20) point.x = -20;
        if (point.y < -20) point.y = height + 20;
        if (point.y > height + 20) point.y = -20;

        context.beginPath();
        context.fillStyle = "rgba(151, 226, 255, 0.78)";
        context.arc(point.x, point.y, point.size, 0, Math.PI * 2);
        context.fill();

        for (let targetIndex = index + 1; targetIndex < points.length; targetIndex += 1) {
          const target = points[targetIndex];
          const dx = point.x - target.x;
          const dy = point.y - target.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance > 140) {
            continue;
          }

          context.beginPath();
          context.strokeStyle = `rgba(138, 220, 255, ${(1 - distance / 140) * 0.18})`;
          context.lineWidth = 1;
          context.moveTo(point.x, point.y);
          context.lineTo(target.x, target.y);
          context.stroke();
        }
      }

      window.requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
  }
} else {
  revealNodes.forEach((node) => node.classList.add("is-visible"));
}
