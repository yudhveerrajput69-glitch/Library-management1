/* ═══════════════════════════════════════════════════════════
   BIBLIOTHECA — Smart Library System
   script.js — Complete Application Logic
═══════════════════════════════════════════════════════════ */

'use strict';

// ─────────────────────────────────────────────────────────
// CONSTANTS & CONFIG
// ─────────────────────────────────────────────────────────
const ADMIN_EMAIL    = 'admin@gmail.com';
const ADMIN_PASSWORD = '1234';
const LOAN_DAYS_DEFAULT = 14;

const BOOK_EMOJIS = ['📚','📖','📕','📗','📘','📙','📓','📔','📒','📃'];
const COVER_COLORS = 10; // 0-9 class names

const DEFAULT_BOOKS = [
  { id:'b1', title:'The Great Gatsby', author:'F. Scott Fitzgerald', category:'Classic', year:1925, isbn:'978-0743273565', description:'A story of the fabulously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan.', status:'available', addedAt: Date.now()-86400000*10 },
  { id:'b2', title:'To Kill a Mockingbird', author:'Harper Lee', category:'Classic', year:1960, isbn:'978-0061935466', description:'The story of racial injustice and the loss of innocence in the American South.', status:'available', addedAt: Date.now()-86400000*9 },
  { id:'b3', title:'1984', author:'George Orwell', category:'Dystopian', year:1949, isbn:'978-0451524935', description:'A dystopian social science fiction novel about totalitarianism and mass surveillance.', status:'available', addedAt: Date.now()-86400000*8 },
  { id:'b4', title:'Sapiens', author:'Yuval Noah Harari', category:'Non-Fiction', year:2011, isbn:'978-0062316097', description:'A brief history of humankind from the Stone Age to the 21st century.', status:'available', addedAt: Date.now()-86400000*7 },
  { id:'b5', title:'Atomic Habits', author:'James Clear', category:'Self-Help', year:2018, isbn:'978-0735211292', description:'Tiny changes, remarkable results — a guide to building good habits.', status:'available', addedAt: Date.now()-86400000*6 },
  { id:'b6', title:'The Alchemist', author:'Paulo Coelho', category:'Fiction', year:1988, isbn:'978-0062315007', description:'A philosophical novel about a young Andalusian shepherd seeking treasure.', status:'available', addedAt: Date.now()-86400000*5 },
  { id:'b7', title:'Thinking, Fast and Slow', author:'Daniel Kahneman', category:'Psychology', year:2011, isbn:'978-0374533557', description:'An exploration of two systems of thought and how they shape our judgments.', status:'available', addedAt: Date.now()-86400000*4 },
  { id:'b8', title:'The Pragmatic Programmer', author:'David Thomas', category:'Technology', year:2019, isbn:'978-0135957059', description:'A guide to becoming a better programmer by improving your skills and thought processes.', status:'available', addedAt: Date.now()-86400000*3 },
  { id:'b9', title:'Dune', author:'Frank Herbert', category:'Sci-Fi', year:1965, isbn:'978-0441013593', description:'A science fiction novel set in a distant future amidst a feudal interstellar society.', status:'available', addedAt: Date.now()-86400000*2 },
  { id:'b10', title:'The Psychology of Money', author:'Morgan Housel', category:'Finance', year:2020, isbn:'978-0857197689', description:'Timeless lessons on wealth, greed, and happiness through short stories.', status:'available', addedAt: Date.now()-86400000*1 },
  { id:'b11', title:'Pride and Prejudice', author:'Jane Austen', category:'Classic', year:1813, isbn:'978-0141439518', description:'A romantic novel of manners set in early 19th-century England.', status:'available', addedAt: Date.now() },
  { id:'b12', title:'Clean Code', author:'Robert C. Martin', category:'Technology', year:2008, isbn:'978-0132350884', description:'A handbook of agile software craftsmanship, principles and best practices.', status:'available', addedAt: Date.now()-1000 },
];

// ─────────────────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────────────────
let currentUser   = null;  // logged-in user object
let currentRole   = 'user';
let selectedRole  = 'user';
let currentDetailBookId = null;
let confirmCallback = null;
let activeUserCatFilter = 'all';

// ─────────────────────────────────────────────────────────
// STORAGE HELPERS
// ─────────────────────────────────────────────────────────
const LS = {
  get: (k, def=null) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) { console.error(e); } },
};

function getBooks()         { return LS.get('lib_books', DEFAULT_BOOKS); }
function saveBooks(b)       { LS.set('lib_books', b); }
function getUsers()         { return LS.get('lib_users', []); }
function saveUsers(u)       { LS.set('lib_users', u); }
function getIssues()        { return LS.get('lib_issues', []); }
function saveIssues(i)      { LS.set('lib_issues', i); }
function getActivity()      { return LS.get('lib_activity', []); }
function saveActivity(a)    { LS.set('lib_activity', a); }
function getRatings()       { return LS.get('lib_ratings', {}); }
function saveRatings(r)     { LS.set('lib_ratings', r); }
function getFavorites()     { return LS.get('lib_favorites_' + (currentUser?.id||''), []); }
function saveFavorites(f)   { LS.set('lib_favorites_' + (currentUser?.id||''), f); }
function getTheme()         { return LS.get('lib_theme', 'light'); }
function saveTheme(t)       { LS.set('lib_theme', t); }

// Ensure default books seeded
(function seedBooks() {
  if (!localStorage.getItem('lib_books')) { saveBooks(DEFAULT_BOOKS); }
})();

// ─────────────────────────────────────────────────────────
// ACTIVITY LOG
// ─────────────────────────────────────────────────────────
function logActivity(msg, type='add') {
  const acts = getActivity();
  acts.unshift({ id: Date.now(), msg, type, time: new Date().toLocaleString() });
  if (acts.length > 200) acts.pop();
  saveActivity(acts);
}

