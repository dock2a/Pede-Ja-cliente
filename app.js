// Pede Já — app do cliente
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, sendPasswordResetEmail, sendEmailVerification,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, collection,
  query, where, onSnapshot, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAXREwDwR2iaU_XJpwSnwvFPQKT-6UGIg4",
  authDomain: "pede-ja-91137.firebaseapp.com",
  projectId: "pede-ja-91137",
  storageBucket: "pede-ja-91137.firebasestorage.app",
  messagingSenderId: "928887468524",
  appId: "1:928887468524:web:de48c7983c93a27d78d0c9",
};
const fb = initializeApp(firebaseConfig);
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

// ---------- desenhos ----------
const LOGO = (n = 38) => `<svg viewBox="0 0 120 120" width="${n}" height="${n}" aria-hidden="true"><circle cx="60" cy="60" r="60" fill="#FF4438"/><g fill="none" stroke="#FFF4E8" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"><polyline points="36,38 56,60 36,82" opacity="0.5"/><polyline points="62,38 82,60 62,82"/></g></svg>`;
const SVG_BURGER = `<svg viewBox="0 0 120 120"><path d="M16 56 Q16 22 60 22 Q104 22 104 56 Z" fill="#E8A33D"/><g fill="#FFF4E8"><ellipse cx="42" cy="38" rx="4" ry="2.2" transform="rotate(-20 42 38)"/><ellipse cx="62" cy="32" rx="4" ry="2.2"/><ellipse cx="80" cy="40" rx="4" ry="2.2" transform="rotate(20 80 40)"/></g><path d="M12 60 q8 8 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 v4 h-96z" fill="#4CAF50"/><path d="M20 64 h80 l-8 10 l-12 -6 l-12 6 l-12 -6 l-12 6 z" fill="#F7C531"/><rect x="16" y="68" width="88" height="14" rx="7" fill="#6B3F26"/><rect x="16" y="84" width="88" height="14" rx="7" fill="#E8A33D"/></svg>`;
const SVG_PIZZA = `<svg viewBox="0 0 120 120"><path d="M60 108 L14 30 Q60 6 106 30 Z" fill="#F5C04A"/><path d="M14 30 Q60 6 106 30" fill="none" stroke="#D98B2B" stroke-width="10" stroke-linecap="round"/><g fill="#D9382B"><circle cx="48" cy="40" r="8"/><circle cx="72" cy="44" r="8"/><circle cx="60" cy="68" r="8"/></g><g fill="#9E1C12" opacity=".35"><circle cx="46" cy="38" r="2"/><circle cx="70" cy="42" r="2"/><circle cx="58" cy="66" r="2"/></g></svg>`;
const SVG_PRATO = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="#fff" stroke="#EDE5D6" stroke-width="4"/><circle cx="60" cy="60" r="38" fill="none" stroke="#EDE5D6" stroke-width="2"/><path d="M30 66 q0 -28 28 -28 v28 z" fill="#FFF4E8" stroke="#E8DCC6" stroke-width="2"/><ellipse cx="78" cy="48" rx="14" ry="10" fill="#6B3F26"/><path d="M62 74 q14 -10 30 0 q4 14 -14 16 q-18 0 -16 -16z" fill="#B4472F"/><circle cx="40" cy="82" r="9" fill="#4CAF50"/><circle cx="46" cy="86" r="5" fill="#E04B3A"/></svg>`;
const SVG_BEBIDA = `<svg viewBox="0 0 120 120"><path d="M70 6 L76 30" stroke="#101828" stroke-width="5" stroke-linecap="round"/><rect x="30" y="28" width="60" height="9" rx="4" fill="#101828"/><path d="M34 37 H86 L80 106 Q79 112 73 112 H47 Q41 112 40 106 Z" fill="#FF4438"/><path d="M36 56 H84 L82 72 H38 Z" fill="#FFF4E8"/><g fill="#fff" opacity=".7"><rect x="46" y="44" width="12" height="10" rx="2" transform="rotate(-8 52 49)"/><rect x="64" y="42" width="12" height="10" rx="2" transform="rotate(10 70 47)"/></g></svg>`;
const SVG_BAG = `<svg viewBox="0 0 120 120"><path d="M42 30 q0 -16 18 -16 q18 0 18 16" fill="none" stroke="#101828" stroke-width="6" stroke-linecap="round"/><rect x="12" y="26" width="96" height="30" rx="10" fill="#E03A2F"/><rect x="12" y="48" width="96" height="58" rx="10" fill="#FF4438"/><rect x="12" y="48" width="96" height="8" fill="#E03A2F"/><circle cx="60" cy="80" r="17" fill="#FFF4E8"/><g fill="none" stroke="#FF4438" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><polyline points="52,72 60,80 52,88" opacity=".5"/><polyline points="62,72 70,80 62,88"/></g></svg>`;
const SVG_MOTO = `<svg viewBox="0 0 120 80"><circle cx="24" cy="62" r="12" fill="#101828"/><circle cx="24" cy="62" r="5" fill="#FFF4E8"/><circle cx="92" cy="62" r="12" fill="#101828"/><circle cx="92" cy="62" r="5" fill="#FFF4E8"/><path d="M24 62 L44 46 H74 L92 62 M70 46 L80 28 H92" fill="none" stroke="#5B6272" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="2" y="26" width="30" height="26" rx="5" fill="#FF4438"/><rect x="2" y="26" width="30" height="7" rx="3" fill="#E03A2F"/><circle cx="55" cy="14" r="8" fill="#101828"/><path d="M52 24 L54 44 H70 L72 30 L84 30" fill="none" stroke="#101828" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON = {
  inicio: `<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v10H3z"/><path d="M9 21v-6h6v6"/></svg>`,
  pedidos: `<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>`,
  perfil: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>`,
};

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
};
const ABERTOS = ["novo", "preparo", "pronto", "saiu"];
const S = {
  fase: "intro", loading: true, user: null, perfil: null, needPerfil: false, fatal: "",
  authMode: "entrar", erro: "", draft: {}, loc: null, locMsg: "", pendingPerfil: null,
  view: "inicio", filtro: "", lojas: [], pedidos: [], unsubs: [],
  lojaId: null, produtos: [], unsubLoja: null, reorder: false, sheet: false,
  cart: { rid: "", nome: "", taxa: 0, itens: [] }, motoVisto: false,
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
const freteGratis = (l) => l && (l.freteGratis === true || (l.taxaEntrega !== undefined && Number(l.taxaEntrega) === 0));
const taxaDe = (l) => (freteGratis(l) ? 0 : Number(l && l.taxaEntrega) || 0);
const subtotal = () => S.cart.itens.reduce((s, i) => s + i.preco * i.qtd, 0);
const qtdTotal = () => S.cart.itens.reduce((s, i) => s + i.qtd, 0);

// ---------- abertura animada ----------
const timers = [];
const espera = (ms) => new Promise((ok) => timers.push(setTimeout(ok, ms)));
function fimIntro() { timers.forEach(clearTimeout); S.fase = "app"; render(); }
async function abertura() {
  app.innerHTML = `<div class="intro" data-act="pular">
    <div class="logo-pop">${LOGO(120)}</div>
    <div class="brand fade-up" style="font-size:34px;margin-top:18px">Pede Já</div>
    <div class="fade-up" style="font-size:15px;color:var(--muted);margin-top:8px;animation-delay:.8s">Tá com fome? Pede Já!</div>
    <div class="skip">toque para pular</div></div>`;
  await espera(2100); if (S.fase !== "intro") return;
  const foods = [SVG_BURGER, SVG_PIZZA, SVG_PRATO, SVG_BEBIDA];
  app.innerHTML = `<div class="intro" data-act="pular"><div class="stage">
    ${foods.map((f, i) => `<div class="food" id="fd${i}">${f}</div>`).join("")}
    <div class="bag" id="bag">${SVG_BAG}</div></div>
    <div class="bag-nome" id="bagn">Sacola Pronta</div><div class="skip">toque para pular</div></div>`;
  await espera(150);
  for (let i = 0; i < foods.length; i++) {
    if (S.fase !== "intro") return;
    const el = document.getElementById("fd" + i); if (!el) return;
    el.classList.add("on");
    await espera(i === foods.length - 1 ? 850 : 800);
    if (i < foods.length - 1) { el.classList.remove("on"); el.classList.add("out"); await espera(250); }
    else { el.classList.remove("on"); el.classList.add("voa"); }
  }
  await espera(650); if (S.fase !== "intro") return;
  document.getElementById("bag")?.classList.add("bounce");
  document.getElementById("bagn")?.classList.add("on");
  await espera(1400);
  if (S.fase === "intro") fimIntro();
}

// ---------- Firebase ----------
function desligar() { S.unsubs.forEach((u) => { try { u(); } catch (e) {} }); S.unsubs = []; }
function ligar(uid) {
  desligar();
  S.unsubs.push(onSnapshot(query(collection(db, "restaurants"), where("status", "==", "ativo")), (s) => {
    S.lojas = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    refresh();
  }, falha));
  S.unsubs.push(onSnapshot(query(collection(db, "orders"), where("clienteId", "==", uid)), (s) => {
    S.pedidos = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => millis(b.createdAt) - millis(a.createdAt));
    refresh();
  }, falha));
}
function falha(e) { console.error(e); toast("Não consegui carregar. Verifique a internet e as regras do Firebase."); }

onAuthStateChanged(auth, async (u) => {
  desligar(); fechaLoja();
  S.user = u; S.perfil = null; S.needPerfil = false; S.fatal = ""; S.lojas = []; S.pedidos = [];
  if (!u) { S.loading = false; render(); return; }
  S.loading = true; render();
  try {
    const ref = doc(db, "users", u.uid);
    let snap = await getDoc(ref);
    if (!snap.exists() && S.pendingPerfil) {
      await setDoc(ref, { ...S.pendingPerfil, email: u.email || "", createdAt: serverTimestamp() });
      S.pendingPerfil = null; snap = await getDoc(ref);
    }
    if (!snap.exists()) { S.needPerfil = true; S.loading = false; render(); return; }
    S.perfil = snap.data(); ligar(u.uid);
    S.loading = false; render();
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
  if (S.lojaId) return viewLoja();
  app.innerHTML = `<div id="hdr"></div><div id="content" class="page"></div><div id="cartbar"></div><nav class="nav" id="nav"></nav>`;
  S.bannerKey = "";
  refresh(true);
}

function refresh(tudo) {
  if (S.fase !== "app" || !S.user || !S.perfil) return;
  if (S.lojaId) { refreshLoja(); return; }
  const c = document.getElementById("content"); if (!c) return;
  document.getElementById("hdr").innerHTML = `<div class="hdr">${LOGO(36)}<div class="grow"><div class="brand" style="font-size:17px">Pede Já</div><small>${esc(S.perfil.endereco || (hasLoc(S.perfil) ? "Localização salva" : "Sem localização"))}</small></div><span class="pill navy">${esc(S.perfil.usuario)}</span></div>`;
  const novos = S.pedidos.filter((p) => ABERTOS.includes(p.status)).length;
  const b = (k, nome) => `<button data-act="view" data-v="${k}" class="${S.view === k ? "on" : ""}">${ICON[k]}${nome}${k === "pedidos" && novos ? `<span class="badge">${novos}</span>` : ""}</button>`;
  document.getElementById("nav").innerHTML = b("inicio", "Início") + b("pedidos", "Pedidos") + b("perfil", "Perfil");
  document.getElementById("cartbar").innerHTML = "";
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
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:6px">${LOGO(52)}<div><div class="brand" style="font-size:26px">Pede Já</div><div style="font-size:12px;color:var(--muted);font-weight:600">Tá com fome? Pede Já!</div></div></div>
    <div class="tabs2"><button class="chip ${cad ? "" : "on"}" data-act="modo" data-modo="entrar">Entrar</button><button class="chip ${cad ? "on" : ""}" data-act="modo" data-modo="cadastro">Criar conta</button></div>
    <form id="${cad ? "f-cadastro" : "f-entrar"}" autocomplete="on">
      ${cad ? `<label>Nome de usuário</label><input class="inp" name="usuario" required minlength="3" maxlength="20" value="${esc(d.usuario)}" placeholder="Como quer ser chamado?">` : ""}
      <label>E-mail</label><input class="inp" name="email" type="email" required autocomplete="email" value="${esc(d.email)}">
      <label>Senha</label><input class="inp" name="senha" type="password" required minlength="6" autocomplete="${cad ? "new-password" : "current-password"}" placeholder="Mínimo de 6 caracteres">
      ${cad ? blocoLocal() + blocoTelefone() : ""}
      ${S.erro ? `<div class="err">${esc(S.erro)}</div>` : ""}
      <button class="btn coral block" style="margin-top:18px" type="submit">${cad ? "Criar minha conta" : "Entrar"}</button>
      ${cad ? "" : `<div style="text-align:center;margin-top:14px"><button type="button" class="link" data-act="esqueci">Esqueci minha senha</button></div>`}
    </form></div>`;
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
const telefoneOk = (t) => { const n = String(t || "").replace(/\D/g, ""); return n.length === 10 || n.length === 11; };
function viewVerificar() {
  app.innerHTML = `<div class="center" style="text-align:center">
    <div style="font-size:54px">✉️</div>
    <h1 class="brand" style="font-size:22px;margin-top:8px">Confirme seu e-mail</h1>
    <p class="sub" style="margin-top:10px;line-height:1.5">Enviamos uma mensagem para<br><b style="color:var(--navy)">${esc(S.user.email)}</b><br>Abra o e-mail, toque no link de confirmação e volte aqui.</p>
    <p class="sub">Não achou? Olhe também a caixa de spam.</p>
    ${S.erro ? `<div class="err">${esc(S.erro)}</div>` : ""}
    <button class="btn coral block" data-act="ja-confirmei" style="margin-top:14px">Já confirmei</button>
    <button class="btn line block" data-act="reenviar" style="margin-top:10px">Reenviar e-mail</button>
    <button class="link" data-act="sair" style="margin-top:16px">Sair</button></div>`;
}
function viewCompletar() {
  app.innerHTML = `<div class="center"><h1 class="brand" style="font-size:22px">Falta pouco</h1><p class="sub">Complete seu cadastro para pedir.</p>
    <form id="f-completar"><label>Nome de usuário</label><input class="inp" name="usuario" required minlength="3" maxlength="20" value="${esc(S.draft.usuario)}">
    ${blocoLocal()}${blocoTelefone()}${S.erro ? `<div class="err">${esc(S.erro)}</div>` : ""}
    <button class="btn coral block" style="margin-top:18px" type="submit">Salvar</button></form>
    <button class="btn line block" data-act="sair" style="margin-top:12px">Sair</button></div>`;
}

// ---------- início ----------
function viewInicioBase() {
  return `<div id="banner"></div>
  <button class="sacola" data-act="sacola">${SVG_BAG}<span>Sacola Pronta</span></button>
  <div class="filtros" id="filtros"></div>
  <div class="lojas-t" id="lojas-t"></div><div id="lista"></div>`;
}
function ultimasLojas() {
  const vistos = [], out = [];
  S.pedidos.forEach((p) => { if (!vistos.includes(p.restaurantId)) { vistos.push(p.restaurantId); const l = lojaPorId(p.restaurantId); if (l) out.push(l); } });
  return out.slice(0, 3);
}
function pintaInicio() {
  const ult = ultimasLojas();
  const abertas = S.lojas.filter((l) => l.aberto).slice(0, 2);
  const usar = ult.length ? ult : abertas;
  const chave = (ult.length ? "u:" : "a:") + usar.map((l) => l.id).join(",");
  if (usar.length && chave !== S.bannerKey) {
    S.bannerKey = chave;
    document.getElementById("banner").innerHTML = `<div class="road ${S.motoVisto ? "done" : ""}"><div class="moto">${SVG_MOTO}</div>
      <div class="ultimas"><small>${ult.length ? "Últimas lojas" : "Abertas agora"}</small>${usar.map((l) => `<button data-act="loja" data-id="${esc(l.id)}">🛵 ${esc(l.nome)}</button>`).join("")}</div></div>`;
    if (!S.motoVisto) setTimeout(() => { S.motoVisto = true; }, 3300);
  } else if (!usar.length) { S.bannerKey = ""; document.getElementById("banner").innerHTML = ""; }
  const f = (k, nome) => `<button class="fbtn ${S.filtro === k ? "on" : ""}" data-act="filtro" data-f="${k}">${nome}</button>`;
  document.getElementById("filtros").innerHTML = f("frete", "Frete grátis") + f("promo", "Promoções") + f("perto", "Perto de mim");
  let lista = S.lojas.slice();
  const distOf = (l) => (hasLoc(S.perfil) && hasLoc(l) ? km({ lat: +S.perfil.lat, lng: +S.perfil.lng }, { lat: +l.lat, lng: +l.lng }) : null);
  let vazio = "Ainda não há lojas por aqui.<br>Volte daqui a pouco!";
  if (S.filtro === "frete") { lista = lista.filter(freteGratis); vazio = "Nenhuma loja com frete grátis hoje."; }
  else if (S.filtro === "promo") { lista = lista.filter((l) => l.promocao); vazio = "Nenhuma promoção no momento."; }
  else if (S.filtro === "perto") {
    lista = lista.map((l) => ({ ...l, _d: distOf(l) })).filter((l) => l._d !== null && l._d <= 15).sort((a, b) => a._d - b._d);
    vazio = hasLoc(S.perfil) ? "Nenhuma loja encontrada num raio de 15 km." : "Salve sua localização no Perfil para ver as lojas perto de você.";
  } else lista.sort((a, b) => (b.aberto ? 1 : 0) - (a.aberto ? 1 : 0) || String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  document.getElementById("lojas-t").textContent = S.filtro === "frete" ? "Com frete grátis hoje" : S.filtro === "promo" ? "Em promoção" : S.filtro === "perto" ? "Perto de você" : "Restaurantes";
  document.getElementById("lista").innerHTML = lista.length ? lista.map((l) => cardLoja(l, l._d ?? distOf(l))).join("") : `<div class="empty">${vazio}</div>`;
}
function cardLoja(l, d) {
  const promo = l.promocao ? `<span class="tag pr">🔥 ${esc(typeof l.promocao === "string" ? l.promocao : "Promoção")}</span>` : "";
  return `<div class="card"><button class="loja ${l.aberto ? "" : "fech"}" data-act="loja" data-id="${esc(l.id)}">
    <div class="loja-av">${esc(String(l.nome || "?").trim().charAt(0).toUpperCase())}</div>
    <div class="col" style="flex:1;min-width:0"><b style="font-size:15px">${esc(l.nome)}</b>
      <span>${l.aberto ? "Aberta" : "Fechada agora"}${l.tempoPreparo ? " · " + esc(l.tempoPreparo) : ""}</span>
      <div>${freteGratis(l) ? `<span class="tag fg">Frete grátis</span>` : `<span class="tag km">Entrega ${money(l.taxaEntrega)}</span>`}${promo}${d != null ? `<span class="tag km">${d < 1 ? "menos de 1 km" : d.toFixed(1).replace(".", ",") + " km"}</span>` : ""}</div></div></button></div>`;
}

// ---------- loja ----------
function abrirLoja(id, reorder) {
  fechaLoja(); S.lojaId = id; S.produtos = []; S.reorder = !!reorder;
  S.unsubLoja = onSnapshot(collection(db, "restaurants", id, "produtos"), (s) => {
    S.produtos = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (S.reorder) { S.reorder = false; refazPedido(); }
    refreshLoja();
  }, falha);
  render(); window.scrollTo(0, 0);
}
function fechaLoja() { if (S.unsubLoja) { try { S.unsubLoja(); } catch (e) {} } S.unsubLoja = null; S.lojaId = null; S.sheet = false; }
function viewLoja() {
  const l = lojaPorId(S.lojaId);
  if (!l) { fechaLoja(); return render(); }
  app.innerHTML = `<div class="lhead"><button class="back" data-act="voltar">← Voltar</button>
    <div class="row"><div class="col"><b class="brand" style="font-size:19px;font-weight:700">${esc(l.nome)}</b><span>${l.aberto ? "Aberta" : "Fechada agora"}${l.tempoPreparo ? " · " + esc(l.tempoPreparo) : ""}</span></div>
    <span class="pill ${freteGratis(l) ? "ok" : ""}">${freteGratis(l) ? "Frete grátis" : "Entrega " + money(l.taxaEntrega)}</span></div>
    ${l.promocao ? `<div style="margin-top:8px"><span class="tag pr">🔥 ${esc(typeof l.promocao === "string" ? l.promocao : "Promoção hoje")}</span></div>` : ""}</div>
    <div id="content" class="page"></div><div id="cartbar"></div><div id="sheet-root"></div>`;
  refreshLoja();
}
function refreshLoja() {
  const l = lojaPorId(S.lojaId); const c = document.getElementById("content"); if (!c || !l) return;
  const grupos = {};
  S.produtos.forEach((p) => { (grupos[p.categoria || "Outros"] = grupos[p.categoria || "Outros"] || []).push(p); });
  const cats = Object.keys(grupos).sort((a, b) => a.localeCompare(b, "pt-BR"));
  c.innerHTML = (l.aberto ? "" : `<div class="card sand"><div class="col"><b>Loja fechada agora</b><span>Você pode ver o cardápio, mas só consegue pedir quando ela abrir.</span></div></div>`)
    + cats.map((k) => `<div class="cat">${esc(k)}</div>${grupos[k].sort((a, b) => String(a.nome).localeCompare(String(b.nome), "pt-BR")).map((p) => cardProd(p, l)).join("")}`).join("")
    + (S.produtos.length ? "" : `<div class="empty">Esta loja ainda não tem itens no cardápio.</div>`);
  const n = S.cart.rid === l.id ? qtdTotal() : 0;
  document.getElementById("cartbar").innerHTML = n ? `<button class="cartbar" data-act="abrir-sacola"><span>🛍️ Ver sacola (${n})</span><span>${money(subtotal())}</span></button>` : "";
  if (S.sheet) pintaSacola();
}
function cardProd(p, l) {
  const on = p.disponivel !== false && l.aberto;
  const foto = typeof p.foto === "string" && p.foto.startsWith("data:image/") ? `<img src="${esc(p.foto)}" alt="" style="width:64px;height:64px;object-fit:cover;display:block">` : "🍽️";
  return `<div class="card prod ${p.disponivel === false ? "off" : ""}"><div class="thumb">${foto}</div>
    <div class="col" style="flex:1;min-width:0"><b>${esc(p.nome)}</b>${p.descricao ? `<span style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(p.descricao)}</span>` : ""}<b style="color:var(--coral-d)">${p.disponivel === false ? "Esgotado hoje" : money(p.preco)}</b></div>
    <button class="add" data-act="add" data-id="${esc(p.id)}" ${on ? "" : "disabled"} aria-label="Adicionar">+</button></div>`;
}

// ---------- sacola ----------
function addItem(p, l, n = 1) {
  if (S.cart.rid !== l.id) S.cart = { rid: l.id, nome: l.nome, itens: [] };
  const ex = S.cart.itens.find((i) => i.id === p.id);
  if (ex) ex.qtd += n; else S.cart.itens.push({ id: p.id, nome: p.nome, preco: Number(p.preco) || 0, qtd: n });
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
  if (S.cart.itens.length) { S.sheet = true; } else toast("Nenhum item do último pedido está disponível agora.");
}
function pintaSacola() {
  const l = lojaPorId(S.cart.rid); const r = document.getElementById("sheet-root"); if (!r) return;
  if (!l || !S.cart.itens.length) { S.sheet = false; r.innerHTML = ""; return; }
  const taxa = taxaDe(l), sub = subtotal();
  if (document.getElementById("f-pedido")) { // só atualiza os números e a lista para não apagar o que está sendo digitado
    document.getElementById("cart-itens").innerHTML = linhasCarrinho();
    document.getElementById("cart-calc").innerHTML = calcHtml(sub, taxa);
    return;
  }
  r.innerHTML = `<div class="sheet-bg" data-act="fechar-bg"><div class="sheet" role="dialog">
    <h2 class="brand" style="font-size:18px">Sua sacola</h2><p class="sub">${esc(l.nome)}</p>
    <div id="cart-itens">${linhasCarrinho()}</div><div class="calc" id="cart-calc">${calcHtml(sub, taxa)}</div>
    <form id="f-pedido">
      <label>Seu telefone / WhatsApp</label><input class="inp" name="telefone" type="tel" inputmode="tel" required maxlength="20" value="${esc(S.perfil.telefone)}">
      <label>Endereço de entrega</label><input class="inp" name="endereco" required maxlength="140" value="${esc(S.perfil.endereco)}" placeholder="Rua, número, bairro">
      <label>Pagamento (na entrega)</label><select class="inp" name="pagamento"><option>Dinheiro</option><option>Pix na entrega</option><option>Cartão na entrega</option></select>
      <label>Observação (opcional)</label><textarea class="inp" name="obs" maxlength="200" placeholder="Ex.: sem cebola"></textarea>
      <div class="acts"><button type="button" class="btn line" data-act="fechar">Voltar</button><button type="submit" class="btn coral" ${l.aberto ? "" : "disabled"}>${l.aberto ? "Fazer pedido" : "Loja fechada"}</button></div>
    </form></div></div>`;
}
function linhasCarrinho() {
  return S.cart.itens.map((i) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="col" style="min-width:0"><b>${esc(i.nome)}</b><span>${money(i.preco * i.qtd)}</span></div>
    <div class="qtd"><button data-act="menos" data-id="${esc(i.id)}">−</button><b>${i.qtd}</b><button data-act="mais" data-id="${esc(i.id)}">+</button></div></div>`).join("");
}
const calcHtml = (sub, taxa) => `<div class="r"><span>Itens</span><span>${money(sub)}</span></div><div class="r"><span>Entrega</span><span>${taxa ? money(taxa) : "Grátis"}</span></div><div class="r t"><span>Total</span><span>${money(sub + taxa)}</span></div>`;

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
  return `<div class="card"><div class="row"><b style="font-size:15px;font-weight:600">${esc(l ? l.nome : "Loja")}</b><span class="pill ${cor}">${nome}</span></div>
    <div class="itens">#${esc(p.id.slice(-5).toUpperCase())} · ${ago(millis(p.createdAt))}<br>${itens}</div>${barra}
    <div class="row" style="margin-top:8px"><span class="itens" style="margin:0">${esc(p.pagamento || "")}</span><b>${money(p.total)}</b></div></div>`;
}

// ---------- perfil ----------
function viewPerfil() {
  const p = S.perfil;
  return `<div class="title">meu perfil</div>
  <form id="f-perfil">
    <label>Nome de usuário</label><input class="inp" name="usuario" required minlength="3" maxlength="20" value="${esc(p.usuario)}">
    <label>Telefone / WhatsApp</label><input class="inp" name="telefone" type="tel" inputmode="tel" maxlength="20" value="${esc(p.telefone)}">
    <label>Endereço ou bairro</label><input class="inp" name="endereco" maxlength="140" value="${esc(p.endereco)}">
    <label>Localização</label><button type="button" class="btn line block" data-act="gps">📍 Atualizar minha localização</button>
    <div id="locmsg" class="ok-msg">${esc(S.locMsg || (hasLoc(p) ? "✓ Localização salva" : ""))}</div>
    ${S.erro ? `<div class="err">${esc(S.erro)}</div>` : ""}
    <button class="btn coral block" style="margin-top:18px" type="submit">Salvar</button>
  </form>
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
  pular: () => fimIntro(),
  modo: (t) => { guardaDraft(); S.authMode = t.dataset.modo; S.erro = ""; viewAuth(); },
  view: (t) => { S.view = t.dataset.v; S.erro = ""; refresh(true); window.scrollTo(0, 0); },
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
  loja: (t) => abrirLoja(t.dataset.id),
  voltar: () => { fechaLoja(); render(); },
  sacola: () => {
    const ult = S.pedidos[0];
    if (!ult) return toast("Faça seu primeiro pedido e depois é só tocar aqui para pedir de novo.");
    if (!lojaPorId(ult.restaurantId)) return toast("Essa loja não está disponível agora.");
    abrirLoja(ult.restaurantId, true);
  },
  add: (t) => {
    const l = lojaPorId(S.lojaId), p = S.produtos.find((x) => x.id === t.dataset.id); if (!l || !p) return;
    if (S.cart.rid && S.cart.rid !== l.id && S.cart.itens.length && !confirm(`Sua sacola tem itens de ${S.cart.nome}. Esvaziar e começar uma nova com ${l.nome}?`)) return;
    addItem(p, l); refreshLoja();
  },
  "abrir-sacola": () => { S.sheet = true; pintaSacola(); },
  fechar: () => { S.sheet = false; const r = document.getElementById("sheet-root"); if (r) r.innerHTML = ""; },
  "fechar-bg": (t, e) => { if (e.target === t) ações.fechar(); },
  mais: (t) => { const i = S.cart.itens.find((x) => x.id === t.dataset.id); if (i) { i.qtd++; salvaCart(); refreshLoja(); } },
  menos: (t) => {
    const i = S.cart.itens.find((x) => x.id === t.dataset.id); if (!i) return;
    i.qtd--; if (i.qtd <= 0) S.cart.itens = S.cart.itens.filter((x) => x !== i);
    salvaCart(); refreshLoja();
  },
};
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-act]"); if (!t) return;
  const f = ações[t.dataset.act]; if (f) f(t, e);
});

