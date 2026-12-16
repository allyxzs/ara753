import { relatorioDemo } from "./demo.ts";
import { LOG_DEMO } from "./demo.ts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Caixa de ferramentas aberta sobre a bancada: tampa levantada com a alça,
// dobradiças, fechos de metal e compartimentos com moldes de papelão
// etiquetados com fita — um molde por operação derivada do log.
export function paginaHTML(): string {
  const r = relatorioDemo();
  const cores = ["#c96f2e", "#2e7d5b", "#b3261e", "#2563eb", "#8a6d1f", "#5b4a8a", "#0f766e", "#9a3412"];
  const compartimentos = r.fixtures.map((f, i) => {
    const giro = [-1.6, 1.2, -0.8, 1.8, -1.2, 0.9, -1.9, 1.4][i % 8];
    const fixos = Object.keys(f.fixos);
    const cenarios = f.cenarios.map((c) =>
      `<li><b>${esc(c.nome)}</b> ×${c.ocorrencias}<code>${esc(JSON.stringify(c.dados))}</code></li>`).join("");
    return `<section class="compartimento">
      <article class="molde" style="transform:rotate(${giro}deg);border-color:${cores[i % cores.length]}">
        <span class="fita">${esc(f.nome)}</span>
        <h3>${esc(f.operacao)}${f.status ? ` <span class="status">→ ${f.status}</span>` : ""}</h3>
        <p class="conta">${f.ocorrencias} ocorrência(s) · ${f.cenarios.length} cenário(s)${fixos.length ? ` · fixos: ${esc(fixos.join(", "))}` : ""}</p>
        <ul>${cenarios}</ul>
      </article>
    </section>`;
  }).join("");
  const totalSensiveis = Object.values(r.sensiveis).reduce((s, n) => s + n, 0);
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ARA 753 — Fixtures Inteligentes</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#2b2118;font-family:Verdana,Geneva,sans-serif;
background:repeating-linear-gradient(90deg,#6b4a2c 0 118px,#5f4025 118px 122px)}
.bancada{max-width:1080px;margin:0 auto;padding:30px 16px 46px}
.tampa{background:#24504a;border:4px solid #17332f;border-radius:14px 14px 4px 4px;
padding:20px 26px 14px;transform:perspective(900px) rotateX(9deg);transform-origin:bottom;
box-shadow:0 -14px 30px #00000055 inset,0 6px 14px #00000066;position:relative}
.alca{width:280px;height:44px;margin:-58px auto 6px;border:11px solid #17332f;border-bottom:0;
border-radius:150px 150px 0 0}
.tampa h1{margin:0;text-align:center;color:#f3e9c8;font-family:'Courier New',monospace;
letter-spacing:3px;font-size:30px;text-shadow:2px 2px 0 #17332f}
.tampa .sub{text-align:center;color:#bcd6cf;margin:8px auto 4px;max-width:760px;line-height:1.55}
.dobradicas{display:flex;justify-content:space-between;padding:0 90px}
.dobradicas i{display:block;width:64px;height:18px;background:repeating-linear-gradient(90deg,#9aa5a1 0 12px,#6e7a76 12px 16px);
border:2px solid #454f4c;border-radius:3px}
.caixa{background:#24504a;border:4px solid #17332f;border-top:0;border-radius:4px 4px 14px 14px;
padding:22px 20px 16px;box-shadow:0 18px 34px #00000077;position:relative}
.caixa:before,.caixa:after{content:"";position:absolute;top:-4px;width:34px;height:52px;
background:#c8cdd0;border:3px solid #6e7a76;border-radius:4px}
.caixa:before{left:70px}.caixa:after{right:70px}
.placa{text-align:center;color:#f3e9c8;font-family:'Courier New',monospace;margin:2px 0 18px}
.placa b{color:#ffd479}
.grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
.compartimento{background:#1b3d38;border:3px solid #0f2723;border-radius:6px;padding:14px 12px;
box-shadow:inset 0 8px 16px #00000088}
.molde{background:#d9b380;border:2px dashed #8a6d3b;border-radius:3px;padding:20px 14px 12px;
position:relative;box-shadow:2px 4px 8px #00000055}
.fita{position:absolute;top:-11px;left:50%;transform:translateX(-50%) rotate(-2deg);
background:#f3e9c8;color:#333;font-family:'Courier New',monospace;font-size:12px;
padding:3px 12px;box-shadow:1px 2px 3px #00000044;white-space:nowrap}
.molde h3{margin:2px 0 4px;font-family:'Courier New',monospace;font-size:16px}
.status{color:#b3261e}.conta{margin:0 0 8px;font-size:12.5px;color:#5b4630}
.molde ul{margin:0;padding-left:16px;line-height:1.65;font-size:13px}
.molde code{display:block;background:#c8a468;padding:3px 7px;border-radius:3px;
font-size:11.5px;word-break:break-all;margin:2px 0 6px}
.bandeja{background:#e8dcc0;border:3px solid #8a6d3b;border-radius:8px;padding:18px 22px;margin-top:26px;
box-shadow:0 10px 22px #00000066}
.bandeja h2{margin:0 0 6px;font-family:'Courier New',monospace;letter-spacing:1px}
textarea{width:100%;min-height:150px;background:#fffdf4;color:#2b2118;border:2px solid #8a6d3b;
font-family:monospace;font-size:12.5px;padding:10px;border-radius:4px}
button{background:#b3261e;color:#fff8e6;border:3px solid #7c1a14;padding:10px 22px;font-size:15px;
font-family:'Courier New',monospace;letter-spacing:1px;border-radius:5px;cursor:pointer;
box-shadow:0 4px 0 #7c1a14}
button:active{transform:translateY(3px);box-shadow:0 1px 0 #7c1a14}
pre{background:#17332f;color:#d7ecd9;padding:14px;overflow-x:auto;border-radius:6px;font-size:12.5px;max-height:420px}
footer{text-align:center;color:#f3e9c8;font-size:13px;margin-top:20px;text-shadow:1px 1px 0 #000}
</style></head><body><div class="bancada">
<div class="alca"></div>
<header class="tampa">
<h1>ARA 753 · FIXTURES INTELIGENTES</h1>
<p class="sub">Cenários montados a partir do uso real: a caixa lê seus logs de exemplo,
agrupa por rota/operação, corta duplicados e defaults e mascara o que é sensível —
cada molde sai etiquetado e pronto para versionar.</p>
</header>
<div class="dobradicas"><i></i><i></i></div>
<main class="caixa">
<p class="placa">demo: <b>${r.eventos} eventos</b> → <b>${r.fixtures.length} moldes</b> ·
${r.duplicados} duplicado(s) cortado(s) · <b>${totalSensiveis} sensíveis mascarados</b> ·
${r.bytesAntes} → ${r.bytesDepois} bytes</p>
<div class="grade" id="grade">${compartimentos}</div>
</main>
<section class="bandeja">
<h2>Bandeja de corte — cole seus logs</h2>
<p>Linhas JSON ou texto estruturado (<code>POST /pedidos 201 total=79.8</code>,
<code>evento=pedido.criado pedido=101</code>). Nada sai da máquina.</p>
<textarea id="logs">${esc(LOG_DEMO)}</textarea>
<p><button id="btn">✂ CORTAR MOLDES</button> <span id="resumo"></span></p>
<pre id="saida">As fixtures em JSON aparecem aqui.</pre>
</section>
<footer>ARA 753 · caixa de moldes · porta 7530 · só 127.0.0.1</footer></div>
<script>
document.getElementById('btn').onclick=async()=>{
 const r=await fetch('/api/derivar',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({logs:document.getElementById('logs').value})});
 const d=await r.json();
 const cen=d.fixtures.reduce((s,f)=>s+f.cenarios.length,0);
 document.getElementById('resumo').textContent=
  d.eventos+' eventos → '+d.fixtures.length+' moldes · '+cen+' cenários · '+d.duplicados+' duplicados';
 document.getElementById('saida').textContent=JSON.stringify({fixtures:d.fixtures},null,2);
 document.getElementById('grade').innerHTML=d.fixtures.map(f=>
  '<section class="compartimento"><article class="molde"><span class="fita">'+f.nome+'</span>'+
  '<h3>'+f.operacao+(f.status?' → '+f.status:'')+'</h3>'+
  '<p class="conta">'+f.ocorrencias+' ocorrência(s) · '+f.cenarios.length+' cenário(s)</p><ul>'+
  f.cenarios.map(c=>'<li><b>'+c.nome+'</b> ×'+c.ocorrencias+'<code>'+
   JSON.stringify(c.dados).replace(/</g,'&lt;')+'</code></li>').join('')+
  '</ul></article></section>').join('');
};
</script></body></html>`;
}
