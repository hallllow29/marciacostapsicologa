{
const $ = id => document.getElementById(id);
const raiz = document.documentElement, main = document.querySelector('main');
const TOPO = 64, CREME = '#ffefe7', CASTANHO = '#3f1c10', BARRO = '#a8563b', BARRO_CLARO = '#c56a4b';
const lim = v => Math.max(0, Math.min(1, v)), suave = v => v * v * (3 - 2 * v), mix = (a, b, w) => a + (b - a) * w;
// Quem pede menos movimento ao sistema fica com a página simples e o novelo parado na entrada.
const mexe = !matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- O que te anda na cabeça? ---------- */
const FRASES = [
  ['Não consigo desligar a cabeça.', 'Uma cabeça que não para costuma estar a tentar proteger-te de alguma coisa. Na terapia procuramos perceber de quê, e experimentar outras formas de lidar com a preocupação sem ter de a vencer à força.'],
  ['Durmo e acordo sem energia.', 'Quando descansar já não descansa, pode haver mais do que cansaço. Olhamos para o que te está a gastar, para o que tens carregado e para onde é possível aliviar.'],
  ['Já nada me dá grande vontade.', 'Perder o gosto pelas coisas não é preguiça nem falta de gratidão. Vale a pena falar disso, sobretudo se já dura há semanas. Começamos pequeno e ao teu ritmo.'],
  ['Acabo sempre na mesma discussão.', 'Quando a discussão se repete, o assunto raramente é só a loiça. Podemos abrandar a cena e perceber o que estás realmente a pedir, e o que te custa ouvir.'],
  ['Exijo de mim o que não exijo a ninguém.', 'Essa voz exigente aprendeu-se em algum lado. Dá para perceber de onde vem e construir uma forma de falares contigo que também te deixe respirar.'],
  ['Está tudo bem, mas não me sinto bem.', 'Não precisas de uma razão que convença os outros. Essa sensação difícil de explicar é um ponto de partida tão válido como qualquer outro.']
];
$('frases').append(...FRASES.map(([f]) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = f;
  return b;
}));
const botoes = [...$('frases').children], hoje = $('hoje'), texto = $('resposta'), caixa = texto.parentElement;
let passo = 0;
function escolher(i, anunciar) {
  passo = i;
  caixa.setAttribute('aria-live', anunciar ? 'polite' : 'off');
  botoes.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  texto.textContent = FRASES[i][1];
  if (mexe) { texto.classList.remove('troca'); void texto.offsetWidth; texto.classList.add('troca'); }
}
escolher(0);
botoes.forEach((b, i) => b.addEventListener('click', () => {
  escolher(i, true);
  if (hoje.classList.contains('preso')) {
    const y = hoje.getBoundingClientRect().top + scrollY - TOPO, curso = hoje.offsetHeight - (vh - TOPO);
    scrollTo({ top: y + curso * (i + .5) / botoes.length, behavior: 'instant' });
  }
}));

/* ---------- Preparar a página para o movimento ---------- */
const cv = $('nos'), cx = cv.getContext('2d'), topo = document.querySelector('.top');
let pino = hoje;
if (mexe) {
  raiz.classList.add('rola');
  document.body.prepend(cv); // deixa de ser só da entrada: passa a fundo fixo
  pino = document.createElement('div'); pino.className = 'pino';
  pino.append(...hoje.children); hoje.append(pino);
  const entra = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('vem'); entra.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  main.querySelectorAll('.band h2').forEach(h => {
    let i = 0;
    const ps = [...h.childNodes].flatMap(n => n.textContent.split(' ').filter(Boolean).map(p => [p, n.nodeName === 'EM' ? 'em' : 'span']));
    h.replaceChildren(...ps.flatMap(([p, tag]) => {
      const s = document.createElement(tag); s.className = 'palavra'; s.textContent = p; s.style.setProperty('--i', i++);
      return i > 1 ? [' ', s] : [s];
    }));
    entra.observe(h);
  });
  main.querySelectorAll('.servicos article, .passos li, .sobre p, .sobre dl, details, .convite, .falar').forEach(el => {
    el.classList.add('sobe');
    if (el.matches('article, li')) el.style.setProperty('--i', [...el.parentElement.children].indexOf(el) * 2);
    entra.observe(el);
  });
  main.querySelectorAll('.servicos path').forEach(el => { el.setAttribute('pathLength', 1); el.classList.add('traco'); });
  // a fotografia começa toda recortada, por isso observa-se a coluna e não a imagem
  const foto = document.querySelector('.retrato');
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { foto.classList.add('vem'); o.disconnect(); } }, { threshold: .15 }).observe(foto.parentElement);
}

