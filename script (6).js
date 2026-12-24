
const CURRENCY = "৳";
const SIZE_LABEL = "700 × 300 × 3 mm";
const MAX_STOCK = 5;
const ORIGINAL_PRICE = 1999; // crossed-out price shown next to the Shopify price

const PRODUCT_IMAGES = {
  "black-topographic": {
    id: "black",
    img: "black-topographic.jpg",
    alt: "Black topographic desk mat",
    desc: "White contour lines on deep black."
  },
  "white-topographic": {
    id: "white",
    img: "white-topographic.jpg",
    alt: "White topographic desk mat",
    desc: "Fine black contour lines on clean white."
  }
};

const $ = s => document.querySelector(s);
const fmt = n => CURRENCY + Number(n).toLocaleString("en-US");

let PRODUCTS = [];
let cart = [];

try {
  cart = JSON.parse(localStorage.getItem("mm-cart")) || [];
  if (!Array.isArray(cart)) cart = [];
} catch (e) {
  cart = [];
}

function save() {
  try {
    localStorage.setItem("mm-cart", JSON.stringify(cart));
  } catch (e) {}
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

async function loadProducts() {
  const container = $("#products");
  container.innerHTML = "<p>Loading products...</p>";

  try {
    const response = await fetch("/api/products");

    if (!response.ok) {
      throw new Error("Product request failed");
    }

    const data = await response.json();

    PRODUCTS = data.products.map(product => {
      const visual = PRODUCT_IMAGES[product.handle];
      const variant = product.variants?.[0];

      if (!visual || !variant) return null;

      return {
        ...visual,
        title: product.title,
        description: product.description,
        variantId: variant.id,
        price: Number(variant.price.amount),
        currency: variant.price.currencyCode,
        available: variant.availableForSale,
        stock: Math.min(
          MAX_STOCK,
          variant.stockLimit ?? 0
        )
      };
    }).filter(Boolean);

    // Correct any old saved cart quantities.
    cart = cart
      .filter(item => PRODUCTS.some(p => p.id === item.pid))
      .map(item => {
        const product = PRODUCTS.find(p => p.id === item.pid);

        return {
          pid: item.pid,
          qty: Math.min(
            Math.max(0, Number(item.qty) || 0),
            product.stock
          )
        };
      })
      .filter(item => item.qty > 0);

    save();
    renderProducts();
    render();

  } catch (error) {
    console.error("Could not load products:", error);

    container.innerHTML =
      "<p>Products are temporarily unavailable. Please try again later.</p>";
  }
}

function renderProducts() {
  $("#products").innerHTML = PRODUCTS.map(p => `
    <article class="card reveal">
      <div class="shot">
        <img src="${p.img}" alt="${escapeHTML(p.alt)}" loading="lazy">
        ${p.price < ORIGINAL_PRICE ? `<span class="badge off">${Math.round((1 - p.price / ORIGINAL_PRICE) * 100)}% off</span>` : ""}
        ${p.available && p.stock > 0 ? `<span class="badge stock">Almost out of stock</span>` : ""}
      </div>

      <h3>${escapeHTML(p.title)}</h3>

      <p class="desc">${escapeHTML(p.desc)}</p>

      <p class="spec">
        Handmade. ${SIZE_LABEL}. Stitched edges, non-slip base.
      </p>

      <div class="buy">
        <span class="price">${p.price < ORIGINAL_PRICE ? `<s class="was">${fmt(ORIGINAL_PRICE)}</s> ` : ""}${fmt(p.price)}</span>

        <button class="btn" data-add="${p.id}"
          ${!p.available || p.stock < 1 ? "disabled" : ""}>
          ${!p.available || p.stock < 1 ? "Sold out" : "Add to cart"}
        </button>
      </div>
    </article>
  `).join("");

  document.querySelectorAll(".card.reveal").forEach((el, i) => {
    el.style.transitionDelay = (i % 2) * 0.12 + "s";

    if (io) io.observe(el);
  });
}

document.addEventListener("click", e => {
  const add = e.target.closest("[data-add]");

  if (add) {
    const product = PRODUCTS.find(p => p.id === add.dataset.add);

    if (!product || !product.available || product.stock < 1) {
      return;
    }

    const item = cart.find(i => i.pid === product.id);

    if (item) {
      if (item.qty >= product.stock) {
        alert(`Only ${product.stock} units available!`);
        return;
      }

      item.qty++;
    } else {
      cart.push({
        pid: product.id,
        qty: 1
      });
    }

    save();
    render();
    openCart();

    const count = $("#cartCount");
    count.classList.remove("bump");
    void count.offsetWidth;
    count.classList.add("bump");
  }

  const q = e.target.closest("[data-q]");

  if (q) {
    const item = cart.find(i => i.pid === q.dataset.pid);

    if (!item) return;

    const product = PRODUCTS.find(p => p.id === item.pid);

    if (!product) return;

    const nextQty = item.qty + Number(q.dataset.q);

    if (nextQty > product.stock) {
      alert(`Only ${product.stock} units available!`);
      return;
    }

    item.qty = nextQty;

    if (item.qty < 1) {
      cart = cart.filter(i => i !== item);
    }

    save();
    render();
  }

  const rm = e.target.closest("[data-rm]");

  if (rm) {
    cart = cart.filter(i => i.pid !== rm.dataset.rm);
    save();
    render();
  }
});

function render() {
  const count = cart.reduce((n, i) => n + i.qty, 0);

  $("#cartCount").textContent = count;

  $("#cartItems").innerHTML = cart.map(item => {
    const p = PRODUCTS.find(x => x.id === item.pid);

    if (!p) return "";

    return `
      <li>
        <img src="${p.img}" alt="">

        <div>
          <strong>${escapeHTML(p.title)}</strong><br>
          <small>${SIZE_LABEL}</small>

          <div class="qty">
            <button data-q="-1" data-pid="${p.id}"
              aria-label="Decrease quantity">−</button>

            ${item.qty}

            <button data-q="1" data-pid="${p.id}"
              aria-label="Increase quantity"
              ${item.qty >= p.stock ? "disabled" : ""}>+</button>

            <button class="rm" data-rm="${p.id}">Remove</button>
          </div>
        </div>

        <span>${fmt(item.qty * p.price)}</span>
      </li>
    `;
  }).join("");

  $("#emptyMsg").hidden = count > 0;
  $("#cartFoot").hidden = count === 0;

  const total = cart.reduce((sum, item) => {
    const p = PRODUCTS.find(x => x.id === item.pid);

    return sum + (p ? item.qty * p.price : 0);
  }, 0);

  $("#cartTotal").textContent = fmt(total);
}

const drawer = $("#drawer");
const scrim = $("#scrim");

function openCart() {
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  scrim.hidden = false;
  $("#closeCart").focus();
}

function closeCart() {
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  scrim.hidden = true;
  $("#openCart").focus();
}

$("#openCart").onclick = openCart;
$("#closeCart").onclick = closeCart;
scrim.onclick = closeCart;

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && drawer.classList.contains("open")) {
    closeCart();
  }
});