// ─────────────────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────────────────
function showToast(msg, type='success') {
  const icons = { success:'fa-circle-check', error:'fa-circle-xmark', info:'fa-circle-info', warning:'fa-triangle-exclamation' };
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<i class="fa-solid ${icons[type]||icons.info} toast-icon"></i>
                 <span class="toast-msg">${msg}</span>
                 <button class="toast-close" onclick="this.closest('.toast').remove()"><i class="fa-solid fa-xmark"></i></button>`;
  c.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 350); }, 3600);
}

// ─────────────────────────────────────────────────────────
// THEME
// ─────────────────────────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  saveTheme(theme);
  const isDark = theme === 'dark';
  document.querySelectorAll('[id$="ThemeIcon"]').forEach(i => {
    i.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  });
  document.querySelectorAll('[id$="ThemeLabel"]').forEach(l => {
    l.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  });
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

// ─────────────────────────────────────────────────────────
// PAGE NAVIGATION
// ─────────────────────────────────────────────────────────
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => {
    p.classList.remove('active');
    p.style.display = 'none';
  });
  const page = document.getElementById(id);
  page.style.display = id === 'userDashboard' || id === 'adminDashboard' ? 'flex' : 'flex';
  page.classList.add('active');
}

function showLogin() {
  document.getElementById('loginError').classList.add('hidden');
  showPage('loginPage');
}
function showRegister() {
  document.getElementById('regError').classList.add('hidden');
  showPage('registerPage');
}

// ─────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────
function setRole(role) {
  selectedRole = role;
  document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`[data-role="${role}"]`).classList.add('active');
}

function togglePass(btn) {
  const inp = btn.previousElementSibling || btn.parentElement.querySelector('input[type]');
  const input = btn.closest('.input-wrap').querySelector('input');
  input.type = input.type === 'password' ? 'text' : 'password';
  btn.querySelector('i').className = input.type === 'password' ? 'fa-regular fa-eye' : 'fa-regular fa-eye-slash';
}

function handleLogin() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl    = document.getElementById('loginError');
  errEl.classList.add('hidden');

  if (!email || !password) {
    errEl.textContent = 'Please fill in all fields.'; errEl.classList.remove('hidden'); return;
  }

  // Librarian check
  if (selectedRole === 'librarian') {
    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      currentUser = { id:'admin', name:'Librarian', email: ADMIN_EMAIL, role:'librarian' };
      currentRole = 'librarian';
      initAdminDashboard();
      showPage('adminDashboard');
      return;
    }
    errEl.textContent = 'Invalid librarian credentials.'; errEl.classList.remove('hidden'); return;
  }

  // User check
  const users = getUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) {
    errEl.textContent = 'Invalid email or password.'; errEl.classList.remove('hidden'); return;
  }
  currentUser = user;
  currentRole = 'user';
  initUserDashboard();
  showPage('userDashboard');
}

function handleRegister() {
  const name     = document.getElementById('regName').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const errEl    = document.getElementById('regError');
  errEl.classList.add('hidden');

  if (!name || !email || !password) {
    errEl.textContent = 'Please fill in all fields.'; errEl.classList.remove('hidden'); return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errEl.textContent = 'Enter a valid email address.'; errEl.classList.remove('hidden'); return;
  }
  if (password.length < 4) {
    errEl.textContent = 'Password must be at least 4 characters.'; errEl.classList.remove('hidden'); return;
  }
  if (email.toLowerCase() === ADMIN_EMAIL) {
    errEl.textContent = 'This email is reserved.'; errEl.classList.remove('hidden'); return;
  }
  const users = getUsers();
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    errEl.textContent = 'An account with this email already exists.'; errEl.classList.remove('hidden'); return;
  }

  const newUser = {
    id: 'u' + Date.now(),
    name, email, password,
    role: 'user',
    joinedAt: Date.now(),
  };
  users.push(newUser);
  saveUsers(users);
  logActivity(`New member registered: ${name}`, 'add');
  showToast(`Welcome, ${name}! Account created.`, 'success');
  showLogin();
}

function logout() {
  currentUser = null; currentRole = 'user';
  showPage('loginPage');
}

// ─────────────────────────────────────────────────────────
// UTILS
// ─────────────────────────────────────────────────────────
function getCoverClass(bookId) {
  let n = 0;
  for (let i = 0; i < bookId.length; i++) n += bookId.charCodeAt(i);
  return 'cover-' + (n % COVER_COLORS);
}
function getCoverEmoji(bookId) {
  let n = 0;
  for (let i = 0; i < bookId.length; i++) n += bookId.charCodeAt(i);
  return BOOK_EMOJIS[n % BOOK_EMOJIS.length];
}
function getBookStatus(book) {
  const issues = getIssues();
  const activeIssue = issues.find(i => i.bookId === book.id && !i.returned);
  if (!activeIssue) return { status:'available', label:'Available', issue: null };
  const due = new Date(activeIssue.dueDate);
  const now = new Date();
  const isOverdue = now > due;
  return {
    status: isOverdue ? 'overdue' : 'issued',
    label: isOverdue ? 'Overdue' : 'Issued',
    issue: activeIssue,
    daysOverdue: isOverdue ? Math.floor((now-due)/86400000) : 0,
  };
}
function formatDate(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}
function timeAgo(ts) {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return Math.floor(diff/60000) + 'm ago';
  if (diff < 86400000) return Math.floor(diff/3600000) + 'h ago';
  return Math.floor(diff/86400000) + 'd ago';
}
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning,';
  if (h < 17) return 'Good afternoon,';
  return 'Good evening,';
}
function getCategories() {
  const books = getBooks();
  return [...new Set(books.map(b => b.category).filter(Boolean))].sort();
}
function getUserRating(bookId) {
  const ratings = getRatings();
  return ratings[currentUser?.id + '_' + bookId] || 0;
}
function setUserRating(bookId, stars) {
  const ratings = getRatings();
  ratings[currentUser?.id + '_' + bookId] = stars;
  saveRatings(ratings);
  logActivity(`Rated "${getBooks().find(b=>b.id===bookId)?.title||bookId}" ${stars} star(s)`, 'rate');
}
function getAvgRating(bookId) {
  const ratings = getRatings();
  const vals = Object.entries(ratings)
    .filter(([k]) => k.endsWith('_'+bookId))
    .map(([,v]) => v);
  if (!vals.length) return 0;
  return (vals.reduce((a,b) => a+b, 0) / vals.length).toFixed(1);
}

// ─────────────────────────────────────────────────────────
// BOOK CARD RENDERER (user view)
// ─────────────────────────────────────────────────────────
function renderBookCard(book, context='browse') {
  const { status, label, daysOverdue } = getBookStatus(book);
  const favs = getFavorites();
  const isFav = favs.includes(book.id);
  const userRating = getUserRating(book.id);
  const avgRating = getAvgRating(book.id);
  const coverClass = getCoverClass(book.id);
  const coverEmoji = getCoverEmoji(book.id);

  let badgeClass = 'badge-available';
  if (status === 'issued') badgeClass = 'badge-issued';
  if (status === 'overdue') badgeClass = 'badge-overdue';

  let actionBtn = '';
  if (context === 'browse') {
    const myIssue = getIssues().find(i => i.bookId === book.id && i.userId === currentUser?.id && !i.returned);
    if (myIssue) {
      actionBtn = `<button class="btn-issue-sm" disabled>In My Books</button>`;
    } else if (status === 'available') {
      actionBtn = `<button class="btn-issue-sm" onclick="event.stopPropagation();requestBook('${book.id}')">Request</button>`;
    } else {
      actionBtn = `<button class="btn-issue-sm" disabled>${label}</button>`;
    }
  } else if (context === 'issued') {
    const issue = getIssues().find(i => i.bookId === book.id && i.userId === currentUser?.id && !i.returned);
    const dueStr = issue ? formatDate(issue.dueDate) : '—';
    const isOD = issue && new Date() > new Date(issue.dueDate);
    actionBtn = `<span class="issued-due ${isOD?'overdue-text':''}"><i class="fa-regular fa-calendar"></i> Due: ${dueStr}</span>`;
  }

  const starsHtml = [1,2,3,4,5].map(s =>
    `<i class="fa-solid fa-star star mini-stars ${s<=userRating?'filled':''}" title="${s} star"></i>`
  ).join('');

  return `
    <div class="book-card" onclick="openBookDetail('${book.id}')">
      <div class="book-cover ${coverClass}">${coverEmoji}</div>
      <div class="book-body">
        <div class="book-title">${book.title}</div>
        <div class="book-author">by ${book.author}</div>
        <div class="book-meta">
          <span class="badge ${badgeClass}">${label}</span>
          <span class="badge badge-cat">${book.category||'—'}</span>
        </div>
        <div class="stars mini-stars" style="margin-top:4px">${starsHtml}
          <span style="font-size:0.7rem;color:var(--text3);margin-left:4px">${avgRating>0?avgRating:''}</span>
        </div>
      </div>
      <div class="book-actions">
        <button class="btn-icon ${isFav?'fav-active':''}" title="${isFav?'Remove from favorites':'Add to favorites'}"
          onclick="event.stopPropagation();toggleFavorite('${book.id}',this)">
          <i class="fa-${isFav?'solid':'regular'} fa-heart"></i>
        </button>
        ${actionBtn}
      </div>
    </div>`;
}

// ─────────────────────────────────────────────────────────
// USER DASHBOARD INIT
// ─────────────────────────────────────────────────────────
function initUserDashboard() {
  if (!currentUser) return;
  // Welcome
  document.getElementById('greetingMsg').textContent = getGreeting();
  document.getElementById('welcomeName').textContent = currentUser.name.split(' ')[0];
  document.getElementById('userDisplayName').textContent = currentUser.name.split(' ')[0];
  document.getElementById('userAvatar').textContent = currentUser.name[0].toUpperCase();
  document.getElementById('profileName').textContent = currentUser.name;
  document.getElementById('profileEmail').textContent = currentUser.email;
  document.getElementById('profileAvatar').textContent = currentUser.name[0].toUpperCase();
  document.getElementById('editName').value = currentUser.name;
  document.getElementById('editPassword').value = '';

  // Build category chips
  buildCategoryChips();

  // Render all tabs
  renderUserHome();
  renderAllBooks();
  renderIssuedBooks();
  renderFavorites();
  renderUserHistory();
  updateUserStats();
  updateLoginStats();
}

function updateLoginStats() {
  const books = getBooks();
  const issues = getIssues().filter(i => !i.returned);
  const users = getUsers();
  document.getElementById('totalBooksCount').textContent = books.length;
  document.getElementById('issuedBooksCount').textContent = issues.length;
  document.getElementById('totalUsersCount').textContent = users.length;
}

function updateUserStats() {
  const books = getBooks();
  const myIssues = getIssues().filter(i => i.userId === currentUser?.id && !i.returned);
  const favs = getFavorites();
  const available = books.filter(b => getBookStatus(b).status === 'available').length;

  document.getElementById('uTotalBooks').textContent = books.length;
  document.getElementById('uMyIssued').textContent = myIssues.length;
  document.getElementById('uMyFavs').textContent = favs.length;
  document.getElementById('uAvailable').textContent = available;
  document.getElementById('issuedBadge').textContent = myIssues.length;
  document.getElementById('favBadge').textContent = favs.length;

  // Profile stats
  const allMyIssues = getIssues().filter(i => i.userId === currentUser?.id);
  const ratings = getRatings();
  const ratedCount = Object.keys(ratings).filter(k => k.startsWith(currentUser?.id)).length;
  document.getElementById('pTotalIssued').textContent = allMyIssues.length;
  document.getElementById('pTotalFavs').textContent = favs.length;
  document.getElementById('pTotalRated').textContent = ratedCount;

  // Search bar visibility
  const uBooksTab = document.getElementById('tab-uBooks');
  const isActive = uBooksTab && uBooksTab.classList.contains('active');
  const sb = document.getElementById('userSearchBar');
  if (sb) sb.style.display = isActive ? 'flex' : 'none';
}

function buildCategoryChips() {
  const cats = getCategories();
  const container = document.getElementById('categoryFilterChips');
  container.innerHTML = `<button class="chip ${activeUserCatFilter==='all'?'active':''}" onclick="setCatFilter('all',this)">All</button>`;
  cats.forEach(cat => {
    container.innerHTML += `<button class="chip ${activeUserCatFilter===cat?'active':''}" onclick="setCatFilter('${cat}',this)">${cat}</button>`;
  });
}
function setCatFilter(cat, btn) {
  activeUserCatFilter = cat;
  document.querySelectorAll('#categoryFilterChips .chip').forEach(c => c.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderAllBooks();
}

function renderUserHome() {
  const books = getBooks();
  const recent = [...books].sort((a,b)=>b.addedAt-a.addedAt).slice(0,4);
  const myIssues = getIssues().filter(i => i.userId === currentUser?.id && !i.returned)
    .map(i => books.find(b => b.id === i.bookId)).filter(Boolean);

  const rg = document.getElementById('recentBooksGrid');
  rg.innerHTML = recent.length ? recent.map(b => renderBookCard(b)).join('') :
    `<div class="empty-state"><i class="fa-solid fa-books"></i><p>No books yet.</p></div>`;

  const ig = document.getElementById('homeIssuedGrid');
  ig.innerHTML = myIssues.length ? myIssues.map(b => renderBookCard(b,'issued')).join('') :
    `<div class="empty-state"><i class="fa-regular fa-bookmark"></i><p>No active loans.</p></div>`;
}

function renderAllBooks() {
  const books = getBooks();
  const search = (document.getElementById('userSearchInput')?.value||'').toLowerCase();
  const sort = document.getElementById('sortSelect')?.value || 'newest';

  let filtered = books.filter(b => {
    const matchSearch = !search || b.title.toLowerCase().includes(search) || b.author.toLowerCase().includes(search);
    const matchCat = activeUserCatFilter === 'all' || b.category === activeUserCatFilter;
    return matchSearch && matchCat;
  });

  filtered.sort((a,b) => {
    if (sort==='newest') return b.addedAt - a.addedAt;
    if (sort==='oldest') return a.addedAt - b.addedAt;
    if (sort==='az')     return a.title.localeCompare(b.title);
    if (sort==='za')     return b.title.localeCompare(a.title);
    return 0;
  });

  const grid = document.getElementById('allBooksGrid');
  grid.innerHTML = filtered.length ? filtered.map(b => renderBookCard(b)).join('') :
    `<div class="empty-state"><i class="fa-solid fa-magnifying-glass"></i><p>No books match your search.</p></div>`;
}

function filterBooks() { renderAllBooks(); }

function renderIssuedBooks() {
  const books = getBooks();
  const myIssues = getIssues().filter(i => i.userId === currentUser?.id && !i.returned)
    .map(i => books.find(b => b.id === i.bookId)).filter(Boolean);

  const grid = document.getElementById('issuedBooksGrid');
  grid.innerHTML = myIssues.length ? myIssues.map(b => renderBookCard(b,'issued')).join('') :
    `<div class="empty-state"><i class="fa-solid fa-bookmark"></i><p>You have no active loans.</p></div>`;

  document.getElementById('issuedBadge').textContent = myIssues.length;
}

function renderFavorites() {
  const books = getBooks();
  const favIds = getFavorites();
  const favBooks = books.filter(b => favIds.includes(b.id));

  const grid = document.getElementById('favoritesGrid');
  grid.innerHTML = favBooks.length ? favBooks.map(b => renderBookCard(b)).join('') :
    `<div class="empty-state"><i class="fa-regular fa-heart"></i><p>No favorites yet. Heart a book to save it here.</p></div>`;

  document.getElementById('favBadge').textContent = favIds.length;
  if (document.getElementById('uMyFavs')) document.getElementById('uMyFavs').textContent = favIds.length;
}

function renderUserHistory() {
  const acts = getActivity();
  const list = document.getElementById('userActivityList');
  list.innerHTML = acts.length ? acts.map(a => activityItem(a)).join('') :
    `<div class="empty-state"><i class="fa-solid fa-clock-rotate-left"></i><p>No activity yet.</p></div>`;
}

function activityItem(a) {
  const icons = { add:'fa-plus', issue:'fa-bookmark', return:'fa-rotate-left', fav:'fa-heart', rate:'fa-star', delete:'fa-trash' };
  return `<div class="activity-item">
    <div class="act-icon ${a.type}"><i class="fa-solid ${icons[a.type]||'fa-circle-dot'}"></i></div>
    <div class="act-text">
      <div class="act-msg">${a.msg}</div>
      <div class="act-time">${a.time}</div>
    </div>
  </div>`;
}

// ─────────────────────────────────────────────────────────
// TAB SWITCHING
// ─────────────────────────────────────────────────────────
function switchUserTab(tabId, el) {
  document.querySelectorAll('#userDashboard .tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('#userDashboard .nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('tab-' + tabId).classList.add('active');
  if (el) el.classList.add('active');

  const titles = { uHome:'Dashboard', uBooks:'All Books', uIssued:'My Books', uFavorites:'Favorites', uHistory:'Activity', uProfile:'Profile' };
  document.getElementById('userHeaderTitle').textContent = titles[tabId] || tabId;

  const sb = document.getElementById('userSearchBar');
  sb.style.display = tabId === 'uBooks' ? 'flex' : 'none';

  if (tabId === 'uBooks') renderAllBooks();
  if (tabId === 'uIssued') renderIssuedBooks();
  if (tabId === 'uFavorites') renderFavorites();
  if (tabId === 'uHistory') renderUserHistory();
  updateUserStats();

  // Close sidebar on mobile
  document.getElementById('userSidebar').classList.remove('open');
}

function switchAdminTab(tabId, el) {
  document.querySelectorAll('#adminDashboard .tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('#adminDashboard .nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('tab-' + tabId).classList.add('active');
  if (el) el.classList.add('active');

  const titles = { aHome:'Dashboard', aBooks:'Books', aIssue:'Issue Book', aReturn:'Returns', aMembers:'Members', aActivity:'Activity Log' };
  document.getElementById('adminHeaderTitle').textContent = titles[tabId] || tabId;

  if (tabId === 'aHome')     renderAdminHome();
  if (tabId === 'aBooks')    renderAdminBooks();
  if (tabId === 'aIssue')    renderIssueTab();
  if (tabId === 'aReturn')   renderReturnTab();
  if (tabId === 'aMembers')  renderMembersTab();
  if (tabId === 'aActivity') renderAdminActivity();

  document.getElementById('adminSidebar').classList.remove('open');
}

function toggleSidebar(id) {
  document.getElementById(id).classList.toggle('open');
}

// ─────────────────────────────────────────────────────────
// BOOK ACTIONS (user)
// ─────────────────────────────────────────────────────────
function requestBook(bookId) {
  const books = getBooks();
  const book = books.find(b => b.id === bookId);
  if (!book) return;

  const { status } = getBookStatus(book);
  if (status !== 'available') { showToast('Book is not available.', 'error'); return; }

  const existing = getIssues().find(i => i.bookId === bookId && i.userId === currentUser.id && !i.returned);
  if (existing) { showToast('You already have this book.', 'warning'); return; }

  // Auto-issue (user request) with default 14 day loan
  const dueDate = new Date(Date.now() + LOAN_DAYS_DEFAULT * 86400000).toISOString().split('T')[0];
  const issues = getIssues();
  issues.push({
    id: 'i' + Date.now(),
    bookId, userId: currentUser.id,
    userName: currentUser.name,
    bookTitle: book.title,
    issuedAt: Date.now(),
    dueDate,
    returned: false,
    issuedBy: 'user-request',
  });
  saveIssues(issues);
  logActivity(`"${book.title}" issued to ${currentUser.name}`, 'issue');
  showToast(`"${book.title}" added to your books!`, 'success');
  renderAllBooks();
  renderIssuedBooks();
  renderUserHome();
  updateUserStats();
  closeDetailModal();
}

function toggleFavorite(bookId, btn) {
  const favs = getFavorites();
  const idx = favs.indexOf(bookId);
  const book = getBooks().find(b => b.id === bookId);
  if (idx === -1) {
    favs.push(bookId);
    if (btn) { btn.classList.add('fav-active'); btn.querySelector('i').className = 'fa-solid fa-heart'; }
    logActivity(`Added "${book?.title}" to favorites`, 'fav');
    showToast('Added to favorites!', 'success');
  } else {
    favs.splice(idx, 1);
    if (btn) { btn.classList.remove('fav-active'); btn.querySelector('i').className = 'fa-regular fa-heart'; }
    logActivity(`Removed "${book?.title}" from favorites`, 'fav');
    showToast('Removed from favorites.', 'info');
  }
  saveFavorites(favs);
  updateUserStats();
  if (document.getElementById('tab-uFavorites').classList.contains('active')) renderFavorites();
}

// ─────────────────────────────────────────────────────────
// BOOK DETAIL MODAL
// ─────────────────────────────────────────────────────────
function openBookDetail(bookId) {
  currentDetailBookId = bookId;
  const books = getBooks();
  const book = books.find(b => b.id === bookId);
  if (!book) return;

  const { status, label, daysOverdue } = getBookStatus(book);
  const coverClass = getCoverClass(bookId);
  const emoji = getCoverEmoji(bookId);
  const favs = getFavorites();
  const isFav = favs.includes(bookId);
  const userRating = getUserRating(bookId);
  const avgRating = getAvgRating(bookId);

  document.getElementById('detailTitle').textContent = book.title;
  document.getElementById('detailCover').className = `book-cover-lg ${coverClass}`;
  document.getElementById('detailCover').textContent = emoji;
  document.getElementById('detailBookTitle').textContent = book.title;
  document.getElementById('detailAuthor').textContent = 'by ' + book.author;
  document.getElementById('detailCategory').innerHTML = `<span class="badge badge-cat">${book.category||'—'}</span>`;
  document.getElementById('detailYear').innerHTML = book.year ? `<span class="badge badge-cat">${book.year}</span>` : '';
  document.getElementById('detailISBN').innerHTML = book.isbn ? `<span class="badge badge-cat">ISBN: ${book.isbn}</span>` : '';
  document.getElementById('detailDesc').textContent = book.description || 'No description available.';

  // Status
  let badgeClass = 'badge-available';
  if (status==='issued') badgeClass='badge-issued';
  if (status==='overdue') badgeClass='badge-overdue';
  let statusHtml = `<span class="badge ${badgeClass}" style="font-size:0.85rem;padding:5px 12px">${label}</span>`;
  if (status==='overdue') statusHtml += ` <span style="font-size:0.82rem;color:var(--rose)">${daysOverdue}d overdue</span>`;
  if (avgRating>0) statusHtml += ` <span style="color:var(--gold);font-size:0.85rem">★ ${avgRating} avg</span>`;
  document.getElementById('detailStatus').innerHTML = statusHtml;

  // Stars
  const starsEl = document.getElementById('detailStars');
  starsEl.innerHTML = [1,2,3,4,5].map(s =>
    `<i class="fa-solid fa-star star ${s<=userRating?'filled':''}" onclick="rateBook('${bookId}',${s})"></i>`
  ).join('');

  // Actions
  const actionsEl = document.getElementById('detailActions');
  if (currentRole === 'user') {
    const myIssue = getIssues().find(i => i.bookId === bookId && i.userId === currentUser?.id && !i.returned);
    let issueBtn = '';
    if (myIssue) issueBtn = `<button class="btn-ghost" disabled>In My Books</button>`;
    else if (status === 'available') issueBtn = `<button class="btn-primary" onclick="requestBook('${bookId}')"><i class="fa-solid fa-bookmark"></i> Request Book</button>`;
    else issueBtn = `<button class="btn-ghost" disabled>${label}</button>`;

    actionsEl.innerHTML = `
      ${issueBtn}
      <button class="btn-ghost ${isFav?'active-fav':''}" onclick="toggleFavorite('${bookId}',this);updateDetailFavBtn(this,'${bookId}')">
        <i class="fa-${isFav?'solid':'regular'} fa-heart"></i> ${isFav?'Unfavorite':'Favorite'}
      </button>`;
  } else {
    actionsEl.innerHTML = '';
  }

  openModal('bookDetailModal');
}

function updateDetailFavBtn(btn, bookId) {
  const favs = getFavorites();
  const isFav = favs.includes(bookId);
  btn.innerHTML = `<i class="fa-${isFav?'solid':'regular'} fa-heart"></i> ${isFav?'Unfavorite':'Favorite'}`;
}

function closeDetailModal() { closeModal('bookDetailModal'); }

function rateBook(bookId, stars) {
  setUserRating(bookId, stars);
  // Refresh stars in modal
  document.querySelectorAll('#detailStars .star').forEach((el, i) => {
    el.classList.toggle('filled', i < stars);
  });
  showToast(`Rated ${stars} star${stars>1?'s':''}!`, 'success');
  // Refresh cards if open
  if (document.getElementById('tab-uBooks').classList.contains('active')) renderAllBooks();
  if (document.getElementById('tab-uHome').classList.contains('active')) renderUserHome();
}

// ─────────────────────────────────────────────────────────
// PROFILE
// ─────────────────────────────────────────────────────────
function saveProfile() {
  const name = document.getElementById('editName').value.trim();
  const pass = document.getElementById('editPassword').value;
  if (!name) { showToast('Name cannot be empty.', 'error'); return; }

  const users = getUsers();
  const idx = users.findIndex(u => u.id === currentUser.id);
  if (idx === -1) { showToast('User not found.', 'error'); return; }

  users[idx].name = name;
  if (pass) users[idx].password = pass;
  saveUsers(users);
  currentUser = users[idx];
  document.getElementById('userDisplayName').textContent = name.split(' ')[0];
  document.getElementById('userAvatar').textContent = name[0].toUpperCase();
  document.getElementById('profileName').textContent = name;
  document.getElementById('profileAvatar').textContent = name[0].toUpperCase();
  document.getElementById('welcomeName').textContent = name.split(' ')[0];
  showToast('Profile updated!', 'success');
}

// ─────────────────────────────────────────────────────────
// ADMIN DASHBOARD INIT
// ─────────────────────────────────────────────────────────
function initAdminDashboard() {
  renderAdminHome();
  populateAdminCatFilter();
}

function renderAdminHome() {
  const books = getBooks();
  const issues = getIssues();
  const users = getUsers();

  const activeIssues = issues.filter(i => !i.returned);
  const overdue = activeIssues.filter(i => new Date() > new Date(i.dueDate));

  document.getElementById('aTotalBooks').textContent   = books.length;
  document.getElementById('aIssuedBooks').textContent  = activeIssues.length;
  document.getElementById('aAvailBooks').textContent   = books.length - activeIssues.length;
  document.getElementById('aOverdueBooks').textContent = overdue.length;
  document.getElementById('aTotalMembers').textContent = users.length;

  // Return badge
  document.getElementById('returnsBadge').textContent = activeIssues.length;

  // Recent activity
  const acts = getActivity().slice(0,10);
  const al = document.getElementById('adminRecentActivity');
  al.innerHTML = acts.length ? acts.map(activityItem).join('') :
    `<p style="color:var(--text3);font-size:0.85rem;text-align:center;padding:20px">No activity yet.</p>`;

  // Overdue list
  const ol = document.getElementById('overdueList');
  if (overdue.length) {
    ol.innerHTML = overdue.map(i => {
      const days = Math.floor((Date.now() - new Date(i.dueDate)) / 86400000);
      return `<div class="overdue-item">
        <i class="fa-solid fa-circle-exclamation" style="color:var(--rose)"></i>
        <div><div class="oi-book">${i.bookTitle}</div><div style="font-size:0.75rem;color:var(--text3)">${i.userName}</div></div>
        <span class="oi-days">${days}d overdue</span>
      </div>`;
    }).join('');
  } else {
    ol.innerHTML = `<p style="color:var(--text3);font-size:0.85rem;text-align:center;padding:20px">No overdue books. 🎉</p>`;
  }

  updateLoginStats();
}

// ─────────────────────────────────────────────────────────
// ADMIN BOOKS
// ─────────────────────────────────────────────────────────
function populateAdminCatFilter() {
  const cats = getCategories();
  const sel = document.getElementById('adminCatFilter');
  if (!sel) return;
  const current = sel.value;
  sel.innerHTML = `<option value="all">All Categories</option>` + cats.map(c => `<option value="${c}" ${c===current?'selected':''}>${c}</option>`).join('');

  // Also update datalist in modal
  const dl = document.getElementById('categoryList');
  if (dl) dl.innerHTML = cats.map(c => `<option value="${c}">`).join('');
}

function renderAdminBooks() {
  const books = getBooks();
  const search = (document.getElementById('adminBookSearch')?.value||'').toLowerCase();
  const cat = document.getElementById('adminCatFilter')?.value || 'all';

  const filtered = books.filter(b => {
    const ms = !search || b.title.toLowerCase().includes(search) || b.author.toLowerCase().includes(search);
    const mc = cat === 'all' || b.category === cat;
    return ms && mc;
  });

  const tbody = document.getElementById('adminBooksTable');
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text3);padding:30px">No books found.</td></tr>`;
    return;
  }

  const ratings = getRatings();
  tbody.innerHTML = filtered.map(b => {
    const { status, label } = getBookStatus(b);
    let badgeCls = 'badge-available'; if (status==='issued') badgeCls='badge-issued'; if (status==='overdue') badgeCls='badge-overdue';
    const avg = getAvgRating(b.id);
    return `<tr>
      <td><strong>${b.title}</strong>${b.isbn?`<br><small style="color:var(--text3);font-family:var(--font-mono)">ISBN: ${b.isbn}</small>`:''}</td>
      <td>${b.author}</td>
      <td><span class="badge badge-cat">${b.category||'—'}</span></td>
      <td>${b.year||'—'}</td>
      <td><span class="badge ${badgeCls}">${label}</span></td>
      <td><span style="color:var(--gold)">★</span> ${avg>0?avg:'—'}</td>
      <td>
        <button class="btn-icon" title="Edit" onclick="openBookModal('${b.id}')"><i class="fa-solid fa-pen"></i></button>
        <button class="btn-icon" title="Delete" onclick="deleteBook('${b.id}')" style="margin-left:4px"><i class="fa-solid fa-trash"></i></button>
      </td>
    </tr>`;
  }).join('');
}

