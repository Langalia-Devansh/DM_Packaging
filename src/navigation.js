// Browser history holds only navigation identifiers. Printed content stays in memory.
export function createNavigation(user, display, closePreview) {
  const previews = new Map();
  const home = { tab: "sections", stock: "update" };
  let current = home;
  let restoring = false;
  function write(route, replace = false) {
    const state = { dm: { user, ...route } };
    const hash =
      "#" +
      route.tab +
      (route.tab === "stock" ? "/" + route.stock : "") +
      (route.preview ? "/print" : "");
    if (replace) history.replaceState(state, "", hash);
    else history.pushState(state, "", hash);
    current = route;
  }
  function restore() {
    closePreview();
    const saved = history.state?.dm;
    const route = saved?.user === user ? saved : home;
    restoring = true;
    try {
      if (!display(route.tab, route.stock)) {
        display(home.tab, home.stock);
        write(home, true);
        return;
      }
      current = { tab: route.tab, stock: route.stock };
      if (route.preview && previews.has(route.preview)) {
        current = route;
        previews.get(route.preview)();
      } else if (route.preview || route === home) {
        write(current, true);
      }
    } finally {
      restoring = false;
    }
  }
  function navigate(tab, stock = current.stock) {
    if (
      restoring ||
      (tab === current.tab && stock === current.stock && !current.preview)
    )
      return;
    closePreview();
    write({ tab, stock });
    window.scrollTo(0, 0);
  }
  function openPreview(show) {
    if (!restoring) {
      const key = crypto.randomUUID();
      previews.set(key, show);
      if (previews.size > 20) previews.delete(previews.keys().next().value);
      write({ tab: current.tab, stock: current.stock, preview: key });
    }
    show();
  }
  function back() {
    if (current.preview) history.back();
  }
  function start() {
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }
  return { start, navigate, openPreview, back };
}