$("#checkout").addEventListener("submit", async e => {
  e.preventDefault();

  if (!cart.length) return;

  const button = e.target.querySelector('[type="submit"]');
  const message = $("#orderMsg");

  button.disabled = true;
  button.textContent = "Connecting to checkout...";
  message.textContent = "";

  try {
    const lines = cart.map(item => {
      const product = PRODUCTS.find(p => p.id === item.pid);

      if (!product || item.qty < 1 || item.qty > product.stock) {
        throw new Error("Your cart has an invalid quantity. Please review it.");
      }

      return {
        merchandiseId: product.variantId,
        quantity: item.qty
      };
    });

    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ lines })
    });

    const result = await response.json();

    if (!response.ok || !result.checkoutUrl) {
      throw new Error(result.error || "Checkout unavailable");
    }

    window.location.href = result.checkoutUrl;

  } catch (error) {
    message.textContent =
      error.message || "Something went wrong. Please try again.";

    button.disabled = false;
    button.textContent = "Continue to secure checkout";
  }
});

// Existing animations

const header = $("#siteHeader");

const onScroll = () =>
  header.classList.toggle("solid", scrollY > window.innerHeight * 0.8);

addEventListener("scroll", onScroll, { passive: true });
onScroll();

let io = null;

if ("IntersectionObserver" in window) {
  io = new IntersectionObserver(es => {
    es.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add("in");
        io.unobserve(en.target);
      }
    });
  }, { threshold: .15 });

  document.querySelectorAll(".reveal").forEach(el => io.observe(el));
}

const scrub = $("#scrub");

scrub.innerHTML = scrub.textContent.trim().split(/\s+/)
  .map(w => `<span class="w">${w}</span>`)
  .join(" ");

const words = [...scrub.querySelectorAll(".w")];

function scrubUpdate() {
  const r = scrub.getBoundingClientRect();
  const vh = innerHeight;

  const p = Math.min(1, Math.max(0,
    (vh * 0.85 - r.top) / (r.height + vh * 0.35)
  ));

  const n = Math.round(p * words.length);

  words.forEach((w, i) => w.classList.toggle("on", i < n));
}

addEventListener("scroll", scrubUpdate, { passive: true });
scrubUpdate();

$("#yr").textContent = new Date().getFullYear();

loadProducts();
