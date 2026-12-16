(() => {
  const section = document.getElementById("comments");
  const apiURL = (document.querySelector('meta[name="yuksinau-comments"]')?.content || "").replace(/\/$/, "");
  if (!section || !apiURL) return;

  const CAT_LABELS = {
    komentar: "Komentar",
    saran: "Saran fitur",
    bug: "Lapor kendala",
  };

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

  function buildUI() {
    if (built) return;
    built = true;

    const head = el("div", "cm-head");
    const title = el("h2", "", "Komentar & Saran");
    title.id = "comments-title";
    const count = el("span", "cm-count", "0 komentar");
    head.append(title, count);

    const intro = el(
      "p",
      "cm-intro",
      "Punya ide fitur baru, saran materi, atau menemukan kendala di media ini? Tulis di sini ya!"
    );

    const form = el("form", "cm-form");
    form.noValidate = false;

    const cats = el("fieldset", "cm-cats");
    cats.append(el("legend", "", "Jenis pesan"));
    for (const [val, lbl] of Object.entries(CAT_LABELS)) {
      const wrap = el("label", "cm-cat");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "category";
      radio.value = val;
      if (val === "komentar") radio.checked = true;
      wrap.append(radio, el("span", "", lbl));
      cats.append(wrap);
    }

    const nameField = el("div", "cm-field");
    const nameLabel = el("label", "", "Nama");
    nameLabel.htmlFor = "cm-author";
    const nameInput = document.createElement("input");
    nameInput.id = "cm-author";
    nameInput.type = "text";
    nameInput.name = "author_name";
    nameInput.maxLength = 40;
    nameInput.required = true;
    nameInput.autocomplete = "nickname";
    nameInput.placeholder = "Nama panggilan (mis. Ibu Rina atau Andi)";
    nameField.append(nameLabel, nameInput);

    // Honeypot anti-spam
    const hpWrap = el("div", "cm-hp");
    hpWrap.setAttribute("aria-hidden", "true");
    const hpInput = document.createElement("input");
    hpInput.type = "text";
    hpInput.name = "website";
    hpInput.tabIndex = -1;
    hpInput.autocomplete = "off";
    hpWrap.append(hpInput);

    const bodyField = el("div", "cm-field");
    const bodyLabel = el("label");
    bodyLabel.htmlFor = "cm-body";
    const bodyLabelText = el("span", "", "Komentar atau saran");
    const counter = el("span", "cm-counter", "0/600");
    bodyLabel.append(bodyLabelText, counter);
    const bodyInput = document.createElement("textarea");
    bodyInput.id = "cm-body";
    bodyInput.name = "body";
    bodyInput.rows = 3;
    bodyInput.minLength = 3;
    bodyInput.maxLength = 600;
    bodyInput.required = true;
    bodyInput.placeholder = "Tulis komentar, ide fitur tambahan, atau kendala yang ditemui...";
    bodyField.append(bodyLabel, bodyInput);

    const foot = el("div", "cm-foot");
    const note = el("p", "cm-note", "Komentar akan tampil setelah disetujui admin.");
    const submit = el("button", "cm-submit", "Kirim komentar");
    submit.type = "submit";
    foot.append(note, submit);

    const status = el("div", "cm-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.hidden = true;

    form.append(cats, nameField, hpWrap, bodyField, foot, status);

    const list = el("div", "cm-list");

    section.replaceChildren(head, intro, form, list);
    els = { count, form, nameInput, hpInput, bodyInput, counter, submit, status, list };

    bodyInput.addEventListener("input", () => {
      counter.textContent = bodyInput.value.length + "/600";
    });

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
    els.count.textContent = n + " komentar";
    els.list.replaceChildren();

    if (!n) {
      els.list.append(
        el("p", "cm-state", "Belum ada komentar untuk media ini. Yuk jadi yang pertama memberi masukan!")
      );
      return;
    }

    for (const c of comments) {
      const item = el("article", "cm-item");

      const top = el("div", "cm-item-top");
      const authorWrap = el("div", "cm-author-wrap");
      const initial = (c.author_name || "?").trim().charAt(0).toUpperCase() || "?";
      authorWrap.append(
        el("span", "cm-avatar", initial),
        el("span", "cm-author", c.author_name)
      );
      if (c.category && CAT_LABELS[c.category]) {
        authorWrap.append(el("span", "cm-badge " + c.category, CAT_LABELS[c.category]));
      }
      const time = el("time", "cm-time", fmtDate.format(new Date(c.created_at)));
      time.dateTime = new Date(c.created_at).toISOString();
      top.append(authorWrap, time);

      const body = el("p", "cm-body", c.body);
      item.append(top, body);

      if (c.admin_reply) {
        const reply = el("div", "cm-reply");
        reply.append(
          el("div", "cm-reply-head", "Balasan Admin YukSinau"),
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

    els.count.textContent = "…";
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
      els.count.textContent = "–";
      els.list.replaceChildren(el("p", "cm-state", "Komentar belum dapat dimuat saat ini."));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!currentSlug) return;
    showStatus("", false);

    const author = els.nameInput.value.trim();
    const body = els.bodyInput.value.trim();
    const category = els.form.querySelector('input[name="category"]:checked')?.value || "komentar";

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
          category,
          body,
          website: els.hpInput.value,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Komentar gagal dikirim. Coba lagi ya.");
      }
      els.bodyInput.value = "";
      els.counter.textContent = "0/600";
      showStatus(
        data.message || "Terima kasih! Komentarmu sudah masuk antrean moderasi dan akan tampil setelah disetujui admin.",
        true
      );
    } catch (err) {
      showStatus(err instanceof Error ? err.message : "Komentar gagal dikirim.", false);
    } finally {
      els.submit.disabled = false;
      els.submit.textContent = "Kirim komentar";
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
        showStatus("", false);
        els.bodyInput.value = "";
        els.counter.textContent = "0/600";
        const defaultRadio = els.form.querySelector('input[name="category"][value="komentar"]');
        if (defaultRadio) defaultRadio.checked = true;
        loadComments(nextSlug);
      }
    },
    close() {
      currentSlug = "";
      if (controller) controller.abort();
      section.hidden = true;
    },
  };
})();
