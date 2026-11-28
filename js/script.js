const WHATSAPP_NUMBER = "27671984192";
const SUPABASE_URL = "https://xriquioxhqoeyfourrub.supabase.co";
const SUPABASE_KEY = "sb_publishable_Nm1DVT5bb_knOjP5RhWKxw_fF4ugu40";

// SAFE SUPABASE - Will NOT crash if keys are not set yet
let supabaseClient = null;
try {
  if (SUPABASE_URL && SUPABASE_URL.startsWith("http") && SUPABASE_KEY && !SUPABASE_KEY.includes("PASTE_YOUR")) {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  } else {
    console.log("Supabase not set up yet - using CODE_PRODUCTS only");
  }
} catch(e) {
  console.log("Supabase init failed, using CODE_PRODUCTS only", e);
  supabaseClient = null;
}

// ====================================================
// FOR YOU (MUSHIANA) - ADD PRODUCTS HERE VIA CODE
// ====================================================
const CODE_PRODUCTS = [
  { name: "Satellite", price: 350, image: "images/Satellite.jpg", reviews: 12, rating: 5 },
  { name: "Bridal Shawl", price: 450, image: "images/New folder/Bridal shawl.jpeg", reviews: 12, rating: 5 },
  { name: "Tshianga", price: 150, image: "images/Tshianga.png", reviews: 10, rating: 5 },
  { name: "Bride broom", price: 330, image: "images/Bride broom.jpg", reviews: 15, rating: 5 },
  { name: "Bride hair bead", price: 150, image: "images/Bride hair bead.jpg", reviews: 8, rating: 5 },
  { name: "Hairband", price: 280, image: "images/Hairband.jpg", reviews: 11, rating: 5 },
  { name: "Beaded hairband", price: 350, image: "images/Beaded hairband.jpg", reviews: 9, rating: 5 },
  { name: "Beaded hairband White", price: 650, image: "images/Beaded hairbandWhite.jpg", reviews: 6, rating: 5 },
  { name: "Apron", price: 450, image: "images/Apron.jpg", reviews: 7, rating: 5 },
  { name: "Beaded shoes", price: 300, image: "images/Beaded shoes.jpg", reviews: 20, rating: 5 },
  { name: "Removable collar", price: 200, image: "images/Removable collar.jpg", reviews: 5, rating: 5 },
  { name: "Lutomolatsie", price: 80, image: "images/Lutomolatsie.png", reviews: 8, rating: 5 },
  { name: "Modern Makunda", price: 20, image: "images/Morden Makunda.jpg", reviews: 6, rating: 5, max_qty: 100, variants: [{ label: "Hand", price: 20 }, { label: "Feet", price: 25 }] },
  { name: "Satellite 2", price: 380, image: "images/Satellitee.jpg", reviews: 3, rating: 5 },
  { name: "Makunda Kuu", price: 6, image: "images/New folder/Makunda kuu.jpeg", reviews: 3, rating: 5, max_qty: 200 },
];

let PRODUCTS = CODE_PRODUCTS.map((p, i) => ({ id: 1000 + i, ...p, maxQty: p.max_qty }));

let cart = [];
let selectedDelivery = "thohoyandou";
const DELIVERY_OPTIONS = {
  thohoyandou: { label: "Around Thohoyandou", fee: 30 },
  paxi: { label: "Outside Thohoyandou - Paxi", fee: 0 }
};

const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const money = amount => new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(amount);

function qtyOptions(max){ let html=""; for(let i=1;i<=max;i++) html+=`<option value="${i}">${i}</option>`; return html; }

// FIXED: No login check anymore - sync works for everyone
async function syncCodeToSupabase(){
  if(!supabaseClient) return false;
  try{
    const { data: existing } = await supabaseClient.from('products').select('name');
    const existingNames = (existing||[]).map(p => p.name.toLowerCase().trim());
    const missing = CODE_PRODUCTS.filter(p => !existingNames.includes(p.name.toLowerCase().trim()));
    if(missing.length > 0){
      const payload = missing.map(p => ({ name: p.name, price: p.price, image: p.image, reviews: p.reviews || 0, rating: p.rating || 5, max_qty: p.max_qty || null, variants: p.variants || null }));
      const { error } = await supabaseClient.from('products').insert(payload);
      if(error) console.log("Sync error:", error.message);
      else console.log("✅ Synced to Supabase!");
      return true;
    }
  }catch(e){ console.log("Sync skipped:", e.message); }
  return false;
}

