

// ==================== CONFIG =====================
const apiKey = "2c343dfe8fe246c9b7bff1b8e81e4da7"; // Leave blank to demo offline mode
const maxResults = 12;
const LS_FAVORITES = "srf_favorites_v1";
const LS_HISTORY = "srf_history_v1";
const LS_THEME = "srf_theme_v1";

// ==================== MOCK DATA =====================
const mockRecipes = [
  {
    id: 101,
    title: "Tomato Cheese Pasta",
    image: "https://images.unsplash.com/photo-1603133872878-684f93655e03?auto=format&fit=crop&w=800&q=80",
    usedIngredientCount: 2,
    missedIngredientCount: 1
  },
  {
    id: 102,
    title: "Veggie Sandwich Deluxe",
    image: "https://images.unsplash.com/photo-1565958011705-44e21199e5c3?auto=format&fit=crop&w=800&q=80",
    usedIngredientCount: 3,
    missedIngredientCount: 0
  },
  {
    id: 103,
    title: "Cheesy Baked Potatoes",
    image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    usedIngredientCount: 2,
    missedIngredientCount: 1
  }
];

const mockDetails = {
  101: {
    title: "Tomato Cheese Pasta",
    image: mockRecipes[0].image,
    extendedIngredients: [
      { original: "2 cups pasta" },
      { original: "1 cup tomato sauce" },
      { original: "½ cup cheese" }
    ],
    instructions: `<li>Boil pasta until soft.</li><li>Mix with tomato sauce.</li><li>Add cheese and bake 10 min.</li>`
  },
  102: {
    title: "Veggie Sandwich Deluxe",
    image: mockRecipes[1].image,
    extendedIngredients: [
      { original: "2 slices bread" },
      { original: "1 tomato, sliced" },
      { original: "1 cucumber, sliced" }
    ],
    instructions: `<li>Layer veggies on bread.</li><li>Add seasonings.</li><li>Grill or toast lightly.</li>`
  },
  103: {
    title: "Cheesy Baked Potatoes",
    image: mockRecipes[2].image,
    extendedIngredients: [
      { original: "2 large potatoes" },
      { original: "1 cup cheese" },
      { original: "1 tbsp olive oil" }
    ],
    instructions: `<li>Slice potatoes.</li><li>Drizzle with oil & top with cheese.</li><li>Bake 20 minutes.</li>`
  }
};

// ==================== DOM ELEMENTS =====================
const ingredientsInput = document.getElementById("ingredientsInput");
const searchBtn = document.getElementById("searchBtn");
const recipesContainer = document.getElementById("recipesContainer");
const loader = document.getElementById("loader");
const message = document.getElementById("message");
const modal = document.getElementById("modal");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");
const favoritesBtn = document.getElementById("favoritesBtn");
const favoritesPanel = document.getElementById("favoritesPanel");
const favoritesList = document.getElementById("favoritesList");
const closeFavorites = document.getElementById("closeFavorites");
const clearFavorites = document.getElementById("clearFavorites");
const historyContainer = document.getElementById("historyContainer");
const themeToggle = document.getElementById("themeToggle");

// ==================== INITIALIZE =====================
document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  renderHistory();
  renderFavoritesPanel();
  applySavedTheme();
});

// ==================== EVENTS =====================
function bindEvents() {
  searchBtn.addEventListener("click", handleSearch);
  ingredientsInput.addEventListener("keydown", e => { if(e.key==="Enter") handleSearch(); });
  closeModal.addEventListener("click", () => modal.classList.add("hidden"));
  window.addEventListener("click", e => { if(e.target===modal) modal.classList.add("hidden"); });
  favoritesBtn.addEventListener("click", () => favoritesPanel.classList.toggle("hidden"));
  closeFavorites.addEventListener("click", () => favoritesPanel.classList.add("hidden"));
  clearFavorites.addEventListener("click", clearAllFavorites);
  themeToggle.addEventListener("click", toggleTheme);
}

// ==================== SEARCH & FETCH =====================
async function handleSearch(){
  const ingredients = ingredientsInput.value.trim();
  if(!ingredients){ showMessage("⚠️ Enter ingredients first."); return; }
  saveHistory(ingredients);
  renderHistory();
  await getRecipes(ingredients);
}

async function getRecipes(ingredients){
  showLoader(true);
  showMessage("");
  recipesContainer.innerHTML = "";
  try {
    if (!apiKey) throw new Error("No API key provided");
    const res = await fetch(
      `https://api.spoonacular.com/recipes/findByIngredients?ingredients=${ingredients}&number=${maxResults}&apiKey=${apiKey}`
    );
    if(!res.ok) throw new Error("API Error");
    const data = await res.json();
    if(!data || data.length===0) throw new Error("No data");
    renderRecipes(data);
  } catch (err) {
    console.warn("Offline mode: showing mock recipes", err.message);
    renderRecipes(mockRecipes);
    showMessage("⚠️ Offline demo mode: showing mock recipes");
  } finally {
    showLoader(false);
  }
}