// ─────────────────────────────────────────────────────────
// BOOK MODAL (add/edit)
// ─────────────────────────────────────────────────────────
function openBookModal(bookId) {
  const modalErr = document.getElementById('modalError');
  modalErr.classList.add('hidden');
  document.getElementById('editBookId').value = '';
  document.getElementById('bookTitle').value = '';
  document.getElementById('bookAuthor').value = '';
  document.getElementById('bookCategory').value = '';
  document.getElementById('bookYear').value = '';
  document.getElementById('bookISBN').value = '';
  document.getElementById('bookCopies').value = '1';
  document.getElementById('bookDesc').value = '';
  document.getElementById('modalTitle').textContent = 'Add New Book';
  populateAdminCatFilter();

  if (bookId) {
    const book = getBooks().find(b => b.id === bookId);
    if (book) {
      document.getElementById('editBookId').value = book.id;
      document.getElementById('bookTitle').value = book.title;
      document.getElementById('bookAuthor').value = book.author;
      document.getElementById('bookCategory').value = book.category || '';
      document.getElementById('bookYear').value = book.year || '';
      document.getElementById('bookISBN').value = book.isbn || '';
      document.getElementById('bookDesc').value = book.description || '';
      document.getElementById('modalTitle').textContent = 'Edit Book';
    }
  }
  openModal('bookModal');
}
function closeBookModal() { closeModal('bookModal'); }

