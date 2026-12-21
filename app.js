(() => {
  const $ = id => document.getElementById(id);
  const make = (name, text) => {
    const el = document.createElement(name);
    el.textContent = text;
    return el;
  };
  const levels = new Map([
    ["paud", "PAUD/TK"], ["sd", "SD/MI"], ["smp", "SMP/MTs"],
    ["sma-smk", "SMA/SMK"], ["guru", "Guru/Umum"]
  ]);
  const order = new Map([
    ["usia", ["3-5", "6-8", "9-12", "13-15", "16+"]],
    ["jenjang", [...levels.keys()]]
  ]);
  const capital = s => s.charAt(0).toUpperCase() + s.slice(1);
  function label(tag) {
    const [key, value] = tag.split(":");
    if (!value) return tag;
    if (key === "usia" && /^\d+(?:-\d+|\+)?$/.test(value)) return value.replace("-", "–") + " th";
    if (key === "jenjang" && levels.has(value)) return levels.get(value);
    return capital(value.replace(/-/g, " "));
  }
  const tagsOf = list => [...new Set(list.flatMap(item => item.tags))];
  function sorted(tags, key) {
    const known = order.get(key) || [];
    const rank = tag => {
      const i = known.indexOf(tag.split(":")[1]);
      return i < 0 ? known.length : i;
    };
    return tags.filter(tag => tag.startsWith(key + ":"))
      .sort((a, b) => rank(a) - rank(b) || label(a).localeCompare(label(b), "id"));
  }
  function validURL(url, type) {
    if (!url || /[\s\\]/.test(url)) return false;
    if (url.startsWith("/")) return !url.startsWith("//");
    if (type !== "tool" || !/^https?:\/\/[^/]/i.test(url)) return false;
    try { return Boolean(new URL(url).hostname); } catch { return false; }
  }
  const previews = new Map([
    ["/kebun-huruf/", "garden"],
    ["/kebun-angka/", "counting"],
    ["/peralatan-berkebun-ayah/", "garage"],
    ["/papan-krayon-suku-kata/", "sukukata"],
    ["/lingkari-kata-sama/", "lingkarikata"],
    ["/peralatan-memasak-ibu/", "dapur"],
    ["/petualangan-nyam/", "nyam"],
    ["/invoice-invoicean/", "invoice"]
  ]);
  // Semua kartu (media dan tools) dibuka di dalam frame yuksinau.
  function mediaSlug(item) {
    return item.url.startsWith("/")
      ? item.url.slice(1).replace(/\/$/, "")
      : item.judul.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function mediaRoute(item) {
    return "#main/" + encodeURIComponent(mediaSlug(item));
  }
  function standaloneRoute(item) {
    return "#penuh/" + encodeURIComponent(mediaSlug(item));
  }
  function source(item) {
    if (item.berkas && /^\/koleksi\/[a-z0-9-]+\/$/.test(item.berkas)) {
      return location.protocol === "file:" ? new URL(item.berkas, "https://yuksinau.web.id/").href : item.berkas;
    }
    // Pratinjau dari berkas lokal. Di GitHub Pages, gunakan path di data.js.
    if (location.protocol === "file:" && item.url.startsWith("/")) {
      return previews.get(item.url) === "garden" && location.pathname.includes("/outputs/yuksinau/")
        ? "../Kebun-Huruf.html" : new URL(item.url, "https://yuksinau.web.id/").href;
    }
    return item.url;
  }
  function clipWords(text, limit = 5) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    if (words.length <= limit) return words.join(" ");
    return words.slice(0, limit).join(" ").replace(/[,.;:!?]+$/, "") + "...";
  }
  function card(item) {
    const a = document.createElement("a");
    a.className = "card";
    a.href = mediaRoute(item);
    const cover = previews.get(item.url);
    const picture = make("div", "");
    picture.className = "preview " + (cover || "fallback");
    picture.setAttribute("aria-hidden", "true");
    if (cover === "counting" && $(cover)) {
      picture.classList.add("garden");
      picture.append($(cover).content.cloneNode(true));
    }
    else if ((cover === "garage" || cover === "sukukata" || cover === "lingkarikata" || cover === "dapur" || cover === "nyam") && $(cover)) {
      picture.append($(cover).content.cloneNode(true));
    }
    else if (item.sampul && /^\/(?:[a-z0-9-]+\/sampul-yuksinau|sampul\/[a-z0-9-]+)\.webp(?:\?v=[a-f0-9]+)?$/.test(item.sampul)) {
      picture.className = "preview";
      const image = document.createElement("img");
      image.alt = "";
      image.loading = "lazy";
      image.style.cssText = "width:100%;height:100%;object-fit:cover;display:block";
      image.src = location.protocol === "file:" ? "https://yuksinau.web.id" + item.sampul : item.sampul;
      image.onerror = () => {
        picture.classList.add("fallback");
        picture.textContent = item.judul.trim().charAt(0).toUpperCase();
      };
      picture.append(image);
    }
    else if (cover) picture.append($(cover).content.cloneNode(true));
    else picture.textContent = item.judul.trim().slice(0, 1).toUpperCase();
    const body = make("div", "");
    body.className = "info";
    body.append(make("h2", item.judul));
    const rawDetail = item.jenis === "media" ? item.deskripsi : item.tags.map(label).join(" · ");
    const detail = item.jenis === "media" ? clipWords(rawDetail, 5) : rawDetail;
    if (detail) {
      const p = make("p", detail);
      if (item.jenis === "media" && rawDetail && detail !== rawDetail) p.title = rawDetail;
      body.append(p);
    }
    if (item.jenis === "media" && counted(item)) {
      const count = make("p", "");
      count.className = "play-count";
      count.dataset.url = item.url;
      paintCount(count);
      body.append(count);
    }
    body.append($("arrow").content.cloneNode(true));
    a.append(picture, body);
    if (item.jenis === "tool" && item.deskripsi) a.setAttribute("aria-description", item.deskripsi);
    return a;
  }
  // Satu permintaan untuk semua media yang memakai penghitung.
  const counterURL = (document.querySelector('meta[name="yuksinau-counter"]')?.content || "").replace(/\/$/, "");
  const plays = new Map();
  const counted = item => item.url === "/kebun-huruf/" || item.url === "/kebun-angka/" || item.hitungMain === true;
  const playSlug = url => url.replace(/^\/|\/$/g, "");
  function paintCount(el) {
    const n = plays.get(el.dataset.url);
    el.hidden = false;
    el.textContent = n === undefined ? "Memuat jumlah permainan…" :
      n === null ? "Jumlah permainan belum tersedia" : n.toLocaleString("id-ID") + " kali dimainkan";
  }
  function paintCounts() {
    for (const el of document.querySelectorAll(".play-count[data-url]")) paintCount(el);
  }
  async function loadPlays() {
    const group = ITEMS.filter(counted);
    if (!counterURL || !group.length) return;
    try {
      const res = await fetch(counterURL, {signal: AbortSignal.timeout?.(6000)});
      if (!res.ok) throw Error("Penghitung tidak tersedia");
      const data = await res.json();
      for (const {url} of group) {
        const n = data.totals[playSlug(url)] ?? 0;
        if (Number.isSafeInteger(n) && n >= 0) plays.set(url, Math.max(n, plays.get(url) || 0));
      }
    } catch {
      for (const {url} of group) if (!plays.has(url)) plays.set(url, null);
    }
    paintCounts();
  }
  async function reportPlay(item) {
    // Maksimal sekali per media per sesi browser.
    const key = "yuksinau:counted:" + item.url;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {}
    if (!counterURL) return;
    try {
      const payload = {slug:playSlug(item.url), id:crypto.randomUUID()};
      const res = await fetch(counterURL, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(payload),
        keepalive: true
      });
      const data = res.ok ? await res.json() : null;
      if (data && Number.isSafeInteger(data.count) && data.count >= 0) {
        try { sessionStorage.setItem(key, "1"); } catch {}
        plays.set(item.url, Math.max(data.count, plays.get(item.url) || 0));
        paintCounts();
      }
    } catch {}
  }
  // Berbagi satu frame untuk semua efek. Tanpa gerakan penunjuk, tidak ada loop JS.
  function scenery() {
    const mouse = matchMedia("(hover:hover) and (pointer:fine) and (min-width:46.01rem)");
    const sky = $("sky"), edges = $("ornaments"), lamp = sky.querySelector(".cursor-light");
    const logo = document.querySelector(".logo");
    let enabled = false, listening = false, frame = 0, pointer, card, bounds, bounce;
    const entered = [];
    const clamp = n => Math.max(-1, Math.min(1, n));
    function neutral() {
      if (!card) return;
      card.classList.remove("tilted");
      card.style.removeProperty("--rx");
      card.style.removeProperty("--ry");
      card.style.removeProperty("--depth-x");
      card = bounds = null;
    }
    function reset() {
      cancelAnimationFrame(frame);
      pointer = null;
      frame = 0;
      neutral();
      edges.style.removeProperty("--mx");
      edges.style.removeProperty("--my");
      lamp.classList.remove("lit");
    }
    function paint() {
      frame = 0;
      const {clientX:x, clientY:y, target} = pointer;
      const next = target.closest("#results .card");
      if (next !== card) {
        neutral();
        card = next;
        if (card) bounds = card.getBoundingClientRect();
      }
      edges.style.setProperty("--mx", (2 * x / innerWidth - 1).toFixed(3));
      edges.style.setProperty("--my", (2 * y / innerHeight - 1).toFixed(3));
      lamp.style.transform = `translate3d(${x}px,${y}px,0)`;
      lamp.classList.add("lit");
      if (card) {
        const dx = clamp((x - bounds.left) / bounds.width * 2 - 1);
        const dy = clamp((y - bounds.top) / bounds.height * 2 - 1);
        card.style.setProperty("--rx", (-dy * 2.8).toFixed(2) + "deg");
        card.style.setProperty("--ry", (dx * 3.2).toFixed(2) + "deg");
        card.style.setProperty("--depth-x", (dx * 4).toFixed(2) + "px");
        card.classList.add("tilted");
      }
    }
    function track(event) {
      if (event.pointerType !== "mouse") return;
      pointer = event;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function connect() {
      const next = enabled && mouse.matches;
      if (next === listening) return;
      listening = next;
      const bind = next ? "addEventListener" : "removeEventListener";
      window[bind]("pointermove", track, {passive:true});
      window[bind]("blur", reset);
      window[bind]("scroll", reset, {passive:true});
      window[bind]("resize", reset);
      document.documentElement[bind]("pointerleave", reset);
      if (!next) reset();
    }
    mouse.addEventListener("change", connect);
    logo.addEventListener("click", () => {
      if (!enabled || !logo.animate) return;
      bounce?.cancel();
      bounce = logo.animate([
        {transform:"scale(1)"}, {transform:"scale(.96,1.04) rotate(-2deg)"},
        {transform:"scale(1.04,.98) translateY(-3px)"}, {transform:"scale(1)"}
      ], {duration:410, easing:"ease-out"});
    });
    let first = true;
    return on => {
      enabled = on;
      document.body.classList.toggle("alive", on);
      connect();
      if (card && !card.isConnected) neutral();
      if (!on) {
        bounce?.cancel();
        for (const a of entered) a.cancel();
        entered.length = 0;
      } else if (first && logo.animate) {
        for (const [i, el] of [document.querySelector(".brand"),document.querySelector(".searchbar"),$("results")].entries()) {
          entered.push(el.animate([{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],
            {duration:390,delay:i*75,easing:"cubic-bezier(.2,.8,.25,1)",fill:"backwards"}));
        }
      }
      first = false;
    };
  }
  function catalog() {
    let list, selected, type, topic;
    let active = null;
    let standalone = false;
    let started = false;
    let shareTimer = 0;
    const originalTitle = document.title;
    const player = $("player");
    const expand = $("expand");
    const exitFullscreen = $("exit-fullscreen");
    const standaloneHome = $("standalone-home");
    const openTab = $("open-tab");
    const share = $("share");
    const shareStatus = $("share-status");
    const fullscreenTarget = () => document.fullscreenElement || document.webkitFullscreenElement;
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    const viewportBase = viewportMeta?.content.replace(/,\s*viewport-fit=\w+/, "") || "";
    // Saat media mengisi layar, izinkan area notch dipakai (diisi rel logo di landscape).
    function syncViewportFit() {
      if (!viewportMeta) return;
      const cover = standalone || document.body.classList.contains("expanded");
      const content = viewportBase + (cover ? ", viewport-fit=cover" : "");
      if (viewportMeta.content !== content) viewportMeta.content = content;
    }
    function resizePlayer(expanded) {
      const wasExpanded = document.body.classList.contains("expanded");
      document.documentElement.classList.toggle("expanded", expanded);
      document.body.classList.toggle("expanded", expanded);
      syncViewportFit();
      const labelText = expanded ? "Keluar layar penuh" : "Layar penuh";
      expand.querySelector("span").textContent = expanded ? "Perkecil" : "Layar penuh";
      expand.setAttribute("aria-label", labelText);
      expand.title = labelText;
      for (const el of document.querySelectorAll("header,footer,#results,#more,#comments")) el.inert = expanded || standalone;
      if (wasExpanded && !expanded && active && !player.hidden &&
          (!document.activeElement || document.activeElement === document.body || document.activeElement === exitFullscreen)) {
        expand.focus({preventScroll:true});
      }
    }
    function shrink() {
      if (fullscreenTarget() === player) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        try { exit?.call(document)?.catch?.(() => {}); } catch {}
      }
      resizePlayer(false);
    }
    const syncFullscreen = () => resizePlayer(fullscreenTarget() === player);
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
    expand.onclick = async () => {
      if (document.body.classList.contains("expanded")) return shrink();
      if (document.fullscreenEnabled && player.requestFullscreen) {
        try {
          await player.requestFullscreen();
          resizePlayer(true);
          return;
        } catch {}
      } else if (player.webkitRequestFullscreen) {
        try {
          player.webkitRequestFullscreen();
          resizePlayer(true);
          return;
        } catch {}
      }
      // Beberapa peramban seluler hanya mendukung layar penuh untuk video.
      resizePlayer(true);
    };
    if (exitFullscreen) exitFullscreen.onclick = shrink;
    function shareURL(item) {
      const base = location.protocol === "file:"
        ? "https://yuksinau.web.id/"
        : location.origin + location.pathname;
      return base + mediaRoute(item);
    }
    function resetShareFeedback() {
      clearTimeout(shareTimer);
      shareTimer = 0;
      share?.classList.remove("copied");
      if (shareStatus) {
        shareStatus.hidden = true;
        shareStatus.textContent = "";
      }
    }
    function showShareFeedback(message) {
      clearTimeout(shareTimer);
      share?.classList.add("copied");
      if (shareStatus) {
        shareStatus.textContent = message;
        shareStatus.hidden = false;
      }
      shareTimer = setTimeout(resetShareFeedback, 2200);
    }
    async function copyText(text) {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch {}
      }
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;opacity:0;pointer-events:none";
      document.body.append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch {}
      area.remove();
      return ok;
    }
    if (share) {
      share.onclick = async () => {
        if (!active) return;
        const url = shareURL(active);
        const title = active.judul + " · yuksinau";
        const text = active.deskripsi
          ? active.judul + " — " + active.deskripsi
          : "Mainkan " + active.judul + " di yuksinau";
        const preferNativeShare = Boolean(navigator.share) &&
          (matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
        if (preferNativeShare) {
          try {
            await navigator.share({title, text, url});
            return;
          } catch (err) {
            if (err?.name === "AbortError") return;
          }
        }
        const copied = await copyText(url);
        showShareFeedback(copied ? "Tautan media disalin!" : "Gagal menyalin tautan");
      };
    }
    function play(item, isStandalone = false) {
      if (active === item && standalone === isStandalone) return;
      if (active && active !== item) shrink();
      if (isStandalone && document.body.classList.contains("expanded")) shrink();
      resetShareFeedback();
      const sameItem = active === item && Boolean(item);
      active = item;
      standalone = Boolean(item && isStandalone);
      if (!sameItem) started = false;
      const playing = Boolean(item);
      document.documentElement.classList.toggle("standalone", standalone);
      document.body.classList.toggle("standalone", standalone);
      syncViewportFit();
      document.body.classList.toggle("viewing", playing);
      $("return").hidden = player.hidden = !playing;
      $("tagline").hidden = playing;
      $("more").hidden = true;
      document.title = item ? item.judul + " · yuksinau" : originalTitle;
      if (standaloneHome) {
        standaloneHome.href = item?.jenis === "tool" ? "#tool/fungsi" : "#media/usia";
      }
      for (const el of document.querySelectorAll("header,footer,#results,#more,#comments")) {
        el.inert = standalone || document.body.classList.contains("expanded");
      }
      if (!item) {
        $("stage").replaceChildren();
        if (openTab) openTab.removeAttribute("href");
        window.yuksinauComments?.close();
        return;
      }
      $("media-name").textContent = item.judul;
      if (openTab) openTab.href = standaloneRoute(item);
      if (!sameItem) {
        $("stage").replaceChildren();
        const frame = document.createElement("iframe");
        frame.title = item.judul;
        frame.allow = "autoplay; fullscreen";
        frame.src = source(item);
        $("stage").append(frame);
      }
      if (standalone) {
        window.yuksinauComments?.close();
      } else {
        window.yuksinauComments?.open(decodeURIComponent(mediaRoute(item).slice(6)));
        $("media-name").focus({preventScroll:true});
      }
      window.scrollTo(0, 0);
    }
    window.addEventListener("message", event => {
      const frame = $("stage").querySelector("iframe");
      if (!active || started || !frame || event.source !== frame.contentWindow ||
          event.origin !== location.origin || location.origin === "null" ||
          event.data?.type !== "yuksinau:play-start" ||
          !counted(active)) return;
      started = true;
      reportPlay(active);
    });
    const menu = $("menu");
    const search = $("q");
    const motion = $("motion");
    const updateScenery = scenery();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let paused = false;
    try { paused = localStorage.getItem("yuksinau-pause") === "1"; } catch {}
    const observer = "IntersectionObserver" in window && new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle("visible", entry.isIntersecting);
      }
    });
    function refreshMotion() {
      const enabled = !paused && !document.hidden && !reduced.matches;
      $("results").classList.toggle("playing", enabled);
      $("ornaments").classList.toggle("moving", enabled && !active);
      updateScenery(enabled && !active);
      motion.hidden = reduced.matches || (active && !$("results").querySelector(".preview:not(.fallback)"));
      motion.classList.toggle("paused", paused);
      motion.textContent = paused ? "Putar animasi" : "Jeda animasi";
    }
    document.addEventListener("visibilitychange", refreshMotion);
    reduced.addEventListener("change", refreshMotion);
    motion.onclick = () => {
      paused = !paused;
      try { localStorage.setItem("yuksinau-pause", paused ? "1" : "0"); } catch {}
      refreshMotion();
    };
    // yuksinau cms v1
    const items = ITEMS.filter(i => !i.tersembunyi && validURL(i.url, i.jenis))
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    function render(matches) {
      if (observer) observer.disconnect();
      $("results").replaceChildren(...matches.map(card));
      for (const preview of $("results").querySelectorAll(".preview")) {
        if (observer) observer.observe(preview);
        else preview.classList.add("visible");
      }
      refreshMotion();
    }
    function show() {
      if (active) return;
      const q = search.value.trim().toLowerCase();
      const matches = list.filter(i => (!selected || i.tags.includes(selected)) &&
        (!topic || i.tags.includes(topic)) &&
        [i.judul, i.deskripsi, ...i.tags.map(label)].some(text => text.toLowerCase().includes(q)));
      render(matches);
      if (!matches.length) {
        const empty = make("div", "");
        empty.className = "empty";
        const reset = make("button", "Atur ulang pencarian");
        reset.onclick = () => {
          search.value = "";
          choose("", "");
          search.focus();
        };
        empty.append(make("p", "Belum ada yang cocok."), reset);
        $("results").append(empty);
      }
    }
    function route(filter, topic) {
      const base = type === "tool" ? "tool/fungsi" : "media/usia";
      let hash = base;
      if (filter) {
        const [group, value] = filter.split(":");
        hash = type + "/" + group + "/" + encodeURIComponent(value);
      }
      if (topic) hash += "?topik=" + encodeURIComponent(topic.slice(6));
      return "#" + hash;
    }
    function choose(filter, topic) {
      const next = route(filter, topic);
      if (location.hash === next) sync();
      else location.hash = next;
    }
    function setPanel(open) {
      $("filter").setAttribute("aria-expanded", String(open));
      $("filters").hidden = !open;
      if (open) menu.open = false;
    }
    function filterButton(tag, active, action) {
      const button = make("button", tag ? label(tag) : "Semua");
      button.setAttribute("aria-pressed", String(active));
      button.onclick = action;
      return button;
    }
    function sync() {
      const [path, params] = location.hash.slice(1).split("?");
      const [tab, mode, raw] = path.split("/");
      const cleanHash = "#" + path.replace(/\/$/, "");
      const isStandalone = tab === "penuh";
      const current = (tab === "main" || isStandalone) &&
        items.find(i => (isStandalone ? standaloneRoute(i) : mediaRoute(i)) === cleanHash);
      const previous = active;
      play(current || null, Boolean(current && isStandalone));
      const tool = current ? current.jenis === "tool" : tab === "tool";
      const keys = tool ? ["fungsi"] : ["usia", "jenjang"];
      if (type && type !== (tool ? "tool" : "media")) search.value = "";
      type = tool ? "tool" : "media";
      search.placeholder = tool ? "Cari tools AI" : "Cari media belajar";
      search.setAttribute("aria-label", search.placeholder);
      $("results").setAttribute("aria-label", tool ? "Tools AI" : "Media belajar");
      list = items.filter(i => i.jenis === type);
      document.body.dataset.size = String(list.length || 1);
      const tags = tagsOf(list);
      let value = "";
      try { value = decodeURIComponent(raw || ""); } catch {}
      selected = keys.includes(mode) && tags.includes(mode + ":" + value) ? mode + ":" + value : "";
      for (const a of document.querySelectorAll("nav a")) {
        if (a.hash.startsWith("#" + type + "/")) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      }
      if (current) {
        setPanel(false);
        menu.open = false;
        if (isStandalone) {
          $("more").hidden = true;
          $("results").replaceChildren();
          return;
        }
        const others = list.filter(i => i.url !== current.url);
        $("more").textContent = tool ? "Tools lainnya" : "Media belajar lainnya";
        $("more").hidden = !others.length;
        $("results").setAttribute("aria-label", $("more").textContent);
        render(others);
        return;
      }
      // Tombol kembali mengarah ke katalog (dan filter) terakhir yang dibuka.
      $("return").href = tab === "media" || tab === "tool" ? location.hash : tool ? "#tool/fungsi" : "#media/usia";
      const filters = $("filters");
      filters.replaceChildren();
      setPanel(false);
      for (const key of keys) {
        const options = sorted(tags, key);
        if (!options.length) continue;
        const group = make("fieldset", "");
        group.append(make("legend", {usia:"Usia", jenjang:"Jenjang pendidikan", fungsi:"Fungsi"}[key]));
        for (const tag of options) {
          group.append(filterButton(tag, selected === tag, () => {
            $("filter").focus({preventScroll:true});
            choose(tag === selected ? "" : tag, topic);
          }));
        }
        filters.append(group);
      }
      $("filter").hidden = !filters.childElementCount;
      $("clear").hidden = !selected;
      $("clear").textContent = selected ? label(selected) : "";
      $("clear").setAttribute("aria-label", "Hapus filter " + label(selected));
      $("clear").onclick = () => {
        $("filter").focus({preventScroll:true});
        choose("", topic);
      };
      const topics = $("topics");
      const restore = topics.contains(document.activeElement);
      const available = tool ? [] : sorted(tags, "topik");
      const requested = "topik:" + (new URLSearchParams(params).get("topik") || "");
      topics.hidden = available.length < 2;
      topic = !topics.hidden && available.includes(requested) ? requested : "";
      topics.replaceChildren();
      if (!topics.hidden) {
        for (const tag of ["", ...available]) {
          const button = filterButton(tag, tag === topic, () => choose(selected, tag));
          topics.append(button);
          if (restore && topic === tag) button.focus({preventScroll:true});
        }
      }
      show();
      if (previous) {
        const link = [...$("results").querySelectorAll("a")].find(a => a.hash === mediaRoute(previous));
        (link || search).focus({preventScroll:true});
      }
    }
    $("filter").onclick = () => setPanel($("filters").hidden);
    menu.addEventListener("toggle", () => { if (menu.open) setPanel(false); });
    for (const link of document.querySelectorAll(".bar a:not(#return)")) {
      link.onclick = e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        menu.open = false;
        search.value = "";
        if (location.hash === link.hash) sync();
        else location.hash = link.hash;
        menu.querySelector("summary").focus({preventScroll:true});
      };
    }
    document.addEventListener("click", e => {
      if (!menu.contains(e.target)) menu.open = false;
    });
    document.addEventListener("focusin", e => {
      if (!menu.contains(e.target)) menu.open = false;
    });
    search.oninput = show;
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && document.body.classList.contains("expanded")) return shrink();
      if (e.key === "Escape" && menu.open) {
        menu.open = false;
        menu.querySelector("summary").focus();
      } else if (e.key === "Escape" && !$("filters").hidden) {
        setPanel(false);
        $("filter").focus();
      }
      if (!active && e.key === "/" && !e.ctrlKey && !e.altKey && !e.metaKey && e.target !== search) {
        e.preventDefault();
        search.focus();
      }
    });
    window.addEventListener("hashchange", sync);
    sync();
    loadPlays();
  }
  function editor() {
    const form = $("editor");
    const now = new Date();
    $("tanggal").value = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const tags = tagsOf(ITEMS);
    for (const key of new Set(tags.map(t => t.split(":")[0]))) {
      const group = document.createElement("fieldset");
      group.append(make("legend", capital(key)));
      for (const tag of sorted(tags, key)) {
        const box = document.createElement("input");
        box.type = "checkbox";
        box.value = tag;
        const option = make("label", label(tag));
        option.prepend(box);
        group.append(option);
      }
      $("groups").append(group);
    }
    const read = id => $(id).value.trim();
    const reset = event => {
      $("output").hidden = true;
      $("status").textContent = "";
      $("url").placeholder = read("jenis") === "media" ? "/kebun-huruf/" : "https://contoh.id";
      for (const box of form.querySelectorAll('input[type="checkbox"]')) {
        box.disabled = read("jenis") === "media" && box.value.startsWith("fungsi:");
        if (box.disabled) box.checked = false;
      }
      for (const id of ["judul","url","baru"]) {
        if (event && event.target.id !== id && event.target.id !== "jenis") continue;
        $(id).removeAttribute("aria-invalid");
        $(id + "-err").textContent = "";
      }
    };
    form.oninput = reset;
    reset();
    form.onsubmit = event => {
      event.preventDefault();
      reset();
      const jenis = read("jenis");
      const extra = read("baru") ? read("baru").split(",").map(s => s.trim()) : [];
      function error(id, message) {
        $(id).setAttribute("aria-invalid", "true");
        $(id + "-err").textContent = message;
      }
      if (!read("judul")) error("judul", "isi judul terlebih dahulu.");
      if (!validURL(read("url"), jenis)) error("url", jenis === "media"
        ? "isi alamat media, misalnya /kebun-huruf/." : "isi alamat lengkap seperti https://contoh.id atau path /nama/.");
      if (extra.some(t => !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*\+?$/.test(t))) {
        error("baru", "periksa format tag, misalnya topik:literasi.");
      } else if (jenis === "media" && extra.some(t => t.startsWith("fungsi:"))) {
        error("baru", "tag fungsi hanya untuk Tools AI.");
      }
      const invalid = form.querySelector('[aria-invalid="true"]');
      if (invalid) return invalid.focus();
      const checked = [...form.querySelectorAll("input:checked")].map(el => el.value);
      const item = {
        judul: read("judul"), deskripsi: read("deskripsi"), url: read("url"), jenis,
        tags: [...new Set([...checked, ...extra])], ikon: read("ikon"), tanggal: read("tanggal")
      };
      const fields = Object.entries(item).map(([key, value]) => {
        const js = Array.isArray(value) ? "[" + value.map(t => JSON.stringify(t)).join(", ") + "]" : JSON.stringify(value);
        return "    " + key + ": " + js;
      });
      $("code").textContent = "  {\n" + fields.join(",\n") + "\n  },";
      $("output").hidden = false;
      $("code").focus();
    };
    $("copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText($("code").textContent);
        $("status").textContent = "kode tersalin.";
      } catch {
        const range = document.createRange();
        range.selectNodeContents($("code"));
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        $("status").textContent = "kode dipilih. gunakan perintah salin di perangkatmu.";
      }
    };
  }
  if ($("editor")) editor();
  else catalog();
})();
