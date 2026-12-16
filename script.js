// ===== Store settings: edit these =====
const CURRENCY = "৳";
const WHATSAPP_NUMBER = ""; // e.g. "8801XXXXXXXXX" (country code, no +). Leave empty to show order summary instead.
const SIZES = [
  { id: "std", label: "Standard 400×300", price: 800 },
  { id: "lg",  label: "Large 800×300",    price: 1500 },
  { id: "xl",  label: "XL 900×400",       price: 2200 }
];
const PRODUCTS = [
  { id: "black", name: "Black Topographic", desc: "White contour lines on deep black. Stitched edges, non-slip base.", img: "assets/black-topographic.jpg", alt: "Black topographic desk mat" },
  { id: "white", name: "White Topographic", desc: "Fine black contour lines on clean white. Stitched edges, non-slip base.", img: "assets/white-topographic.jpg", alt: "White topographic mousepad" }
];
// ======================================
const $ = s => document.querySelector(s);
const fmt = n => CURRENCY + n.toLocaleString("en-US");
let cart = [];
try { cart = JSON.parse(localStorage.getItem("mm-cart")) || []; } catch (e) {}
const save = () => { try { localStorage.setItem("mm-cart", JSON.stringify(cart)); } catch (e) {} };

$("#products").innerHTML = PRODUCTS.map(p => `
  <article class="card">
    <div class="shot"><img src="${p.img}" alt="${p.alt}" loading="lazy"></div>
    <h3>${p.name}</h3><p class="desc">${p.desc}</p>
    <fieldset class="sizes"><legend>Size</legend>
      ${SIZES.map((s, i) => `<label><input type="radio" name="size-${p.id}" value="${s.id}" ${i === 1 ? "checked" : ""}><span>${s.label}</span></label>`).join("")}
    </fieldset>
    <div class="buy"><span class="price" data-price="${p.id}"></span><button class="btn" data-add="${p.id}">Add to cart</button></div>
  </article>`).join("");

const selSize = pid => SIZES.find(s => s.id === document.querySelector(`input[name="size-${pid}"]:checked`).value);
const updatePrices = () => PRODUCTS.forEach(p => document.querySelector(`[data-price="${p.id}"]`).textContent = fmt(selSize(p.id).price));
document.addEventListener("change", e => { if (e.target.name?.startsWith("size-")) updatePrices(); });
updatePrices();

document.addEventListener("click", e => {
  const add = e.target.closest("[data-add]");
  if (add) {
    const p = PRODUCTS.find(x => x.id === add.dataset.add), s = selSize(p.id), key = p.id + "-" + s.id;
    const found = cart.find(i => i.key === key);
    found ? found.qty++ : cart.push({ key, pid: p.id, sid: s.id, qty: 1 });
    save(); render(); openCart();
  }
  const q = e.target.closest("[data-q]");
  if (q) {
    const it = cart.find(i => i.key === q.dataset.key); it.qty += +q.dataset.q;
    if (it.qty < 1) cart = cart.filter(i => i !== it);
    save(); render();
  }
  const rm = e.target.closest("[data-rm]");
  if (rm) { cart = cart.filter(i => i.key !== rm.dataset.rm); save(); render(); }
});

function render() {
  const total = cart.reduce((t, i) => t + i.qty * SIZES.find(s => s.id === i.sid).price, 0);
  $("#cartCount").textContent = cart.reduce((n, i) => n + i.qty, 0);
  $("#cartItems").innerHTML = cart.map(i => {
    const p = PRODUCTS.find(x => x.id === i.pid), s = SIZES.find(x => x.id === i.sid);
    return `<li><img src="${p.img}" alt=""><div><strong>${p.name}</strong><br><small>${s.label} mm</small>
      <div class="qty"><button data-q="-1" data-key="${i.key}" aria-label="Decrease quantity">−</button>${i.qty}<button data-q="1" data-key="${i.key}" aria-label="Increase quantity">+</button>
      <button class="rm" data-rm="${i.key}">Remove</button></div></div><span>${fmt(i.qty * s.price)}</span></li>`;
  }).join("");
  $("#emptyMsg").hidden = cart.length > 0;
  $("#cartFoot").hidden = cart.length === 0;
  $("#cartTotal").textContent = fmt(total);
}

const drawer = $("#drawer"), scrim = $("#scrim");
function openCart() { drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); scrim.hidden = false; $("#closeCart").focus(); }
function closeCart() { drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); scrim.hidden = true; $("#openCart").focus(); }
$("#openCart").onclick = openCart; $("#closeCart").onclick = closeCart; scrim.onclick = closeCart;
document.addEventListener("keydown", e => { if (e.key === "Escape" && drawer.classList.contains("open")) closeCart(); });

$("#checkout").addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const lines = cart.map(i => `${i.qty} x ${PRODUCTS.find(p => p.id === i.pid).name}, ${SIZES.find(s => s.id === i.sid).label} mm`);
  const total = $("#cartTotal").textContent;
  const text = `New MousepadMart order\n${lines.join("\n")}\nTotal: ${total}\nName: ${f.get("name")}\nPhone: ${f.get("phone")}\nAddress: ${f.get("address")}`;
  const msg = $("#orderMsg");
  if (WHATSAPP_NUMBER) { window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank"); }
  else { window.location.href = `mailto:hello@mousepadmart.com?subject=${encodeURIComponent("New order")}&body=${encodeURIComponent(text)}`; }
  msg.textContent = "Order sent to your messaging app. Send the message to confirm it.";
  cart = []; save(); render();
});
$("#yr").textContent = new Date().getFullYear();
render();