async function loadProductsFromSupabase(){
  renderProducts();
  updateCart();
  if(!supabaseClient) return;
  try{
    await syncCodeToSupabase();
    const { data, error } = await supabaseClient.from('products').select('*').order('id');
    if(error){ console.log("Supabase error, keeping code products:", error.message); return; }
    if(data && data.length){
      const supabaseProducts = data.map(p => ({ id: p.id, name: p.name, price: Number(p.price), image: p.image, reviews: p.reviews || 0, rating: p.rating || 5, maxQty: p.max_qty, variants: p.variants }));
      const supabaseNames = supabaseProducts.map(p => p.name.toLowerCase().trim());
      const onlyCode = CODE_PRODUCTS.map((p, i) => ({ id: 1000 + i, ...p, maxQty: p.max_qty })).filter(p => !supabaseNames.includes(p.name.toLowerCase().trim()));
      PRODUCTS = [...onlyCode, ...supabaseProducts];
      renderProducts();
      updateCart();
    }
  }catch(e){ console.log("Supabase offline - showing code products only", e); }
}

function renderProducts(){
  if(!productGrid) return;
  const term = searchInput ? searchInput.value.trim().toLowerCase() : "";
  let list = PRODUCTS.filter(p => p.name.toLowerCase().includes(term));
  if(sortSelect.value==="low") list.sort((a,b)=>a.price-b.price);
  if(sortSelect.value==="high") list.sort((a,b)=>b.price-a.price);
  if(sortSelect.value==="az") list.sort((a,b)=>a.name.localeCompare(b.name));
  document.getElementById("resultCount").textContent = `${list.length} product${list.length===1?"":"s"}`;
  document.getElementById("emptyState").hidden = list.length!==0;
  productGrid.innerHTML = list.map(p=>{
    let extraControls="";
    if(p.variants){ extraControls=`<select class="variant-select" data-variant-for="${p.id}">${p.variants.map(v=>`<option value="${v.label}">${v.label} - ${money(v.price)} each</option>`).join("")}</select><label style="font-size:13px;">Qty: <select class="qty-select" data-qty-for="${p.id}">${qtyOptions(p.maxQty||10)}</select></label>`; }
    else if(p.maxQty){ extraControls=`<label style="font-size:13px;">Qty: <select class="qty-select" data-qty-for="${p.id}">${qtyOptions(p.maxQty)}</select> <small>max ${p.maxQty}</small></label>`; }
    return `<article class="product-card"><div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.style.opacity='0'"></div><div class="product-info"><h3>${p.name}</h3><div class="price">${p.variants ? money(p.variants[0].price)+" - "+money(p.variants[1].price) : money(p.price)}</div><div><span class="stars">${"★".repeat(p.rating)}</span><span class="reviews">(${p.reviews})</span></div>${extraControls}<button class="add-button" data-add="${p.id}">🛒 Add to Cart</button></div></article>`;
  }).join("");
}

function renderDeliveryOptions(){
  let box = document.getElementById("deliveryOptions");
  if(!box){ box=document.createElement("div"); box.id="deliveryOptions"; box.style.cssText="padding:12px;border-top:1px solid #eee;margin-top:10px;"; const totalEl=document.querySelector(".cart-total"); totalEl.parentNode.insertBefore(box,totalEl); }
  box.innerHTML=`<strong style="display:block;margin-bottom:8px;">Delivery:</strong><label style="display:flex;gap:8px;align-items:center;margin-bottom:8px;cursor:pointer;"><input type="radio" name="delivery" value="thohoyandou" ${selectedDelivery==="thohoyandou"?"checked":""}> Around Thohoyandou - R30.00</label><label style="display:flex;gap:8px;align-items:center;cursor:pointer;"><input type="radio" name="delivery" value="paxi" ${selectedDelivery==="paxi"?"checked":""}> Outside Thohoyandou - Paxi <small>(pay / confirm on WhatsApp)</small></label><p id="deliveryFeeLine" style="font-size:13px;margin:8px 0 0;color:#555;"></p>`;
  box.querySelectorAll('input[name="delivery"]').forEach(r=>r.addEventListener("change",()=>{ selectedDelivery=r.value; updateCart(); }));
}

