/* ==========================================================================
   KITS DE BIENVENIDA — Imagen Perfecta 7
   Fuente única de datos del sitio. El HTML NO se toca para agregar kits ni
   productos: todo se dibuja desde estos arreglos.

   - BUILDER_CATEGORIES / BUILDER_ITEMS: productos de "Escoge tus productos" y
     "Arma tu kit". Salen de CATAPROM_ROWS (assets/js/catalogo-cataprom.js),
     que regenera ../actualizar-inventario.ps1 desde ip7.cataprom.com con los
     productos de inventario >= 20. No se edita a mano.
   - BUILDER_PACKS: empaques del armador (paso 1, se elige uno).
   - OCCASIONS: pestañas de la sección de ocasiones.
   - KIT_LINES / KITS: kits listos. `contents[].item` es el slug de un producto
     de BUILDER_ITEMS: de ahí salen nombre, referencia y foto. Si un producto
     se agota, el reporte del script lo avisa y el kit lo muestra sin él.
     Un kit sin `photo` muestra un mosaico con las fotos de sus productos.

   Pedido mínimo: 20 unidades (kits y productos sueltos), 2026-11-04.
   ========================================================================== */

/* ---------------------------------------------------------------------------
   PRODUCTOS
   --------------------------------------------------------------------------- */

// Orden de las tarjetas y pestañas. `tone` = color pastel de la tarjeta.
const BUILDER_CATEGORIES = [
  { slug: "morrales", emoji: "🎒", label: "Morrales y maletines", hint: "Ejecutivos, antirrobo y de viaje", tone: "#e8f0ff" },
  { slug: "termos", emoji: "☕", label: "Mugs y termos", hint: "Térmicos, botilitos y cerámica", tone: "#fff4e5" },
  { slug: "tecnologia", emoji: "🎧", label: "Tecnología", hint: "Audífonos, power banks y speakers", tone: "#eef0ff" },
  { slug: "oficina", emoji: "📒", label: "Libretas y oficina", hint: "Libretas, sets y escritorio", tone: "#e9f8f1" },
  { slug: "escritura", emoji: "✏️", label: "Escritura", hint: "Bolígrafos, resaltadores y lápices", tone: "#fff8db" },
  { slug: "textil", emoji: "👕", label: "Textil y gorras", hint: "Chaquetas, gorras y toallas", tone: "#f3ecff" },
  { slug: "bolsos", emoji: "👜", label: "Bolsos y tulas", hint: "Tote bags, tulas, neveras y canguros", tone: "#fdecef" },
  { slug: "eco", emoji: "🌱", label: "Línea ecológica", hint: "Bambú, corcho, RPET y reciclados", tone: "#eaf7e6" },
  { slug: "hogar", emoji: "🏡", label: "Hogar, bar y vino", hint: "Cocina, vino, quesos y BBQ", tone: "#fff0e8" },
  { slug: "cuidado", emoji: "💆", label: "Cuidado personal", hint: "Belleza, bienestar y salud", tone: "#ffeef6" },
  { slug: "deportes", emoji: "⚽", label: "Deportes y aire libre", hint: "Fútbol, bici, golf y outdoor", tone: "#e7f7fb" },
  { slug: "paraguas", emoji: "☂️", label: "Paraguas", hint: "Mini, normales y de lujo", tone: "#ecf1f7" },
  { slug: "herramientas", emoji: "🔦", label: "Herramientas y linternas", hint: "Iluminación, auto y reflectivos", tone: "#f1f1f1" },
  { slug: "llaveros", emoji: "🔑", label: "Llaveros", hint: "Metálicos, multifunción y más", tone: "#fff6e0" },
  { slug: "juegos", emoji: "🧩", label: "Antiestrés y juegos", hint: "Para romper el hielo", tone: "#f0ecff" },
  { slug: "relojes", emoji: "⌚", label: "Relojes", hint: "De pared, escritorio y pulso", tone: "#eef4f8" },
  { slug: "variedades", emoji: "✨", label: "Variedades", hint: "Novedades y otros productos", tone: "#fdf3ff" },
];

const CATAPROM_URL = "https://ip7.cataprom.com/producto-cataprom/";
const CATALOG_UPDATED = typeof CATAPROM_UPDATED !== "undefined" ? CATAPROM_UPDATED : "";

// Referencias que van al final de "Todos", de su categoría y de las búsquedas.
const LAST_CODES = ["HO-373", "HO-367", "CP-289", "JU-94", "JU-62", "RE-190"];
const isLast = (item) => LAST_CODES.includes(item.code);