/* ---------- Poses: por onde passa o novelo em cada secção ----------
   Pontos em px a contar do topo da secção: E entrada, N nó, S saída. R raio, k emaranhado, esp largura do feixe. */
let W = 0, H = 0, vh = 0, kResp = 1, poses = [];
const centro = (el, sec) => {
  const a = el.getBoundingClientRect(), b = sec.getBoundingClientRect();
  return [a.left + a.width / 2, a.top - b.top + a.height / 2 + TOPO, a.width, a.height];
};
function montarPoses() {
  const m = W < 760, P = (Ex, Ey, Nx, Ny, Sx, Sy, R, k, esp, alfa = .85) => ({ Ex, Ey, Nx, Ny, Sx, Sy, R, k, esp, alfa });
  // entrada: o nó ocupa só o espaço livre (ao lado do texto, ou entre o botão e a respiração no telemóvel)
  const ini = $('inicio'), topoIni = ini.getBoundingClientRect().top - TOPO, y = el => el.getBoundingClientRect();
  const frase = document.createRange(); frase.selectNodeContents(ini.querySelector('h1'));
  const teto = m ? y(ini.querySelector('.btn')).bottom - topoIni + 12 : TOPO + 14, chao = y(ini.querySelector('.breath')).top - topoIni - 14;
  const esq = m ? 0 : frase.getBoundingClientRect().right + 36, dir = m ? W : Math.max(y(ini.querySelector('.breath')).right, W * .9);
  const cy = (teto + chao) / 2, cxx = (esq + dir) / 2, raio = Math.min((dir - esq) / 2, (chao - teto) / 2) / 1.12;
  const entrada = m ? P(-.08 * W, cy + raio * .8, cxx, cy, 1.08 * W, cy - raio * .5, raio, 1, raio * 1.1)
                    : P(cxx - raio * 2.6, 1.3 * vh, cxx, cy, 1.05 * W, cy - raio * .35, raio, 1, raio * .75);
  if (!mexe) { [entrada.Ey, entrada.Ny, entrada.Sy] = [entrada.Ey - TOPO, entrada.Ny - TOPO, entrada.Sy - TOPO]; return [{ el: null, p: entrada }]; }
  const [rx, ry, rw, rh] = centro(caixa, pino);
  const primeira = $('primeira-consulta'), [, vy] = centro(document.querySelector('.vao'), primeira);
  const sobre = $('sobre'), [fx, fy, fw] = centro(document.querySelector('.retrato'), sobre);
  const marcar = $('marcar'), mh = marcar.offsetHeight + TOPO;
  return [
    { el: $('inicio'), p: entrada },
    { el: sobre, p: m ? P(-.2 * W, fy + 120, fx, fy, 1.2 * W, fy - 160, fw * .56, .6, 110)
                      : P(-.1 * W, fy + .42 * vh, fx, fy, fx + fw * .55, -.25 * vh, fw * .6, .7, vh * .2) },
    { el: pino, p: m ? P(-.2 * W, ry + 60, rx, ry, 1.2 * W, ry - 60, rh * .62, .95, 90, .6)
                     : P(.5 * W, -.2 * vh, rx, ry, 1.12 * W, 1.05 * vh, Math.min(rw * .62, rh * .85), .95, vh * .2, .7) },
    { el: $('ajuda'), p: m ? P(-.1 * W, 150, .62 * W, 165, 1.1 * W, 150, 62, .8, 60)
                           : P(.42 * W, -.25 * vh, .8 * W, .27 * vh, 1.1 * W, .2 * vh, Math.min(W * .085, vh * .15), .85, vh * .13) },
    { el: primeira, p: m ? P(-.1 * W, vy, .3 * W, vy, 1.1 * W, vy, 62, .8, 60)
                         : P(-.05 * W, vy + 10, .24 * W, vy, 1.05 * W, vy, Math.min(vh * .115, 95), .8, 90) },
    { el: $('perguntas'), p: m ? P(-.1 * W, 140, .6 * W, 160, 1.1 * W, 175, 52, .5, 56)
                               : P(-.1 * W, .92 * vh, .2 * W, .76 * vh, .3 * W, 1.3 * vh, Math.min(W * .1, vh * .17), .6, vh * .13) },
    { el: marcar, p: P(-.05 * W, mh - 90, .55 * W, mh - 130, 1.05 * W, mh - 190, 60, 0, m ? 90 : 130) }
  ];
}