function saveBook() {
  const id       = document.getElementById('editBookId').value;
  const title    = document.getElementById('bookTitle').value.trim();
  const author   = document.getElementById('bookAuthor').value.trim();
  const category = document.getElementById('bookCategory').value.trim();
  const year     = parseInt(document.getElementById('bookYear').value) || null;
  const isbn     = document.getElementById('bookISBN').value.trim();
  const desc     = document.getElementById('bookDesc').value.trim();
  const modalErr = document.getElementById('modalError');
  modalErr.classList.add('hidden');

  if (!title || !author) {
    modalErr.textContent = 'Title and Author are required.'; modalErr.classList.remove('hidden'); return;
  }

  const books = getBooks();
  if (id) {
    // Edit
    const idx = books.findIndex(b => b.id === id);
    if (idx === -1) return;
    books[idx] = { ...books[idx], title, author, category, year, isbn, description: desc };
    saveBooks(books);
    logActivity(`Book updated: "${title}"`, 'add');
    showToast(`"${title}" updated.`, 'success');
  } else {
    // Add
    const newBook = {
      id: 'b' + Date.now(),
      title, author, category, year, isbn, description: desc,
      status: 'available',
      addedAt: Date.now(),
    };
    books.unshift(newBook);
    saveBooks(books);
    logActivity(`New book added: "${title}" by ${author}`, 'add');
    showToast(`"${title}" added to library!`, 'success');
    buildCategoryChips(); // update user filter
  }

  closeBookModal();
  renderAdminBooks();
  renderAdminHome();
  populateAdminCatFilter();
  updateLoginStats();
}

