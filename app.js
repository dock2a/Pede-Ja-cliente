// Fominhass — app do cliente
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, sendPasswordResetEmail, sendEmailVerification, deleteUser,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { FOTOS } from "./fotos.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, collection,
  query, where, onSnapshot, serverTimestamp, writeBatch,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAXREwDwR2iaU_XJpwSnwvFPQKT-6UGIg4",
  authDomain: "pede-ja-91137.firebaseapp.com",
  projectId: "pede-ja-91137",
  storageBucket: "pede-ja-91137.firebasestorage.app",
  messagingSenderId: "928887468524",
  appId: "1:928887468524:web:de48c7983c93a27d78d0c9",
};
const fb = initializeApp(firebaseConfig, "fominhass-cliente"); // nome próprio = sessão de login separada dos outros apps
const auth = getAuth(fb);
const db = getFirestore(fb);

// ---------- utilidades ----------
const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const money = (n) => BRL.format(Number(n) || 0);
const millis = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : Date.now());
const ago = (ms) => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h} h`;
  return new Date(ms).toLocaleDateString("pt-BR");
};
const km = (a, b) => {
  const R = 6371, r = (x) => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const hasLoc = (o) => o && Number.isFinite(Number(o.lat)) && Number.isFinite(Number(o.lng)) && o.lat !== null && o.lng !== null && o.lat !== "";


const _st = document.createElement("style");
_st.textContent = `.hero-win{margin-top:16px;border-radius:26px;overflow:hidden;height:210px;position:relative}
.hero-trk{display:flex;height:100%;transition:transform .7s ease}
.hs{flex:none;width:100%;height:100%;position:relative;overflow:hidden}
.hs img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hart{position:absolute;right:-6px;top:16px;width:190px;height:150px}.hart svg{width:100%;height:100%}
.hov{position:absolute;left:0;right:0;bottom:0;padding:40px 18px 16px;background:linear-gradient(transparent,rgba(16,24,40,.8));color:#fff;display:flex;flex-direction:column;gap:2px}
.hov b{font-family:'Unbounded',sans-serif;font-weight:700;font-size:19px;letter-spacing:-.6px}.hov span{font-size:12px;font-weight:500;opacity:.92}`;
document.head.appendChild(_st);
document.addEventListener("error", (e) => { if (e.target && e.target.dataset && e.target.dataset.fb) e.target.remove(); }, true);

// ---------- desenhos ----------
const LOGO = (n = 38) => `<img src="mascote.png" alt="" height="${n}" style="width:auto;display:block">`;
const USE = (id, cls = "") => `<svg viewBox="0 0 200 160" class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const SVG_PRATO = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="#fff" stroke="#EDE5D6" stroke-width="4"/><circle cx="60" cy="60" r="38" fill="none" stroke="#EDE5D6" stroke-width="2"/><path d="M30 66 q0 -28 28 -28 v28 z" fill="#FFF4E8" stroke="#E8DCC6" stroke-width="2"/><ellipse cx="78" cy="48" rx="14" ry="10" fill="#6B3F26"/><path d="M62 74 q14 -10 30 0 q4 14 -14 16 q-18 0 -16 -16z" fill="#B4472F"/><circle cx="40" cy="82" r="9" fill="#4CAF50"/><circle cx="46" cy="86" r="5" fill="#E04B3A"/></svg>`;
const SVG_BEBIDA = `<svg viewBox="0 0 120 120"><path d="M70 6 L76 30" stroke="#16324A" stroke-width="5" stroke-linecap="round"/><rect x="30" y="28" width="60" height="9" rx="4" fill="#16324A"/><path d="M34 37 H86 L80 106 Q79 112 73 112 H47 Q41 112 40 106 Z" fill="#FC5B00"/><path d="M36 56 H84 L82 72 H38 Z" fill="#FFF4E8"/><g fill="#fff" opacity=".7"><rect x="46" y="44" width="12" height="10" rx="2" transform="rotate(-8 52 49)"/><rect x="64" y="42" width="12" height="10" rx="2" transform="rotate(10 70 47)"/></g></svg>`;
const SVG_BAG = `<svg viewBox="0 0 120 120"><path d="M42 30 q0 -16 18 -16 q18 0 18 16" fill="none" stroke="#16324A" stroke-width="6" stroke-linecap="round"/><rect x="12" y="26" width="96" height="30" rx="10" fill="#D94E00"/><rect x="12" y="48" width="96" height="58" rx="10" fill="#FC5B00"/><rect x="12" y="48" width="96" height="8" fill="#D94E00"/><circle cx="60" cy="80" r="17" fill="#FFF4E8"/><image href="mascote.png" x="49" y="64" width="22" height="27.5"/></svg>`;
const SVG_MOTO = `<svg viewBox="0 0 120 80"><circle cx="24" cy="62" r="12" fill="#16324A"/><circle cx="24" cy="62" r="5" fill="#FFF4E8"/><circle cx="92" cy="62" r="12" fill="#16324A"/><circle cx="92" cy="62" r="5" fill="#FFF4E8"/><path d="M24 62 L44 46 H74 L92 62 M70 46 L80 28 H92" fill="none" stroke="#5B6272" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="2" y="26" width="30" height="26" rx="5" fill="#FC5B00"/><rect x="2" y="26" width="30" height="7" rx="3" fill="#D94E00"/><circle cx="55" cy="14" r="8" fill="#16324A"/><path d="M52 24 L54 44 H70 L72 30 L84 30" fill="none" stroke="#16324A" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON = {
  selo: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="6"/><path d="M8.6 14.3L7 22l5-3 5 3-1.6-7.7"/><path d="M12 6.3l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/></svg>`,
  inicio: `<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v10H3z"/><path d="M9 21v-6h6v6"/></svg>`,
  pedidos: `<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>`,
  perfil: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>`,
  back: `<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>`,
  bag: `<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`,
  search: `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>`,
  check: `<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>`,
};
const CATS = [
  { k: "lanche", nome: "Lanches", bg: "#FC5B00", art: "f-burger" },
  { k: "pizza", nome: "Pizza", bg: "#16324A", art: "f-pizza" },
  { k: "porc", nome: "Porções", bg: "#F1E4D0", art: "f-fries" },
  { k: "doce", nome: "Doces", bg: "#FFC21A", art: "f-shake" },
];
const ARTES = ["f-burger", "f-pizza", "f-fries", "f-shake", "f-burger"];
const hora = (ms) => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

// ---------- bloqueio de nomes ----------
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[0]/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/@/g, "a").replace(/\$/g, "s");
const dedup = (s) => s.replace(/(.)\1+/g, "$1");
// trechos (aparecem em qualquer parte do nome)
const TRECHOS = ["porn", "xvideo", "putaria", "putinha", "vagabund", "arrombad", "buceta", "caralh", "foder", "fodase", "foda-se", "punheta", "viado", "viadinho", "bosta", "merda", "cacete", "porra", "estupr", "pedofil", "crioul", "nazist", "hitler", "idiot", "imbecil", "retardad", "otario", "babaca", "fuck", "shit", "nigg", "bitch", "cunt", "pussy", "whore", "slut", "nudes", "aleijad", "sapatao", "traveco", "neguinh", "macaco", "macaca"]
  .map((w) => dedup(norm(w).replace(/[^a-z]/g, "")));
// palavras inteiras (curtas, para não bloquear nomes normais)
const PALAVRAS = ["cu", "cuzao", "puta", "puto", "pqp", "fdp", "vsf", "tnc", "kkk", "sex", "sexo", "anus", "rape", "dick", "cock", "ass"].map((w) => dedup(norm(w)));
function nomeProibido(nome) {
  const n = norm(nome);
  const juntas = dedup(n.replace(/[^a-z]/g, ""));
  if (TRECHOS.some((t) => t && juntas.includes(t))) return true;
  const palavras = n.split(/[^a-z]+/).filter(Boolean).map(dedup);
  return palavras.some((p) => PALAVRAS.includes(p));
}

// ---------- estado ----------
const STATUS = {
  novo: ["Aguardando a loja aceitar", "coral", 1], preparo: ["Em preparo", "warn", 2], pronto: ["Pronto", "ok", 3],
  saiu: ["Saiu para entrega", "navy", 4], entregue: ["Entregue", "ok", 5], recusado: ["Recusado pela loja", "", 0],
  "aguardando-pix": ["Aguardando o Pix", "coral", 0],
};
const ABERTOS = ["novo", "preparo", "pronto", "saiu", "aguardando-pix"];
const S = {
  fase: "intro", loading: true, user: null, perfil: null, needPerfil: false, fatal: "",
  authMode: "entrar", erro: "", draft: {}, loc: null, locMsg: "", pendingPerfil: null,
  view: "inicio", filtro: "", cat: "", busca: "", slide: 0, lojas: [], pedidos: [], unsubs: [],
  lojaId: null, produtos: [], unsubLoja: null, reorder: false,
  prodId: null, qtdProd: 1, sacolaTela: false, pontosTela: false, resgates: [], brindes: [], avals: [], av: {}, pagto: "Dinheiro", pedidoId: null,
  cart: { rid: "", nome: "", itens: [] }, motoVisto: false, bannerKey: "", hslide: 0,
};
try { const c = JSON.parse(localStorage.getItem("pj_cart") || "null"); if (c && Array.isArray(c.itens)) S.cart = c; } catch (e) {}
const salvaCart = () => { try { localStorage.setItem("pj_cart", JSON.stringify(S.cart)); } catch (e) {} };

let toastTimer;
function toast(msg) {
  document.querySelectorAll(".toast").forEach((n) => n.remove());
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 3800);
}
const lojaPorId = (id) => S.lojas.find((l) => l.id === id);
const bairrosDe = (l) => (l && Array.isArray(l.fretePorBairro) ? l.fretePorBairro.filter((x) => x && x.b && Number.isFinite(Number(x.v))) : []);
const freteGratis = (l) => l && (l.freteGratis === true || (!bairrosDe(l).length && l.taxaEntrega !== undefined && Number(l.taxaEntrega) === 0));
const normB = (s) => String(s || "").trim().toLowerCase();
let _bairro = ""; try { _bairro = localStorage.getItem("fominhass_bairro") || ""; } catch (e) {}
const bairroSel = (l) => bairrosDe(l).find((x) => normB(x.b) === normB(_bairro)) || null;
const freteTxt = (l) => { const b = bairrosDe(l); if (freteGratis(l)) return "Frete grátis"; if (!b.length) return money(l.taxaEntrega); const m = Math.min(...b.map((x) => Number(x.v))); return m === 0 ? "Frete grátis em alguns bairros" : "frete a partir de " + money(m); };
const CUPOM_BV = 10, CUPOM_MIN = 25;
const IND_VALOR = 5;
const primeiroPedido = () => S.pedidosOk === true && !S.pedidos.some((p) => p.status !== "recusado");
// O de boas-vindas vale num pedido só e nunca junto com a indicação: serve se ainda não foi usado
// (sem pedidos, ou só um pedido feito com desconto de indicação de amigo)
const cupomLivre = () => {
  if (S.pedidosOk !== true || S.descNegado || !(S.perfil && S.perfil.cpfHash)) return false;
  const v = S.pedidos.filter((p) => p.status !== "recusado");
  return v.length === 0 || (v.length === 1 && !v[0].cupom && !!v[0].indicacao && v[0].indicacao.tipo === "amigo");
};
const cupomDe = (l) => !!(l && l.cupomBoasVindas === true && cupomLivre());
const indAmigoLivre = () => primeiroPedido() && S.indOk === true && !S.descNegado && !!(S.perfil && S.perfil.cpfHash && S.perfil.indicadoPor) && !S.indMinha;
const creditoLivre = () => (S.indOk === true && !S.descNegado ? (S.indCred || []).find((c) => c.entregue === true && !(S.indUsos || []).includes(c.id)) || null : null);
const indDe = (sub) => {
  if (sub < CUPOM_MIN) return null;
  if (indAmigoLivre()) return { tipo: "amigo", valor: IND_VALOR };
  const c = creditoLivre(); return c ? { tipo: "credito", valor: IND_VALOR, ref: c.id } : null;
};
const retornoAtivo = (l) => (S.retornos || []).find((x) => l && x.rid === l.id && x.usado !== true && Number(x.expiraEm) > Date.now()) || null;
const retornoDe = (l, sub) => { const x = retornoAtivo(l); return x && sub >= Math.max(CUPOM_MIN, Number(x.minimo) || 0) ? x : null; };
const dataCurta = (ms) => new Date(ms).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const descLinhas = (sub, l) => {
  const rt = retornoDe(l, sub);   // cupom da loja (saudade) tem prioridade: a loja é quem paga
  if (rt) return [["🎁 Cupom da loja para você", Number(rt.valor)]];
  const ind = indDe(sub);   // só 1 desconto por pedido: a indicação tem prioridade
  if (ind) return [[ind.tipo === "amigo" ? "🤝 Desconto de indicação" : "🤝 Crédito por amigo indicado", ind.valor]];
  if (cupomDe(l) && sub >= CUPOM_MIN) return [["🎟 Cupom de boas-vindas", CUPOM_BV]];
  return [];
};
const descontoDe = (sub, l) => descLinhas(sub, l).reduce((t, x) => t + x[1], 0);
const dicaCupom = (sub, l) => ((cupomDe(l) || indAmigoLivre() || creditoLivre()) && sub < CUPOM_MIN ? `🎟 Você tem desconto! Faltam ${money(CUPOM_MIN - sub)} em itens para o pedido mínimo de R$ ${CUPOM_MIN}.` : "");
const gerarCodigo = () => { const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; return [...crypto.getRandomValues(new Uint8Array(6))].map((x) => a[x % a.length]).join(""); };
async function garanteCodigo() {
  if (!S.perfil || !S.user || S.perfil.codigo) return;
  for (let k = 0; k < 6; k++) {
    const c = gerarCodigo();
    try {
      await setDoc(doc(db, "codigos", c), { uid: S.user.uid, createdAt: serverTimestamp() });
      await updateDoc(doc(db, "users", S.user.uid), { codigo: c });
      S.perfil.codigo = c; if (S.view === "perfil") refresh(true); return;
    } catch (e) { if (!(e && e.code === "permission-denied")) return; }
  }
}
async function resolveIndicacao(uid, codigo) {
  const c = String(codigo || "").trim().toUpperCase();
  if (!c) return "";
  try { const g = await getDoc(doc(db, "codigos", c)); if (g.exists() && g.data().uid !== uid) return g.data().uid; } catch (e) { console.error(e); }
  S.avisoInd = true; return "";
}
try { const q = new URLSearchParams(location.search).get("ind"); if (q) localStorage.setItem("fm_ind", q.toUpperCase().slice(0, 8)); } catch (e) {}
const indSalvo = () => { try { return localStorage.getItem("fm_ind") || ""; } catch (e) { return ""; } };
const cpfLimpo = (c) => String(c || "").replace(/\D/g, "");
function cpfValido(c) {
  const n = cpfLimpo(c); if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
  const dig = (len) => { let s = 0; for (let i = 0; i < len; i++) s += Number(n[i]) * (len + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dig(9) === Number(n[9]) && dig(10) === Number(n[10]);
}
async function cpfHash(c) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("fominhass:" + cpfLimpo(c)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function reivindicaCpf(uid, c) { const h = await cpfHash(c); await setDoc(doc(db, "cpfs", h), { uid, createdAt: serverTimestamp() }); return h; }
const taxaDe = (l) => { if (freteGratis(l)) return 0; if (bairrosDe(l).length) { const b = bairroSel(l); return b ? Number(b.v) : null; } return Number(l && l.taxaEntrega) || 0; };
// ---- pedido agendado ----
const AG_MIN = 60;
const horOk = (l) => !!(l && Array.isArray(l.horarios) && l.horarios.length === 7 && l.horarios.some((h) => h && h.on));
const agendaOk = (l) => !!(l && l.agendamento === true && horOk(l));
const hmin = (s) => { const [h, m] = String(s || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
// o horário escolhido precisa estar dentro do funcionamento da loja naquele dia
function dentroHorario(l, ms) {
  if (!horOk(l)) return false;
  const d = new Date(ms), dia = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
  const h = l.horarios[dia];
  if (h && h.on) { const a = hmin(h.de), b = hmin(h.ate); if (a < b ? (m >= a && m < b) : (a > b && m >= a)) return true; }
  const p = l.horarios[(dia + 6) % 7];
  if (p && p.on) { const a = hmin(p.de), b = hmin(p.ate); if (a > b && m < b) return true; }
  return false;
}
const funcDia = (l, dia) => { const d = new Date(); d.setDate(d.getDate() + dia); const h = l.horarios && l.horarios[d.getDay()]; return h && h.on ? `${h.de} às ${h.ate}` : null; };
const pad2 = (n) => String(n).padStart(2, "0");
const horaTxt = (ms) => pad2(new Date(ms).getHours()) + ":" + pad2(new Date(ms).getMinutes());
const diaTxt = (ms) => { const h = new Date(); h.setHours(0, 0, 0, 0); const x = new Date(ms); x.setHours(0, 0, 0, 0); const diff = Math.round((x - h) / 86400000); return (diff === 0 ? "hoje" : diff === 1 ? "amanhã" : new Date(ms).toLocaleDateString("pt-BR")) + " às " + horaTxt(ms); };
function slotsAg(l, dia) {
  const now = Date.now(), min = now + AG_MIN * 60000, out = [];
  const base = new Date(); base.setHours(0, 0, 0, 0); base.setDate(base.getDate() + dia);
  for (let m = 0; m < 1440; m += 15) { const t = base.getTime() + m * 60000; if (t >= min && t <= now + 48 * 3600000 && dentroHorario(l, t)) out.push(t); }
  return out;
}
const querAgendar = (l) => agendaOk(l) && S.quando === "agendar";
const podePedir = (l) => !!(l && (l.aberto || querAgendar(l)));
const rotuloBotao = (l) => !l.aberto && !querAgendar(l) ? (l.ocupada ? "Loja movimentada" : "Loja fechada") : (querAgendar(l) ? "Agendar pedido" : "Fazer pedido") + (S.pagto === PIX_FORMA ? " e pagar com Pix" : "");
const optsHora = (l) => { const o = slotsAg(l, S.agDia || 0); return `<option value="">${o.length ? "Escolha o horário" : "Sem horários disponíveis neste dia"}</option>` + o.map((t) => `<option value="${t}" ${Number(S.agMs) === t ? "selected" : ""}>${horaTxt(t)}</option>`).join(""); };
function blocoQuando(l) {
  const q = querAgendar(l), dia = S.agDia || 0;
  return `<div class="h3">Quando você quer?</div>
        <div class="pags"><button type="button" class="pg ${q ? "" : "on"}" data-act="quando" data-v="agora">Agora</button><button type="button" class="pg ${q ? "on" : ""}" data-act="quando" data-v="agendar">📅 Agendar</button></div>
        <div id="ag-box" style="display:${q ? "block" : "none"};margin-top:8px">
          <div class="pags"><button type="button" class="pg ${dia === 0 ? "on" : ""}" data-act="agdia" data-v="0">Hoje</button><button type="button" class="pg ${dia === 1 ? "on" : ""}" data-act="agdia" data-v="1">Amanhã</button></div>
          <p id="ag-func" class="sub" style="margin:8px 0 0;font-size:13px">${funcDia(l, dia) ? "Funcionamento neste dia: " + funcDia(l, dia) : "A loja não abre neste dia."}</p>
          <select class="inp" id="ag-hora" name="agHora" style="margin-top:8px">${optsHora(l)}</select>
          <p class="sub" style="margin-top:6px;font-size:12px;line-height:1.4">A loja começa a preparar perto do horário escolhido. Só dá para agendar dentro do horário de funcionamento da loja, com pelo menos 1 hora de antecedência.</p></div>`;
}
const subtotal = () => S.cart.itens.reduce((s, i) => s + i.preco * i.qtd, 0);
const qtdTotal = () => S.cart.itens.reduce((s, i) => s + i.qtd, 0);

// ---------- abertura animada (igual ao layout) ----------
const timers = [];
const espera = (ms) => new Promise((ok) => timers.push(setTimeout(ok, ms)));
function fimIntro() { timers.forEach(clearTimeout); S.fase = "app"; render(); }
const NOME_LETRAS = "Fominhass".split("");
async function aberturaMascote() {
  app.innerHTML = `<div class="intro intro-azul" data-act="pular">
    <div class="fm" id="fm">
      <div class="fm-m" id="fmm"><div class="fm-y" id="fmy"><div class="fm-s" id="fms"><img src="mascote.png" alt="Fominhass" draggable="false"><i class="olho" style="left:38.7%;top:62.5%"><b></b></i><i class="olho" style="left:63.9%;top:55.9%"><b></b></i></div></div></div>
      <div class="fm-nome" id="fmn">${NOME_LETRAS.map((c) => `<span>${c}</span>`).join("")}</div>
      <svg class="fm-sub" id="fmsub" viewBox="0 0 300 20"><path pathLength="1" d="M6 13Q150 -1 294 9"/></svg>
    </div>
    <div class="fm-barra"><div class="bar"></div></div><div class="skip" style="color:#ffffffb3">toque para pular</div></div>`;
  const vivo = () => S.fase === "intro" && document.getElementById("fm");
  try { await Promise.race([document.fonts.load("italic 700 56px Poppins"), espera(1500)]); } catch (e) {}
  if (!vivo()) return;
  const fm = document.getElementById("fm"), m = document.getElementById("fmm"), y = document.getElementById("fmy"), s = document.getElementById("fms");
  const letras = [...document.getElementById("fmn").children];
  const box = fm.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
  const alvo = letras.map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2 - mw / 2, y: r.top - box.top + 12 - mh }; });
  const centro = (box.width - mw) / 2, repouso = alvo[0].y - 16;
  const ease1 = "cubic-bezier(.2,.6,.4,1)", ease2 = "cubic-bezier(.6,0,.8,.4)";
  const pula = (x0, x1, yy0, yy1, alt, dur) => {
    m.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: dur, easing: "linear", fill: "forwards" });
    y.animate([{ transform: `translateY(${yy0}px)`, easing: ease1 }, { transform: `translateY(${Math.min(yy0, yy1) - alt}px)`, offset: .5, easing: ease2 }, { transform: `translateY(${yy1}px)` }], { duration: dur, fill: "forwards" });
  };
  const amassa = () => s.animate([{ transform: "scale(1.14,.84)" }, { transform: "scale(.96,1.06)", offset: .55 }, { transform: "scale(1)" }], { duration: 220, easing: "ease-out" });
  m.style.transform = `translateX(${-mw - 40}px)`; y.style.transform = `translateY(${alvo[0].y}px)`;
  let x = -mw - 40, yy = alvo[0].y;
  const DUR = 270;
  for (let i = 0; i < letras.length; i++) {
    if (!vivo()) return;
    pula(x, alvo[i].x, yy, alvo[i].y, i === 0 ? 70 : 46, i === 0 ? 420 : DUR);
    const dur = i === 0 ? 420 : DUR;
    espera(dur * 0.5).then(() => { if (vivo()) letras[i].animate([{ opacity: 0, transform: "translateY(-16px) scale(.6)" }, { opacity: 1, transform: "translateY(3px) scale(1.08)", offset: .7 }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out", fill: "forwards" }); });
    await espera(dur); if (!vivo()) return;
    amassa(); x = alvo[i].x; yy = alvo[i].y;
  }
  await espera(160); if (!vivo()) return;
  pula(x, centro, yy, repouso, 80, 560); x = centro; yy = repouso;
  await espera(560); if (!vivo()) return;
  amassa();
  await espera(250); if (!vivo()) return;
  const olhos = [...document.querySelectorAll(".olho b")];
  const pisca = () => olhos.forEach((b) => b.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.08)", offset: .45 }, { transform: "scaleY(1)" }], { duration: 260 }));
  pisca(); await espera(520); if (!vivo()) return; pisca();
  await espera(300); if (!vivo()) return;
  s.animate([{ transform: "scale(1) rotate(0)" }, { transform: "scale(1.16) rotate(-5deg)", offset: .35 }, { transform: "scale(1.08) rotate(4deg)", offset: .7 }, { transform: "scale(1) rotate(0)" }], { duration: 700, easing: "ease-in-out" });
  document.getElementById("fmsub")?.classList.add("on");
  await espera(1300);
}
async function abertura() {
  await aberturaMascote(); if (S.fase !== "intro") return;
  const foods = [USE("f-burger"), USE("f-pizza"), SVG_PRATO, SVG_BEBIDA];
  app.innerHTML = `<div class="intro" data-act="pular"><div class="stage">
    ${foods.map((f, i) => `<div class="food" id="fd${i}">${f}</div>`).join("")}
    <div class="bag" id="bag">${SVG_BAG}</div></div>
    <div class="bag-nome" id="bagn">Sacola Pronta</div><div class="skip">toque para pular</div></div>`;
  await espera(150);
  for (let i = 0; i < foods.length; i++) {
    if (S.fase !== "intro") return;
    const el = document.getElementById("fd" + i); if (!el) return;
    el.classList.add("on");
    await espera(800);
    if (i < foods.length - 1) { el.classList.remove("on"); el.classList.add("out"); await espera(250); }
    else { el.classList.remove("on"); el.classList.add("voa"); }
  }
  await espera(650); if (S.fase !== "intro") return;
  document.getElementById("bag")?.classList.add("bounce");
  document.getElementById("bagn")?.classList.add("on");
  await espera(1400);
  if (S.fase === "intro") fimIntro();
}

// ---------- pontos (1 ponto por R$ 1 nos itens; valem só na loja; expiram 90 dias após cada pedido) ----------
const DIA_MS = 86400000, VALIDADE_DIAS = 90, MIN_PONTOS = 100;
const tms = (t) => (t && typeof t.toMillis === "function" ? t.toMillis() : (typeof t === "number" ? t : Date.now()));
function calcPontos(pedidos, resgates, cfg, agora = Date.now()) {
  const desde = cfg && cfg.pontosDesde ? tms(cfg.pontosDesde) : null;
  const fim = cfg && cfg.pontosEncerradoEm ? tms(cfg.pontosEncerradoEm) : null;
  const ev = [];
  if (desde !== null) pedidos.forEach((p) => {
    const t = tms(p.createdAt), pts = Math.floor(Number(p.subtotal) || 0);
    if (p.status === "entregue" && pts > 0 && t >= desde && (fim === null || t < fim)) ev.push({ k: 0, t, pts });
  });
  resgates.forEach((r) => { if (r.status !== "recusado") ev.push({ k: 1, t: tms(r.createdAt), pts: Number(r.pontos) || 0 }); });
  ev.sort((a, b) => a.t - b.t || a.k - b.k);
  let lotes = [], deficit = 0;
  ev.forEach((e) => {
    lotes = lotes.filter((l) => e.t - l.t < VALIDADE_DIAS * DIA_MS);
    if (e.k === 0) lotes.push({ t: e.t, pts: e.pts });
    else {
      let falta = e.pts;
      for (const l of lotes) { const u = Math.min(l.pts, falta); l.pts -= u; falta -= u; if (!falta) break; }
      lotes = lotes.filter((l) => l.pts > 0); deficit += falta;
    }
  });
  lotes = lotes.filter((l) => agora - l.t < VALIDADE_DIAS * DIA_MS);
  return { saldo: lotes.reduce((a, l) => a + l.pts, 0), prox: lotes.length ? Math.max(0, Math.ceil((lotes[0].t + VALIDADE_DIAS * DIA_MS - agora) / DIA_MS)) : null, deficit };
}

const AV_OPCOES = {
  atendimento: { titulo: "Atendimento", ops: [["Muito Bom", 5, "#1F7A44"], ["Bom", 4, "#2E9E5B"], ["Regular", 3, "#E8A317"], ["Ruim", 1, "#E0443A"]] },
  produto: { titulo: "Produto", ops: [["Muito Bom", 5, "#1F7A44"], ["Bom", 4, "#2E9E5B"], ["Regular", 3, "#E8A317"], ["Ruim", 1, "#E0443A"]] },
  entrega: { titulo: "Entrega", ops: [["Rápido", 5, "#2E9E5B"], ["Demorou um Pouco", 3, "#E8A317"], ["Demorada", 1, "#E0443A"]] },
};
const avCor = (k, nome) => { const o = AV_OPCOES[k].ops.find((x) => x[0] === nome); return o ? o[2] : "#5B6272"; };
const avAbreMensagem = (a) => a && (a.atendimento === "Ruim" || a.produto === "Ruim" || a.entrega === "Demorada");
// ---------- Firebase ----------
function desligar() { S.unsubs.forEach((u) => { try { u(); } catch (e) {} }); S.unsubs = []; }
function ligar(uid) {
  desligar();
  S.unsubs.push(onSnapshot(query(collection(db, "restaurants"), where("status", "==", "ativo")), (s) => {
    S.lojas = s.docs.map((d) => { const x = { id: d.id, ...d.data() }; x.ocupada = !!(x.aberto && x.pausado); if (x.ocupada) x.aberto = false; return x; });
    refresh();
  }, falha));
  S.unsubs.push(onSnapshot(query(collection(db, "avaliacoes"), where("clienteId", "==", uid)), (s) => {
    S.avals = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (S.pedidoId) viewPedido(true);
  }, falha));
  S.unsubs.push(onSnapshot(query(collection(db, "resgates"), where("clienteId", "==", uid)), (s) => {
    S.resgates = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => tms(b.createdAt) - tms(a.createdAt));
    refresh();
  }, falha));
  S.unsubs.push(onSnapshot(doc(db, "indicacoes", uid), (s) => { S.indMinha = s.exists() ? s.data() : null; S.indOk = true; refresh(); }, () => { S.indOk = true; }));
  S.unsubs.push(onSnapshot(query(collection(db, "indicacoes"), where("de", "==", uid)), (s) => { S.indCred = s.docs.map((d) => ({ id: d.id, ...d.data() })); refresh(true); }, () => {}));
  S.unsubs.push(onSnapshot(query(collection(db, "retornos"), where("cid", "==", uid)), (s) => { S.retornos = s.docs.map((d) => ({ id: d.id, ...d.data() })); refresh(true); }, () => {}));
  S.unsubs.push(onSnapshot(query(collection(db, "usosIndicacao"), where("uid", "==", uid)), (s) => { S.indUsos = s.docs.map((d) => d.id); refresh(true); }, () => {}));
  S.unsubs.push(onSnapshot(query(collection(db, "orders"), where("clienteId", "==", uid)), (s) => {
    S.pedidos = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => millis(b.createdAt) - millis(a.createdAt));
    S.pedidosOk = true;
    refresh();
  }, falha));
}
function falha(e) { console.error(e); toast("Não consegui carregar. Verifique a internet e as regras do Firebase."); }

onAuthStateChanged(auth, async (u) => {
  desligar(); fechaLoja(); S.pedidoId = null; S.sacolaTela = false;
  S.user = u; S.pedidosOk = false; S.descNegado = false; S.indOk = false; S.indMinha = null; S.indCred = []; S.indUsos = []; S.perfil = null; S.needPerfil = false; S.fatal = ""; S.lojas = []; S.pedidos = []; S.resgates = []; S.avals = []; S.av = {}; S.pontosTela = false;
  if (!u) { S.loading = false; render(); return; }
  S.loading = true; render();
  try {
    const ref = doc(db, "users", u.uid);
    let snap = await getDoc(ref);
    if (!snap.exists() && S.pendingPerfil) {
      let h = "";
      if (S.pendingCpf) {
        try { h = await reivindicaCpf(u.uid, S.pendingCpf); }
        catch (er) {
          S.erro = er && er.code === "permission-denied" ? "Esse CPF já está cadastrado em outra conta." : "Não consegui validar seu CPF. Tente de novo.";
          S.pendingPerfil = null; S.pendingCpf = "";
          try { await deleteUser(u); } catch (e2) { await signOut(auth); }
          S.loading = false; return;
        }
      }
      const por = await resolveIndicacao(u.uid, S.pendingInd);
      await setDoc(ref, { ...S.pendingPerfil, ...(h ? { cpfHash: h } : {}), ...(por ? { indicadoPor: por } : {}), email: u.email || "", createdAt: serverTimestamp() });
      S.pendingPerfil = null; S.pendingCpf = ""; S.pendingInd = ""; try { localStorage.removeItem("fm_ind"); } catch (e) {} snap = await getDoc(ref);
    }
    if (!snap.exists()) { S.needPerfil = true; S.loading = false; render(); return; }
    S.perfil = snap.data(); ligar(u.uid); garanteCodigo();
    S.loading = false; render();
    if (S.avisoInd) { S.avisoInd = false; toast("Código de indicação não encontrado. Você pode seguir sem ele."); }
  } catch (e) {
    console.error(e);
    S.fatal = "Não consegui abrir sua conta. Verifique a internet e se as regras do Firestore foram atualizadas.";
    S.loading = false; render();
  }
});

// ---------- render geral ----------
function render() {
  if (S.fase === "intro") { if (!timers.length) abertura(); return; }
  if (S.loading) { app.innerHTML = `<div class="center" style="align-items:center;color:var(--muted)">Carregando…</div>`; return; }
  if (S.fatal) { app.innerHTML = `<div class="center"><div class="err">${esc(S.fatal)}</div><button class="btn block" data-act="sair" style="margin-top:14px">Sair</button></div>`; return; }
  if (!S.user) return viewAuth();
  if (!S.user.emailVerified) return viewVerificar();
  if (S.needPerfil) return viewCompletar();
  if (S.pedidoId) return viewPedido();
  if (S.pontosTela) return viewPontos();
  if (S.sacolaTela) return viewSacola();
  if (S.prodId) return viewProduto();
  if (S.lojaId) return viewLoja();
  app.innerHTML = `<div id="content" class="page"></div><nav class="nav" id="nav"></nav>`;
  S.bannerKey = "";
  refresh(true);
}

function refresh(tudo) {
  if (S.fase !== "app" || !S.user || !S.perfil) return;
  if (S.pedidoId) { viewPedido(true); return; }
  if (S.pontosTela) { viewPontos(); return; }
  if (S.sacolaTela || S.prodId) return;
  if (S.lojaId) { refreshLoja(); return; }
  const c = document.getElementById("content"); if (!c) return;
  const novos = S.pedidos.filter((p) => ABERTOS.includes(p.status)).length;
  const b = (k, nome) => `<button data-act="view" data-v="${k}" class="${S.view === k ? "on" : ""}">${ICON[k]}${nome}${k === "pedidos" && novos ? `<span class="badge">${novos}</span>` : ""}</button>`;
  document.getElementById("nav").innerHTML = b("inicio", "Início") + b("pedidos", "Pedidos") + b("perfil", "Perfil");
  if (S.view === "inicio") {
    if (tudo || !document.getElementById("lista")) { c.innerHTML = viewInicioBase(); S.bannerKey = ""; }
    pintaInicio();
  } else if (S.view === "pedidos") c.innerHTML = viewPedidos();
  else if (tudo || !document.getElementById("f-perfil")) c.innerHTML = viewPerfil();
}

// ---------- login / cadastro ----------
function viewAuth() {
  const cad = S.authMode === "cadastro", d = S.draft;
  app.innerHTML = `<div class="center">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:6px">${LOGO(52)}<div><div class="brand" style="font-size:26px">Fominhass</div><div style="font-size:12px;color:var(--muted);font-weight:600">Bora pedir uma hoje?</div></div></div>
    <div class="tabs2"><button class="chip ${cad ? "" : "on"}" data-act="modo" data-modo="entrar">Entrar</button><button class="chip ${cad ? "on" : ""}" data-act="modo" data-modo="cadastro">Criar conta</button></div>
    <form id="${cad ? "f-cadastro" : "f-entrar"}" autocomplete="on">
      ${cad ? `<label>Nome de usuário</label><input class="inp" name="usuario" required minlength="3" maxlength="20" value="${esc(d.usuario)}" placeholder="Como quer ser chamado?">` : ""}
      <label>E-mail</label><input class="inp" name="email" type="email" required autocomplete="email" value="${esc(d.email)}">
      <label>Senha</label><input class="inp" name="senha" type="password" required minlength="6" autocomplete="${cad ? "new-password" : "current-password"}" placeholder="Mínimo de 6 caracteres">
      ${cad ? blocoLocal() + blocoTelefone() + blocoCpf() + blocoInd() + blocoAceite() : ""}
      ${S.erro ? `<div class="err">${esc(S.erro)}</div>` : ""}
      <button class="btn coral block big" style="margin-top:18px" type="submit">${cad ? "Criar minha conta" : "Entrar"}</button>
      ${cad ? "" : `<div style="text-align:center;margin-top:14px"><button type="button" class="link" data-act="esqueci">Esqueci minha senha</button></div>`}
    </form></div>`;
}
function blocoAceite() {
  return `<label class="aceite" style="display:flex;gap:10px;align-items:flex-start;margin-top:16px;font-size:13px;font-weight:500;line-height:1.4"><input type="checkbox" name="aceite" value="1" required style="width:20px;height:20px;margin-top:1px;flex:none"><span>Li e aceito os <a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> e a <a href="termos.html#privacidade" target="_blank" rel="noopener">Política de Privacidade</a>.</span></label>`;
}
function blocoLocal() {
  return `<label>Sua localização</label>
    <button type="button" class="btn line block" data-act="gps">📍 Usar minha localização</button>
    <div id="locmsg" class="ok-msg">${esc(S.locMsg)}</div>
    <label style="margin-top:10px">Endereço ou bairro</label><input class="inp" name="endereco" maxlength="120" value="${esc(S.draft.endereco)}" placeholder="Ex.: Rua das Flores, 120 — Centro">`;
}
function blocoTelefone() {
  return `<label>Telefone / WhatsApp</label><input class="inp" name="telefone" type="tel" inputmode="tel" required maxlength="20" autocomplete="tel" value="${esc(S.draft.telefone)}" placeholder="(11) 91234-5678">`;
}
function blocoInd() {
  return `<label>Código de indicação <small style="font-weight:400;color:var(--muted)">(opcional)</small></label><input class="inp" name="ind" maxlength="8" autocomplete="off" autocapitalize="characters" value="${esc(S.draft.ind !== undefined ? S.draft.ind : indSalvo())}" placeholder="Se um amigo te indicou, digite aqui">
    <p class="sub" style="margin-top:6px;font-size:12px;line-height:1.4">Com o código de um amigo você ganha R$ ${IND_VALOR} no 1º pedido.</p>`;
}
function blocoCpf() {
  return `<label>CPF</label><input class="inp" name="cpf" inputmode="numeric" required maxlength="14" autocomplete="off" value="${esc(S.draft.cpf || "")}" placeholder="000.000.000-00">
    <p class="sub" style="margin-top:6px;font-size:12px;line-height:1.4">Usamos o CPF apenas para evitar contas repetidas no app.</p>`;
}
const telefoneOk = (t) => { const n = String(t || "").replace(/\D/g, ""); return n.length === 10 || n.length === 11; };
function viewVerificar() {
  app.innerHTML = `<div class="center" style="text-align:center">
    <div style="font-size:54px">✉️</div>
    <h1 class="brand" style="font-size:22px;margin-top:8px">Confirme seu e-mail</h1>
    <p class="sub" style="margin-top:10px;line-height:1.5">Enviamos uma mensagem para<br><b style="color:var(--navy)">${esc(S.user.email)}</b><br>Abra o e-mail, toque no link de confirmação e volte aqui.</p>
    <p class="sub">Não achou? Olhe também a caixa de spam.</p>
    ${S.erro ? `<div class="err">${esc(S.erro)}</div>` : ""}
    <button class="btn coral block big" data-act="ja-confirmei" style="margin-top:14px">Já confirmei</button>
    <button class="btn line block" data-act="reenviar" style="margin-top:10px">Reenviar e-mail</button>
    <button class="link" data-act="sair" style="margin-top:16px">Sair</button></div>`;
}
function viewCompletar() {
  app.innerHTML = `<div class="center"><h1 class="brand" style="font-size:22px">Falta pouco</h1><p class="sub">Complete seu cadastro para pedir.</p>
    <form id="f-completar"><label>Nome de usuário</label><input class="inp" name="usuario" required minlength="3" maxlength="20" value="${esc(S.draft.usuario)}">
    ${blocoLocal()}${blocoTelefone()}${blocoCpf()}${blocoInd()}${blocoAceite()}${S.erro ? `<div class="err">${esc(S.erro)}</div>` : ""}
    <button class="btn coral block big" style="margin-top:18px" type="submit">Salvar</button></form>
    <button class="btn line block" data-act="sair" style="margin-top:12px">Sair</button></div>`;
}

// ---------- início (igual ao layout + novidades) ----------
const FRASES = [
  ["Tá com fome?", "Pede no <span>Fominhass</span>!"],
  ["Bateu a larica?", "Pede no <span>Fominhass</span>!"],
  ["Barriga roncando?", "Chama o <span>Fominhass</span>!"],
  ["Fome não espera!", "Pede no <span>Fominhass</span>!"],
  ["Deu vontade?", "Pede no <span>Fominhass</span>!"],
  ["Hoje o rango é", "no <span>Fominhass</span>!"],
  ["Fome de quê hoje?", "Tem no <span>Fominhass</span>!"],
  ["Sem fome? Duvido!", "Pede no <span>Fominhass</span>!"],
];
let fraseI = Math.floor(Math.random() * FRASES.length);
const fraseHtml = () => FRASES[fraseI][0] + "<br>" + FRASES[fraseI][1];
setInterval(() => {
  const el = document.getElementById("hero-t");
  if (!el || document.hidden) return;
  el.classList.add("out");
  setTimeout(() => {
    fraseI = (fraseI + 1) % FRASES.length;
    const e2 = document.getElementById("hero-t");
    if (e2) { e2.innerHTML = fraseHtml(); e2.classList.remove("out"); }
  }, 350);
}, 5000);
function viewInicioBase() {
  const n = S.cart.itens.length ? qtdTotal() : 0;
  return `<div class="topo"><div class="col"><span>Entregar em</span><span>${esc(S.perfil.endereco || (hasLoc(S.perfil) ? "Localização salva" : "Defina no Perfil"))}</span></div>
    <button class="sacola-ic" data-act="ver-sacola" aria-label="Abrir sacola">${ICON.bag}${n ? `<span class="badge">${n}</span>` : ""}</button></div>
  <div class="hero-t" id="hero-t">${fraseHtml()}</div>
  <div class="busca">${ICON.search}<input id="busca" type="search" placeholder="Buscar restaurante ou prato" value="${esc(S.busca)}" autocomplete="off"></div>
  <div class="hero-win"><div class="hero-trk" id="htrk" style="transform:translateX(-${S.hslide * 100}%)">${FOTOS.map((f) => `<div class="hs" style="background:${esc(f.bg || "#FC5B00")}">${f.art ? `<span class="hart">${f.art.startsWith("<") ? f.art : USE(f.art)}</span>` : `<span class="hart">${SVG_PRATO}</span>`}${f.src ? `<img src="${esc(f.src)}" alt="" data-fb="1">` : ""}<div class="hov"><b>${esc(f.t)}</b>${f.s ? `<span>${esc(f.s)}</span>` : ""}</div></div>`).join("")}</div></div>
  <div class="dots" id="hdots">${FOTOS.map((_, i) => `<i class="${i === S.hslide ? "on" : ""}" data-act="hslide" data-i="${i}"></i>`).join("")}</div>
  <div id="ativo"></div>
  <div id="banner"></div>
  <button class="sacola" data-act="sacola">${SVG_BAG}<span>Sacola Pronta</span></button>
  <div class="filtros" id="filtros"></div>
  <div id="favs"></div>
  <div id="promos"></div>
  <div class="sec-t">O que dá vontade hoje?</div>
  <div class="cats" id="cats"></div>
  <div class="sec-t" id="lojas-t"></div><div class="lojas" id="lista"></div>`;
}
const favs = () => (S.perfil && Array.isArray(S.perfil.favoritos) ? S.perfil.favoritos : []);
const coracao = (id) => `<span class="fav ${favs().includes(id) ? "on" : ""}" data-act="fav" data-id="${esc(id)}" role="button" aria-label="Favoritar loja">${favs().includes(id) ? "♥" : "♡"}</span>`;
function ultimasLojas() {
  const vistos = [], out = [];
  S.pedidos.forEach((p) => { if (!vistos.includes(p.restaurantId)) { vistos.push(p.restaurantId); const l = lojaPorId(p.restaurantId); if (l) out.push(l); } });
  return out.slice(0, 3);
}
const ntxt = (s) => norm(String(s || ""));
function pintaInicio() {
  // faixa do motoboy com as últimas lojas
  const ult = ultimasLojas();
  const abertas = S.lojas.filter((l) => l.aberto).slice(0, 2);
  const usar = ult.length ? ult : abertas;
  const chave = (ult.length ? "u:" : "a:") + usar.map((l) => l.id).join(",");
  const ban = document.getElementById("banner"); if (!ban) return;
  if (usar.length && chave !== S.bannerKey) {
    S.bannerKey = chave;
    ban.innerHTML = `<div class="road ${S.motoVisto ? "done" : ""}"><div class="moto">${SVG_MOTO}</div>
      <div class="ultimas"><small>${ult.length ? "Últimas lojas" : "Abertas agora"}</small>${usar.map((l) => `<button data-act="loja" data-id="${esc(l.id)}">🛵 ${esc(l.nome)}</button>`).join("")}</div></div>`;
    if (!S.motoVisto) setTimeout(() => { S.motoVisto = true; }, 3300);
  } else if (!usar.length) { S.bannerKey = ""; ban.innerHTML = ""; }
  // pedido em andamento
  const at = document.getElementById("ativo");
  if (at) {
    const ped = S.pedidos.find((x) => ABERTOS.includes(x.status));
    if (ped) {
      const lj = lojaPorId(ped.restaurantId), nm = lj ? lj.nome : "a loja";
      const msg = { novo: ["📨", "Pedido enviado!", `Esperando ${nm} aceitar`], preparo: ["🍳", "Estão preparando", `${nm} está fazendo o seu pedido`], pronto: ["✅", "Pedido pronto!", "Esperando sair para entrega"], saiu: ["🛵", "Saiu para entrega!", "Seu pedido está a caminho"], "aguardando-pix": ["💸", "Falta pagar o Pix", "Toque para pagar e liberar o pedido"] }[ped.status];
      if (ped.status === "novo" && Number(ped.agendadoPara) > Date.now()) msg[0] = "📅", msg[1] = "Pedido agendado", msg[2] = `Para ${diaTxt(Number(ped.agendadoPara))}`;
      at.innerHTML = `<button class="ativo m-${esc(ped.status)}" data-act="pedido" data-id="${esc(ped.id)}"><img src="mascote.png" alt="" class="mm"><span class="tx"><b>${msg[0]} ${msg[1]}</b><small>${esc(msg[2])}</small></span><span class="go">Acompanhar</span></button>`;
    } else at.innerHTML = "";
  }
  // minhas lojas (favoritas)
  const fv = document.getElementById("favs");
  if (fv) {
    const fl = favs().map(lojaPorId).filter(Boolean);
    fv.innerHTML = fl.length ? `<div class="sec-t">Minhas lojas</div><div class="favs">${fl.map((l) => `<button data-act="loja" data-id="${esc(l.id)}"><i class="luz ${l.aberto ? "v" : "r"}"></i>${esc(l.nome)}</button>`).join("")}</div>` : "";
  }
  // filtros marrons
  const f = (k, nome) => `<button class="fbtn ${S.filtro === k ? "on" : ""}" data-act="filtro" data-f="${k}">${nome}</button>`;
  document.getElementById("filtros").innerHTML = f("frete", "Frete grátis") + f("perto", "Perto de mim");
  // promoções de hoje (carrossel)
  const promos = S.lojas.filter((l) => l.promoHome === true && l.aberto).slice(0, 5);
  const pr = document.getElementById("promos");
  if (promos.length) {
    if (S.slide >= promos.length) S.slide = 0;
    pr.innerHTML = `<div class="sec-t">Promoções de hoje</div><div class="promo-win"><div class="promo-trk" id="trk" style="transform:translateX(-${S.slide * 100}%)">
      ${promos.map((l, i) => `<div class="slide s${i % 3}"><div class="tx"><span class="tg">Promoção de hoje</span><span class="nm">${esc(l.nome)}</span>
        <span class="hd">${esc(typeof l.promoHome === "string" ? l.promoHome : "Promoção hoje")}</span><button class="go" data-act="loja" data-id="${esc(l.id)}">Pedir já</button></div>${USE(ARTES[i % ARTES.length], "art")}</div>`).join("")}
    </div></div>${promos.length > 1 ? `<div class="dots" id="dots">${promos.map((_, i) => `<i class="${i === S.slide ? "on" : ""}" data-act="slide" data-i="${i}"></i>`).join("")}</div>` : ""}`;
    pr.dataset.n = promos.length;
  } else { pr.innerHTML = ""; pr.dataset.n = 0; }
  // categorias
  document.getElementById("cats").innerHTML = CATS.map((c) => `<button class="cat-b ${S.cat === c.k ? "on" : ""}" data-act="cat" data-k="${c.k}"><div class="ic" style="background:${c.bg}">${USE(c.art)}</div>${c.nome}</button>`).join("");
  // lista de lojas
  let lista = S.lojas.slice();
  const distOf = (l) => (hasLoc(S.perfil) && hasLoc(l) ? km({ lat: +S.perfil.lat, lng: +S.perfil.lng }, { lat: +l.lat, lng: +l.lng }) : null);
  let vazio = "Ainda não há lojas por aqui.<br>Volte daqui a pouco!";
  let titulo = "Restaurantes para você";
  if (S.cat) { const c = CATS.find((x) => x.k === S.cat); lista = lista.filter((l) => ntxt((l.tipo || "") + " " + (l.nome || "")).includes(c.k)); vazio = `Nenhuma loja de ${c.nome.toLowerCase()} por enquanto.`; titulo = c.nome; }
  if (S.busca.trim()) { const q = ntxt(S.busca.trim()); lista = lista.filter((l) => ntxt((l.nome || "") + " " + (l.tipo || "")).includes(q)); vazio = "Não encontramos nenhuma loja com esse nome."; titulo = "Resultado da busca"; }
  if (S.filtro === "frete") { lista = lista.filter(freteGratis); vazio = "Nenhuma loja com frete grátis hoje."; titulo = "Com frete grátis hoje"; }
  else if (S.filtro === "promo") { lista = lista.filter((l) => l.promoHome === true); vazio = "Nenhuma promoção no momento."; titulo = "Em promoção"; }
  else if (S.filtro === "perto") {
    lista = lista.map((l) => ({ ...l, _d: distOf(l) })).filter((l) => l._d !== null && l._d <= 15).sort((a, b) => a._d - b._d);
    vazio = hasLoc(S.perfil) ? "Nenhuma loja encontrada num raio de 15 km." : "Salve sua localização no Perfil para ver as lojas perto de você."; titulo = "Perto de você";
  } else lista.sort((a, b) => (b.aberto ? 1 : 0) - (a.aberto ? 1 : 0) || (favs().includes(b.id) ? 1 : 0) - (favs().includes(a.id) ? 1 : 0) || String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  document.getElementById("lojas-t").textContent = titulo;
  document.getElementById("lista").innerHTML = lista.length ? lista.map((l) => cardLoja(l, l._d ?? distOf(l))).join("") : `<div class="empty">${vazio}</div>`;
}
function cardLoja(l, d) {
  const promo = "";
  const dist = d != null ? `<span class="tag km">${d < 1 ? "menos de 1 km" : d.toFixed(1).replace(".", ",") + " km"}</span>` : "";
  return `<button class="loja ${l.aberto ? "" : "fech"}" data-act="loja" data-id="${esc(l.id)}">${coracao(l.id)}
    <div class="loja-av">${l.logo && String(l.logo).startsWith("data:image/") ? `<img src="${esc(l.logo)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:16px">` : esc(String(l.nome || "?").trim().charAt(0).toUpperCase())}</div>
    <div class="col"><span class="nome">${esc(l.nome)}</span>
      <span class="meta"><i class="luz ${l.aberto ? "v" : "r"}"></i>${l.aberto ? "Aberta" : l.ocupada ? "Muito movimentada" : "Fechada"}${l.tipo ? " · " + esc(l.tipo) : ""}${l.tempoPreparo ? " · " + esc(l.tempoPreparo) : ""} · ${freteGratis(l) ? `<b class="fgv">Frete grátis</b>` : freteTxt(l)}</span>${!l.aberto && l.horario ? `<span class="hor">🕒 ${esc(l.horario)}</span>` : ""}
      ${retornoAtivo(l) ? `<span class="tag cp">🎁 ${money(Number(retornoAtivo(l).valor))} de desconto para você · até ${dataCurta(Number(retornoAtivo(l).expiraEm))}</span>` : ""}${cupomDe(l) && !indAmigoLivre() && !creditoLivre() ? `<span class="tag cp">🎟 R$ ${CUPOM_BV} no 1º pedido · mín. R$ ${CUPOM_MIN}</span>` : ""}${promo}${dist}</div></button>`;
}

// ---------- loja ----------
function abrirLoja(id, reorder) {
  fechaLoja(); S.lojaId = id; S.catLoja = ""; S.produtos = []; S.reorder = !!reorder;
  S.unsubLoja = onSnapshot(collection(db, "restaurants", id, "produtos"), (s) => {
    S.produtos = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (S.reorder) {
      S.reorder = false; refazPedido();
      if (S.cart.itens.length && S.cart.rid === id) { S.sacolaTela = true; render(); window.scrollTo(0, 0); return; }
    }
    refreshLoja();
  }, falha);
  S.unsubBrindes = onSnapshot(collection(db, "restaurants", id, "brindes"), (s) => {
    S.brindes = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((b) => b.ativo !== false).sort((a, b) => (Number(a.pontos) || 0) - (Number(b.pontos) || 0));
    if (S.pontosTela) viewPontos(); else if (S.lojaId && !S.prodId && !S.sacolaTela) refreshLoja();
  }, falha);
  render(); window.scrollTo(0, 0);
}
function fechaLoja() { if (S.unsubLoja) { try { S.unsubLoja(); } catch (e) {} } S.unsubLoja = null; if (S.unsubBrindes) { try { S.unsubBrindes(); } catch (e) {} } S.unsubBrindes = null; S.brindes = []; S.pontosTela = false; S.lojaId = null; S.prodId = null; S.sacolaTela = false; }
function viewLoja() {
  const l = lojaPorId(S.lojaId);
  if (!l) { fechaLoja(); return render(); }
  app.innerHTML = `<div id="loja-root">
    <div class="capa">${l.capa && String(l.capa).startsWith("data:image/") ? `<img src="${esc(l.capa)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : ""}<button class="voltar" data-act="voltar" aria-label="Voltar" style="z-index:2">${ICON.back}</button>${(() => {
      const lg = l.logo && String(l.logo).startsWith("data:image/") ? `<img src="${esc(l.logo)}" alt="" style="width:100%;height:100%;object-fit:cover">` : esc(String(l.nome || "?").trim().charAt(0).toUpperCase());
      return l.capa && String(l.capa).startsWith("data:image/")
        ? `<div style="position:absolute;left:20px;bottom:14px;z-index:2;width:78px;height:78px;border-radius:18px;overflow:hidden;border:3px solid #fff;background:var(--foto);display:flex;align-items:center;justify-content:center;font-size:30px;color:var(--coral-d)">${lg}</div>`
        : (l.logo && String(l.logo).startsWith("data:image/") ? `<div style="width:110px;height:110px;border-radius:24px;overflow:hidden">${lg}</div>` : lg);
    })()}</div>
    <div class="sheet-top"><div class="nome">${esc(l.nome)} ${coracao(l.id)}</div>
      <div class="meta">${l.tipo ? esc(l.tipo) + " · " : ""}${l.endereco ? esc(l.endereco) : "Peça direto da loja"}</div>
      <div class="chips"><span class="chp ${l.aberto ? "dk" : ""}">${l.aberto ? "Aberta agora" : l.ocupada ? "Muito movimentada agora" : "Fechada agora"}</span>${!l.aberto && l.horario ? `<span class="chp">🕒 ${esc(l.horario)}</span>` : ""}${l.tempoPreparo ? `<span class="chp">${esc(l.tempoPreparo)}</span>` : ""}${cupomDe(l) ? `<span class="chp cp">🎟 R$ ${CUPOM_BV} no 1º pedido · mín. R$ ${CUPOM_MIN}</span>` : ""}<span class="chp ${freteGratis(l) ? "gr" : ""}">${freteGratis(l) ? "Frete grátis" : (bairrosDe(l).length ? freteTxt(l) : "Entrega " + money(l.taxaEntrega))}</span></div>
      <div id="pt-slot"></div><div id="content"></div></div></div><div id="cartbar"></div>`;
  refreshLoja();
}
const CATS_PADRAO = ["Hambúrgueres", "Porções", "Sobremesas", "Bebidas"];
function catsDaLoja(l, prods) {
  const ordem = Array.isArray(l.categorias) && l.categorias.length ? l.categorias : CATS_PADRAO;
  const pres = new Map();
  prods.filter((p) => !p.combo).forEach((p) => { const k = norm(p.categoria || "Outros"); if (!pres.has(k)) pres.set(k, p.categoria || "Outros"); });
  const out = [];
  ordem.forEach((n) => { const k = norm(n); if (pres.has(k)) { out.push(n); pres.delete(k); } });
  [...pres.values()].sort((a, b) => a.localeCompare(b, "pt-BR")).forEach((n) => out.push(n));
  return out;
}
// destaca a aba da categoria que está na tela
function pintaAbas() {
  const bar = document.getElementById("abas"); if (!bar) return;
  const secs = [...document.querySelectorAll("[id^=cat-]")]; if (!secs.length) return;
  let atual = 0;
  secs.forEach((el, i) => { if (el.getBoundingClientRect().top <= 110) atual = i; });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && window.scrollY > 50) atual = secs.length - 1;
  if (S._forca !== undefined && S._forca !== null) atual = S._forca;
  [...bar.children].forEach((b, i) => {
    const on = i === atual;
    b.style.background = on ? "var(--navy)" : "#fff"; b.style.color = on ? "#fff" : "var(--navy)"; b.style.borderColor = on ? "var(--navy)" : "var(--line)";
    if (on && S._abaAtual !== i && (S._forca === undefined || S._forca === null)) { S._abaAtual = i; try { b.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) {} }
  });
}
["touchstart", "wheel"].forEach((ev) => window.addEventListener(ev, () => { if (S._forca !== undefined && S._forca !== null) { S._forca = null; } }, { passive: true }));
window.addEventListener("scroll", () => { if (S.lojaId && !S.prodId && !S.sacolaTela) pintaAbas(); }, { passive: true });
function refreshLoja() {
  const l = lojaPorId(S.lojaId); const c = document.getElementById("content"); if (!c || !l) return;
  const combos = S.produtos.filter((p) => p.combo && p.disponivel !== false);
  const cats = catsDaLoja(l, S.produtos);
  const bannerCombos = combos.map((p) => `<button class="promo-box" data-act="prod" data-id="${esc(p.id)}" style="width:100%;text-align:left;margin-bottom:8px">
      <span style="font-size:12px;font-weight:700;letter-spacing:.04em">🔥 COMBO EM PROMOÇÃO</span>
      <span style="font-size:16px;font-weight:700">${esc(p.nome)}</span>
      <span style="font-size:13px;font-weight:500">${Number(p.precoNormal) > Number(p.preco) ? `<s style="opacity:.7">${money(p.precoNormal)}</s> ` : ""}por <b>${money(p.preco)}</b> · toque para ver o que vem</span></button>`).join("");
  const abas = cats.length ? `<div id="abas" style="position:sticky;top:0;z-index:6;background:var(--bg);margin:0 -20px;padding:calc(10px + env(safe-area-inset-top)) 20px 10px;display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--line)">${cats.map((k, i) => `<button data-act="catloja" data-i="${i}" style="flex:none;padding:10px 16px;border-radius:999px;font-weight:600;font-size:14px;white-space:nowrap;border:1.5px solid var(--line);background:#fff;color:var(--navy)">${esc(k)}</button>`).join("")}</div>` : "";
  const secoes = cats.map((k, i) => {
    const itens = S.produtos.filter((p) => !p.combo && norm(p.categoria || "Outros") === norm(k)).sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR"));
    return `<div class="cat" id="cat-${i}" style="margin-top:18px;scroll-margin-top:80px">${esc(k)}</div>${itens.map((p) => cardProd(p)).join("")}`;
  }).join("");
  const bannerRt = retornoAtivo(l) ? `<div class="card sand" style="margin-bottom:10px"><div class="col"><b>🎁 Sentimos sua falta!</b><span style="font-size:13px">${esc(l.nome)} te deu ${money(Number(retornoAtivo(l).valor))} de desconto no próximo pedido (mínimo R$ ${Math.max(CUPOM_MIN, Number(retornoAtivo(l).minimo) || 0)}). Vale até ${dataCurta(Number(retornoAtivo(l).expiraEm))}. O desconto entra sozinho na sacola.</span></div></div>` : "";
  c.innerHTML = bannerRt + bannerCombos + (l.aberto ? "" : `<div class="card sand"><div class="col"><b>${l.ocupada ? "Loja muito movimentada agora" : "Loja fechada agora"}</b><span style="font-size:13px;color:var(--muted)">${l.ocupada ? "Ela está com muitos pedidos e parou de receber por um tempinho. Volte daqui a pouco!" : "Você pode ver o cardápio, mas só consegue pedir quando ela abrir."}</span></div></div>`)
    + abas + secoes + (cats.length ? `<div style="height:70vh" aria-hidden="true"></div>` : "")
    + (cats.length || combos.length ? "" : `<div class="empty">Esta loja ainda não tem itens no cardápio.</div>`);
  pintaAbas();
  const slot = document.getElementById("pt-slot");
  if (slot) {
    const pt = pontosDaLoja(l);
    slot.innerHTML = (l.pontosAtivo === true && !l.pontosEncerrado) || pt.saldo > 0
      ? `<button data-act="pontos" style="display:inline-flex;align-items:center;gap:8px;background:#2B5D8E;color:#fff;font-weight:600;font-size:14px;padding:10px 16px;border-radius:999px;margin:2px 0 6px">${ICON.selo}<span>Meus pontos · ${pt.saldo} pts</span></button>` : "";
  }
  const n = S.cart.rid === l.id ? qtdTotal() : 0;
  document.getElementById("cartbar").innerHTML = n ? `<button class="barra-sac" data-act="ver-sacola"><span>Ver sacola · ${n}</span><b>${money(subtotal())}</b></button>` : "";
}
const fotoProd = (p, tam) => (typeof p.foto === "string" && p.foto.startsWith("data:image/") ? `<img src="${esc(p.foto)}" alt="" style="width:${tam}px;height:${tam}px;object-fit:cover;display:block">` : "🍽️");
function cardProd(p) {
  const off = p.disponivel === false;
  return `<button class="prod ${off ? "off" : ""}" data-act="prod" data-id="${esc(p.id)}"><div class="thumb">${fotoProd(p, 74)}</div>
    <div class="col"><span class="pn">${esc(p.nome)}</span>${p.descricao ? `<span class="pd">${esc(p.descricao)}</span>` : ""}${off ? `<span class="esg">Esgotado hoje</span>` : `<span class="pp">${money(p.preco)}</span>`}</div></button>`;
}

const pontosDaLoja = (l) => calcPontos(S.pedidos.filter((p) => p.restaurantId === l.id), S.resgates.filter((r) => r.rid === l.id), l);
function viewPontos() {
  const l = lojaPorId(S.lojaId);
  if (!l) { S.pontosTela = false; return render(); }
  const pt = pontosDaLoja(l);
  const meus = S.resgates.filter((r) => r.rid === l.id);
  const stRes = { pendente: "Aguardando a loja", entregue: "Entregue", recusado: "Recusado (pontos devolvidos)" };
  app.innerHTML = `<div class="cab"><button class="voltar line" data-act="voltar" aria-label="Voltar">${ICON.back}</button><span class="t">meus pontos</span></div>
  <div class="page">
    <div class="card" style="text-align:center;padding:22px 16px;background:#2B5D8E;color:#fff;border:0">
      <div style="font-size:13px;opacity:.85;font-weight:600">${esc(l.nome)}</div>
      <div style="font-family:'Unbounded',sans-serif;font-weight:700;font-size:44px;line-height:1.1;margin:6px 0">${pt.saldo}</div>
      <div style="font-size:14px;font-weight:600">pontos</div>
      ${pt.prox !== null ? `<div style="margin-top:10px;font-size:13px;background:rgba(255,255,255,.18);display:inline-block;padding:6px 12px;border-radius:999px">${pt.prox === 0 ? "Vencem hoje" : pt.prox === 1 ? "1 dia para expirar" : pt.prox + " dias para expirar"}</div>` : `<div style="margin-top:10px;font-size:13px;opacity:.85">Você ainda não tem pontos nesta loja</div>`}
    </div>
    <p style="font-size:13px;color:var(--muted);line-height:1.5;margin:12px 2px">Ganhe <b>1 ponto a cada R$ 1</b> em itens (sem a entrega), quando o pedido é entregue. Os pontos valem <b>só nesta loja</b> e expiram <b>90 dias</b> depois da data de cada pedido.${l.pontosEncerrado ? "<br><b>Esta loja encerrou o programa:</b> não gera pontos novos, mas você ainda pode trocar os que já tem até vencerem." : ""}</p>
    <div class="cat" style="margin-top:14px">Trocar por brindes</div>
    ${S.brindes.length ? S.brindes.map((b) => { const ok = pt.saldo >= (Number(b.pontos) || 0); return `<div class="card" style="display:flex;align-items:center;gap:12px;margin-top:8px"><div class="col" style="flex:1;min-width:0"><b>${esc(b.nome)}</b><span style="color:var(--muted);font-size:13px">${Number(b.pontos) || 0} pontos</span></div><button class="btn ${ok ? "coral" : "line"}" style="flex:none;padding:10px 16px" data-act="trocar" data-id="${esc(b.id)}" ${ok ? "" : "disabled"}>${ok ? "Trocar" : "Faltam " + ((Number(b.pontos) || 0) - pt.saldo)}</button></div>`; }).join("") : `<div class="empty">Esta loja ainda não cadastrou brindes.</div>`}
    ${meus.length ? `<div class="cat" style="margin-top:18px">Meus resgates</div>${meus.map((r) => `<div class="card" style="margin-top:8px"><div class="col"><b>${esc(r.nome)}</b><span style="color:var(--muted);font-size:13px">${Number(r.pontos) || 0} pontos · ${esc(stRes[r.status] || r.status)}</span></div></div>`).join("")}
    <p style="font-size:13px;color:var(--muted);margin:10px 2px">O brinde vai junto no seu próximo pedido nesta loja.</p>` : ""}
  </div>`;
}
// ---------- produto ----------
function viewProduto() {
  const l = lojaPorId(S.lojaId), p = S.produtos.find((x) => x.id === S.prodId);
  if (!l || !p) { S.prodId = null; return render(); }
  const ok = p.disponivel !== false && (l.aberto || agendaOk(l));
  app.innerHTML = `<div class="foto-g"><button class="voltar" data-act="voltar" aria-label="Voltar">${ICON.back}</button>${typeof p.foto === "string" && p.foto.startsWith("data:image/") ? `<img src="${esc(p.foto)}" alt="">` : "🍽️"}</div>
    <div class="sheet-top prd"><div class="lin"><div class="pnome">${esc(p.nome)}</div><div class="ppreco">${money(p.preco)}</div></div>
      ${p.combo && Array.isArray(p.itens) && p.itens.length ? `<div class="pdesc"><b style="color:var(--navy)">🔥 O combo inclui:</b><br>${p.itens.map((i) => `${esc(i.qtd)}x ${esc(i.nome)}`).join("<br>")}${Number(p.precoNormal) > Number(p.preco) ? `<br><br>Separado: <s>${money(p.precoNormal)}</s> · No combo: <b style="color:var(--navy)">${money(p.preco)}</b>` : ""}</div>` : p.descricao ? `<div class="pdesc">${esc(p.descricao)}</div>` : ""}
      <div class="meta">${esc(l.nome)}</div>
      ${p.disponivel === false ? `<span class="esg">Esgotado hoje</span>` : !l.aberto ? `<span class="esg">${agendaOk(l) ? "Só agendado" : l.ocupada ? "Loja movimentada agora" : "Loja fechada agora"}</span>` : ""}</div>
    <div class="rodape"><div class="step"><button data-act="pmenos" aria-label="Menos">−</button><span id="qp">${S.qtdProd}</span><button data-act="pmais" aria-label="Mais">+</button></div>
      <button class="btn-add" data-act="padd" ${ok ? "" : "disabled"}><span>Adicionar</span><span id="qtot">${money((Number(p.preco) || 0) * S.qtdProd)}</span></button></div>`;
}
const pAtual = () => S.produtos.find((x) => x.id === S.prodId);
function attQtd() {
  const p = pAtual(); if (!p) return;
  document.getElementById("qp").textContent = S.qtdProd;
  document.getElementById("qtot").textContent = money((Number(p.preco) || 0) * S.qtdProd);
}

// ---------- Pix pelo app (paga na conta do Fominhass) ----------
const PIX_FORMA = "Pix Fominhass";
const semAcento = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase();
function crc16(str) {
  let c = 0xFFFF;
  for (let i = 0; i < str.length; i++) { c ^= str.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; }
  return c.toString(16).toUpperCase().padStart(4, "0");
}
function pixPayload(cfg, valor) {
  const f = (id, v) => id + String(v.length).padStart(2, "0") + v;
  const chave = String(cfg.chave || "").trim();
  const conta = f("00", "br.gov.bcb.pix") + f("01", chave);
  const corpo = f("00", "01") + f("26", conta) + f("52", "0000") + f("53", "986") + f("54", Number(valor).toFixed(2))
    + f("58", "BR") + f("59", (semAcento(cfg.nome) || "FOMINHASS").slice(0, 25)) + f("60", (semAcento(cfg.cidade) || "BRASIL").slice(0, 15)) + f("62", f("05", "***")) + "6304";
  return corpo + crc16(corpo);
}
async function carregaPix() {
  if (S.pixCfg !== undefined) return;
  S.pixCfg = null;
  try { const g = await getDoc(doc(db, "config", "pix")); S.pixCfg = g.exists() ? g.data() : null; } catch (e) { console.error(e); }
  if (S.view === "sacola" || S.sacolaTela) viewSacola();
}
const pixAtivo = () => !!(S.pixCfg && S.pixCfg.ativo && String(S.pixCfg.chave || "").trim());
function blocoPix(p) {
  if (p.status !== "aguardando-pix" || !pixAtivo()) return "";
  const cod = pixPayload(S.pixCfg, p.total);
  const zap = String(S.pixCfg.whatsapp || "").replace(/\D/g, "");
  const msg = encodeURIComponent(`Oi! Paguei o Pix do pedido #${p.id.slice(-5).toUpperCase()} no valor de ${money(p.total)}.`);
  return `<div class="card" style="margin-top:18px;border:2px solid var(--coral)"><b style="font-size:17px">Pague com Pix: ${money(p.total)}</b>
    <p class="sub" style="margin:6px 0 12px;line-height:1.45">1. Toque em “Copiar código Pix”.<br>2. Abra o app do seu banco → Pix → “Pix copia e cola”.<br>3. Cole o código e pague. O valor já vem preenchido.<br>Assim que o pagamento for confirmado, a loja recebe o seu pedido.</p>
    <button type="button" class="btn coral block big" data-act="copiar-pix" data-cod="${esc(cod)}">Copiar código Pix</button>
    <p class="sub" style="margin:10px 0 0;font-size:12px;line-height:1.4">Recebedor: Fominhass${S.pixCfg.nome ? " (" + esc(S.pixCfg.nome) + ")" : ""}. A confirmação pode levar alguns minutos.</p>
    ${zap ? `<a class="btn line block" style="margin-top:10px" href="https://wa.me/55${zap.replace(/^55/, "")}?text=${msg}" target="_blank" rel="noopener">Já paguei: avisar no WhatsApp</a>` : ""}</div>`;
}

// ---------- sacola ----------
function addItem(p, l, n = 1) {
  if (S.cart.rid !== l.id) { S.cart = { rid: l.id, nome: l.nome, itens: [] }; S.quando = "agora"; S.agMs = null; S.agDia = 0; }
  const ex = S.cart.itens.find((i) => i.id === p.id);
  if (ex) ex.qtd += n; else S.cart.itens.push({ id: p.id, nome: p.nome, preco: Number(p.preco) || 0, qtd: n, foto: "" });
  salvaCart();
}
function refazPedido() {
  const ult = S.pedidos.find((p) => p.restaurantId === S.lojaId); const l = lojaPorId(S.lojaId);
  if (!ult || !l) return;
  S.cart = { rid: l.id, nome: l.nome, itens: [] };
  let faltou = 0;
  (ult.itens || []).forEach((i) => {
    const p = S.produtos.find((x) => (i.produtoId && x.id === i.produtoId) || x.nome === i.nome);
    if (p && p.disponivel !== false) addItem(p, l, Number(i.qtd) || 1); else faltou++;
  });
  salvaCart();
  if (faltou) toast(`${faltou} item(ns) do último pedido não estão disponíveis agora.`);
  if (!S.cart.itens.length) toast("Nenhum item do último pedido está disponível agora.");
}
function viewSacola() {
  const l = lojaPorId(S.cart.rid);
  if (!l || !S.cart.itens.length) {
    app.innerHTML = `<div class="cab"><button class="voltar line" data-act="voltar" aria-label="Voltar">${ICON.back}</button><span class="t">sua sacola</span></div>
      <div class="page"><div class="empty">Sua sacola está vazia.<br>Escolha uma loja e adicione itens.</div></div>`;
    return;
  }
  carregaPix();
  const pixOk = pixAtivo();
  if (!pixOk && S.pagto === PIX_FORMA) S.pagto = "Dinheiro";
  const pg = (v) => `<button type="button" class="pg ${S.pagto === v ? "on" : ""}" data-act="pagto" data-v="${v}">${v === PIX_FORMA ? "Pix pelo app" : v}</button>`;
  app.innerHTML = `<div class="cab"><button class="voltar line" data-act="voltar" aria-label="Voltar">${ICON.back}</button><span class="t">sua sacola</span></div>
    <div class="page"><p class="sub" style="margin-top:6px">${esc(l.nome)}</p>
      <div id="cart-itens">${linhasCarrinho()}</div>
      <form id="f-pedido">
        ${agendaOk(l) ? blocoQuando(l) : ""}
        <div class="h3">Pagamento</div>
        <div class="pags">${pixOk ? pg(PIX_FORMA) : ""}${pg("Dinheiro")}${pg("Pix na entrega")}${pg("Cartão na entrega")}</div>
        <input type="hidden" name="pagamento" id="pagto-in" value="${esc(S.pagto)}">
        ${bairrosDe(l).length ? `<div class="h3">Bairro da entrega</div>
        <select class="inp" name="bairro" id="bairro-sel" required><option value="">Escolha o bairro</option>${bairrosDe(l).map((x) => `<option value="${esc(x.b)}" ${bairroSel(l) && normB(bairroSel(l).b) === normB(x.b) ? "selected" : ""}>${esc(x.b)}${freteGratis(l) || Number(x.v) === 0 ? " — grátis" : " — " + money(x.v)}</option>`).join("")}</select>
        <p class="sub" style="margin-top:6px;font-size:12px">Esta loja entrega só nos bairros da lista.</p>` : ""}
        <div class="h3">Endereço de entrega</div>
        <input class="inp" name="endereco" required maxlength="140" value="${esc(S.perfil.endereco)}" placeholder="Rua, número, bairro">
        <div class="h3">Seu telefone / WhatsApp</div>
        <input class="inp" name="telefone" type="tel" inputmode="tel" required maxlength="20" value="${esc(S.perfil.telefone)}">
        <div class="h3">Observação (opcional)</div>
        <textarea class="inp" name="obs" maxlength="200" placeholder="Ex.: sem cebola"></textarea>
      </form>
      <div class="card" id="cart-calc" style="margin-top:18px">${calcHtml(subtotal(), taxaDe(l), descLinhas(subtotal(), l), dicaCupom(subtotal(), l))}</div>
      <div id="err-fechada" style="display:${podePedir(l) ? "none" : "block"}">${l.aberto ? "" : `<div class="err">${l.ocupada ? "A loja está com muitos pedidos agora. Tente de novo daqui a pouco." : "A loja está fechada agora. Você só consegue pedir quando ela abrir."}${agendaOk(l) ? " Mas você pode agendar o pedido para mais tarde." : ""}</div>`}</div></div>
    <div class="rodape"><button class="btn-add" type="submit" form="f-pedido" ${podePedir(l) ? "" : "disabled"}><span>${rotuloBotao(l)}</span><span id="rod-tot">${money(subtotal() + taxaDe(l) - descontoDe(subtotal(), l))}</span></button></div>`;
}
function linhasCarrinho() {
  return S.cart.itens.map((i) => {
    const p = S.produtos.find((x) => x.id === i.id);
    return `<div class="it"><div class="thumb">${p ? fotoProd(p, 64) : "🍽️"}</div><div class="col"><span class="n">${esc(i.nome)}</span><span class="o">${money(i.preco)} cada</span></div>
    <div class="dir"><span>${money(i.preco * i.qtd)}</span><div class="mini"><button data-act="menos" data-id="${esc(i.id)}">−</button><span>${i.qtd}</span><button data-act="mais" data-id="${esc(i.id)}">+</button></div></div></div>`;
  }).join("");
}
const calcHtml = (sub, taxa, linhas = [], dica = "") => `<div class="tot-l"><span>Itens</span><span>${money(sub)}</span></div><div class="tot-l" style="margin-top:6px"><span>Entrega</span><span>${taxa === null ? "Escolha o bairro" : taxa ? money(taxa) : "Grátis"}</span></div>${linhas.map(([t, v]) => `<div class="tot-l" style="margin-top:6px;color:#1D7A44;font-weight:600"><span>${t}</span><span>− ${money(v)}</span></div>`).join("")}${dica ? `<div class="tot-l" style="margin-top:8px;font-size:12px;color:var(--muted)"><span>${dica}</span></div>` : ""}<div class="tot-g" style="margin-top:10px"><span>Total</span><span>${money(sub + taxa - linhas.reduce((t, x) => t + x[1], 0))}</span></div>`;
function attSacola() {
  const l = lojaPorId(S.cart.rid);
  if (!l || !S.cart.itens.length) { S.sacolaTela = false; return render(); }
  document.getElementById("cart-itens").innerHTML = linhasCarrinho();
  document.getElementById("cart-calc").innerHTML = calcHtml(subtotal(), taxaDe(l), descLinhas(subtotal(), l), dicaCupom(subtotal(), l));
  const r = document.getElementById("rod-tot"); if (r) r.textContent = money(subtotal() + taxaDe(l) - descontoDe(subtotal(), l));
}

// ---------- pedidos ----------
function viewPedidos() {
  return `<div class="title">meus pedidos</div>
  ${S.pedidos.length ? S.pedidos.map(cardPedido).join("") : `<div class="empty">Você ainda não fez nenhum pedido.<br>Que tal escolher uma loja?</div>`}`;
}
function cardPedido(p) {
  const [nome, cor, passo] = STATUS[p.status] || [p.status, "", 0];
  const l = lojaPorId(p.restaurantId);
  const itens = (p.itens || []).map((i) => `${esc(i.qtd)}x ${esc(i.nome)}`).join("<br>");
  const barra = passo ? `<div class="steps">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= passo ? "on" : ""}"></i>`).join("")}</div>` : "";
  return `<button class="card ped ${p.status === "novo" ? "novo" : ""}" data-act="pedido" data-id="${esc(p.id)}"><div class="row"><b style="font-size:15px;font-weight:600">${esc(l ? l.nome : "Loja")}</b><span class="pill ${cor}">${nome}</span></div>
    <div class="itens">#${esc(p.id.slice(-5).toUpperCase())} · ${ago(millis(p.createdAt))}<br>${itens}</div>${barra}
    <div class="row" style="margin-top:8px"><span class="itens" style="margin:0">${esc(p.pagamento || "")}</span><b>${money(p.total)}</b></div></button>`;
}
// acompanhar pedido (igual ao layout)
const blocoAvaliar = (p, l) => {
  if (p.status !== "entregue") return "";
  const feita = S.avals.find((a) => a.id === p.id);
  const chip = (k, v) => `<span style="display:inline-block;background:${avCor(k, v)};color:#fff;font-weight:600;font-size:13px;padding:6px 12px;border-radius:999px;margin:4px 6px 0 0">${AV_OPCOES[k].titulo}: ${esc(v)}</span>`;
  if (feita) return `<div class="card" style="margin-top:18px"><b style="font-size:16px">Obrigado pela sua avaliação! 💛</b><div style="margin-top:6px">${chip("atendimento", feita.atendimento)}${chip("produto", feita.produto)}${chip("entrega", feita.entrega)}</div></div>`;
  if (!S.av || S.av.pedido !== p.id) S.av = { pedido: p.id, atendimento: "", produto: "", entrega: "", msg: "" };
  const grupo = (k) => `<div style="margin-top:14px"><div style="font-weight:700;font-size:14px;margin-bottom:6px">${AV_OPCOES[k].titulo}</div><div style="display:flex;flex-wrap:wrap;gap:8px">${AV_OPCOES[k].ops.map(([nome, , cor]) => { const on = S.av[k] === nome; return `<button type="button" data-act="av" data-k="${k}" data-v="${esc(nome)}" style="padding:10px 14px;border-radius:999px;font-weight:600;font-size:14px;border:2px solid ${cor};background:${on ? cor : "#fff"};color:${on ? "#fff" : cor}">${esc(nome)}</button>`; }).join("")}</div></div>`;
  const pronto = S.av.atendimento && S.av.produto && S.av.entrega;
  return `<div class="card" style="margin-top:18px"><b style="font-size:16px">Como foi o seu pedido?</b><div style="font-size:13px;color:var(--muted);margin-top:2px">Avalie ${esc(l ? l.nome : "a loja")}</div>
    ${grupo("atendimento")}${grupo("produto")}${grupo("entrega")}
    ${avAbreMensagem(S.av) ? `<div style="margin-top:16px"><div style="font-weight:700;font-size:14px;margin-bottom:6px">Conte o que podemos melhorar</div><div style="font-size:12px;color:var(--muted);margin-bottom:6px">Só a loja vê esta mensagem.</div><textarea id="av-msg" maxlength="500" rows="4" placeholder="Escreva aqui a sua sugestão…" style="width:100%;border:1.5px solid var(--line);border-radius:16px;padding:12px;font:inherit;background:#fff">${esc(S.av.msg || "")}</textarea></div>` : ""}
    <button type="button" class="btn coral block big" style="margin-top:16px" data-act="av-enviar" ${pronto ? "" : "disabled"}>Enviar avaliação</button></div>`;
};
function viewPedido(soAtualiza) {
  const p = S.pedidos.find((x) => x.id === S.pedidoId);
  if (!p) { if (soAtualiza) return; app.innerHTML = `<div class="cab"><button class="voltar line" data-act="voltar" aria-label="Voltar">${ICON.back}</button><span class="t">seu pedido</span></div><div class="page"><div class="empty">Enviando seu pedido…</div></div>`; return; }
  const l = lojaPorId(p.restaurantId);
  const rec = p.status === "recusado";
  const cur = { novo: 1, preparo: 2, pronto: 2, saiu: 3, entregue: 5 }[p.status] ?? 1;
  const aguardaPix = p.status === "aguardando-pix";
  const etapas = [
    ["Pedido enviado", hora(millis(p.createdAt))],
    ["Pedido aceito", p.status === "novo" || aguardaPix ? (aguardaPix ? "Depois do pagamento" : p.agendadoPara ? "A loja aceita perto das " + horaTxt(Number(p.agendadoPara)) : "Aguardando a loja aceitar") : "A loja aceitou o seu pedido"],
    [p.status === "pronto" ? "Pronto" : "Em preparo", p.status === "pronto" ? "Seu pedido está pronto, aguardando o entregador" : "Estamos preparando o seu pedido"],
    ["Saiu para entrega", p.status === "saiu" ? "O entregador está a caminho" : ""],
    ["Entregue", p.status === "entregue" ? "Bom apetite!" : ""],
  ];
  const tl = etapas.map(([t, sub], i) => {
    const est = i < cur ? "ok" : i === cur ? "now" : "fut";
    const ultimo = i === etapas.length - 1;
    return `<div class="p"><div class="l"><div class="dot ${est}">${est === "ok" ? ICON.check : ""}</div>${ultimo ? "" : `<div class="ln ${i < cur - 1 ? "ok" : ""}"></div>`}</div>
      <div class="tx ${est === "fut" ? "fut" : ""}"><b>${esc(t)}</b>${sub && est !== "fut" ? `<span>${esc(sub)}</span>` : ""}</div></div>`;
  }).join("");
  const zap = l && String(l.telefone || "").replace(/\D/g, "");
  const nomeSt = rec ? "pedido recusado" : (STATUS[p.status] ? (p.status === "novo" ? "aguardando a loja" : aguardaPix ? "aguardando o pagamento" : STATUS[p.status][0].toLowerCase()) : p.status);
  app.innerHTML = `<div class="cab"><button class="voltar line" data-act="voltar" aria-label="Voltar">${ICON.back}</button><span class="t">seu pedido</span></div>
    <div class="page"><div class="cartao-st ${rec ? "rec" : ""}"><span class="a">Pedido #${esc(p.id.slice(-5).toUpperCase())} · ${esc(l ? l.nome : "Loja")}</span><span class="b">${({ novo: "📨 ", "aguardando-pix": "💸 ", preparo: "🍳 ", pronto: "✅ ", saiu: "🛵 ", entregue: "🎉 " })[p.status] || ""}${esc(nomeSt)}</span>
      <span class="c">${rec ? (p.pixConfirmadoEm ? "A loja não pôde atender este pedido. O Fominhass vai devolver o seu Pix." : "A loja não pôde atender este pedido. Tente outra loja ou fale com ela.") : aguardaPix ? "Pague " + money(p.total) + " no Pix para a loja receber" : p.status === "entregue" ? "Pedido entregue" : l && l.tempoPreparo ? "Previsão de entrega: " + esc(l.tempoPreparo) : "Total " + money(p.total)}</span>
      <svg class="mm m-${esc(p.status)}" viewBox="0 0 120 120" aria-hidden="true"><image href="mascote.png" x="24" y="10" width="72" height="90"/></svg></div>
      ${p.agendadoPara && ["novo", "aguardando-pix"].includes(p.status) && !rec ? `<div class="card sand" style="margin-top:12px"><div class="col"><b>📅 Pedido agendado</b><span>Para ${esc(diaTxt(Number(p.agendadoPara)))}. A loja começa a preparar perto do horário.</span></div></div>` : ""}
      ${blocoPix(p)}
      ${rec ? "" : `<div class="tl">${tl}</div>`}
      ${blocoAvaliar(p, l)}
      <div class="card" style="margin-top:22px"><div class="itens" style="margin:0">${(p.itens || []).map((i) => `${esc(i.qtd)}x ${esc(i.nome)}`).join("<br>")}</div>
        <div class="row" style="margin-top:8px"><span class="itens" style="margin:0">${esc(p.pagamento || "")}</span><b>${money(p.total)}</b></div></div></div>
    ${zap ? `<div class="rodape"><a class="btn line block big" href="https://wa.me/55${zap.replace(/^55/, "")}" target="_blank" rel="noopener">Falar com a loja</a></div>` : ""}`;
}

// ---------- perfil ----------
function blocoIndicar() {
  const p = S.perfil, cred = S.indCred || [];
  const livres = cred.filter((c) => c.entregue === true && !(S.indUsos || []).includes(c.id)).length;
  const espera = cred.filter((c) => c.entregue !== true).length;
  return `<div class="card" style="margin-top:22px"><b>🤝 Indique um amigo</b>
    <p class="sub" style="margin:6px 0 10px;line-height:1.45">Seu amigo ganha R$ ${IND_VALOR} no 1º pedido e você ganha R$ ${IND_VALOR} quando o pedido dele for entregue. Valem para pedidos a partir de R$ ${CUPOM_MIN} em itens.</p>
    ${p.codigo ? `<div class="row"><div class="col"><span class="sub" style="margin:0">Seu código</span><b style="font-size:22px;letter-spacing:3px">${esc(p.codigo)}</b></div><button type="button" class="btn coral sm" data-act="indicar">Compartilhar</button></div>` : `<div class="sub">Gerando seu código…</div>`}
    ${livres || espera ? `<p class="sub" style="margin-top:10px">${livres ? `Você tem <b>${livres}</b> crédito(s) de R$ ${IND_VALOR} para usar.` : ""} ${espera ? `${espera} amigo(s) aguardando a entrega do 1º pedido.` : ""}</p>` : ""}</div>`;
}
function viewPerfil() {
  const p = S.perfil;
  return `<div class="title">meu perfil</div>
  <form id="f-perfil">
    <label>Nome de usuário</label><input class="inp" name="usuario" required minlength="3" maxlength="20" value="${esc(p.usuario)}">
    <label>Telefone / WhatsApp</label><input class="inp" name="telefone" type="tel" inputmode="tel" maxlength="20" value="${esc(p.telefone)}">
    <label>Endereço ou bairro</label><input class="inp" name="endereco" maxlength="140" value="${esc(p.endereco)}">
    ${p.cpfHash ? `<label>CPF</label><div class="ok-msg">✓ CPF cadastrado</div>` : blocoCpf().replace(" required", "")}
    <label>Localização</label><button type="button" class="btn line block" data-act="gps">📍 Atualizar minha localização</button>
    <div id="locmsg" class="ok-msg">${esc(S.locMsg || (hasLoc(p) ? "✓ Localização salva" : ""))}</div>
    ${S.erro ? `<div class="err">${esc(S.erro)}</div>` : ""}
    <button class="btn coral block big" style="margin-top:18px" type="submit">Salvar</button>
  </form>
  ${blocoIndicar()}
  <p class="sub" style="margin-top:16px;text-align:center;font-size:13px"><a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a> · <a href="termos.html#privacidade" target="_blank" rel="noopener">Política de Privacidade</a></p>
  <button class="btn line block" style="margin-top:12px" data-act="sair">Sair da conta</button>
  <p class="sub" style="margin-top:18px;text-align:center">${esc(S.user.email)}</p>`;
}

// ---------- ações ----------
const erroMsg = (e) => ({
  "auth/invalid-credential": "E-mail ou senha incorretos.", "auth/invalid-email": "E-mail inválido.",
  "auth/user-not-found": "E-mail ou senha incorretos.", "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/email-already-in-use": "Esse e-mail já tem cadastro. Toque em Entrar.", "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
  "auth/network-request-failed": "Sem internet. Tente de novo.", "auth/too-many-requests": "Muitas tentativas. Espere um pouco e tente de novo.",
}[e && e.code] || "Algo deu errado. Tente de novo.");
const guardaDraft = () => {
  const f = document.querySelector("form"); if (!f) return;
  const d = Object.fromEntries(new FormData(f)); delete d.senha; S.draft = { ...S.draft, ...d };
};
const ações = {
  "bv-fechar": () => { const b = document.getElementById("bv"); if (b) b.remove(); },
  pular: () => fimIntro(),
  modo: (t) => { guardaDraft(); S.authMode = t.dataset.modo; S.erro = ""; viewAuth(); },
  view: (t) => { S.view = t.dataset.v; S.erro = ""; refresh(true); window.scrollTo(0, 0); },
  indicar: async () => {
    const c = S.perfil && S.perfil.codigo; if (!c) return;
    const url = `https://dock2a.github.io/Pede-Ja-cliente/?ind=${c}`;
    const texto = `Peça no Fominhass e ganhe R$ ${IND_VALOR} no 1º pedido! Use meu código ${c} ou entre por aqui: ${url}`;
    try { if (navigator.share) { await navigator.share({ title: "Fominhass", text: texto }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(texto); toast("Convite copiado. É só colar na conversa."); } catch (e) { toast("Seu código é " + c); }
  },
  sair: () => { S.cart = { rid: "", nome: "", itens: [] }; salvaCart(); S.draft = {}; S.loc = null; S.locMsg = ""; signOut(auth); },
  esqueci: async () => {
    const email = (document.querySelector("#f-entrar [name=email]") || {}).value;
    if (!email) { S.erro = "Digite seu e-mail e toque em “Esqueci minha senha” de novo."; return viewAuth(); }
    try { await sendPasswordResetEmail(auth, email.trim()); toast("Enviamos um e-mail para trocar a senha."); } catch (e) { S.erro = erroMsg(e); viewAuth(); }
  },
  "ja-confirmei": async () => {
    S.erro = "";
    try { await auth.currentUser.reload(); S.user = auth.currentUser; } catch (e) { S.erro = "Não consegui verificar agora. Tente de novo."; return viewVerificar(); }
    if (S.user.emailVerified) { S.loading = false; render(); }
    else { S.erro = "Ainda não apareceu a confirmação. Toque no link do e-mail e depois em “Já confirmei”."; viewVerificar(); }
  },
  reenviar: async () => {
    try { await sendEmailVerification(auth.currentUser); toast("E-mail reenviado. Confira a caixa de entrada e o spam."); }
    catch (e) { toast(e && e.code === "auth/too-many-requests" ? "Muitas tentativas. Espere alguns minutos." : "Não consegui reenviar. Tente de novo."); }
  },
  gps: (t) => {
    const msg = document.getElementById("locmsg");
    if (!navigator.geolocation) { if (msg) { msg.style.color = "#9E1C12"; msg.textContent = "Seu aparelho não deixou pegar a localização. Digite o endereço abaixo."; } return; }
    t.disabled = true; if (msg) { msg.style.color = ""; msg.textContent = "Buscando sua localização…"; }
    navigator.geolocation.getCurrentPosition((pos) => {
      S.loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }; S.locMsg = "✓ Localização captada";
      t.disabled = false; const m = document.getElementById("locmsg"); if (m) { m.style.color = ""; m.textContent = S.locMsg; }
    }, () => {
      t.disabled = false; const m = document.getElementById("locmsg");
      if (m) { m.style.color = "#9E1C12"; m.textContent = "Não consegui pegar a localização. Permita o acesso ou digite o endereço abaixo."; }
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 });
  },
  filtro: (t) => { S.filtro = S.filtro === t.dataset.f ? "" : t.dataset.f; pintaInicio(); },
  cat: (t) => { S.cat = S.cat === t.dataset.k ? "" : t.dataset.k; pintaInicio(); },
  hslide: (t) => { S.hslide = Number(t.dataset.i) || 0; aplicaHero(); },
  slide: (t) => { S.slide = Number(t.dataset.i) || 0; aplicaSlide(); },
  loja: (t) => abrirLoja(t.dataset.id),
  fav: async (t) => {
    const id = t.dataset.id; const atual = favs(); const novo = atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id].slice(-20);
    S.perfil = { ...S.perfil, favoritos: novo };
    if (S.lojaId) viewLoja(); else pintaInicio();
    try { await updateDoc(doc(db, "users", S.user.uid), { favoritos: novo }); toast(novo.includes(id) ? "Loja adicionada às suas favoritas ♥" : "Loja removida das favoritas."); }
    catch (e) { S.perfil = { ...S.perfil, favoritos: atual }; if (S.lojaId) viewLoja(); else pintaInicio(); toast("Não consegui salvar. Tente de novo."); }
  },
  voltar: () => {
    if (S.pedidoId) S.pedidoId = null;
    else if (S.pontosTela) S.pontosTela = false;
    else if (S.sacolaTela) S.sacolaTela = false;
    else if (S.prodId) S.prodId = null;
    else fechaLoja();
    render(); window.scrollTo(0, 0);
  },
  sacola: () => {
    const ult = S.pedidos[0];
    if (!ult) return toast("Faça seu primeiro pedido e depois é só tocar aqui para pedir de novo.");
    if (!lojaPorId(ult.restaurantId)) return toast("Essa loja não está disponível agora.");
    abrirLoja(ult.restaurantId, true);
  },
  "ver-sacola": () => {
    if (!S.cart.itens.length) return toast("Sua sacola está vazia. Escolha uma loja e adicione itens.");
    S.sacolaTela = true; render(); window.scrollTo(0, 0);
  },
  av: (t) => { if (!S.av) S.av = {}; S.av[t.dataset.k] = t.dataset.v; viewPedido(true); },
  "av-enviar": async (t) => {
    const p = S.pedidos.find((x) => x.id === S.pedidoId); if (!p || !S.av) return;
    if (!(S.av.atendimento && S.av.produto && S.av.entrega)) return toast("Escolha uma opção em cada item.");
    const nota = (k) => (AV_OPCOES[k].ops.find((o) => o[0] === S.av[k]) || [0, 0])[1];
    t.disabled = true;
    try {
      await setDoc(doc(db, "avaliacoes", p.id), { rid: p.restaurantId, clienteId: S.user.uid, clienteNome: S.perfil.usuario, orderId: p.id,
        atendimento: S.av.atendimento, produto: S.av.produto, entrega: S.av.entrega, notas: { atendimento: nota("atendimento"), produto: nota("produto"), entrega: nota("entrega") },
        mensagem: avAbreMensagem(S.av) ? String(S.av.msg || "").trim().slice(0, 500) : "", createdAt: serverTimestamp() });
      toast("Avaliação enviada. Obrigado!");
    } catch (er) { console.error(er); t.disabled = false; toast("Não consegui enviar a avaliação. Tente de novo."); }
  },
  pontos: () => { S.pontosTela = true; render(); window.scrollTo(0, 0); },
  trocar: async (t) => {
    const l = lojaPorId(S.lojaId), b = S.brindes.find((x) => x.id === t.dataset.id); if (!l || !b) return;
    const pt = pontosDaLoja(l); if (pt.saldo < (Number(b.pontos) || 0)) return toast("Você não tem pontos suficientes.");
    if (!confirm(`Trocar ${Number(b.pontos) || 0} pontos por "${b.nome}"?`)) return;
    t.disabled = true;
    try {
      await addDoc(collection(db, "resgates"), { rid: l.id, clienteId: S.user.uid, clienteNome: S.perfil.usuario, clienteTelefone: S.perfil.telefone || "", brindeId: b.id, nome: b.nome, pontos: Number(b.pontos) || 0, status: "pendente", createdAt: serverTimestamp() });
      toast("Troca feita! O brinde vai junto no seu próximo pedido.");
    } catch (er) { console.error(er); t.disabled = false; toast("Não consegui trocar agora. Tente de novo."); }
  },
  catloja: (t) => {
    const el = document.getElementById("cat-" + t.dataset.i); if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 76;
    S._forca = +t.dataset.i; pintaAbas();
    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  },
  prod: (t) => { S.prodId = t.dataset.id; S.qtdProd = 1; render(); window.scrollTo(0, 0); },
  pmais: () => { S.qtdProd = Math.min(99, S.qtdProd + 1); attQtd(); },
  pmenos: () => { S.qtdProd = Math.max(1, S.qtdProd - 1); attQtd(); },
  padd: () => {
    const l = lojaPorId(S.lojaId), p = pAtual(); if (!l || !p) return;
    if (S.cart.rid && S.cart.rid !== l.id && S.cart.itens.length && !confirm(`Sua sacola tem itens de ${S.cart.nome}. Esvaziar e começar uma nova com ${l.nome}?`)) return;
    addItem(p, l, S.qtdProd); S.prodId = null; render(); window.scrollTo(0, 0); toast("Adicionado à sacola.");
  },
  pagto: (t) => {
    S.pagto = t.dataset.v; const h = document.getElementById("pagto-in"); if (h) h.value = S.pagto;
    document.querySelectorAll(".pg").forEach((b) => b.classList.toggle("on", b.dataset.v === S.pagto));
    const l = lojaPorId(S.cart.rid), bt = document.querySelector(".rodape .btn-add span"); if (l && bt && bt.id !== "rod-tot" && podePedir(l)) bt.textContent = rotuloBotao(l);
  },
  quando: (t) => {
    const l = lojaPorId(S.cart.rid); if (!l) return;
    S.quando = t.dataset.v === "agendar" ? "agendar" : "agora";
    document.querySelectorAll('[data-act=quando]').forEach((b) => b.classList.toggle("on", b.dataset.v === S.quando));
    const box = document.getElementById("ag-box"); if (box) box.style.display = S.quando === "agendar" ? "block" : "none";
    const er = document.getElementById("err-fechada"); if (er) er.style.display = podePedir(l) ? "none" : "block";
    const bb = document.querySelector(".rodape .btn-add"); if (bb) { bb.disabled = !podePedir(l); const sp = bb.querySelector("span"); if (sp) sp.textContent = rotuloBotao(l); }
  },
  agdia: (t) => {
    S.agDia = t.dataset.v === "1" ? 1 : 0; S.agMs = null;
    document.querySelectorAll('[data-act=agdia]').forEach((b) => b.classList.toggle("on", +b.dataset.v === S.agDia));
    const l = lojaPorId(S.cart.rid), s = document.getElementById("ag-hora"); if (l && s) s.innerHTML = optsHora(l);
    const f = document.getElementById("ag-func"); if (l && f) f.textContent = funcDia(l, S.agDia) ? "Funcionamento neste dia: " + funcDia(l, S.agDia) : "A loja não abre neste dia.";
  },
  "copiar-pix": async (t) => {
    const cod = t.dataset.cod || "";
    try { await navigator.clipboard.writeText(cod); toast("Código Pix copiado! Cole no app do seu banco."); }
    catch (e) { prompt("Copie o código Pix abaixo e cole no app do seu banco:", cod); }
  },
  pedido: (t) => { S.pedidoId = t.dataset.id; render(); window.scrollTo(0, 0); },
  mais: (t) => { const i = S.cart.itens.find((x) => x.id === t.dataset.id); if (i) { i.qtd++; salvaCart(); attSacola(); } },
  menos: (t) => {
    const i = S.cart.itens.find((x) => x.id === t.dataset.id); if (!i) return;
    i.qtd--; if (i.qtd <= 0) S.cart.itens = S.cart.itens.filter((x) => x !== i);
    salvaCart(); attSacola();
  },
};

