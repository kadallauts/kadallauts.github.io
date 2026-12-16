(() => {
  const section = document.getElementById("comments");
  const apiURL = (document.querySelector('meta[name="yuksinau-comments"]')?.content || "").replace(/\/$/, "");
  if (!section || !apiURL) return;

  const fmtDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  let currentSlug = "";
  let controller = null;
  let built = false;
  let els = {};

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeChevron() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "m6 9 6 6 6-6");
    svg.append(path);
    return svg;
  }

  function buildUI() {
    if (built) return;
    built = true;

    const box = el("details", "cm-box");

    const toggle = el("summary", "cm-toggle");
    const titleWrap = el("span", "cm-title-wrap");
    const title = el("h2", "", "Komentar");
    title.id = "comments-title";
    const count = el("span", "cm-count", "");
    titleWrap.append(title, count);

    const action = el("span", "cm-action");
    action.append(
      el("span", "cm-show", "Tampilkan komentar"),
      el("span", "cm-hide", "Sembunyikan"),
      makeChevron()
    );
    toggle.append(titleWrap, action);

    const panel = el("div", "cm-panel");
    const form = el("form", "cm-form");

    const nameInput = document.createElement("input");
    nameInput.id = "cm-author";
    nameInput.type = "text";
    nameInput.name = "author_name";
    nameInput.maxLength = 40;
    nameInput.required = true;
    nameInput.autocomplete = "nickname";
    nameInput.placeholder = "Nama";
    nameInput.setAttribute("aria-label", "Nama");

    // Honeypot anti-spam
    const hpWrap = el("div", "cm-hp");
    hpWrap.setAttribute("aria-hidden", "true");
    const hpInput = document.createElement("input");
    hpInput.type = "text";
    hpInput.name = "website";
    hpInput.tabIndex = -1;
    hpInput.autocomplete = "off";
    hpWrap.append(hpInput);

    const bodyInput = document.createElement("textarea");
    bodyInput.id = "cm-body";
    bodyInput.name = "body";
    bodyInput.rows = 3;
    bodyInput.minLength = 3;
    bodyInput.maxLength = 600;
    bodyInput.required = true;
    bodyInput.placeholder = "Tulis komentar atau saran...";
    bodyInput.setAttribute("aria-label", "Komentar");

    const foot = el("div", "cm-foot");
    const submit = el("button", "cm-submit", "Komentar");
    submit.type = "submit";
    const note = el("p", "cm-note", "Komentar akan tampil setelah disetujui admin.");
    foot.append(submit, note);

    const status = el("p", "cm-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.hidden = true;

    form.append(nameInput, hpWrap, bodyInput, foot, status);

    const list = el("div", "cm-list");

    panel.append(form, list);
    box.append(toggle, panel);
    section.replaceChildren(box);
    els = { box, count, form, nameInput, hpInput, bodyInput, submit, status, list };

    form.addEventListener("submit", handleSubmit);
  }

  function showStatus(msg, ok) {
    if (!msg) {
      els.status.hidden = true;
      els.status.textContent = "";
      return;
    }
    els.status.textContent = msg;
    els.status.className = "cm-status " + (ok ? "ok" : "err");
    els.status.hidden = false;
  }

  function renderComments(comments) {
    const n = comments.length;
    els.count.textContent = n ? "(" + n + ")" : "";
    els.list.replaceChildren();

    if (!n) {
      els.list.append(el("p", "cm-state", "Belum ada komentar."));
      return;
    }

    for (const c of comments) {
      const item = el("article", "cm-item");

      const top = el("div", "cm-item-top");
      const time = el("time", "cm-time", fmtDate.format(new Date(c.created_at)));
      time.dateTime = new Date(c.created_at).toISOString();
      top.append(el("span", "cm-author", c.author_name), time);

      const body = el("p", "cm-body", c.body);
      item.append(top, body);

      if (c.admin_reply) {
        const reply = el("div", "cm-reply");
        reply.append(
          el("div", "cm-reply-head", "Admin YukSinau"),
          el("p", "cm-reply-body", c.admin_reply)
        );
        item.append(reply);
      }

      els.list.append(item);
    }
  }

  async function loadComments(slug) {
    if (controller) controller.abort();
    controller = new AbortController();
    const signal = controller.signal;

    els.count.textContent = "";
    els.list.replaceChildren(el("p", "cm-state", "Memuat komentar…"));

    try {
      const res = await fetch(apiURL + "?slug=" + encodeURIComponent(slug), { signal });
      if (!res.ok) throw new Error("Gagal memuat komentar");
      const data = await res.json();
      if (slug !== currentSlug) return;
      renderComments(Array.isArray(data.comments) ? data.comments : []);
    } catch (err) {
      if (err && err.name === "AbortError") return;
      if (slug !== currentSlug) return;
      els.list.replaceChildren(el("p", "cm-state", "Komentar belum dapat dimuat."));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!currentSlug) return;
    showStatus("", false);

    const author = els.nameInput.value.trim();
    const body = els.bodyInput.value.trim();

    if (author.length < 1) {
      showStatus("Isi nama dulu ya.", false);
      els.nameInput.focus();
      return;
    }
    if (body.length < 3) {
      showStatus("Tulis komentar minimal 3 karakter ya.", false);
      els.bodyInput.focus();
      return;
    }

    els.submit.disabled = true;
    els.submit.textContent = "Mengirim…";
    try {
      const res = await fetch(apiURL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: currentSlug,
          author_name: author,
          category: "komentar",
          body,
          website: els.hpInput.value,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Komentar gagal dikirim. Coba lagi ya.");
      }
      els.bodyInput.value = "";
      showStatus(
        data.message || "Terima kasih! Komentarmu akan tampil setelah disetujui admin.",
        true
      );
    } catch (err) {
      showStatus(err instanceof Error ? err.message : "Komentar gagal dikirim.", false);
    } finally {
      els.submit.disabled = false;
      els.submit.textContent = "Komentar";
    }
  }

  window.yuksinauComments = {
    open(slug) {
      buildUI();
      const nextSlug = String(slug || "").trim().toLowerCase();
      section.hidden = !nextSlug;
      if (!nextSlug) return;
      if (currentSlug !== nextSlug) {
        currentSlug = nextSlug;
        els.box.open = false;
        showStatus("", false);
        els.bodyInput.value = "";
        loadComments(nextSlug);
      }
    },
    close() {
      currentSlug = "";
      if (controller) controller.abort();
      if (els.box) els.box.open = false;
      section.hidden = true;
    },
  };
})();