/* ---------- Desenho ---------- */
const poucos = innerWidth < 760, FIOS = poucos ? 20 : 26, PONTOS = poucos ? 180 : 240;
const sem = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const fios = Array.from({ length: FIOS }, (_, i) => ({
  p: sem(i + 1) * 6.28, q: sem(i + 40) * 6.28, a: 1.2 + sem(i + 80) * 1.6, b: 1.2 + sem(i + 120) * 1.8,
  r: .55 + sem(i + 160) * .55, w: 1 + sem(i + 200) * 2.2
}));
const VIVO = Math.round(FIOS * .58), rato = { x: -999, y: -999 };
const lx = new Float32Array(PONTOS + 1), ly = lx.slice(), ex = lx.slice(), ey = lx.slice();
let t = 0, antes = 0, cena = null, giro = 0, vel = 0, yAntes = scrollY;

function alvo() {
  if (!mexe) return { ...poses[0].p, k: kResp };
  const r = poses.map(({ el }) => { const b = el.getBoundingClientRect(); return [b.top - TOPO, b.bottom]; });
  // muda de pose entre o fim de uma secção e o início da seguinte
  let i = 0; while (i < poses.length - 2 && r[i + 1][0] <= 0) i++;
  const w = suave(lim((vh - TOPO - r[i + 1][0]) / (vh - TOPO) * 1.25 - .15)), A = poses[i].p, B = poses[i + 1].p, o = {};
  for (const c in A) o[c] = mix(A[c], B[c], w);
  for (const c of ['Ey', 'Ny', 'Sy']) o[c] = mix(A[c] + r[i][0], B[c] + r[i + 1][0], w);
  if (i === 0) o.k = mix(A.k * kResp, B.k, w);
  // no meio da passagem o feixe estica e o nó afrouxa um pouco
  o.k *= 1 - .35 * Math.sin(Math.PI * w);
  o.alfa *= 1 - .6 * Math.sin(Math.PI * w); // e esbate, para não competir com o texto que passa
  return o;
}
// curva de Hermite E -> N -> S, horizontal nas pontas
function espinha(c) {
  const tx = (c.Sx - c.Ex) / 2, ty = (c.Sy - c.Ey) / 2;
  for (let j = 0; j <= PONTOS; j++) {
    const u = j / PONTOS * 2, b = u > 1, s = b ? u - 1 : u, s2 = s * s, s3 = s2 * s;
    const h0 = 2 * s3 - 3 * s2 + 1, h1 = s3 - 2 * s2 + s, h2 = 3 * s2 - 2 * s3, h3 = s3 - s2;
    lx[j] = b ? h0 * c.Nx + h1 * tx + h2 * c.Sx + h3 * (c.Sx - c.Nx) : h0 * c.Ex + h1 * (c.Nx - c.Ex) + h2 * c.Nx + h3 * tx;
    ly[j] = b ? h0 * c.Ny + h1 * ty + h2 * c.Sy : h0 * c.Ey + h2 * c.Ny + h3 * ty;
  }
  for (let j = 0; j <= PONTOS; j++) {
    const a = Math.max(0, j - 1), b = Math.min(PONTOS, j + 1), dx = lx[b] - lx[a], dy = ly[b] - ly[a], l = Math.hypot(dx, dy) || 1;
    ex[j] = -dy / l; ey[j] = dx / l;
  }
}
function tecer(c) {
  espinha(c);
  return fios.map((f, i) => {
    const o = i / (FIOS - 1) - .5, p = new Path2D(); let px = 0, py = 0;
    for (let j = 0; j <= PONTOS; j++) {
      const u = j / PONTOS, d = u - .5, e = c.k * Math.exp(-d * d / .013), g = d * 20;
      const n = o * c.esp * (1 - .8 * e) + Math.sin(u * 7 + t * .5 + o * 1.4) * c.esp * .09;
      let x = lx[j] + ex[j] * n + e * c.R * f.r * Math.sin(g * f.a + f.p + t * .22 + giro);
      let y = ly[j] + ey[j] * n + e * c.R * f.r * Math.cos(g * f.b + f.q + t * .18 + giro * .7);
      const mx = x - rato.x, my = y - rato.y, q = mx * mx + my * my;
      if (q < 40000) { const l = Math.sqrt(q) || 1, z = Math.exp(-q / 9000) * 26; x += mx / l * z; y += my / l * z; }
      if (j) p.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      else { p.moveTo(x - 1.5 * W, y); p.lineTo(x, y); } // pontas sempre fora do ecrã
      px = x; py = y;
    }
    p.lineTo(px + 1.5 * W, py);
    return p;
  });
}
const pintarFios = (ps, escuro, alfa) => ps.forEach((p, i) => {
  const v = i === VIVO;
  cx.strokeStyle = v ? (escuro ? BARRO_CLARO : BARRO) : escuro ? CREME : CASTANHO;
  cx.lineWidth = v ? 5.5 : fios[i].w;
  cx.globalAlpha = v ? Math.min(1, alfa * 1.3) : alfa * (escuro ? .8 : 1);
  cx.stroke(p);
});
let campos = [];
function desenhar() {
  const ps = tecer(cena);
  cx.globalAlpha = 1;
  if (!mexe) { cx.clearRect(0, 0, W, H); pintarFios(ps, false, cena.alfa); return; }
  // cada mudança de cor é uma onda: direita quando assenta, viva enquanto atravessa o ecrã
  const zonas = campos.map(({ el, escuro }) => ({ y: el === hoje || escuro !== null ? el.getBoundingClientRect().top : 0, escuro }));
  zonas[0].y = -1e4;
  zonas.forEach((z, i) => {
    const fim = i < zonas.length - 1 ? zonas[i + 1].y : 1e5;
    if (fim < -120 || z.y > H + 120) return;
    cx.save();
    const onda = new Path2D();
    if (z.y > -120) {
      const a = Math.sin(Math.PI * lim((z.y - TOPO) / (vh - TOPO))) * (Math.min(46, W * .06) + Math.min(34, Math.abs(vel) * .8));
      for (let x = -10; x <= W + 20; x += 14) {
        const y = z.y + Math.sin(x / W * 5.2 + t * .9 + i * 2) * a * .7 + Math.sin(x / W * 11 - t * .6) * a * .3;
        x < 0 ? onda.moveTo(x, y) : onda.lineTo(x, y);
      }
      const area = new Path2D(onda); area.lineTo(W + 20, H + 200); area.lineTo(-10, H + 200); area.closePath();
      cx.clip(area);
    }
    cx.globalAlpha = 1; cx.fillStyle = z.escuro ? CASTANHO : CREME; cx.fillRect(0, 0, W, H);
    pintarFios(ps, z.escuro, cena.alfa);
    cx.restore();
    if (z.y > TOPO) { cx.globalAlpha = 1; cx.strokeStyle = BARRO; cx.lineWidth = 5; cx.stroke(onda); }
  });
  topo.classList.toggle('escuro', zonas.filter(z => z.y <= TOPO + 2).at(-1).escuro);
}