// ---------- boas-vindas com cupom ----------
function mostraBoasVindas() {
  if (document.getElementById("bv")) return;
  const d = document.createElement("div"); d.id = "bv"; d.className = "bv";
  d.innerHTML = `<div class="bv-card"><div class="bv-m"><img src="mascote.png" alt="" draggable="false"><i class="olho" style="left:38.7%;top:62.5%"><b></b></i><i class="olho" style="left:63.9%;top:55.9%"><b></b></i></div>
    <h2>Bem-vindo ao Fominhass!</h2>
    ${indAmigoLivre() ? `<p>Seu 1º pedido tem <b>R$ ${IND_VALOR} de desconto</b> pela indicação do seu amigo (pedido mínimo de R$ ${CUPOM_MIN}). O cupom de <b>R$ ${CUPOM_BV}</b> das lojas com o selo <b>🎟</b> vale no pedido seguinte.</p>` : `<p>Seu 1º pedido tem <b>R$ ${CUPOM_BV} de desconto</b> nas lojas com o selo <b>🎟</b> (pedido mínimo de R$ ${CUPOM_MIN}).</p>`}
    <button class="btn-add" data-act="bv-fechar"><span>Bora pedir!</span></button></div>`;
  document.body.appendChild(d);
}
function chaveBV() { return "fm_bv_" + (S.user ? S.user.uid : ""); }
setInterval(() => {
  try {
    if (S.fase !== "app" || !S.user || !S.perfil || S.needPerfil || S.lojaId || S.view !== "inicio") return;
    if (!cupomLivre() || localStorage.getItem(chaveBV())) return;
    localStorage.setItem(chaveBV(), "1"); mostraBoasVindas();
  } catch (e) {}
}, 1200);
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-act]"); if (!t) return;
  const f = ações[t.dataset.act]; if (f) f(t, e);
});
document.addEventListener("change", (e) => {
  if (e.target && e.target.id === "ag-hora") S.agMs = e.target.value ? Number(e.target.value) : null;
  if (e.target && e.target.id === "bairro-sel") { _bairro = e.target.value; try { localStorage.setItem("fominhass_bairro", _bairro); } catch (er) {} attSacola(); }
});
document.addEventListener("input", (e) => {
  if (e.target && e.target.id === "busca") { S.busca = e.target.value; pintaInicio(); }
  if (e.target && e.target.id === "av-msg" && S.av) S.av.msg = e.target.value;
});
function aplicaHero() {
  const trk = document.getElementById("htrk"); if (!trk) return;
  trk.style.transform = `translateX(-${S.hslide * 100}%)`;
  document.querySelectorAll("#hdots i").forEach((d, i) => d.classList.toggle("on", i === S.hslide));
}
function aplicaSlide() {
  const trk = document.getElementById("trk"); if (!trk) return;
  trk.style.transform = `translateX(-${S.slide * 100}%)`;
  document.querySelectorAll("#dots i").forEach((d, i) => d.classList.toggle("on", i === S.slide));
}

