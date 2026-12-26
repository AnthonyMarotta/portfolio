const app = document.getElementById("app");
const header = document.querySelector(".site-header");

let manifest = null;
let activeFolder = "all";
let searchQuery = "";

const formatSize = (bytes) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes > 100 * 1024 * 1024 ? 0 : 1)} MB`;
};

const encodePath = (path) => encodeURIComponent(path).replace(/%2F/g, "/");

const parseRoute = () => {
  const hash = location.hash.replace(/^#\/?/, "");
  const parts = hash.split("/").filter(Boolean);

  if (parts[0] === "project" && parts[1]) {
    return { name: "project", id: decodeURIComponent(parts[1]) };
  }

  if (parts[0] === "view" && parts[1]) {
    return {
      name: "view",
      projectId: decodeURIComponent(parts[1]),
      path: decodeURIComponent(parts.slice(2).join("/")),
    };
  }

  return { name: "home" };
};

const getProject = (id) => manifest.projects.find((project) => project.id === id);

const renderHome = () => {
  const projects = manifest.projects
    .map(
      (project, index) => `
      <a class="project" href="#/project/${project.id}" style="animation-delay:${120 + index * 45}ms">
        <div class="project-index">${String(index + 1).padStart(2, "0")}</div>
        <div class="project-copy">
          <h3>${project.title}</h3>
          <p>${project.blurb}</p>
        </div>
        <div class="project-meta">
          <span class="tag">${project.tag}</span>
          <span class="open">${project.fileCount} files →</span>
        </div>
      </a>`
    )
    .join("");

  app.innerHTML = `
    <section class="hero">
      <p class="hero-kicker">Portfolio</p>
      <h1 class="hero-name">Anthony Marotta</h1>
      <p class="hero-line">Selected analytics, scouting, and modeling work.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="Anthony-Marotta-Resume.pdf?v=20261226m" target="_blank" rel="noopener">Resume</a>
        <a class="btn btn-ghost" href="https://github.com/AnthonyMarotta" target="_blank" rel="noopener">GitHub</a>
        <a class="btn btn-ghost" href="https://medium.com/@agmarotta7" target="_blank" rel="noopener">Medium</a>
      </div>
    </section>
    <section class="work" id="work">
      <div class="section-head">
        <h2>Work</h2>
        <p>Browse files and walkthroughs on this site.</p>
      </div>
      <div class="project-list">${projects}</div>
    </section>
  `;
};

const foldersFor = (project) => {
  if (Array.isArray(project.tabs) && project.tabs.length) {
    return ["all", ...project.tabs];
  }
  const folders = new Set();
  project.files.forEach((file) => {
    if (file.folder) folders.add(file.folder.split("/")[0]);
  });
  return ["all", ...Array.from(folders).sort((a, b) => a.localeCompare(b))];
};

const filteredFiles = (project) => {
  const q = searchQuery.trim().toLowerCase();
  return project.files.filter((file) => {
    const folderMatch = activeFolder === "all" || file.folder === activeFolder || file.folder.startsWith(`${activeFolder}/`);
    const text = `${file.name} ${file.folder}`.toLowerCase();
    return folderMatch && (!q || text.includes(q));
  });
};

const renderProject = (project) => {
  const folders = foldersFor(project);
  const files = filteredFiles(project);

  const folderTabs = folders
    .map((folder) => {
      const label = folder === "all" ? "All files" : folder;
      const active = folder === activeFolder ? "is-active" : "";
      return `<button class="folder-tab ${active}" data-folder="${folder}">${label}</button>`;
    })
    .join("");

  const rows = files.length
    ? files
        .map((file) => {
          const kind = ["mp4", "mov", "webm"].includes(file.ext)
            ? "Video"
            : file.ext === "html"
              ? "Link"
              : file.ext.toUpperCase();
          const location = file.folder ? file.folder : "Root";
          return `
            <a class="file-row" href="#/view/${project.id}/${encodePath(file.path)}">
              <div>
                <div class="file-name">${file.name}</div>
                <div class="file-meta">${kind} · ${formatSize(file.size)} · ${location}</div>
              </div>
              <span class="file-action">Open →</span>
            </a>`;
        })
        .join("")
    : `<div class="empty">No files match that filter.</div>`;

  app.innerHTML = `
    <nav class="crumb">
      <a href="#/">Work</a>
      <span class="crumb-sep">/</span>
      <span>${project.title}</span>
    </nav>
    <section class="project-hero">
      <span class="tag">${project.tag}</span>
      <h1>${project.title}</h1>
      <p>${project.blurb}</p>
    </section>
    <div class="toolbar">
      <input class="search" type="search" placeholder="Search files…" value="${searchQuery.replace(/"/g, "&quot;")}" />
      <span class="file-meta">${files.length} of ${project.fileCount} files</span>
    </div>
    <div class="folder-tabs">${folderTabs}</div>
    <div class="file-list">${rows}</div>
  `;

  app.querySelector(".search").addEventListener("input", (event) => {
    searchQuery = event.target.value;
    renderProject(project);
    const input = app.querySelector(".search");
    input.focus();
    input.setSelectionRange(searchQuery.length, searchQuery.length);
  });

  app.querySelectorAll(".folder-tab").forEach((button) => {
    button.addEventListener("click", () => {
      activeFolder = button.dataset.folder;
      renderProject(project);
    });
  });
};

const renderViewer = (project, file) => {
  const src = `content/${encodePath(file.path)}?v=20261226l`;
  const isVideo = ["mp4", "mov", "webm"].includes(file.ext);
  const media = isVideo
    ? `<video controls playsinline src="${src}"></video>`
    : `<iframe title="${file.name}" src="${src}"></iframe>`;
  const openAction = file.url
    ? `<a class="btn btn-primary" href="${file.url}" target="_blank" rel="noopener">Open portal</a>`
    : `<a class="btn btn-primary" href="${src}" download>Download</a>`;

  app.innerHTML = `
    <nav class="crumb">
      <a href="#/">Work</a>
      <span class="crumb-sep">/</span>
      <a href="#/project/${project.id}">${project.title}</a>
      <span class="crumb-sep">/</span>
      <span>${file.name}</span>
    </nav>
    <section class="viewer-shell">
      <div class="viewer-bar">
        <h1>${file.name}</h1>
        <div class="hero-actions">
          <a class="btn btn-ghost" href="#/project/${project.id}">Back</a>
          ${openAction}
        </div>
      </div>
      <div class="viewer-frame">${media}</div>
    </section>
  `;
};

const render = () => {
  if (!manifest) {
    app.innerHTML = `<div class="loading">Loading portfolio…</div>`;
    return;
  }

  const route = parseRoute();

  if (route.name === "project") {
    const project = getProject(route.id);
    if (!project) {
      location.hash = "#/";
      return;
    }
    renderProject(project);
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    return;
  }

  if (route.name === "view") {
    const project = getProject(route.projectId);
    const file = project?.files.find((item) => item.path === route.path);
    if (!project || !file) {
      location.hash = "#/";
      return;
    }
    renderViewer(project, file);
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    return;
  }

  activeFolder = "all";
  searchQuery = "";
  renderHome();
};

const onScroll = () => {
  header.classList.toggle("is-scrolled", window.scrollY > 12);
};

onScroll();
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("hashchange", render);

const boot = () => {
  if (window.PORTFOLIO_MANIFEST) {
    manifest = window.PORTFOLIO_MANIFEST;
    render();
    return;
  }

  fetch("manifest.json")
    .then((response) => {
      if (!response.ok) throw new Error("bad response");
      return response.json();
    })
    .then((data) => {
      manifest = data;
      render();
    })
    .catch(() => {
      app.innerHTML = `<div class="empty">Could not load portfolio files. Open via <code>http://127.0.0.1:8765</code> or refresh after <code>manifest.js</code> loads.</div>`;
    });
};

boot();