/* ---------- Medidas ---------- */
function medir() {
  const d = Math.min(devicePixelRatio || 1, poucos ? 1.5 : 2);
  W = cv.clientWidth; H = cv.clientHeight; vh = mexe ? raiz.clientHeight : H + TOPO;
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  cx.setTransform(d, 0, 0, d, 0, 0); cx.lineJoin = 'round';
  if (mexe) {
    // reserva espaço para a resposta mais longa; só prende a secção se couber no ecrã
    hoje.classList.remove('preso'); caixa.style.minHeight = '';
    const agora = texto.textContent; let alto = 0;
    FRASES.forEach(([, r]) => { texto.textContent = r; alto = Math.max(alto, caixa.offsetHeight); });
    texto.textContent = agora; caixa.style.minHeight = alto + 'px';
    const cs = getComputedStyle(pino), dentro = pino.offsetHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    hoje.classList.toggle('preso', dentro + 48 <= vh - TOPO);
    campos = [$('inicio'), hoje, $('ajuda'), $('primeira-consulta'), $('perguntas'), $('marcar'), document.querySelector('footer')]
      .map(el => ({ el, escuro: el.classList.contains('dark') }));
  }
  poses = montarPoses();
  cena = alvo(); desenhar();
}

/* ---------- Respiração: 3 ciclos, 4 s a inspirar e 6 s a expirar ---------- */
const INS = 4, EXP = 6, CICLOS = 3;
let inicioR = null, ultima = '';
const dizer = s => { if (s !== ultima) $('fase').textContent = ultima = s; };
function respirar(agora) {
  const s = (agora - inicioR) / 1000, c = Math.floor(s / (INS + EXP)), r = s % (INS + EXP);
  if (c >= CICLOS) { kResp = 0; inicioR = null; dizer('Desatado. Às vezes começa assim.'); $('respirar').textContent = 'Repetir'; return; }
  const solto = r < INS ? 0 : (1 - Math.cos(Math.PI * (r - INS) / EXP)) / 2;
  kResp = 1 - (c + solto) / CICLOS + (r < INS ? Math.sin(Math.PI * r / INS) * .05 : 0);
  dizer(r < INS ? 'Inspira pelo nariz' : 'Expira devagar');
}
$('respirar').addEventListener('click', () => {
  kResp = 1;
  if (inicioR !== null) { inicioR = null; $('respirar').textContent = 'Respirar e desatar'; dizer('Fica para quando quiseres.'); if (!mexe) medir(); return; }
  inicioR = performance.now(); $('respirar').textContent = 'Parar'; correr();
});

