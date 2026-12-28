/* ==========================================================================
   KITS DE BIENVENIDA — Imagen Perfecta 7
   Lógica del sitio (estático, sin build).
   Datos: assets/js/catalogo-cataprom.js + assets/js/products.js
   ========================================================================== */
const CONFIG = {
  // Correo en copia (cc) de TODA solicitud de cotización (Sneyther Linares).
  quoteEmail: "Mercadeo@ip7.com.co",
  storageKey: "ip7_bienvenida_cart",
  pageSize: 24, // productos por tanda en "Arma tu kit"
  // WhatsApp de servicio al cliente IP7 (el que publica ip7.cataprom.com).
  whatsapp: "573008181464",
  whatsappText: "Hola, vengo del catálogo de Kits de Bienvenida y quiero cotizar.",
};

/* Asesores del desplegable "Tu asesor": al elegir uno, la solicitud se envía
   por correo a esa persona, siempre con copia a `CONFIG.quoteEmail`. `cc`
   agrega copias extra solo para ese asesor. */
const ADVISORS = [
  { id: "yanira-silva", name: "Yanira Silva", email: "ejecutivo.comercial8@ip7.com.co" },
  { id: "elizabeth-leon", name: "Elizabeth León", email: "ejecutivo.comercial5@ip7.com.co" },
  { id: "sevastian-veloza", name: "Sevastian Veloza", email: "ejecutivo.comercial3@ip7.com.co" },
  { id: "daniel-alvarez", name: "Daniel Alvarez", email: "ejecutivo.comercial4@ip7.com.co" },
  { id: "margarita-salinas", name: "Margarita Salinas", email: "margaritasalinas@ip7.com.co", cc: ["asistente.comercial@ip7.com.co"] },
  { id: "carlos-salinas", name: "Carlos Salinas", email: "carlosalinas@ip7.com.co" },
  { id: "sneyther-linares", name: "Sneyther Linares", email: "Mercadeo@ip7.com.co" },
  { id: "servicio-cliente", name: "Servicio al Cliente", email: "asistente.comercial@ip7.com.co" },
];