const BUILDER_ITEMS = CATAPROM_ROWS
  .filter(([, , category]) => BUILDER_CATEGORIES.some((c) => c.slug === category))
  .map(([code, name, category, slug, colors, path]) => ({
    id: slug,
    code,
    name,
    category,
    photo: `assets/img/productos/cp/${slug}.jpg`,
    // "Azul Royal:#1E88E5|Negro:#000000" -> [{ name, hex }]
    colors: colors ? colors.split("|").map((c) => {
      const [cname, hex] = c.split(":");
      return { name: (cname || "").trim(), hex: (hex || "").trim() };
    }).filter((c) => c.name) : [],
    url: CATAPROM_URL + path,
  }))
  .sort((a, b) => isLast(a) - isLast(b));

// Paso 1: empaque (se elige uno solo).
const BUILDER_PACKS = [
  { id: "caja-kraft", emoji: "📦", name: "Caja kraft", description: "Color natural, con cinta en satín y moño." },
  { id: "caja-individual", emoji: "🎁", name: "Caja individual", description: "En kraft natural, a la medida del set." },
  { id: "bolsa", emoji: "🛍️", name: "Bolsa / tote", description: "El empaque también se reutiliza." },
];

// Reglas.
const BUILDER_RULES = {
  maxItems: 10,  // productos máximos dentro de un kit armado
  minKits: 20,   // cantidad mínima de kits a cotizar
  minUnits: 20,  // cantidad mínima al cotizar un producto suelto
};
const DEFAULT_MIN_QTY = 20;

/* ---------------------------------------------------------------------------
   OCASIONES — pestañas bajo el hero. `line` filtra los kits al hacer clic.
   --------------------------------------------------------------------------- */
const OCCASIONS = [
  {
    id: "bienvenida",
    tab: "Bienvenida",
    emoji: "👋",
    title: "El onboarding empieza con un buen kit.",
    body: "Haz que cada persona nueva se sienta parte del equipo desde el primer día, con productos útiles que llevan tu marca a todas partes.",
    cta: "Ver kits de bienvenida",
    line: "esencial",
    photo: "assets/img/ocasiones/bienvenida.webp",
    alt: "Morral negro, mug, libreta y gorra azules con logo sobre un escritorio",
  },
  {
    id: "logros",
    tab: "Celebra logros",
    emoji: "🏆",
    title: "Reconoce aniversarios y metas cumplidas.",
    body: "Un detalle ejecutivo dice gracias mejor que cualquier correo. Kits elegantes para quinquenios, ascensos y equipos que superaron la meta.",
    cta: "Ver kits ejecutivos",
    line: "ejecutivo",
    photo: "assets/img/ocasiones/logros.webp",
    alt: "Libreta ejecutiva, bolígrafo, portatarjetas y mug sobre un escritorio de madera",
  },
  {
    id: "clientes",
    tab: "Clientes y aliados",
    emoji: "🤝",
    title: "Sorprende a tus clientes clave.",
    body: "Kits premium con tecnología y línea Urban Travel para cerrar negocios, agradecer alianzas y abrir puertas.",
    cta: "Ver kits premium",
    line: "premium",
    photo: "assets/img/ocasiones/clientes.webp",
    alt: "Morral ejecutivo, audífonos inalámbricos y pila recargable",
  },
  {
    id: "eventos",
    tab: "Eventos y ferias",
    emoji: "🎪",
    title: "Merch para eventos, ferias y lanzamientos.",
    body: "Escoge productos sueltos o arma tu propio kit para entregar en tu stand, en una capacitación o en el lanzamiento de tu marca.",
    cta: "Escoger productos",
    target: "productos",
    photo: "assets/img/ocasiones/eventos.webp",
    alt: "Bolsa, botilito, libreta y mouse pad azules marcados con el mismo logo",
  },
];

/* ---------------------------------------------------------------------------
   KITS LISTOS
   --------------------------------------------------------------------------- */

const KIT_LINES = [
  { slug: "esencial", label: "Esenciales" },
  { slug: "ejecutivo", label: "Ejecutivos" },
  { slug: "premium", label: "Premium" },
];