function deleteBook(bookId) {
  const book = getBooks().find(b => b.id === bookId);
  openConfirm(
    'Delete Book',
    `Delete "${book?.title}"? This cannot be undone.`,
    () => {
      let books = getBooks().filter(b => b.id !== bookId);
      saveBooks(books);
      let issues = getIssues().filter(i => i.bookId !== bookId);
      saveIssues(issues);
      logActivity(`Book deleted: "${book?.title}"`, 'delete');
      showToast(`"${book?.title}" deleted.`, 'info');
      renderAdminBooks();
      renderAdminHome();
      populateAdminCatFilter();
      updateLoginStats();
    }
  );
}

// ─────────────────────────────────────────────────────────
// ISSUE TAB (admin)
// ─────────────────────────────────────────────────────────
function renderIssueTab() {
  const users = getUsers();
  const books = getBooks();
  const issues = getIssues();

  // Populate members
  const memberSel = document.getElementById('issueMember');
  memberSel.innerHTML = `<option value="">Choose member…</option>` +
    users.map(u => `<option value="${u.id}">${u.name} (${u.email})</option>`).join('');

  // Populate available books
  const bookSel = document.getElementById('issueBook');
  const availBooks = books.filter(b => !issues.find(i => i.bookId === b.id && !i.returned));
  bookSel.innerHTML = `<option value="">Choose available book…</option>` +
    availBooks.map(b => `<option value="${b.id}">${b.title} — ${b.author}</option>`).join('');

  // Set default due date (14 days)
  const due = new Date(Date.now() + LOAN_DAYS_DEFAULT * 86400000);
  document.getElementById('issueDueDate').value = due.toISOString().split('T')[0];

  // Issued books table
  const activeIssues = issues.filter(i => !i.returned);
  const tbody = document.getElementById('issuedBooksTable');
  if (!activeIssues.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text3);padding:20px">No books currently issued.</td></tr>`;
    return;
  }
  tbody.innerHTML = activeIssues.map(i => {
    const isOD = new Date() > new Date(i.dueDate);
    return `<tr>
      <td><strong>${i.bookTitle}</strong></td>
      <td>${i.userName}</td>
      <td>${formatDate(i.issuedAt)}</td>
      <td class="${isOD?'overdue-text':''}">${formatDate(new Date(i.dueDate).getTime())}</td>
      <td><span class="badge ${isOD?'badge-overdue':'badge-issued'}">${isOD?'Overdue':'Issued'}</span></td>
    </tr>`;
  }).join('');
}