document.addEventListener("DOMContentLoaded", () => {
  /* ---------------------------------------------------------------------
     UTILIDADES
     --------------------------------------------------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const fmt = (n) => Number(n).toLocaleString("es-CO");
  const normalize = (s) => (s || "").toString().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  // Pone la foto si existe; si no carga (o no hay), cae al ícono de referencia.
  function setImage(img, photo, category) {
    const ref = `assets/img/productos/_ref/${category || "kit"}.svg`;
    const useRef = () => {
      img.onerror = null;
      img.src = ref;
      img.classList.add("is-reference");
    };
    if (!photo) return useRef();
    img.classList.remove("is-reference");
    img.onerror = useRef;
    img.src = photo;
  }

  const kitById = (id) => KITS.find((k) => k.id === id);
  const itemById = (id) => BUILDER_ITEMS.find((i) => i.id === id);
  const packById = (id) => BUILDER_PACKS.find((p) => p.id === id);
  const catBy = (slug) => BUILDER_CATEGORIES.find((c) => c.slug === slug) || {};
  const catLabel = (slug) => catBy(slug).label || "";
  const catCount = (slug) => BUILDER_ITEMS.filter((i) => i.category === slug).length;

  // Tarjeta blanca flotante con la foto de un producto (hero, ocasiones, banner).
  function floatItem(item, style) {
    const el = document.createElement("div");
    el.className = "float-item";
    Object.entries(style || {}).forEach(([k, v]) => el.style.setProperty(k, v));
    const img = document.createElement("img");
    img.alt = "";
    img.loading = "lazy";
    setImage(img, item.photo, item.category);
    el.appendChild(img);
    return el;
  }

  // Muestras de color (máx. 5 + "+N").
  function swatches(colors, max = 5) {
    const wrap = document.createElement("span");
    wrap.className = "swatches";
    colors.slice(0, max).forEach((c) => {
      const s = document.createElement("span");
      s.className = "swatch";
      s.title = c.name;
      s.style.background = c.hex || "#ddd";
      wrap.appendChild(s);
    });
    if (colors.length > max) {
      const more = document.createElement("span");
      more.className = "swatch-more";
      more.textContent = `+${colors.length - max}`;
      wrap.appendChild(more);
    }
    return wrap;
  }
  const lineLabel = (slug) => (KIT_LINES.find((l) => l.slug === slug) || {}).label || "";
  const minQtyOf = (kit) => kit.minQty || DEFAULT_MIN_QTY;
  const kitTitle = (kit) => `Kit #${kit.number} ${kit.name}`;
  const contentText = (c) => (c.code ? `${c.name} (${c.code})` : c.name);
  const kitItems = (kit) => kit.contents.map((c) => c.item && itemById(c.item)).filter(Boolean);

  // Mosaico con las fotos de hasta 4 productos (kits sin foto propia, beneficios).
  function buildMosaic(el, items) {
    el.innerHTML = "";
    el.classList.add("mosaic");
    items.slice(0, 4).forEach((it) => {
      const img = document.createElement("img");
      img.alt = "";
      img.loading = "lazy";
      setImage(img, it.photo, it.category);
      el.appendChild(img);
    });
    el.dataset.count = Math.min(items.length, 4);
  }

  /* Selector de cantidad reutilizable (− / input / +). Llama onChange con el
     valor ya ajustado al mínimo. */
  function wireQty(root, min, initial, onChange) {
    const input = $("input", root);
    input.min = min;
    input.value = initial;
    const clamp = (v) => {
      const n = parseInt(v, 10);
      return Number.isFinite(n) && n >= min ? n : min;
    };
    const commit = (v) => {
      const n = clamp(v);
      input.value = n;
      if (onChange) onChange(n);
    };
    root.querySelectorAll(".qty-btn").forEach((btn) => {
      btn.addEventListener("click", () => commit(clamp(input.value) + Number(btn.dataset.step)));
    });
    input.addEventListener("change", () => commit(input.value));
    return { get: () => clamp(input.value), set: (v) => { input.value = clamp(v); } };
  }

  /* ---------------------------------------------------------------------
     CARRITO (localStorage)
     Cada línea: { uid, type:"kit", id, qty }
                 { uid, type:"product", id, qty }       (producto suelto)
                 { uid, type:"custom", name, pack, items:[ids], card, notes, qty }
     --------------------------------------------------------------------- */
  let cart = loadCart();

  function loadCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CONFIG.storageKey) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw.filter((l) => {
        if (l.type === "kit") return !!kitById(l.id);
        if (l.type === "product") return !!itemById(l.id);
        if (l.type === "custom") {
          l.items = (l.items || []).filter((id) => itemById(id));
          if (!packById(l.pack)) l.pack = BUILDER_PACKS[0].id; // empaques retirados (caja negra)
          return true;
        }
        return false;
      });
    } catch (e) {
      return [];
    }
  }
  function saveCart() {
    try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(cart)); } catch (e) { /* modo privado */ }
    renderCart();
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const cartKits = () => cart.filter((l) => l.type !== "product").reduce((sum, l) => sum + l.qty, 0);

  function addLine(type, id, qty, label) {
    const line = cart.find((l) => l.type === type && l.id === id);
    if (line) line.qty += qty;
    else cart.push({ uid: uid(), type, id, qty });
    saveCart();
    bumpCount();
    showToast(`${label} agregado a tu cotización (${fmt(qty)} und.)`);
  }

  function bumpCount() {
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.classList.remove("bump");
      void el.offsetWidth;
      el.classList.add("bump");
    });
  }

  function lineTitle(l) {
    if (l.type === "kit") return kitTitle(kitById(l.id));
    if (l.type === "product") return itemById(l.id).name;
    return l.name;
  }
  function customParts(l) {
    const pack = packById(l.pack);
    const names = l.items.map((id) => (itemById(id) || {}).name).filter(Boolean);
    if (l.card) names.push("Tarjeta personalizada");
    return { pack, names };
  }
  function lineDetail(l) {
    if (l.type === "kit") return kitById(l.id).contents.map((c) => c.name).join(" · ");
    if (l.type === "product") return `Ref. ${itemById(l.id).code} · ${catLabel(itemById(l.id).category)}`;
    const { pack, names } = customParts(l);
    return [pack ? pack.name : null].concat(names).filter(Boolean).join(" · ");
  }
  function lineType(l) {
    if (l.type === "kit") return `Kit ${lineLabel(kitById(l.id).line).replace(/(les|s)$/, (m) => (m === "les" ? "l" : ""))}`;
    if (l.type === "product") return "Producto";
    return "Kit armado";
  }
  function linePhoto(l) {
    if (l.type === "kit") {
      const kit = kitById(l.id);
      return kit.photo || (kitItems(kit)[0] || {}).photo;
    }
    if (l.type === "product") return itemById(l.id).photo;
    return (l.items.map(itemById).find(Boolean) || {}).photo;
  }

  function renderCart() {
    const list = $("#cartList");
    list.innerHTML = "";
    cart.forEach((l) => {
      const li = document.createElement("li");
      li.className = "cart-item";
      const min = l.type === "kit" ? minQtyOf(kitById(l.id)) : l.type === "product" ? BUILDER_RULES.minUnits : BUILDER_RULES.minKits;
      li.innerHTML = `
        <img class="cart-thumb" alt="">
        <div class="cart-info">
          <span class="cart-type"></span>
          <p class="cart-name"></p>
          <p class="cart-detail"></p>
          <div class="cart-row">
            <div class="qty" data-qty>
              <button type="button" class="qty-btn" data-step="-1" aria-label="Menos">−</button>
              <input type="number" inputmode="numeric" aria-label="Cantidad">
              <button type="button" class="qty-btn" data-step="1" aria-label="Más">+</button>
            </div>
            <button type="button" class="cart-remove">Quitar</button>
          </div>
        </div>`;
      $(".cart-type", li).textContent = lineType(l);
      $(".cart-name", li).textContent = lineTitle(l);
      $(".cart-detail", li).textContent = lineDetail(l) + (l.notes ? ` — Nota: ${l.notes}` : "");
      setImage($(".cart-thumb", li), linePhoto(l), "kit");
      wireQty($("[data-qty]", li), min, l.qty, (n) => { l.qty = n; saveCart(); });
      $(".cart-remove", li).addEventListener("click", () => {
        cart = cart.filter((x) => x.uid !== l.uid);
        saveCart();
      });
      list.appendChild(li);
    });

    const empty = cart.length === 0;
    $("#cartEmpty").hidden = !empty;
    $("#cartQuoteBtn").disabled = empty;
    $("#cartClear").hidden = empty;
    $("#cartTotal").textContent = empty ? "" : summaryText();
    document.querySelectorAll("[data-cart-count]").forEach((el) => { el.textContent = cart.length; });
    $(".cart-fab").classList.toggle("is-visible", !empty);
  }

  function summaryText() {
    const kits = cartKits();
    const prods = cart.filter((l) => l.type === "product");
    const parts = [`${cart.length} ${cart.length === 1 ? "referencia" : "referencias"}`];
    if (kits) parts.push(`${fmt(kits)} kits`);
    if (prods.length) parts.push(`${prods.length} ${prods.length === 1 ? "producto suelto" : "productos sueltos"}`);
    return parts.join(" · ");
  }

  $("#cartClear").addEventListener("click", () => {
    cart = [];
    saveCart();
  });

  /* ---------------------------------------------------------------------
     SECCIÓN KITS (con filtro por línea)
     --------------------------------------------------------------------- */
  let kitFilter = "all";

  function renderKitFilters() {
    const wrap = $("#kitFilters");
    const opts = [{ slug: "all", label: "Todos" }].concat(KIT_LINES);
    opts.forEach((o) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill" + (o.slug === kitFilter ? " is-active" : "");
      btn.dataset.filter = o.slug;
      btn.setAttribute("role", "tab");
      btn.textContent = o.label;
      btn.addEventListener("click", () => {
        kitFilter = o.slug;
        wrap.querySelectorAll(".pill").forEach((p) => p.classList.toggle("is-active", p === btn));
        document.querySelectorAll("#kitsGrid .kit-card").forEach((card) => {
          card.classList.toggle("is-hidden", kitFilter !== "all" && card.dataset.line !== kitFilter);
        });
      });
      wrap.appendChild(btn);
    });
  }

  function renderKits() {
    const grid = $("#kitsGrid");
    const tpl = $("#kitTemplate");
    KITS.forEach((kit) => {
      const node = tpl.content.firstElementChild.cloneNode(true);
      node.dataset.line = kit.line;
      const img = $(".kit-photo", node);
      if (kit.photo) {
        img.alt = `${kitTitle(kit)} — kit de bienvenida`;
        setImage(img, kit.photo, "kit");
      } else {
        const mosaic = document.createElement("div");
        mosaic.setAttribute("role", "img");
        mosaic.setAttribute("aria-label", `${kitTitle(kit)}: ${kitItems(kit).map((i) => i.name).join(", ")}`);
        buildMosaic(mosaic, kitItems(kit));
        img.replaceWith(mosaic);
      }
      $(".kit-line", node).textContent = lineLabel(kit.line).replace(/(les|s)$/, (m) => (m === "les" ? "l" : ""));
      if (kit.tag) {
        const tag = $(".kit-tag", node);
        tag.textContent = kit.tag;
        tag.hidden = false;
      }
      $(".kit-number", node).textContent = `KIT #${kit.number}`;
      $(".kit-name", node).textContent = kit.name;
      $(".kit-desc", node).textContent = kit.description;
      const ul = $(".kit-contents", node);
      kit.contents.forEach((c) => {
        const li = document.createElement("li");
        const name = document.createElement(c.item ? "button" : "span");
        name.textContent = c.name;
        if (c.item) {
          name.type = "button";
          name.className = "kit-item-link";
          name.addEventListener("click", () => openProduct(c.item));
        }
        li.appendChild(name);
        if (c.code) {
          const ref = document.createElement("span");
          ref.className = "ref";
          ref.textContent = c.code;
          li.appendChild(ref);
        }
        ul.appendChild(li);
      });
      const min = minQtyOf(kit);
      $(".kit-min", node).textContent = `Desde ${fmt(min)} kits`;
      const qty = wireQty($("[data-qty]", node), min, min);
      $(".kit-add", node).addEventListener("click", () => addLine("kit", kit.id, qty.get(), kitTitle(kit)));
      $(".kit-custom", node).addEventListener("click", () => loadKitIntoBuilder(kit));
      grid.appendChild(node);
    });
  }

  /* ---------------------------------------------------------------------
     ARMA TU KIT
     --------------------------------------------------------------------- */
  const builder = { pack: null, items: [], tab: BUILDER_CATEGORIES[0].slug, query: "", shown: CONFIG.pageSize };

  function renderPacks() {
    const grid = $("#packGrid");
    grid.innerHTML = "";
    BUILDER_PACKS.forEach((pack) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const selected = builder.pack === pack.id;
      btn.className = "pack-card" + (selected ? " is-selected" : "");
      btn.setAttribute("aria-pressed", selected);
      btn.innerHTML = `<span class="pack-emoji" aria-hidden="true"></span><span class="pack-name"></span><span class="pack-desc"></span>`;
      $(".pack-emoji", btn).textContent = pack.emoji || "";
      $(".pack-name", btn).textContent = pack.name;
      $(".pack-desc", btn).textContent = pack.description;
      btn.addEventListener("click", () => {
        builder.pack = selected ? null : pack.id;
        $("#builderMsg").textContent = "";
        renderPacks();
        renderSummary();
      });
      grid.appendChild(btn);
    });
  }

  function renderTabs() {
    const tabs = $("#builderTabs");
    tabs.innerHTML = "";
    tabs.classList.toggle("is-dimmed", !!builder.query);
    BUILDER_CATEGORIES.forEach((cat) => {
      const picked = builder.items.filter((id) => (itemById(id) || {}).category === cat.slug).length;
      const active = builder.tab === cat.slug && !builder.query;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab" + (active ? " is-active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", active);
      btn.textContent = `${cat.emoji} ${cat.label} `;
      const num = document.createElement("span");
      num.className = "tab-num";
      num.textContent = catCount(cat.slug);
      btn.appendChild(num);
      if (picked) {
        const badge = document.createElement("span");
        badge.className = "tab-badge";
        badge.textContent = picked;
        btn.appendChild(badge);
      }
      btn.addEventListener("click", () => {
        builder.tab = cat.slug;
        builder.query = "";
        builder.shown = CONFIG.pageSize;
        $("#builderSearch").value = "";
        renderTabs();
        renderItems();
      });
      tabs.appendChild(btn);
    });
  }

  function visibleItems() {
    if (!builder.query) return BUILDER_ITEMS.filter((i) => i.category === builder.tab);
    const words = normalize(builder.query).split(/\s+/).filter(Boolean);
    return BUILDER_ITEMS.filter((i) => {
      const hay = normalize(`${i.name} ${i.code} ${catLabel(i.category)}`);
      return words.every((w) => hay.includes(w));
    });
  }

  function renderItems() {
    const grid = $("#itemGrid");
    grid.innerHTML = "";
    const all = visibleItems();
    const items = all.slice(0, builder.shown);
    $("#itemEmpty").hidden = all.length > 0;
    $("#itemMore").hidden = all.length <= builder.shown;
    $("#itemCount").textContent = all.length ? `Mostrando ${fmt(items.length)} de ${fmt(all.length)} productos` : "";
    items.forEach((item) => {
      const selected = builder.items.includes(item.id);
      const card = document.createElement("div");
      card.className = "option-card" + (selected ? " is-selected" : "");
      card.innerHTML = `
        <button type="button" class="option-view">
          <span class="option-media"><img alt="" loading="lazy"></span>
          <span class="option-body">
            <span class="option-code"></span>
            <span class="option-name"></span>
            <span class="option-foot"></span>
          </span>
        </button>
        <button type="button" class="option-add">
          <span class="add-ico" aria-hidden="true"></span><span class="add-label"></span>
        </button>`;
      setImage($("img", card), item.photo, item.category);
      $(".option-code", card).textContent = item.code;
      $(".option-name", card).textContent = item.name;
      const foot = $(".option-foot", card);
      foot.appendChild(swatches(item.colors, 4));
      const view = document.createElement("span");
      view.className = "option-detail";
      view.textContent = "Ver detalle";
      foot.appendChild(view);
      $(".option-view", card).setAttribute("aria-label", `Ver ${item.name}`);
      $(".option-view", card).addEventListener("click", () => openProduct(item.id));
      card.style.animationDelay = `${Math.min(grid.children.length % CONFIG.pageSize, 12) * 25}ms`;
      const toggle = $(".option-add", card);
      $(".add-ico", toggle).textContent = selected ? "✓" : "+";
      $(".add-label", toggle).textContent = selected ? "En tu kit" : "Agregar";
      toggle.setAttribute("aria-label", selected ? `Quitar ${item.name} del kit` : `Agregar ${item.name} al kit`);
      toggle.setAttribute("aria-pressed", selected);
      toggle.addEventListener("click", () => toggleItem(item.id));
      grid.appendChild(card);
    });
  }

  $("#kitBarBtn").addEventListener("click", () => {
    $("#builderSummary").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("#itemMore").addEventListener("click", () => {
    builder.shown += CONFIG.pageSize;
    renderItems();
  });

  function toggleItem(id, silent) {
    if (builder.items.includes(id)) {
      builder.items = builder.items.filter((x) => x !== id);
    } else {
      if (builder.items.length >= BUILDER_RULES.maxItems) {
        showToast(`Un kit puede tener máximo ${BUILDER_RULES.maxItems} productos.`);
        return false;
      }
      builder.items.push(id);
      if (!silent) showToast(`${itemById(id).name} agregado a tu kit`);
    }
    $("#builderMsg").textContent = "";
    renderTabs();
    renderItems();
    renderSummary();
    return true;
  }

  function renderSummary() {
    const pack = packById(builder.pack);
    $("#summaryPack").textContent = pack ? `${pack.name} — ${pack.description}` : "Sin elegir";
    const n = builder.items.length;
    const counter = $("#builderCounter");
    const counterText = `${n} ${n === 1 ? "seleccionado" : "seleccionados"}`;
    if (counter.textContent !== counterText) {
      counter.textContent = counterText;
      counter.classList.remove("bump");
      void counter.offsetWidth;
      counter.classList.add("bump");
    }
    const visual = $("#summaryVisual");
    const barThumbs = $("#kitBarThumbs");
    visual.innerHTML = "";
    barThumbs.innerHTML = "";
    builder.items.forEach((id, k) => {
      const it = itemById(id);
      const img = document.createElement("img");
      img.alt = "";
      setImage(img, it.photo, it.category);
      visual.appendChild(img);
      if (k < 3) barThumbs.appendChild(img.cloneNode());
    });
    // Barra inferior (celular): conteo + acceso al resumen.
    $("#kitBar").hidden = n === 0;
    $("#kitBarText").textContent = `${n} ${n === 1 ? "producto" : "productos"} en tu kit`;
    const list = $("#summaryList");
    list.innerHTML = "";
    if (!n) {
      const li = document.createElement("li");
      li.className = "summary-empty";
      li.textContent = `Elige al menos ${BUILDER_RULES.minItems} productos.`;
      list.appendChild(li);
    }
    builder.items.forEach((id) => {
      const item = itemById(id);
      const li = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = `${item.name} · ${item.code}`;
      li.appendChild(label);
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "summary-remove";
      rm.setAttribute("aria-label", `Quitar ${item.name}`);
      rm.textContent = "✕";
      rm.addEventListener("click", () => toggleItem(id));
      li.appendChild(rm);
      list.appendChild(li);
    });
  }

  const builderQty = wireQty($("#builderSummary [data-qty]"), BUILDER_RULES.minKits, BUILDER_RULES.minKits);
  $("#builderQtyHint").textContent = `Mínimo ${fmt(BUILDER_RULES.minKits)} kits.`;

  function resetBuilder() {
    builder.pack = null;
    builder.items = [];
    builder.query = "";
    builder.shown = CONFIG.pageSize;
    $("#builderSearch").value = "";
    $("#builderName").value = "";
    $("#builderNotes").value = "";
    $("#builderCard").checked = true;
    $("#builderMsg").textContent = "";
    builderQty.set(BUILDER_RULES.minKits);
    renderPacks();
    renderTabs();
    renderItems();
    renderSummary();
  }

  function flashBuilder() {
    const section = $("#builder");
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    section.classList.remove("is-flash");
    void section.offsetWidth;
    section.classList.add("is-flash");
  }

  /* "Personalizar" un kit listo: carga sus productos y empaque en el armador.
     Lo que no está en el catálogo de productos pasa a las notas. */
  function loadKitIntoBuilder(kit) {
    resetBuilder();
    builder.pack = kit.pack || null;
    const extras = [];
    kit.contents.forEach((c) => {
      if (c.item && itemById(c.item)) {
        if (!builder.items.includes(c.item)) builder.items.push(c.item);
      } else if (!/tarjeta personalizada|caja|empaque/i.test(c.name)) {
        extras.push(c.name);
      }
    });
    $("#builderCard").checked = kit.contents.some((c) => /tarjeta personalizada/i.test(c.name));
    $("#builderName").value = `${kit.name} personalizado`;
    if (extras.length) $("#builderNotes").value = `Incluir también: ${extras.join(", ")}.`;
    const first = itemById(builder.items[0]);
    if (first) builder.tab = first.category;
    renderPacks();
    renderTabs();
    renderItems();
    renderSummary();
    flashBuilder();
    showToast(`${kitTitle(kit)} cargado en el armador. Ajústalo a tu gusto.`);
  }

  let searchTimer = null;
  $("#builderSearch").addEventListener("input", (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      builder.query = e.target.value.trim();
      builder.shown = CONFIG.pageSize;
      renderTabs();
      renderItems();
    }, 150);
  });

  $("#builderReset").addEventListener("click", resetBuilder);

  $("#builderAdd").addEventListener("click", () => {
    const msg = $("#builderMsg");
    if (!builder.pack) { msg.textContent = "Elige un empaque (paso 1)."; return; }
    if (builder.items.length < BUILDER_RULES.minItems) {
      msg.textContent = `Agrega al menos ${BUILDER_RULES.minItems} productos (paso 2).`;
      return;
    }
    const customCount = cart.filter((l) => l.type === "custom").length;
    const name = $("#builderName").value.trim() || `Kit personalizado ${customCount + 1}`;
    cart.push({
      uid: uid(),
      type: "custom",
      name,
      pack: builder.pack,
      items: builder.items.slice(),
      card: $("#builderCard").checked,
      notes: $("#builderNotes").value.trim(),
      qty: builderQty.get(),
    });
    saveCart();
    bumpCount();
    showToast(`"${name}" agregado a tu cotización`);
    resetBuilder();
  });

  /* ---------------------------------------------------------------------
     VISTA DE PRODUCTO — agregar al kit o cotizarlo suelto
     --------------------------------------------------------------------- */
  const productModal = $("#productModal");
  const pmQty = wireQty($("#pmQty"), BUILDER_RULES.minUnits, BUILDER_RULES.minUnits);
  let pmItem = null;

  function renderPmKitButton() {
    const inKit = builder.items.includes(pmItem.id);
    $("#pmKit").textContent = inKit ? "✓ En tu kit — quitar" : "Agregar a mi kit";
    $("#pmKit").classList.toggle("btn-ghost", inKit);
    $("#pmKit").classList.toggle("btn-primary", !inKit);
  }

  function openProduct(id) {
    pmItem = itemById(id);
    if (!pmItem) return;
    setImage($("#pmPhoto"), pmItem.photo, pmItem.category);
    $("#pmPhoto").alt = pmItem.name;
    $("#pmCat").textContent = `${catBy(pmItem.category).emoji || ""} ${catLabel(pmItem.category)}`;
    $("#pmName").textContent = pmItem.name;
    $("#pmCode").textContent = `Referencia ${pmItem.code}`;
    const colors = $("#pmColors");
    colors.innerHTML = "";
    pmItem.colors.forEach((c) => {
      const li = document.createElement("li");
      const sw = document.createElement("span");
      sw.className = "swatch";
      sw.style.background = c.hex || "#ddd";
      li.appendChild(sw);
      li.appendChild(document.createTextNode(c.name));
      colors.appendChild(li);
    });
    $("#pmColorsWrap").hidden = pmItem.colors.length === 0;
    $("#pmLink").href = pmItem.url;
    pmQty.set(BUILDER_RULES.minUnits);
    renderPmKitButton();
    openPanel(productModal);
  }

  $("#pmKit").addEventListener("click", () => {
    if (toggleItem(pmItem.id, true) === false) return;
    const inKit = builder.items.includes(pmItem.id);
    renderPmKitButton();
    showToast(inKit ? `${pmItem.name} agregado a tu kit (paso 2)` : `${pmItem.name} quitado de tu kit`);
  });

  $("#pmQuote").addEventListener("click", () => {
    addLine("product", pmItem.id, pmQty.get(), pmItem.name);
    closeAllPanels();
  });

  /* ---------------------------------------------------------------------
     PANELES (carrito / modales)
     --------------------------------------------------------------------- */
  const overlay = $("#overlay");
  const drawer = $("#cartDrawer");
  const modal = $("#quoteModal");
  const panels = [drawer, modal, productModal];

  function openPanel(panel) {
    closeAllPanels();
    overlay.hidden = false;
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closeAllPanels() {
    overlay.hidden = true;
    panels.forEach((p) => {
      p.classList.remove("is-open");
      p.setAttribute("aria-hidden", "true");
    });
    document.body.style.overflow = "";
  }

  document.querySelectorAll(".js-open-cart").forEach((b) => b.addEventListener("click", () => openPanel(drawer)));
  document.querySelectorAll(".js-open-quote").forEach((b) => b.addEventListener("click", () => {
    if (!cart.length) {
      showToast("Agrega al menos un kit o producto para solicitar tu cotización.");
      return;
    }
    renderQuoteSummary();
    openPanel(modal);
  }));
  document.querySelectorAll(".js-close").forEach((b) => b.addEventListener("click", closeAllPanels));
  overlay.addEventListener("click", closeAllPanels);
  [modal, productModal].forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeAllPanels(); }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAllPanels(); });

  /* ---------------------------------------------------------------------
     COTIZACIÓN
     --------------------------------------------------------------------- */
  function renderQuoteSummary() {
    const box = $("#quoteSummary");
    box.innerHTML = `<strong>Tu selección</strong> — ${summaryText()}<ul></ul>`;
    const ul = $("ul", box);
    cart.forEach((l) => {
      const li = document.createElement("li");
      li.textContent = `${lineTitle(l)} — ${fmt(l.qty)} und.`;
      ul.appendChild(li);
    });
  }

  const asesorSelect = $("#asesorSelect");
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.textContent = "Selecciona tu asesor";
  asesorSelect.appendChild(placeholder);
  ADVISORS.forEach((a) => {
    const opt = document.createElement("option");
    opt.value = a.id;
    opt.textContent = a.name;
    asesorSelect.appendChild(opt);
  });
  const advisorById = (id) => ADVISORS.find((a) => a.id === id);

  // Destinatario = el asesor elegido; copia = CONFIG.quoteEmail (siempre) más
  // las copias propias del asesor. Sin repetidos (sin importar mayúsculas).
  function quoteRecipients(advisor) {
    const to = (advisor && advisor.email) || CONFIG.quoteEmail;
    const seen = new Set([to.toLowerCase()]);
    const cc = [];
    [CONFIG.quoteEmail].concat((advisor && advisor.cc) || []).forEach((m) => {
      if (m && !seen.has(m.toLowerCase())) { seen.add(m.toLowerCase()); cc.push(m); }
    });
    return { to, cc };
  }

  function getFormData() {
    const fd = new FormData($("#quoteForm"));
    const keys = ["nombre", "empresa", "correo", "telefono", "fecha", "asesor", "comentarios"];
    return Object.fromEntries(keys.map((k) => [k, (fd.get(k) || "").toString().trim()]));
  }

  function buildMessage(data, advisor) {
    const lineas = cart.map((l) => {
      if (l.type === "kit") {
        const kit = kitById(l.id);
        return `• ${kitTitle(kit)} — ${fmt(l.qty)} kits\n   Incluye: ${kit.contents.map(contentText).join(", ")}`;
      }
      if (l.type === "product") {
        return `• ${contentText(itemById(l.id))} [PRODUCTO SUELTO] — ${fmt(l.qty)} und.`;
      }
      const { pack } = customParts(l);
      const items = l.items.map((id) => contentText(itemById(id)));
      if (l.card) items.push("Tarjeta personalizada");
      return `• ${l.name} [KIT ARMADO] — ${fmt(l.qty)} kits\n` +
        `   Empaque: ${pack ? pack.name : "-"}\n` +
        `   Productos: ${items.join(", ")}` +
        (l.notes ? `\n   Notas: ${l.notes}` : "");
    }).join("\n\n");

    return `Solicitud de cotización — Kits de Bienvenida\n\n` +
      `Asesor: ${advisor ? advisor.name : "-"}\n` +
      `Nombre: ${data.nombre}\n` +
      `Empresa: ${data.empresa}\n` +
      `Correo: ${data.correo}\n` +
      `Teléfono: ${data.telefono}\n` +
      `Fecha ideal de entrega: ${data.fecha || "-"}\n\n` +
      `Selección (${summaryText()}):\n${lineas}\n\n` +
      `Comentarios: ${data.comentarios || "-"}`;
  }

  function validateForm() {
    const form = $("#quoteForm");
    if (!form.reportValidity()) return false;
    if (!cart.length) {
      showToast("Agrega al menos un kit o producto antes de enviar.");
      return false;
    }
    return true;
  }

  $("#quoteForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    const data = getFormData();
    const advisor = advisorById(data.asesor);
    const { to, cc } = quoteRecipients(advisor);
    const subject = encodeURIComponent(`Solicitud de cotización — Kits de Bienvenida — ${data.empresa}`);
    const body = encodeURIComponent(buildMessage(data, advisor));
    const ccPart = cc.length ? `cc=${cc.join(",")}&` : "";
    window.location.href = `mailto:${to}?${ccPart}subject=${subject}&body=${body}`;
    showToast(`Abriendo tu correo para enviar la solicitud a ${advisor ? advisor.name : "tu asesor"}…`);
  });

  $("#copyRequestBtn").addEventListener("click", async () => {
    if (!validateForm()) return;
    const data = getFormData();
    try {
      await navigator.clipboard.writeText(buildMessage(data, advisorById(data.asesor)));
      showToast("Solicitud copiada. Puedes pegarla donde prefieras enviarla.");
    } catch (err) {
      showToast("No se pudo copiar automáticamente.");
    }
  });

  /* ---------------------------------------------------------------------
     TOAST / NAVBAR / ANIMACIÓN DE ENTRADA
     --------------------------------------------------------------------- */
  let toastTimer = null;
  function showToast(msg) {
    const toast = $("#toast");
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2800);
  }

  const navbar = $("#navbar");
  const onScroll = () => navbar.classList.toggle("is-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function observeReveal() {
    const els = document.querySelectorAll(".reveal-on-scroll");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -40px 0px" });
    els.forEach((el) => io.observe(el));
  }

  /* ---------------------------------------------------------------------
     INIT
     --------------------------------------------------------------------- */
  document.querySelectorAll("[data-count-items]").forEach((el) => { el.textContent = fmt(BUILDER_ITEMS.length); });
  if (CATALOG_UPDATED) {
    const d = new Date(`${CATALOG_UPDATED}T12:00:00`);
    const txt = d.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
    document.querySelectorAll("[data-updated]").forEach((el) => { el.textContent = txt; });
  }
  $("#pmQtyHint").textContent = `Mínimo ${fmt(BUILDER_RULES.minUnits)} unidades.`;

  // WhatsApp
  const waUrl = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.whatsappText)}`;
  ["#waFab", "#ctaWhatsapp"].forEach((sel) => { const a = $(sel); if (a) a.href = waUrl; });

  // Productos flotando bajo el hero (posiciones fijas, fotos del catálogo).
  const heroSpots = [
    { id: "va-1152", "--s": "190px", left: "4%", top: "40px", "--r": "-4deg", "--d": "6.5s" },
    { id: "mu-487", "--s": "140px", left: "21%", top: "120px", "--r": "5deg", "--d": "5.5s", "--delay": "-1s" },
    { id: "of-726", "--s": "170px", left: "40%", top: "60px", "--r": "-3deg", "--d": "7s", "--delay": "-2s" },
    { id: "bp-23", "--s": "130px", left: "60%", top: "130px", "--r": "6deg", "--d": "6s", "--delay": "-3s" },
    { id: "cap-34", "--s": "160px", left: "77%", top: "30px", "--r": "-5deg", "--d": "6.8s", "--delay": "-1.5s" },
  ];
  const heroFloat = $("#heroFloat");
  heroSpots.forEach((s) => {
    const it = itemById(s.id);
    if (!it) return;
    const { id, left, top, ...vars } = s;
    const el = floatItem(it, vars);
    el.style.left = left;
    el.style.top = top;
    heroFloat.appendChild(el);
  });

  // Ocasiones (pestañas)
  let occIndex = 0;
  function renderOccasion(i) {
    occIndex = i;
    const o = OCCASIONS[i];
    document.querySelectorAll(".occ-tab").forEach((t, j) => {
      t.classList.toggle("is-active", j === i);
      t.setAttribute("aria-selected", j === i);
    });
    $("#occEmoji").textContent = o.emoji;
    $("#occTitle").textContent = o.title;
    $("#occBody").textContent = o.body;
    const cta = $("#occCta");
    cta.textContent = `${o.cta} →`;
    cta.href = `#${o.target || "kits"}`;
    cta.onclick = () => {
      if (!o.line) return;
      const pill = document.querySelector(`#kitFilters .pill[data-filter="${o.line}"]`);
      if (pill) pill.click();
    };
    const items = $("#occItems");
    items.innerHTML = "";
    o.items.map(itemById).filter(Boolean).forEach((it, k) => {
      items.appendChild(floatItem(it, { "--r": `${k % 2 ? 4 : -4}deg`, "--delay": `${-k * 1.2}s` }));
    });
    const panel = $("#occPanel");
    panel.classList.remove("is-switching");
    void panel.offsetWidth;
    panel.classList.add("is-switching");
  }
  const occTabs = $("#occTabs");
  OCCASIONS.forEach((o, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "occ-tab";
    b.setAttribute("role", "tab");
    b.textContent = o.tab;
    b.addEventListener("click", () => renderOccasion(i));
    occTabs.appendChild(b);
  });
  renderOccasion(0);


  // Tarjetas de categoría ("Escoge tus productos") -> abren esa pestaña del armador.
  const catGrid = $("#catGrid");
  BUILDER_CATEGORIES.forEach((cat) => {
    const n = catCount(cat.slug);
    if (!n) return;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "cat-card reveal-on-scroll";
    card.style.setProperty("--tone", cat.tone);
    card.innerHTML = `
      <span class="cat-emoji" aria-hidden="true"></span>
      <span class="cat-info"><span class="cat-name"></span><span class="cat-hint"></span><span class="cat-num"></span></span>
      <span class="cat-arrow" aria-hidden="true">→</span>`;
    $(".cat-emoji", card).textContent = cat.emoji;
    $(".cat-name", card).textContent = cat.label;
    $(".cat-hint", card).textContent = cat.hint;
    $(".cat-num", card).textContent = `${fmt(n)} productos`;
    card.addEventListener("click", () => {
      builder.tab = cat.slug;
      builder.query = "";
      builder.shown = CONFIG.pageSize;
      $("#builderSearch").value = "";
      renderTabs();
      renderItems();
      $("#builderProducts").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    catGrid.appendChild(card);
  });

  renderKitFilters();
  renderKits();
  resetBuilder();
  renderCart();
  observeReveal();
});