const KITS = [
  {
    id: "royal-desk",
    number: "01",
    name: "Royal Desk",
    line: "premium",
    description: "Línea Urban Travel completa: tu marca acompañando al equipo dentro y fuera de la oficina.",
    contents: [
      { item: "va-1040" },
      { item: "so-84" },
      { item: "cap-34" },
      { item: "va-666" },
    ],
    photo: "assets/img/kits/kit-08-royal-desk.webp",
  },
  {
    id: "onboarding-esencial",
    number: "02",
    name: "Onboarding Esencial",
    line: "esencial",
    tag: "Nuevo",
    description: "El clásico de bienvenida: buzo, mug y libreta con tu logo, listos en caja kraft.",
    contents: [
      { name: "Buzo con capota (confección a la medida)" },
      { item: "mu-112" },
      { item: "of-434-2" },
      { item: "vinnie", name: "2 bolígrafos Vinnie" },
      { name: "Tarjeta personalizada" },
      { name: "Caja kraft personalizada" },
    ],
    pack: "caja-kraft",
    photo: "assets/img/kits/kit-09-onboarding.webp",
  },
  {
    id: "universitario",
    number: "03",
    name: "Universitario",
    line: "esencial",
    tag: "Nuevo",
    description: "Bienvenida para estudiantes con los colores y el escudo de tu institución.",
    contents: [
      { item: "va-845" },
      { item: "mu-199" },
      { item: "of-497" },
      { item: "va-966-1" },
    ],
    pack: "bolsa",
    photo: "assets/img/kits/kit-10-universitario.webp",
  },
  {
    id: "executive-black",
    number: "04",
    name: "Executive Black",
    line: "ejecutivo",
    tag: "Más elegido",
    description: "Libreta, mug y bolígrafo total black en caja de regalo: el kit ideal para recibir líderes y nuevos talentos.",
    contents: [
      { item: "of-726" },
      { item: "mu-487" },
      { item: "prodigy" },
      { name: "Tarjeta personalizada" },
      { name: "Caja kraft + cinta negra en satín + moño" },
    ],
    pack: "caja-kraft",
    photo: "assets/img/kits/kit-01-executive-black.webp",
  },
  {
    id: "business-pro",
    number: "05",
    name: "Business Pro",
    line: "ejecutivo",
    description: "Set ejecutivo para el día a día comercial y las primeras reuniones con clientes.",
    contents: [
      { item: "of-680" },
      { item: "diplomat" },
      { item: "te-722" },
      { item: "te-579" },
      { name: "Tarjeta personalizada" },
      { name: "Caja kraft + cinta azul en satín + moño" },
    ],
    pack: "caja-kraft",
    photo: "assets/img/kits/kit-02-business-pro.webp",
  },
  {
    id: "distincion",
    number: "06",
    name: "Distinción",
    line: "esencial",
    description: "Colorido y práctico: tula, mug y libreta en los colores de tu marca.",
    contents: [
      { item: "va-574" },
      { item: "mu-428" },
      { item: "of-434-2" },
      { item: "of-376-1" },
      { name: "Tarjeta personalizada" },
    ],
    photo: "assets/img/kits/kit-03-distincion.webp",
  },
  {
    id: "black-office",
    number: "07",
    name: "Black Office",
    line: "esencial",
    description: "Escritorio listo desde el primer día, con termo en bambú y caja kraft de presentación.",
    contents: [
      { item: "va-966-1" },
      { item: "mu-289" },
      { item: "of-575" },
      { name: "Tarjeta personalizada" },
      { name: "Caja kraft + cinta azul en satín + moño" },
    ],
    pack: "caja-kraft",
    photo: "assets/img/kits/kit-04-black-office.webp",
  },
  {
    id: "signature",
    number: "08",
    name: "Signature",
    line: "ejecutivo",
    description: "Denim reciclado y libreta Urban Business: un detalle con estilo propio.",
    contents: [
      { item: "va-1091" },
      { item: "of-654" },
      { item: "glimmer" },
      { name: "Tarjeta personalizada" },
      { name: "Caja individual en kraft + cinta azul en satín + moño" },
    ],
    pack: "caja-individual",
    photo: "assets/img/kits/kit-05-signature.webp",
  },
  {
    id: "oficina-ideal",
    number: "09",
    name: "Oficina Ideal",
    line: "esencial",
    description: "Organización y productividad: calendario con notas adhesivas, set de escritorio y mug metálico.",
    contents: [
      { item: "of-584" },
      { item: "of-660" },
      { item: "mu-441" },
      { name: "Tarjeta personalizada" },
      { name: "Caja kraft + cinta beige en satín + moño" },
    ],
    pack: "caja-kraft",
    photo: "assets/img/kits/kit-06-oficina-ideal.webp",
  },
  {
    id: "luxury-office",
    number: "10",
    name: "Luxury Office",
    line: "premium",
    tag: "Tecnología",
    description: "Morral Urban Travel con tecnología para equipos que trabajan en movimiento.",
    contents: [
      { item: "va-1152" },
      { item: "te-585" },
      { item: "bp-23" },
    ],
    photo: "assets/img/kits/kit-07-luxury-office.webp",
  },
];

// Completa nombre y referencia de cada componente desde el catálogo. Un
// producto que se agotó sale del kit (y el script lo reporta).
KITS.forEach((kit) => {
  kit.contents = kit.contents.flatMap((c) => {
    if (!c.item) return [c];
    const item = BUILDER_ITEMS.find((i) => i.id === c.item);
    if (!item) {
      console.warn(`Kit ${kit.number}: "${c.item}" sin inventario, se omite`);
      return [];
    }
    return [{ ...c, name: c.name || item.name, code: item.code }];
  });
});