function issueBookToUser() {
  const userId  = document.getElementById('issueMember').value;
  const bookId  = document.getElementById('issueBook').value;
  const dueDate = document.getElementById('issueDueDate').value;

  if (!userId || !bookId || !dueDate) { showToast('Please fill all fields.', 'error'); return; }

  const users = getUsers();
  const books = getBooks();
  const user = users.find(u => u.id === userId);
  const book = books.find(b => b.id === bookId);
  if (!user || !book) return;

  const issues = getIssues();
  const alreadyIssued = issues.find(i => i.bookId === bookId && !i.returned);
  if (alreadyIssued) { showToast('This book is already issued.', 'error'); return; }

  const alreadyHas = issues.find(i => i.bookId === bookId && i.userId === userId && !i.returned);
  if (alreadyHas) { showToast(`${user.name} already has this book.`, 'warning'); return; }

  issues.push({
    id: 'i' + Date.now(),
    bookId, userId,
    userName: user.name,
    bookTitle: book.title,
    issuedAt: Date.now(),
    dueDate,
    returned: false,
    issuedBy: 'librarian',
  });
  saveIssues(issues);
  logActivity(`"${book.title}" issued to ${user.name} by librarian`, 'issue');
  showToast(`"${book.title}" issued to ${user.name}!`, 'success');
  renderIssueTab();
  renderAdminHome();
}

