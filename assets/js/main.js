(() => {
  const toggle = document.querySelector(".nav-toggle");
  const panel = document.getElementById("site-nav");

  if (toggle && panel) {
    const setOpen = (open) => {
      panel.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Tutup" : "Menu";
    };

    toggle.addEventListener("click", () => {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    panel.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
  }

  const form = document.getElementById("form-komplain");

  if (form) {
    const status = form.querySelector(".form-status");
    const target = "sdm.unismuh@unismuh.ac.id";

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      form.classList.add("was-validated");

      if (!form.checkValidity()) {
        status.textContent = "Lengkapi kolom yang wajib diisi dengan benar.";
        const firstInvalid = form.querySelector(":invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const data = new FormData(form);
      const subject = `Komplain atau saran dari ${data.get("nama")}`;
      const body = [
        `Nama: ${data.get("nama")}`,
        `Email: ${data.get("email")}`,
        `Telp/WhatsApp: ${data.get("telp") || "-"}`,
        "",
        data.get("pesan"),
      ].join("\n");

      window.location.href =
        `mailto:${target}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      status.textContent =
        `Aplikasi email Anda akan terbuka dengan pesan yang sudah terisi. Kirim dari sana. Jika tidak terbuka, kirim langsung ke ${target}.`;
    });
  }

  const slideBox = document.querySelector("[data-slides]");

  if (slideBox) {
    const list = JSON.parse(slideBox.dataset.slides);
    const nodes = [slideBox.querySelector("img")];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hero = slideBox.closest(".hero-photo");
    let current = 0;
    let pending = -1;
    let timer = null;
    let held = false;
    let zoom = null;
    const hold = 3500;
    const fade = 900;

    const startZoom = (img) => img.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.15)" }],
      { duration: hold + fade, easing: "linear", fill: "forwards" },
    );

    // Gambar berikutnya baru dibuat saat dibutuhkan agar halaman tidak memuat semua foto sekaligus.
    const ensure = (i) => {
      if (!nodes[i]) {
        const img = new Image();
        img.alt = "";
        img.width = list[i].w;
        img.height = list[i].h;
        img.decoding = "async";
        img.setAttribute("aria-hidden", "true");
        img.src = list[i].src;
        slideBox.appendChild(img);
        nodes[i] = img;
      }
      return nodes[i];
    };

    const go = (i) => {
      if (i === current || pending === i) return;
      const target = ensure(i);
      const swap = () => {
        pending = -1;
        const old = nodes[current];
        const from = getComputedStyle(old).transform;
        const oldZoom = zoom;
        old.classList.remove("is-active");
        old.classList.add("is-leaving");
        target.classList.add("is-active");
        current = i;
        zoom = startZoom(target);
        // Foto lama membesar lalu memudar, membuka foto baru di bawahnya.
        const leave = old.animate(
          [{ transform: from, opacity: 1 }, { transform: "scale(1.35)", opacity: 0 }],
          { duration: fade, easing: "ease-in" },
        );
        oldZoom?.cancel();
        leave.onfinish = () => old.classList.remove("is-leaving");
        ensure((i + 1) % list.length);
      };
      if (target.complete && target.naturalWidth) {
        swap();
      } else {
        pending = i;
        target.addEventListener("load", swap, { once: true });
      }
    };

    const stop = () => {
      clearInterval(timer);
      timer = null;
    };

    const play = () => {
      stop();
      const moving = !reduce.matches && !held && !document.hidden;
      if (reduce.matches) zoom?.cancel();
      else if (!moving) zoom?.pause();
      else if (zoom?.playState === "paused") zoom.play();
      if (moving) {
        timer = setInterval(() => go((current + 1) % list.length), hold);
      }
    };

    hero.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") { held = true; play(); }
    });
    hero.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") { held = false; play(); }
    });
    hero.addEventListener("focusin", (event) => {
      if (event.target.matches(":focus-visible")) { held = true; play(); }
    });
    hero.addEventListener("focusout", () => { held = false; play(); });

    document.addEventListener("visibilitychange", play);
    reduce.addEventListener("change", play);

    if (!reduce.matches) {
      window.addEventListener("load", () => ensure(1));
      zoom = startZoom(nodes[0]);
    }
    play();
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canAnimate = "IntersectionObserver" in window && !reduceMotion;

  // Angka menghitung cepat dari 0 ke nilai asli; pembaca layar hanya mendengar nilai asli.
  const numbers = document.querySelectorAll("[data-count]");

  if (numbers.length && canAnimate) {
    const values = new Map();

    const restore = (el) => {
      el.textContent = values.get(el);
      values.delete(el);
    };

    const countUp = (el) => {
      const value = values.get(el);
      const shown = el.lastElementChild;
      const began = performance.now();
      const tick = (now) => {
        if (!values.has(el)) return;
        const progress = Math.min(Math.max((now - began) / 800, 0), 1);
        if (progress === 1) {
          restore(el);
          el.classList.add("is-revealed");
          return;
        }
        const eased = 1 - (1 - progress) ** 2;
        shown.textContent = value.replace(/\d+/g, (run) => Math.round(run * eased));
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const watcher = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.intersectionRatio < 0.6) return;
        watcher.unobserve(entry.target);
        if (values.has(entry.target)) countUp(entry.target);
      });
    }, { threshold: 0.6 });

    numbers.forEach((el) => {
      const value = el.textContent;
      const real = document.createElement("span");
      real.className = "sr-only";
      real.textContent = value;
      const shown = document.createElement("span");
      shown.setAttribute("aria-hidden", "true");
      shown.textContent = value.replace(/\d+/g, "0");
      values.set(el, value);
      el.replaceChildren(real, shown);
      watcher.observe(el);
    });

    window.addEventListener("beforeprint", () => [...values.keys()].forEach(restore));
  }

  const charts = document.querySelectorAll(".chart-block");

  if (charts.length && canAnimate) {
    const grower = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-grown");
        grower.unobserve(entry.target);
      });
    }, { threshold: 0.4 });

    charts.forEach((chart) => {
      chart.classList.add("will-grow");
      grower.observe(chart);
    });
  }

  const search = document.getElementById("cari-unit");

  if (search) {
    const rows = [...document.querySelectorAll(".table-wrap tbody tr")];
    const result = document.getElementById("cari-status");
    const total = new Set(rows.map((row) => row.cells[1].textContent)).size;

    search.addEventListener("input", () => {
      const query = search.value.trim().toLowerCase();
      const found = new Set();
      rows.forEach((row) => {
        const name = row.cells[1].textContent;
        row.hidden = !name.toLowerCase().includes(query);
        if (!row.hidden) found.add(name);
      });

      if (!query) {
        result.textContent = "";
      } else if (!found.size) {
        result.textContent = `Tidak ada unit kerja yang cocok dengan "${search.value.trim()}". Coba kata lain.`;
      } else {
        result.textContent = `${found.size} dari ${total} unit kerja ditampilkan. Baris total tetap menghitung semua unit.`;
      }
    });
  }

  const board = document.querySelector("[data-news-board]");

  if (board) {
    const newsApi = "https://news.unismuh.ac.id/wp-json/wp/v2/posts?per_page=4&_embed=wp:featuredmedia,wp:term&_fields=date,title,link,excerpt,_links,_embedded";
    const feature = board.querySelector(".news-feature");
    const side = board.querySelector(".news-side");
    const sdmList = board.querySelector('[data-news="sdm"]');
    const webList = board.querySelector('[data-news="unismuh"]');
    const status = board.querySelector(".news-status");
    const webLimit = 4 - Math.min(sdmList.children.length, 2);
    let active = null;
    let loaded = "";
    let hovering = false;
    let focused = false;
    let visible = !("IntersectionObserver" in window);

    const items = () => [...board.querySelectorAll(".news-item:not([hidden])")];
    const trim = () => {
      [...sdmList.children].forEach((el, i) => { el.hidden = i >= 2; });
      [...webList.children].forEach((el, i) => { el.hidden = i >= webLimit; });
    };
    const sync = () => board.classList.toggle("is-paused", hovering || focused || !visible);

    const show = (item) => {
      if (!item) return;
      active?.classList.remove("is-active", "is-running");
      active = item;

      const link = item.querySelector("h4 a");
      const thumb = item.querySelector("img");
      const fromSdm = item.parentElement === sdmList;
      const source = feature.querySelector(".news-source");
      source.textContent = fromSdm ? "Berita SDM" : "news.unismuh.ac.id";
      source.classList.toggle("news-source--sdm", fromSdm);
      feature.querySelector("img").src = thumb.dataset.large || thumb.src;
      feature.querySelector(".news-meta").replaceChildren(item.querySelector("time").cloneNode(true));
      const title = feature.querySelector("h3 a");
      title.textContent = link.textContent;
      title.href = link.href;
      title.target = link.target;
      const excerpt = feature.querySelector(".news-excerpt");
      excerpt.textContent = item.dataset.excerpt || "";
      excerpt.hidden = !item.dataset.excerpt;

      item.classList.add("is-active");
      if (reduceMotion) return;
      feature.classList.remove("is-swapping");
      void feature.offsetWidth;
      feature.classList.add("is-swapping");
      item.classList.add("is-running");
    };

    // Teks dari luar diubah jadi teks biasa, dan hanya alamat web berita Unismuh yang diterima.
    const plain = (html) => new DOMParser().parseFromString(html, "text/html").body.textContent.trim();
    const trusted = (url) => typeof url === "string" && url.startsWith("https://news.unismuh.ac.id/");
    const make = (tag, props) => Object.assign(document.createElement(tag), props);

    const build = (post) => {
      const media = post._embedded?.["wp:featuredmedia"]?.[0];
      const sizes = media?.media_details?.sizes || {};
      const pick = (...urls) => urls.find(trusted) || "assets/img/kampus-hero.webp";
      const img = make("img", {
        src: pick(sizes.medium?.source_url, media?.source_url),
        width: 300,
        height: 225,
        loading: "lazy",
        alt: "",
      });
      img.dataset.large = pick(sizes.large?.source_url, sizes.medium_large?.source_url, media?.source_url);

      const day = post.date.slice(0, 10);
      const [y, m, d] = day.split("-").map(Number);
      const time = make("time", {
        dateTime: day,
        textContent: new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date(y, m - 1, d)),
      });
      const category = plain(post._embedded?.["wp:term"]?.[0]?.[0]?.name || "");
      const meta = make("p", { className: "news-meta" });
      meta.append(category && category !== "Uncategorized" ? `${category} \u00b7 ` : "", time);

      const heading = make("h4", {});
      heading.append(make("a", { href: post.link, target: "_blank", rel: "noopener", textContent: plain(post.title.rendered) }));
      const text = make("div", {});
      text.append(meta, heading);

      const article = make("article", { className: "news-item" });
      article.dataset.excerpt = plain(post.excerpt.rendered)
        .replace(/^UNISMUH\.AC\.ID,\s*[A-Z ]+?\s*[\u2013\u2014-]\s*/, "")
        .replace(/\s*\[\u2026\]$/, "\u2026");
      article.append(img, text);
      return article;
    };

    const load = async () => {
      try {
        const response = await fetch(newsApi, { credentials: "omit", signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error(response.status);
        const posts = (await response.json()).filter((post) => trusted(post.link));
        if (!posts.length) throw new Error("kosong");
        status.textContent = "";
        const key = posts.map((post) => post.link).join();
        if (key === loaded) return;
        loaded = key;
        const keep = sdmList.contains(active) ? active : null;
        webList.replaceChildren(...posts.map(build));
        trim();
        show(keep || items()[0]);
      } catch {
        status.textContent = loaded
          ? "Pembaruan gagal. Menampilkan berita terakhir yang berhasil dimuat."
          : "Berita terbaru belum bisa dimuat. Menampilkan berita tersimpan.";
      }
    };

    board.addEventListener("animationend", (event) => {
      if (event.animationName !== "news-progress") return;
      const all = items();
      show(all[(all.indexOf(active) + 1) % all.length]);
    });

    const choose = (event) => {
      const item = event.target.closest(".news-item");
      if (item && item !== active) show(item);
    };
    side.addEventListener("pointerover", (event) => {
      if (event.pointerType === "mouse") choose(event);
    });
    side.addEventListener("focusin", choose);

    board.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") { hovering = true; sync(); }
    });
    board.addEventListener("pointerleave", () => { hovering = false; sync(); });
    board.addEventListener("focusin", (event) => {
      if (event.target.matches(":focus-visible")) { focused = true; sync(); }
    });
    board.addEventListener("focusout", () => { focused = false; sync(); });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }, { threshold: 0.25 }).observe(board);
    }

    trim();
    sync();
    show(items()[0]);
    status.textContent = "Memuat berita terbaru...";
    load();
    setInterval(load, 10 * 60 * 1000);
  }

  // Dokumen PDF dan gambar dibuka di jendela dalam halaman, jadi pengunjung tidak keluar dari situs.
  if (document.querySelector("[data-viewer]") && typeof HTMLDialogElement === "function") {
    const dialog = document.createElement("dialog");
    dialog.className = "viewer";
    dialog.setAttribute("aria-labelledby", "viewer-title");
    dialog.innerHTML = `
      <div class="viewer-bar">
        <h2 class="viewer-title" id="viewer-title"></h2>
        <div class="viewer-actions">
          <a class="btn btn--outline viewer-download" download>Unduh</a>
          <button class="btn btn--solid viewer-close" type="button" autofocus>Kembali ke situs</button>
        </div>
      </div>
      <div class="viewer-body"></div>
      <div class="viewer-nav" hidden>
        <button class="btn btn--outline viewer-prev" type="button">Sebelumnya</button>
        <span class="viewer-count" aria-live="polite"></span>
        <button class="btn btn--outline viewer-next" type="button">Berikutnya</button>
      </div>`;
    document.body.appendChild(dialog);

    const body = dialog.querySelector(".viewer-body");
    let items = [];
    let index = 0;
    let opener = null;
    let pushed = false;

    const render = () => {
      const link = items[index];
      const title = link.dataset.title || "Dokumen";
      dialog.querySelector(".viewer-title").textContent = title;
      dialog.querySelector(".viewer-download").href = link.href;
      body.replaceChildren();

      if (link.dataset.viewer === "pdf") {
        if (navigator.pdfViewerEnabled === false) {
          const note = document.createElement("p");
          note.className = "viewer-note";
          note.textContent = "Peramban ini tidak menampilkan PDF di dalam halaman. Pakai tombol Unduh, lalu kembali ke situs ini.";
          body.append(note);
        } else {
          const frame = document.createElement("iframe");
          frame.title = title;
          frame.src = link.href;
          body.append(frame);
        }
      } else {
        const thumb = link.querySelector("img");
        const img = document.createElement("img");
        img.alt = thumb ? thumb.alt : title;
        img.src = link.href;
        body.append(img);
      }

      dialog.querySelector(".viewer-nav").hidden = items.length < 2;
      dialog.querySelector(".viewer-count").textContent = `${index + 1} dari ${items.length}`;
    };

    const step = (delta) => {
      index = (index + delta + items.length) % items.length;
      render();
    };

    const open = (link) => {
      const group = link.dataset.group;
      items = group ? [...document.querySelectorAll(`[data-viewer][data-group="${group}"]`)] : [link];
      index = items.indexOf(link);
      opener = link;
      render();
      if (!dialog.open) {
        dialog.showModal();
        document.documentElement.classList.add("viewer-open");
        history.pushState({ viewer: true }, "");
        pushed = true;
      }
    };

    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[data-viewer]");
      if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      open(link);
    });

    // Event close datang terlambat, jadi pembersihan dijalankan langsung dan aman diulang.
    const finish = () => {
      if (dialog.open) return;
      document.documentElement.classList.remove("viewer-open");
      body.replaceChildren();
      if (pushed) {
        pushed = false;
        history.back();
      }
      if (opener) opener.focus();
    };

    const hide = () => {
      if (dialog.open) dialog.close();
      finish();
    };

    dialog.querySelector(".viewer-close").addEventListener("click", hide);
    dialog.querySelector(".viewer-prev").addEventListener("click", () => step(-1));
    dialog.querySelector(".viewer-next").addEventListener("click", () => step(1));

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) hide();
    });

    const isPdf = () => items[index].dataset.viewer === "pdf";

    dialog.addEventListener("keydown", (event) => {
      if (items.length < 2 || isPdf()) return;
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    });

    // Tombol Kembali di peramban atau ponsel menutup jendela ini, bukan keluar dari situs.
    window.addEventListener("popstate", () => {
      if (dialog.open) {
        pushed = false;
        hide();
      }
    });

    // Escape menutup jendela lewat bawaan peramban, lalu event ini yang membersihkan.
    dialog.addEventListener("close", finish);
  }
})();
