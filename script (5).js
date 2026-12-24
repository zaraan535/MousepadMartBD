// ===== Store settings: edit these =====
const CURRENCY = "৳";
const PRICE = 1199;                 // sale price per desk mat
const ORIGINAL_PRICE = 1999;        // crossed-out price
const OFF = Math.round((1 - PRICE / ORIGINAL_PRICE) * 100); // 40
const SIZE_LABEL = "700 × 300 × 3 mm";
const INSTAGRAM = "mousepadmart";  // Instagram username
const WHATSAPP_NUMBER = "8801712008158"; // country code, no +
const PRODUCTS = [
  { id: "black", name: "Black Topographic", desc: "White contour lines on deep black.", img: "black-topographic.jpg", alt: "Black topographic desk mat" },
  { id: "white", name: "White Topographic", desc: "Fine black contour lines on clean white.", img: "white-topographic.jpg", alt: "White topographic desk mat" }
];
// ======================================
const $ = s => document.querySelector(s);
const fmt = n => CURRENCY + n.toLocaleString("en-US");
let cart = [];
try { cart = JSON.parse(localStorage.getItem("mm-cart")) || []; } catch (e) {}
const save = () => { try { localStorage.setItem("mm-cart", JSON.stringify(cart)); } catch (e) {} };

$("#products").innerHTML = PRODUCTS.map(p => `
  <article class="card reveal">
    <div class="shot"><img src="${p.img}" alt="${p.alt}" loading="lazy"><span class="badge off">${OFF}% off</span><span class="badge stock">Almost out of stock</span></div>
    <h3>${p.name}</h3><p class="desc">${p.desc}</p><p class="spec">Handmade. ${SIZE_LABEL}. Stitched edges, non-slip base.</p>
    <div class="buy"><span class="price"><s class="was">${fmt(ORIGINAL_PRICE)}</s> ${fmt(PRICE)}</span><button class="btn" data-add="${p.id}">Add to cart</button></div>
  </article>`).join("");

document.addEventListener("click", e => {
  const add = e.target.closest("[data-add]");
  if (add) {
    const it = cart.find(i => i.pid === add.dataset.add);
    it ? it.qty++ : cart.push({ pid: add.dataset.add, qty: 1 });
    save(); render(); openCart();
    const c = $("#cartCount"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
  }
  const q = e.target.closest("[data-q]");
  if (q) {
    const it = cart.find(i => i.pid === q.dataset.pid); it.qty += +q.dataset.q;
    if (it.qty < 1) cart = cart.filter(i => i !== it);
    save(); render();
  }
  const rm = e.target.closest("[data-rm]");
  if (rm) { cart = cart.filter(i => i.pid !== rm.dataset.rm); save(); render(); }
});

function render() {
  const count = cart.reduce((n, i) => n + i.qty, 0);
  $("#cartCount").textContent = count;
  $("#cartItems").innerHTML = cart.map(i => {
    const p = PRODUCTS.find(x => x.id === i.pid);
    return `<li><img src="${p.img}" alt=""><div><strong>${p.name}</strong><br><small>${SIZE_LABEL}</small>
      <div class="qty"><button data-q="-1" data-pid="${i.pid}" aria-label="Decrease quantity">−</button>${i.qty}<button data-q="1" data-pid="${i.pid}" aria-label="Increase quantity">+</button>
      <button class="rm" data-rm="${i.pid}">Remove</button></div></div><span>${fmt(i.qty * PRICE)}</span></li>`;
  }).join("");
  $("#emptyMsg").hidden = count > 0;
  $("#cartFoot").hidden = count === 0;
  $("#cartTotal").textContent = fmt(count * PRICE);
}

const drawer = $("#drawer"), scrim = $("#scrim");
function openCart() { drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); scrim.hidden = false; $("#closeCart").focus(); }
function closeCart() { drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); scrim.hidden = true; $("#openCart").focus(); }
$("#openCart").onclick = openCart; $("#closeCart").onclick = closeCart; scrim.onclick = closeCart;
document.addEventListener("keydown", e => { if (e.key === "Escape" && drawer.classList.contains("open")) closeCart(); });

$("#checkout").addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const lines = cart.map(i => `${i.qty} x ${PRODUCTS.find(p => p.id === i.pid).name}, ${SIZE_LABEL}`);
  const text = `New MousepadMart order\n${lines.join("\n")}\nTotal: ${$("#cartTotal").textContent}\nName: ${f.get("name")}\nPhone: ${f.get("phone")}\nAddress: ${f.get("address")}`;
  if (e.submitter && e.submitter.value === "wa") {
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank");
    $("#orderMsg").textContent = "WhatsApp is opening with your order. Press send to confirm it.";
  } else {
    try { navigator.clipboard.writeText(text); } catch (err) {}
    window.open(`https://ig.me/m/${INSTAGRAM}`, "_blank");
    $("#orderMsg").textContent = "Your order details are copied. Paste them into the Instagram message that just opened and send it to confirm.";
  }
  cart = []; save(); render();
});

// ----- animation -----
const header = $("#siteHeader");
const onScroll = () => header.classList.toggle("solid", scrollY > window.innerHeight * 0.8);
addEventListener("scroll", onScroll, { passive: true }); onScroll();

const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: .15 });
document.querySelectorAll(".reveal").forEach((el, i) => { el.style.transitionDelay = (el.classList.contains("card") ? (i % 2) * 0.12 : 0) + "s"; io.observe(el); });

// word-by-word text reveal that follows scroll
const scrub = $("#scrub");
scrub.innerHTML = scrub.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(" ");
const words = [...scrub.querySelectorAll(".w")];
function scrubUpdate() {
  const r = scrub.getBoundingClientRect(), vh = innerHeight;
  const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
  const n = Math.round(p * words.length);
  words.forEach((w, i) => w.classList.toggle("on", i < n));
}
addEventListener("scroll", scrubUpdate, { passive: true }); scrubUpdate();

$("#yr").textContent = new Date().getFullYear();
render();