// ─────────────────────────────────────────────────────────
// RETURN TAB (admin)
// ─────────────────────────────────────────────────────────
function renderReturnTab() {
  const issues = getIssues().filter(i => !i.returned);
  const tbody = document.getElementById('returnBooksTable');

  document.getElementById('returnsBadge').textContent = issues.length;

  if (!issues.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text3);padding:20px">No books to return.</td></tr>`;
    return;
  }
  tbody.innerHTML = issues.map(i => {
    const isOD = new Date() > new Date(i.dueDate);
    return `<tr>
      <td><strong>${i.bookTitle}</strong></td>
      <td>${i.userName}</td>
      <td>${formatDate(i.issuedAt)}</td>
      <td class="${isOD?'overdue-text':''}">${formatDate(new Date(i.dueDate).getTime())}</td>
      <td><span class="badge ${isOD?'badge-overdue':'badge-issued'}">${isOD?'Overdue':'Issued'}</span></td>
      <td><button class="btn-primary" style="padding:6px 14px;font-size:0.8rem" onclick="acceptReturn('${i.id}')"><i class="fa-solid fa-rotate-left"></i> Return</button></td>
    </tr>`;
  }).join('');
}

function acceptReturn(issueId) {
  const issues = getIssues();
  const idx = issues.findIndex(i => i.id === issueId);
  if (idx === -1) return;
  const issue = issues[idx];
  issues[idx].returned = true;
  issues[idx].returnedAt = Date.now();
  saveIssues(issues);
  logActivity(`"${issue.bookTitle}" returned by ${issue.userName}`, 'return');
  showToast(`"${issue.bookTitle}" returned successfully!`, 'success');
  renderReturnTab();
  renderAdminHome();
  renderIssueTab();
}