// ==================== RENDER RECIPE CARDS =====================
function renderRecipes(recipes){
  recipesContainer.innerHTML = "";
  recipes.forEach(r=>{
    const card = document.createElement("div");
    card.className="recipe";
    const isFav = isFavorite(r.id);
    card.innerHTML = `
      <div class="heart ${isFav?"fav":""}" data-id="${r.id}">${isFav?"❤️":"🤍"}</div>
      <img src="${r.image}" alt="${r.title}">
      <div class="body">
        <h3>${r.title}</h3>
        <button class="primary small-btn" data-id="${r.id}">View</button>
      </div>`;
    card.querySelector(".heart").onclick = ()=>toggleFavorite(r);
    card.querySelector(".small-btn").onclick = ()=>openDetails(r.id);
    recipesContainer.appendChild(card);
  });
}

// ==================== MODAL =====================
async function openDetails(id){
  modal.classList.remove("hidden");
  modalBody.innerHTML="<p class='muted'>Loading details...</p>";
  try {
    if(!apiKey) throw new Error("Offline demo mode");
    const res = await fetch(`https://api.spoonacular.com/recipes/${id}/information?apiKey=${apiKey}`);
    if(!res.ok) throw new Error("API Error");
    const info = await res.json();
    renderModal(info);
  } catch (err) {
    console.warn("Offline details:", err.message);
    const mock = mockDetails[id];
    if(mock) renderModal(mock);
    else modalBody.innerHTML="<p class='muted'>⚠️ Details unavailable in demo mode.</p>";
  }
}

function renderModal(info){
  const ingr = info.extendedIngredients.map(i=>`<li>${i.original}</li>`).join("");
  modalBody.innerHTML = `
    <img src="${info.image}" alt="${info.title}">
    <h2>${info.title}</h2>
    <button id="favInModal" class="primary">${isFavorite(info.id)?"Saved ❤️":"Save ❤️"}</button>
    <h4>Ingredients</h4><ul>${ingr}</ul>
    <h4>Instructions</h4><ol>${info.instructions || "<li>No instructions available</li>"}</ol>
  `;
  document.getElementById("favInModal").onclick = ()=>{
    toggleFavorite(info);
    document.getElementById("favInModal").textContent = isFavorite(info.id)?"Saved ❤️":"Save ❤️";
  };
}

// ==================== FAVORITES =====================
function loadFavorites(){ return JSON.parse(localStorage.getItem(LS_FAVORITES)||"[]"); }
function saveFavorites(list){ localStorage.setItem(LS_FAVORITES, JSON.stringify(list)); }
function isFavorite(id){ return loadFavorites().some(f=>f.id===id); }
function toggleFavorite(item){
  let fav = loadFavorites();
  const idx = fav.findIndex(f=>f.id===item.id);
  if(idx>=0) fav.splice(idx,1);
  else fav.unshift({id:item.id,title:item.title,image:item.image});
  saveFavorites(fav);
  renderFavoritesPanel();
}
function renderFavoritesPanel(){
  const fav = loadFavorites();
  favoritesList.innerHTML="";
  if(fav.length===0){ favoritesList.innerHTML="<p class='muted'>No favorites saved.</p>"; return; }
  fav.forEach(f=>{
    const el=document.createElement("div");
    el.className="fav-item";
    el.innerHTML=`
      <img src="${f.image}" alt="">
      <div style="flex:1">${f.title}</div>
      <button class="icon-btn" onclick="openDetails(${f.id})">👁️</button>
      <button class="icon-btn" onclick="removeFavorite(${f.id})">✖</button>`;
    favoritesList.appendChild(el);
  });
}
function removeFavorite(id){
  let fav=loadFavorites().filter(f=>f.id!==id);
  saveFavorites(fav);
  renderFavoritesPanel();
}
function clearAllFavorites(){
  localStorage.removeItem(LS_FAVORITES);
  renderFavoritesPanel();
}

// ==================== HISTORY =====================
function saveHistory(q){
  let h = JSON.parse(localStorage.getItem(LS_HISTORY)||"[]");
  h = [q, ...h.filter(i=>i!==q)].slice(0,5);
  localStorage.setItem(LS_HISTORY, JSON.stringify(h));
}
function renderHistory(){
  const h = JSON.parse(localStorage.getItem(LS_HISTORY)||"[]");
  historyContainer.innerHTML="";
  h.forEach(q=>{
    const btn=document.createElement("button");
    btn.textContent=q;
    btn.onclick=()=>{ ingredientsInput.value=q; handleSearch(); };
    historyContainer.appendChild(btn);
  });
}

// ==================== THEME =====================
function applySavedTheme(){
  const t=localStorage.getItem(LS_THEME)||"light";
  setTheme(t);
}
function toggleTheme(){
  const current=document.documentElement.getAttribute("data-theme")||"light";
  setTheme(current==="light"?"dark":"light");
}
function setTheme(name){
  document.documentElement.setAttribute("data-theme",name);
  themeToggle.textContent = name==="dark"?"☀️":"🌙";
  localStorage.setItem(LS_THEME,name);
}

// ==================== UTILITIES =====================
function showLoader(show){ loader.classList.toggle("hidden",!show); }
function showMessage(msg){ message.textContent=msg; }