function dadosLocal(d) {
  const out = { endereco: (d.endereco || "").trim() };
  if (S.loc) { out.lat = S.loc.lat; out.lng = S.loc.lng; }
  return out;
}
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, d = Object.fromEntries(new FormData(f));
  const btn = f.querySelector("button[type=submit]") || document.querySelector(`button[form="${f.id}"]`);
  const trava = (v) => { if (btn) btn.disabled = v; };
  if (f.id === "f-entrar") {
    trava(true); S.erro = ""; S.draft = { ...S.draft, email: d.email };
    try { await signInWithEmailAndPassword(auth, d.email.trim(), d.senha); }
    catch (er) { S.erro = erroMsg(er); viewAuth(); }
  } else if (f.id === "f-cadastro" || f.id === "f-completar") {
    S.draft = { ...S.draft, usuario: d.usuario, email: d.email, endereco: d.endereco, telefone: d.telefone };
    const usuario = (d.usuario || "").trim();
    if (usuario.length < 3) { S.erro = "O nome de usuário precisa ter pelo menos 3 letras."; return f.id === "f-cadastro" ? viewAuth() : viewCompletar(); }
    if (nomeProibido(usuario)) { S.erro = "Esse nome não é permitido. Escolha outro, sem palavrões, ofensas ou conteúdo impróprio."; return f.id === "f-cadastro" ? viewAuth() : viewCompletar(); }
    if (!S.loc && !(d.endereco || "").trim()) { S.erro = "Informe sua localização: toque em “Usar minha localização” ou digite seu endereço/bairro."; return f.id === "f-cadastro" ? viewAuth() : viewCompletar(); }
    if (!telefoneOk(d.telefone)) { S.erro = "Digite um telefone válido, com DDD. Ex.: (11) 91234-5678."; return f.id === "f-cadastro" ? viewAuth() : viewCompletar(); }
    S.draft.cpf = d.cpf; S.draft.ind = d.ind;
    if (!cpfValido(d.cpf)) { S.erro = "Digite um CPF válido (só números ou com pontos e traço)."; return f.id === "f-cadastro" ? viewAuth() : viewCompletar(); }
    if (!d.aceite) { S.erro = "Para continuar, marque que leu e aceita os Termos de Uso e a Política de Privacidade."; return f.id === "f-cadastro" ? viewAuth() : viewCompletar(); }
    trava(true); S.erro = "";
    const perfil = { usuario, telefone: d.telefone.trim(), telefoneConfirmado: false, aceiteTermos: { versao: "2026-12-06", em: new Date().toISOString() }, ...dadosLocal(d) };
    if (f.id === "f-cadastro") {
      S.pendingPerfil = perfil; S.pendingCpf = cpfLimpo(d.cpf); S.pendingInd = d.ind;
      try {
        await createUserWithEmailAndPassword(auth, d.email.trim(), d.senha);
        try { await sendEmailVerification(auth.currentUser); } catch (e) { console.error(e); }
      } catch (er) { S.pendingPerfil = null; S.erro = erroMsg(er); viewAuth(); }
    } else {
      try {
        const h = await reivindicaCpf(S.user.uid, d.cpf);
        const por = await resolveIndicacao(S.user.uid, d.ind);
        await setDoc(doc(db, "users", S.user.uid), { ...perfil, cpfHash: h, ...(por ? { indicadoPor: por } : {}), email: S.user.email || "", createdAt: serverTimestamp() });
        try { localStorage.removeItem("fm_ind"); } catch (e) {}
        S.perfil = (await getDoc(doc(db, "users", S.user.uid))).data(); S.needPerfil = false; ligar(S.user.uid); garanteCodigo(); render();
        if (S.avisoInd) { S.avisoInd = false; toast("Código de indicação não encontrado. Você pode seguir sem ele."); }
      } catch (er) { trava(false); S.erro = er && er.code === "permission-denied" ? "Esse CPF já está cadastrado em outra conta." : "Não consegui salvar. Tente de novo."; viewCompletar(); }
    }
  } else if (f.id === "f-perfil") {
    const usuario = (d.usuario || "").trim();
    if (usuario.length < 3 || nomeProibido(usuario)) { S.erro = usuario.length < 3 ? "O nome de usuário precisa ter pelo menos 3 letras." : "Esse nome não é permitido. Escolha outro."; return refresh(true); }
    if (d.telefone && !telefoneOk(d.telefone)) { S.erro = "Digite um telefone válido, com DDD."; return refresh(true); }
    if (!S.perfil.cpfHash && (d.cpf || "").trim() && !cpfValido(d.cpf)) { S.erro = "Digite um CPF válido."; return refresh(true); }
    trava(true); S.erro = "";
    const novo = { usuario, telefone: (d.telefone || "").trim(), ...dadosLocal(d) };
    try {
      if (!S.perfil.cpfHash && (d.cpf || "").trim()) novo.cpfHash = await reivindicaCpf(S.user.uid, d.cpf);
      await updateDoc(doc(db, "users", S.user.uid), novo); S.perfil = { ...S.perfil, ...novo }; S.locMsg = ""; toast("Perfil salvo."); refresh(true); }
    catch (er) { console.error(er); toast("Não consegui salvar."); trava(false); }
  } else if (f.id === "f-pedido") {
    const l = lojaPorId(S.cart.rid);
    if (!l || !podePedir(l) || !S.cart.itens.length) return toast("Essa loja não está recebendo pedidos agora.");
    let agMs = null;
    if (querAgendar(l)) {
      agMs = Number(d.agHora);
      if (!Number.isFinite(agMs) || agMs < Date.now() + (AG_MIN - 1) * 60000 || agMs > Date.now() + 49 * 3600000) return toast("Escolha o dia e o horário do pedido agendado.");
      if (!dentroHorario(l, agMs)) return toast("Esse horário está fora do funcionamento da loja. Escolha outro.");
    }
    if (!telefoneOk(d.telefone)) return toast("Digite um telefone válido, com DDD.");
    if (d.pagamento === PIX_FORMA && !pixAtivo()) return toast("O Pix pelo app não está disponível agora. Escolha outra forma de pagamento.");
    if (taxaDe(l) === null) return toast("Escolha o bairro da entrega.");
    trava(true);
    const sub = subtotal(), taxa = taxaDe(l), desc = descontoDe(sub, l);
    const rt = retornoDe(l, sub), ind = rt ? null : indDe(sub), bv = !rt && !ind && cupomDe(l) && sub >= CUPOM_MIN, tel = d.telefone.replace(/\D/g, "");
    const itens = S.cart.itens.map((i) => ({ produtoId: i.id, nome: i.nome, qtd: i.qtd, preco: i.preco }));
    try {
      const ref = doc(collection(db, "orders"));
      const lote = writeBatch(db);
      lote.set(ref, {
        restaurantId: l.id, clienteId: S.user.uid, clienteNome: S.perfil.usuario, clienteTelefone: d.telefone.trim(),
        endereco: d.endereco.trim(), ...(bairrosDe(l).length && bairroSel(l) ? { bairro: bairroSel(l).b } : {}), ...(agMs ? { agendadoPara: agMs } : {}), itens, subtotal: sub, taxaEntrega: taxa, total: sub + taxa - desc,
        ...(desc ? { desconto: desc } : {}),
        ...(rt ? { retorno: { id: rt.id, valor: Number(rt.valor), loja: Number(rt.valor) } } : {}),
        ...(bv ? { cupom: { tipo: "boas-vindas", valor: CUPOM_BV, loja: CUPOM_BV / 2, plataforma: CUPOM_BV / 2 } } : {}),
        ...(ind ? { indicacao: { tipo: ind.tipo, valor: IND_VALOR, plataforma: IND_VALOR, ...(ind.ref ? { ref: ind.ref } : {}) } } : {}),
        pagamento: d.pagamento, obs: (d.obs || "").trim(), status: d.pagamento === PIX_FORMA ? "aguardando-pix" : "novo", createdAt: serverTimestamp(),
        brindes: S.resgates.filter((r) => r.rid === l.id && r.status === "pendente").map((r) => ({ resgateId: r.id, nome: r.nome })),
      });
      const marca = { uid: S.user.uid, orderId: ref.id, createdAt: serverTimestamp() };
      if (bv) {
        lote.set(doc(db, "cupons", "tel_" + tel), marca);
        lote.set(doc(db, "cupons", "cpf_" + S.perfil.cpfHash), marca);
      }
      if (ind && ind.tipo === "amigo") {
        lote.set(doc(db, "indicacoes", S.user.uid), { de: S.perfil.indicadoPor, rid: l.id, orderId: ref.id, entregue: false, createdAt: serverTimestamp() });
        lote.set(doc(db, "cupons", "indtel_" + tel), marca);
      }
      if (ind && ind.tipo === "credito") lote.set(doc(db, "usosIndicacao", ind.ref), marca);
      if (rt) lote.update(doc(db, "retornos", rt.id), { usado: true, orderId: ref.id });
      await lote.commit();
      updateDoc(doc(db, "users", S.user.uid), { telefone: d.telefone.trim(), endereco: d.endereco.trim() }).then(() => { S.perfil.telefone = d.telefone.trim(); S.perfil.endereco = d.endereco.trim(); }).catch(() => {});
      S.quando = "agora"; S.agMs = null; S.agDia = 0;
      S.cart = { rid: "", nome: "", itens: [] }; salvaCart(); fechaLoja(); S.view = "pedidos"; S.pedidoId = ref.id; render(); window.scrollTo(0, 0);
      toast(d.pagamento === PIX_FORMA ? "Pedido criado! Falta pagar o Pix." : "Pedido enviado! A loja já recebeu.");
    } catch (er) {
      console.error(er); trava(false);
      if (desc && er && er.code === "permission-denied") { S.descNegado = true; toast("Os descontos não puderam ser aplicados (já usados neste telefone ou CPF). Toque em Fazer pedido para pedir sem desconto."); return viewSacola(); }
      toast("Não consegui enviar o pedido. Tente de novo.");
    }
  }
});

setInterval(() => { if (S.fase === "app" && S.user && S.perfil && S.view === "pedidos" && !S.lojaId && !S.pedidoId) refresh(true); }, 30000);
setInterval(() => {
  const n = Number((document.getElementById("promos") || {}).dataset?.n || 0);
  if (S.fase === "app" && !S.lojaId && S.view === "inicio" && n > 1) { S.slide = (S.slide + 1) % n; aplicaSlide(); }
}, 4500);
setInterval(() => { if (S.fase === "app" && !S.lojaId && S.view === "inicio" && FOTOS.length > 1) { S.hslide = (S.hslide + 1) % FOTOS.length; aplicaHero(); } }, 3500);
render();
setTimeout(() => { if (S.fase === "intro" && !timers.length) abertura(); }, 0);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
