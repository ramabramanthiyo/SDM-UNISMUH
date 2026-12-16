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
        old.classList.remove("is-active");
        old.classList.add("is-leaving");
        target.classList.add("is-active");
        current = i;
        setTimeout(() => old.classList.remove("is-leaving"), 1400);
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
      if (!reduce.matches && !held && !document.hidden) {
        timer = setInterval(() => go((current + 1) % list.length), 6000);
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

    if (!reduce.matches) window.addEventListener("load", () => ensure(1));
    play();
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