/* ---------- Ciclo ---------- */
let aCorrer = false;
const foto = document.querySelector('.retrato');
function quadro(agora) {
  const dt = Math.min((agora - antes) / 1000, .05); antes = agora;
  if (inicioR !== null) respirar(agora);
  const a = alvo();
  if (mexe) {
    t += dt;
    vel = mix(vel, scrollY - yAntes, 1 - Math.exp(-dt * 8)); yAntes = scrollY;
    // o novelo segue a página com um pouco de inércia
    const w = 1 - Math.exp(-dt * 9);
    for (const c in cena) cena[c] = mix(cena[c], a[c], w);
    giro = mix(giro, passo * .8 + scrollY / vh * .35, 1 - Math.exp(-dt * 4));
    if (hoje.classList.contains('preso')) {
      const r = hoje.getBoundingClientRect(), i = Math.min(botoes.length - 1, Math.floor(lim((TOPO - r.top) / (r.height - vh + TOPO)) * botoes.length));
      if (i !== passo) escolher(i);
    }
    const f = foto.getBoundingClientRect();
    foto.style.setProperty('--p', lim((vh - f.top) / (vh + f.height)).toFixed(3));
  } else cena = a;
  desenhar();
  if (mexe || inicioR !== null) requestAnimationFrame(quadro); else aCorrer = false;
}
function correr() { if (!aCorrer) { aCorrer = true; antes = performance.now(); requestAnimationFrame(quadro); } }

medir();
let larg = innerWidth, altu = innerHeight;
addEventListener('resize', () => {
  // a barra do browser no telemóvel muda a altura a meio do scroll: ignorar
  if (innerWidth === larg && poucos && Math.abs(innerHeight - altu) < 130) return;
  larg = innerWidth; altu = innerHeight; medir();
});
document.fonts.ready.then(medir);
document.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => { poses = montarPoses(); }));
if (mexe) {
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { rato.x = e.clientX; rato.y = e.clientY; } });
  raiz.addEventListener('pointerleave', () => { rato.x = rato.y = -999; });
  correr();
}
}
