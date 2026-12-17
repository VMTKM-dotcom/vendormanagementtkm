// URL Web App Apps Script (berakhiran /exec)
const API_URL = 'https://script.google.com/macros/s/AKfycbxw0qOWeLyuK9pOmD0aInOqQcF2ssrGtCrcHB0OUeFr_TCzbJ-dzl4h_NShRat5w8ZXLw/exec';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

async function api(action, data, token) {
  let j;
  try {
    const r = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, data, token }) });
    j = await r.json();
  } catch (e) { throw new Error('Tidak bisa menghubungi server. Cek internet, lalu coba lagi.'); }
  if (!j.ok) throw new Error(j.error);
  return j;
}