// ─────────────────────────────────────────────────────────
// MEMBERS TAB
// ─────────────────────────────────────────────────────────
function renderMembersTab() {
  const users = getUsers();
  const issues = getIssues();
  const tbody = document.getElementById('membersTable');

  if (!users.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text3);padding:20px">No members registered.</td></tr>`;
    return;
  }
  tbody.innerHTML = users.map(u => {
    const activeIssues = issues.filter(i => i.userId === u.id && !i.returned).length;
    return `<tr>
      <td><strong>${u.name}</strong></td>
      <td>${u.email}</td>
      <td>${formatDate(u.joinedAt)}</td>
      <td><span class="badge ${activeIssues?'badge-issued':'badge-available'}">${activeIssues} active</span></td>
      <td>
        <button class="btn-icon" title="Remove member" onclick="removeMember('${u.id}')">
          <i class="fa-solid fa-user-minus"></i>
        </button>
      </td>
    </tr>`;
  }).join('');
}

function removeMember(userId) {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  openConfirm('Remove Member', `Remove ${user?.name}? All their data will be deleted.`, () => {
    saveUsers(users.filter(u => u.id !== userId));
    let issues = getIssues().filter(i => i.userId !== userId);
    saveIssues(issues);
    logActivity(`Member removed: ${user?.name}`, 'delete');
    showToast(`${user?.name} removed.`, 'info');
    renderMembersTab();
    renderAdminHome();
    updateLoginStats();
  });
}

// ─────────────────────────────────────────────────────────
// ADMIN ACTIVITY
// ─────────────────────────────────────────────────────────
function renderAdminActivity() {
  const acts = getActivity();
  const list = document.getElementById('adminActivityList');
  list.innerHTML = acts.length ? acts.map(activityItem).join('') :
    `<div class="empty-state"><i class="fa-solid fa-chart-line"></i><p>No activity recorded yet.</p></div>`;
}

function clearActivity() {
  openConfirm('Clear Activity', 'Clear all activity history?', () => {
    saveActivity([]);
    renderAdminActivity();
    renderAdminHome();
    showToast('Activity cleared.', 'info');
  });
}

// ─────────────────────────────────────────────────────────
// MODAL HELPERS
// ─────────────────────────────────────────────────────────
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

function openConfirm(title, msg, cb) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMsg').textContent = msg;
  confirmCallback = cb;
  openModal('confirmModal');
}
function closeConfirm() { closeModal('confirmModal'); confirmCallback = null; }

// ─────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Apply saved theme
  applyTheme(getTheme());

  // Initialize pages as hidden
  document.querySelectorAll('.page').forEach(p => { p.style.display = 'none'; p.classList.remove('active'); });

  // Show login
  const loginPage = document.getElementById('loginPage');
  loginPage.style.display = 'flex';
  loginPage.classList.add('active');

  // Update login stats
  updateLoginStats();

  // Confirm button
  document.getElementById('confirmBtn').addEventListener('click', () => {
    if (confirmCallback) confirmCallback();
    closeConfirm();
  });

  // Close modals on backdrop click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.classList.remove('open');
        if (overlay.id === 'confirmModal') confirmCallback = null;
      }
    });
  });

  // Enter key for login
  document.getElementById('loginPassword').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleLogin();
  });
  document.getElementById('regPassword').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleRegister();
  });

  // Close sidebar when clicking outside (mobile)
  document.addEventListener('click', (e) => {
    ['userSidebar','adminSidebar'].forEach(id => {
      const sidebar = document.getElementById(id);
      if (sidebar?.classList.contains('open') &&
          !sidebar.contains(e.target) &&
          !e.target.closest('.menu-toggle')) {
        sidebar.classList.remove('open');
      }
    });
  });

  // Keyboard shortcut: Escape closes modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach(m => {
        m.classList.remove('open');
        if (m.id === 'confirmModal') confirmCallback = null;
      });
    }
  });
});