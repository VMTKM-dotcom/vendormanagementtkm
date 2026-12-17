// Ganti dengan URL Web App dari Apps Script (Deploy > Manage deployments), berakhiran /exec
const API_URL = 'https://script.google.com/macros/s/AKfycbxw0qOWeLyuK9pOmD0aInOqQcF2ssrGtCrcHB0OUeFr_TCzbJ-dzl4h_NShRat5w8ZXLw/exec';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let S = JSON.parse(sessionStorage.getItem('tkm') || 'null'); // {token, user}

async function api(action, data, token) {
  const r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, data, token }) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error);
  return j;
}
async function call(a, d) {
  try { return await api(a, d, S && S.token); }
  catch (e) { if (/Sesi berakhir/.test(e.message)) { sessionStorage.removeItem('tkm'); location.reload(); } throw e; }
}
async function login(email, pass, roleOk) {
  const j = await api('login', { email, pass });
  if (!roleOk(j.user.role)) throw new Error('Akun ini tidak bisa dipakai di halaman ini.');
  S = { token: j.token, user: j.user };
  sessionStorage.setItem('tkm', JSON.stringify(S));
}
async function logout() { try { await call('logout'); } catch (e) {} sessionStorage.removeItem('tkm'); location.reload(); }