function updateCart(){
  document.getElementById("cartCount").textContent = cart.reduce((s,i)=>s+i.qty,0);
  const subtotal = cart.reduce((s,i)=>s+i.price*i.qty,0);
  const delivery = DELIVERY_OPTIONS[selectedDelivery];
  const grandTotal = subtotal + (cart.length?delivery.fee:0);
  document.getElementById("cartTotal").textContent = money(grandTotal);
  const feeLine=document.getElementById("deliveryFeeLine");
  if(feeLine) feeLine.textContent = cart.length ? (selectedDelivery==="paxi" ? "Delivery: Paxi - to be confirmed" : `Delivery: ${money(delivery.fee)} | Subtotal: ${money(subtotal)}`) : "";
  const target=document.getElementById("cartItems");
  if(!cart.length){ target.innerHTML='<p class="cart-empty">Your cart is empty.</p>'; return; }
  target.innerHTML = cart.map(item=>`<div class="cart-row"><img src="${item.image}" alt=""><div><strong>${item.name}${item.variant?" ("+item.variant+")":""}</strong><small>${money(item.price)} × ${item.qty}</small></div><button class="remove-item" data-remove="${item.cartKey}">✕</button></div>`).join("");
}
function openCart(){ cartDrawer.classList.add("open"); cartOverlay.classList.add("open"); cartDrawer.setAttribute("aria-hidden","false"); }
function closeCart(){ cartDrawer.classList.remove("open"); cartOverlay.classList.remove("open"); cartDrawer.setAttribute("aria-hidden","true"); }

productGrid.addEventListener("click", e=>{
  const button=e.target.closest("[data-add]"); if(!button) return;
  const product=PRODUCTS.find(p=>p.id===Number(button.dataset.add));
  const card=button.closest(".product-card");
  const qtySelect=card?card.querySelector(".qty-select"):null;
  const variantSelect=card?card.querySelector(".variant-select"):null;
  const qtyToAdd=qtySelect?Number(qtySelect.value):1;
  let selectedVariant=null; let priceToUse=product.price;
  if(variantSelect && product.variants){ selectedVariant=variantSelect.value; const v=product.variants.find(x=>x.label===selectedVariant); if(v) priceToUse=v.price; }
  const cartKey=product.id+(selectedVariant?"-"+selectedVariant:"");
  const existing=cart.find(i=>i.cartKey===cartKey);
  if(existing) existing.qty+=qtyToAdd; else cart.push({...product, price:priceToUse, variant:selectedVariant, cartKey, qty:qtyToAdd});
  updateCart(); button.textContent="✓ Added"; setTimeout(()=>button.textContent="🛒 Add to Cart",900);
});
document.getElementById("cartItems").addEventListener("click", e=>{ const b=e.target.closest("[data-remove]"); if(!b) return; cart=cart.filter(i=>i.cartKey!==b.dataset.remove); updateCart(); });
document.getElementById("cartTrigger").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);
document.getElementById("checkoutButton").addEventListener("click", ()=>{
  if(!cart.length) return alert("Your cart is empty. Add a product first.");
  const lines=cart.map(i=>`• ${i.name}${i.variant?" ("+i.variant+")":""} x${i.qty} — ${money(i.price*i.qty)}`);
  const subtotal=cart.reduce((s,i)=>s+i.price*i.qty,0);
  const delivery=DELIVERY_OPTIONS[selectedDelivery];
  const grandTotal=subtotal+delivery.fee;
  const deliveryText=selectedDelivery==="paxi" ? "Delivery: Outside Thohoyandou - Paxi (to be confirmed)" : `Delivery: Around Thohoyandou - ${money(delivery.fee)}`;
  const message=`Hello Timeless Treasures! I would like to place an order:\n\n${lines.join("\n")}\n\nSubtotal: ${money(subtotal)}\n${deliveryText}\nTotal: ${money(grandTotal)}\n\nPlease confirm availability,account No and delivery details.`;
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,"_blank","noopener");
});
searchInput.addEventListener("input", renderProducts);
sortSelect.addEventListener("change", renderProducts);
document.getElementById("searchForm").addEventListener("submit", e=>{ e.preventDefault(); document.getElementById("products").scrollIntoView({behavior:"smooth"}); });
document.getElementById("menuToggle").addEventListener("click", ()=>{ const nav=document.getElementById("mainNav"); const opened=nav.classList.toggle("open"); document.getElementById("menuToggle").setAttribute("aria-expanded",String(opened)); });
document.querySelectorAll("#mainNav a").forEach(l=>l.addEventListener("click", ()=>{ document.getElementById("mainNav").classList.remove("open"); document.getElementById("menuToggle").setAttribute("aria-expanded","false"); }));
document.getElementById("whatsappLink").href=`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hello Timeless Treasures, I would like to make an enquiry.")}`;
document.getElementById("newsletterForm").addEventListener("submit", e=>{ e.preventDefault(); alert("Thank you for subscribing!"); e.target.reset(); });
document.getElementById("year").textContent=new Date().getFullYear();
renderDeliveryOptions();
renderProducts();
updateCart();
loadProductsFromSupabase();

// HAMBURGER MENU FIX
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');
if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', isOpen);
    menuToggle.textContent = isOpen ? '✕' : '☰';
  });
  // Close menu when a link is clicked
  mainNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      menuToggle.textContent = '☰';
    });
  });
}