function dadosLocal(d) {
  const out = { endereco: (d.endereco || "").trim() };
  if (S.loc) { out.lat = S.loc.lat; out.lng = S.loc.lng; }
  return out;
}
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, d = Object.fromEntries(new FormData(f));
  const btn = f.querySelector("button[type=submit]");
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
    trava(true); S.erro = "";
    const perfil = { usuario, telefone: d.telefone.trim(), telefoneConfirmado: false, ...dadosLocal(d) };
    if (f.id === "f-cadastro") {
      S.pendingPerfil = perfil;
      try {
        await createUserWithEmailAndPassword(auth, d.email.trim(), d.senha);
        try { await sendEmailVerification(auth.currentUser); } catch (e) { console.error(e); }
      } catch (er) { S.pendingPerfil = null; S.erro = erroMsg(er); viewAuth(); }
    } else {
      try {
        await setDoc(doc(db, "users", S.user.uid), { ...perfil, email: S.user.email || "", createdAt: serverTimestamp() });
        S.perfil = (await getDoc(doc(db, "users", S.user.uid))).data(); S.needPerfil = false; ligar(S.user.uid); render();
      } catch (er) { trava(false); S.erro = "Não consegui salvar. Tente de novo."; viewCompletar(); }
    }
  } else if (f.id === "f-perfil") {
    const usuario = (d.usuario || "").trim();
    if (usuario.length < 3 || nomeProibido(usuario)) { S.erro = usuario.length < 3 ? "O nome de usuário precisa ter pelo menos 3 letras." : "Esse nome não é permitido. Escolha outro."; return refresh(true); }
    if (d.telefone && !telefoneOk(d.telefone)) { S.erro = "Digite um telefone válido, com DDD."; return refresh(true); }
    trava(true); S.erro = "";
    const novo = { usuario, telefone: (d.telefone || "").trim(), ...dadosLocal(d) };
    try { await updateDoc(doc(db, "users", S.user.uid), novo); S.perfil = { ...S.perfil, ...novo }; S.locMsg = ""; toast("Perfil salvo."); refresh(true); }
    catch (er) { console.error(er); toast("Não consegui salvar."); trava(false); }
  } else if (f.id === "f-pedido") {
    const l = lojaPorId(S.cart.rid);
    if (!l || !l.aberto || !S.cart.itens.length) return toast("Essa loja não está recebendo pedidos agora.");
    trava(true);
    const sub = subtotal(), taxa = taxaDe(l);
    const itens = S.cart.itens.map((i) => ({ produtoId: i.id, nome: i.nome, qtd: i.qtd, preco: i.preco }));
    try {
      await addDoc(collection(db, "orders"), {
        restaurantId: l.id, clienteId: S.user.uid, clienteNome: S.perfil.usuario, clienteTelefone: d.telefone.trim(),
        endereco: d.endereco.trim(), itens, subtotal: sub, taxaEntrega: taxa, total: sub + taxa,
        pagamento: d.pagamento, obs: (d.obs || "").trim(), status: "novo", createdAt: serverTimestamp(),
      });
      updateDoc(doc(db, "users", S.user.uid), { telefone: d.telefone.trim(), endereco: d.endereco.trim() }).then(() => { S.perfil.telefone = d.telefone.trim(); S.perfil.endereco = d.endereco.trim(); }).catch(() => {});
      S.cart = { rid: "", nome: "", itens: [] }; salvaCart(); S.sheet = false; S.view = "pedidos"; fechaLoja(); render();
      toast("Pedido enviado! A loja já recebeu.");
    } catch (er) { console.error(er); trava(false); toast("Não consegui enviar o pedido. Tente de novo."); }
  }
});

setInterval(() => { if (S.fase === "app" && S.user && S.perfil && S.view === "pedidos" && !S.lojaId) refresh(true); }, 30000);
render();
setTimeout(() => { if (S.fase === "intro" && !timers.length) abertura(); }, 0);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
