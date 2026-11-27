const projectCards = Array.from(document.querySelectorAll(".project-card[data-repo]"));
const githubApiHeaders = { Accept: "application/vnd.github+json" };

function formatCount(value) {
  return new Intl.NumberFormat("zh-CN").format(value);
}

async function loadProjectStats(card) {
  const repository = card.dataset.repo;
  const status = card.querySelector('[data-stat="status"]');

  try {
    const response = await fetch(`https://api.github.com/repos/${repository}`, {
      headers: githubApiHeaders,
    });

    if (!response.ok) {
      throw new Error(`GitHub API returned ${response.status}`);
    }

    const details = await response.json();
    if (!Number.isFinite(details.stargazers_count) || !Number.isFinite(details.forks_count)) {
      throw new Error("GitHub API response did not include repository statistics");
    }

    card.querySelector('[data-stat="stars"]').textContent = formatCount(details.stargazers_count);
    card.querySelector('[data-stat="forks"]').textContent = formatCount(details.forks_count);
    status.textContent = "";
    status.setAttribute(
      "aria-label",
      `最近一次读取：${formatCount(details.stargazers_count)} 星标，${formatCount(details.forks_count)} 次复刻`,
    );

    return { card, stars: details.stargazers_count };
  } catch (error) {
    console.error(`Unable to load GitHub stats for ${repository}:`, error);
    card.querySelector('[data-stat="stars"]').textContent = "—";
    card.querySelector('[data-stat="forks"]').textContent = "—";
    status.textContent = "暂不可用";
    status.setAttribute("role", "status");
    return { card, stars: null };
  }
}

async function updateProjectStats() {
  const results = await Promise.all(projectCards.map(loadProjectStats));
  results.sort((first, second) => {
    if (first.stars === null && second.stars !== null) return 1;
    if (first.stars !== null && second.stars === null) return -1;
    if (first.stars !== second.stars) return (second.stars ?? 0) - (first.stars ?? 0);
    return Number(first.card.dataset.order) - Number(second.card.dataset.order);
  });

  const projectGrid = document.getElementById("projectGrid");
  results.forEach(({ card }) => projectGrid.append(card));
}

function setupThemeToggle() {
  const root = document.documentElement;
  const toggle = document.getElementById("themeToggle");
  const label = document.getElementById("themeLabel");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const savedTheme = localStorage.getItem("site-theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    root.dataset.theme = savedTheme;
  }

  function getCurrentTheme() {
    return root.dataset.theme || (systemTheme.matches ? "dark" : "light");
  }

  function updateThemeControl() {
    const currentTheme = getCurrentTheme();
    const nextTheme = currentTheme === "dark" ? "浅色" : "深色";
    label.textContent = `切换${nextTheme}`;
    toggle.setAttribute("aria-label", `切换到${nextTheme}主题`);
    toggle.setAttribute("aria-pressed", String(currentTheme === "dark"));
    themeColor.setAttribute("content", currentTheme === "dark" ? "#10131b" : "#f5f7fb");
  }

  toggle.addEventListener("click", () => {
    const nextTheme = getCurrentTheme() === "dark" ? "light" : "dark";
    root.dataset.theme = nextTheme;
    localStorage.setItem("site-theme", nextTheme);
    updateThemeControl();
  });

  systemTheme.addEventListener("change", () => {
    if (!root.dataset.theme) updateThemeControl();
  });

  updateThemeControl();
}

setupThemeToggle();
updateProjectStats();
