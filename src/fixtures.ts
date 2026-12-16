// ARA 753 — Fixtures Inteligentes: deriva cenários (fixtures) a partir de
// logs de exemplo do uso real. Agrupa por rota/operação, minimiza
// (voláteis, defaults, vazios, duplicados e campos fixos do grupo) e
// detecta + mascara dados sensíveis de forma determinística — o mesmo
// valor original sempre vira a mesma máscara, então igualdades do log
// continuam valendo na fixture. Só stdlib, tudo local.

export type TipoSensivel = "email" | "cpf" | "telefone" | "cartao" | "token" | "senha";

export interface Evento {
  operacao: string;          // "POST /pedidos" ou "evento:pedido.criado"
  status?: number;
  dados: Record<string, unknown>;
  resposta?: unknown;
  linha: number;
}

export interface Cenario {
  nome: string;
  ocorrencias: number;
  dados: Record<string, unknown>;
  resposta?: unknown;
}

export interface Fixture {
  nome: string;
  operacao: string;
  status?: number;
  ocorrencias: number;
  fixos: Record<string, unknown>;
  cenarios: Cenario[];
  truncados: number;
}

export interface Relatorio {
  referencia: string;
  linhas: number;
  eventos: number;
  ignoradas: number;
  duplicados: number;
  camposRemovidos: number;
  sensiveis: Record<TipoSensivel, number>;
  camposSensiveis: string[];
  bytesAntes: number;
  bytesDepois: number;
  fixtures: Fixture[];
}

export const REFERENCIA = "2026-12-10";
const MAX_CENARIOS = 8;

// Campos voláteis: mudam a cada execução, não descrevem o cenário.
const VOLATEIS = new Set([
  "timestamp", "ts", "data_hora", "datahora", "hora", "request_id", "requestid",
  "trace_id", "traceid", "span_id", "duracao_ms", "duracao", "elapsed_ms",
  "ip", "user_agent", "useragent", "host", "pid", "thread", "nivel", "level",
]);

// Defaults conhecidos: valor igual ao padrão não precisa ir na fixture.
const DEFAULTS: Record<string, unknown> = {
  moeda: "BRL", idioma: "pt-BR", locale: "pt-BR", pagina: 1, page: 1,
  limite: 20, limit: 20, ordenacao: "asc", ordem: "asc", ativo: true,
  formato: "json", versao: 1, origem: "web",
};

const CHAVE_SENSIVEL: [RegExp, TipoSensivel][] = [
  [/senha|password|passwd|pwd/i, "senha"],
  [/token|secret|segredo|authorization|auth|api[_-]?key|chave[_-]?api/i, "token"],
  [/cartao|card|numero[_-]?cartao|pan\b/i, "cartao"],
  [/cpf/i, "cpf"],
  [/e-?mail/i, "email"],
  [/telefone|celular|phone|whatsapp|fone/i, "telefone"],
];

// ---------- detecção de sensíveis por valor ----------

function cpfValido(digitos: string): boolean {
  if (!/^\d{11}$/.test(digitos) || /^(\d)\1{10}$/.test(digitos)) return false;
  for (const tam of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < tam; i++) soma += Number(digitos[i]) * (tam + 1 - i);
    const dv = ((soma * 10) % 11) % 10;
    if (dv !== Number(digitos[tam])) return false;
  }
  return true;
}

function luhnValido(digitos: string): boolean {
  if (!/^\d{13,19}$/.test(digitos)) return false;
  let soma = 0;
  for (let i = 0; i < digitos.length; i++) {
    let d = Number(digitos[digitos.length - 1 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    soma += d;
  }
  return soma % 10 === 0;
}

export function detectarSensivel(chave: string, valor: unknown): TipoSensivel | null {
  if (typeof valor === "number") valor = String(valor);
  if (typeof valor !== "string" || valor === "") return null;
  const v = valor.trim();
  for (const [re, tipo] of CHAVE_SENSIVEL) if (re.test(chave)) return tipo;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "email";
  if (/^Bearer\s+\S+/i.test(v) || /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(v) ||
      /^(sk|pk|ghp|gho|xox[bap])[_-][\w-]{8,}$/.test(v) ||
      /^[0-9a-f]{32,}$/i.test(v)) return "token";
  const digitos = v.replace(/\D/g, "");
  if (/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(v) && cpfValido(digitos)) return "cpf";
  if (/^\d{11}$/.test(v) && cpfValido(digitos)) return "cpf";
  if (/^[\d ]{15,23}$/.test(v) && luhnValido(digitos)) return "cartao";
  if (/^(\+55\s?)?\(?\d{2}\)?\s?9\d{4}[- ]?\d{4}$/.test(v)) return "telefone";
  return null;
}

// Máscaras determinísticas e legíveis: o n-ésimo valor distinto de cada
// tipo (na ordem em que aparece no log) ganha sempre a mesma máscara.
export class Mascarador {
  private vistos = new Map<string, string>();
  private contadores: Record<TipoSensivel, number> = {
    email: 0, cpf: 0, telefone: 0, cartao: 0, token: 0, senha: 0,
  };
  readonly contagem: Record<TipoSensivel, number> = {
    email: 0, cpf: 0, telefone: 0, cartao: 0, token: 0, senha: 0,
  };
  readonly campos = new Set<string>();

  mascarar(tipo: TipoSensivel, valor: string, campo: string): string {
    this.contagem[tipo]++;
    this.campos.add(campo);
    const chave = `${tipo}:${valor}`;
    const existente = this.vistos.get(chave);
    if (existente) return existente;
    const n = ++this.contadores[tipo];
    const mascara =
      tipo === "email" ? `pessoa${n}@exemplo.test` :
      tipo === "cpf" ? `000.000.00${n}-00` :
      tipo === "telefone" ? `+55 11 90000-000${n}` :
      tipo === "cartao" ? `4000 0000 0000 000${n}` :
      tipo === "token" ? `token-mascarado-${n}` :
      `senha-mascarada-${n}`;
    this.vistos.set(chave, mascara);
    return mascara;
  }
}

// ---------- parse dos logs ----------

export function normalizarRota(rota: string): string {
  const [caminho] = rota.split("?");
  return caminho.split("/").map((seg) =>
    /^\d+$/.test(seg) || /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(seg) ||
    /^[0-9a-f]{16,}$/i.test(seg) ? ":id" : seg).join("/") || "/";
}

function comoObjeto(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v)
    ? v as Record<string, unknown> : {};
}

function eventoDeJSON(obj: Record<string, unknown>, linha: number): Evento | null {
  const metodo = String(obj.metodo ?? obj.method ?? "").toUpperCase();
  const rota = String(obj.rota ?? obj.path ?? obj.url ?? obj.endpoint ?? "");
  const nomeEvento = String(obj.evento ?? obj.event ?? obj.tipo ?? obj.type ?? obj.operacao ?? obj.operation ?? "");
  const statusBruto = obj.status ?? obj.statusCode ?? obj.codigo;
  const status = typeof statusBruto === "number" ? statusBruto : undefined;

  const requisicao = comoObjeto(obj.requisicao ?? obj.request);
  let dados: Record<string, unknown>;
  if (Object.keys(requisicao).length > 0) {
    dados = { ...comoObjeto(requisicao.corpo ?? requisicao.body ?? requisicao.payload) };
  } else if (obj.corpo ?? obj.body ?? obj.payload ?? obj.dados ?? obj.data) {
    dados = { ...comoObjeto(obj.corpo ?? obj.body ?? obj.payload ?? obj.dados ?? obj.data) };
  } else {
    dados = { ...obj };
    for (const k of ["metodo", "method", "rota", "path", "url", "endpoint", "status",
      "statusCode", "codigo", "evento", "event", "tipo", "type", "operacao", "operation",
      "resposta", "response"]) delete dados[k];
  }
  // Query string vira campo (pagina=1 some depois, como default).
  if (rota.includes("?")) {
    for (const [k, v] of new URLSearchParams(rota.split("?")[1])) {
      if (!(k in dados)) dados[k] = /^\d+$/.test(v) ? Number(v) : v;
    }
  }
  const respostaBruta = obj.resposta ?? obj.response;
  const resposta = respostaBruta === undefined ? undefined
    : comoObjeto(respostaBruta).corpo ?? comoObjeto(respostaBruta).body ?? respostaBruta;

  if (metodo && rota) {
    return { operacao: `${metodo} ${normalizarRota(rota)}`, status, dados, resposta, linha };
  }
  if (nomeEvento) return { operacao: `evento:${nomeEvento}`, status, dados, resposta, linha };
  return null;
}

function valorTexto(bruto: string): unknown {
  const v = bruto.replace(/^["']|["']$/g, "");
  if (/^-?\d+$/.test(v)) return Number(v);
  if (/^-?\d+\.\d+$/.test(v)) return Number(v);
  if (v === "true") return true;
  if (v === "false") return false;
  return v;
}

function paresChaveValor(texto: string): Record<string, unknown> {
  const dados: Record<string, unknown> = {};
  for (const m of texto.matchAll(/([\w.-]+)=("[^"]*"|'[^']*'|\S+)/g)) {
    dados[m[1]] = valorTexto(m[2]);
  }
  return dados;
}

function eventoDeTexto(linhaTexto: string, linha: number): Evento | null {
  const http = linhaTexto.match(/\b(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+(\/\S*?)(?:\s+(?:->\s*)?(\d{3}))?(?:\s+(.*))?$/);
  if (http) {
    const resto = http[4] ?? "";
    let dados = paresChaveValor(resto);
    const jsonEmbutido = resto.match(/\{.*\}/);
    if (jsonEmbutido) {
      try { dados = { ...dados, ...comoObjeto(JSON.parse(jsonEmbutido[0])) }; } catch { /* mantém kv */ }
    }
    if (http[2].includes("?")) {
      for (const [k, v] of new URLSearchParams(http[2].split("?")[1])) {
        if (!(k in dados)) dados[k] = valorTexto(v);
      }
    }
    return {
      operacao: `${http[1]} ${normalizarRota(http[2])}`,
      status: http[3] ? Number(http[3]) : undefined,
      dados, linha,
    };
  }
  const dados = paresChaveValor(linhaTexto);
  const nome = dados.evento ?? dados.event ?? dados.operacao ?? dados.tipo;
  if (typeof nome === "string" && nome) {
    delete dados.evento; delete dados.event; delete dados.operacao; delete dados.tipo;
    const status = typeof dados.status === "number" ? dados.status : undefined;
    delete dados.status;
    return { operacao: `evento:${nome}`, status, dados, linha };
  }
  return null;
}

export function parseLogs(texto: string): { eventos: Evento[]; linhas: number; ignoradas: number } {
  const eventos: Evento[] = [];
  let linhas = 0, ignoradas = 0;
  texto.split("\n").forEach((bruta, i) => {
    const linhaTexto = bruta.trim();
    if (!linhaTexto || linhaTexto.startsWith("#")) return;
    linhas++;
    let evento: Evento | null = null;
    if (linhaTexto.startsWith("{")) {
      try { evento = eventoDeJSON(comoObjeto(JSON.parse(linhaTexto)), i + 1); }
      catch { evento = null; }
    } else {
      evento = eventoDeTexto(linhaTexto, i + 1);
    }
    if (evento) eventos.push(evento); else ignoradas++;
  });
  return { eventos, linhas, ignoradas };
}

// ---------- minimização + máscara ----------

interface Contador { removidos: number }

function limpar(valor: unknown, caminho: string, masc: Mascarador, contador: Contador): unknown {
  if (Array.isArray(valor)) {
    return valor.map((item, i) => limpar(item, `${caminho}[${i}]`, masc, contador));
  }
  if (valor !== null && typeof valor === "object") {
    const saida: Record<string, unknown> = {};
    for (const [chave, v] of Object.entries(valor as Record<string, unknown>)) {
      const caminhoFilho = caminho ? `${caminho}.${chave}` : chave;
      if (VOLATEIS.has(chave.toLowerCase())) { contador.removidos++; continue; }
      if (v === null || v === undefined || v === "") { contador.removidos++; continue; }
      if (chave in DEFAULTS && v === DEFAULTS[chave]) { contador.removidos++; continue; }
      const tipo = detectarSensivel(chave, v);
      if (tipo) { saida[chave] = masc.mascarar(tipo, String(v), caminhoFilho); continue; }
      const limpo = limpar(v, caminhoFilho, masc, contador);
      if (limpo !== null && typeof limpo === "object" && !Array.isArray(limpo) &&
          Object.keys(limpo as object).length === 0) {
        contador.removidos++; continue;
      }
      saida[chave] = limpo;
    }
    return saida;
  }
  // String solta dentro de array/objeto aninhado também pode ser sensível.
  const tipo = detectarSensivel(caminho.split(".").pop() ?? "", valor);
  if (tipo) return masc.mascarar(tipo, String(valor), caminho);
  return valor;
}

function slugOperacao(operacao: string, status?: number): string {
  const base = operacao.toLowerCase()
    .replace(/^evento:/, "evento-")
    .replace(/:id/g, "id")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return status ? `${base}-${status}` : base;
}

// ---------- derivação ----------

export function derivarFixtures(texto: string): Relatorio {
  const { eventos, linhas, ignoradas } = parseLogs(texto);
  const bytesAntes = eventos.reduce(
    (soma, e) => soma + JSON.stringify(e.dados).length, 0);

  const masc = new Mascarador();
  const contador: Contador = { removidos: 0 };

  // Agrupa por operação + status, já limpo e mascarado (ordem do log,
  // para as máscaras serem determinísticas).
  interface Grupo { operacao: string; status?: number; itens: { dados: Record<string, unknown>; resposta?: unknown }[] }
  const grupos = new Map<string, Grupo>();
  for (const e of eventos) {
    const dados = limpar(e.dados, "", masc, contador) as Record<string, unknown>;
    const resposta = e.resposta === undefined ? undefined
      : limpar(e.resposta, "resposta", masc, contador);
    const chave = `${e.operacao}|${e.status ?? ""}`;
    if (!grupos.has(chave)) grupos.set(chave, { operacao: e.operacao, status: e.status, itens: [] });
    grupos.get(chave)!.itens.push({ dados, resposta });
  }

  let duplicados = 0;
  const fixtures: Fixture[] = [];
  for (const grupo of [...grupos.values()].sort((a, b) =>
    a.operacao.localeCompare(b.operacao) || (a.status ?? 0) - (b.status ?? 0))) {
    // Deduplica cenários idênticos depois da limpeza/máscara.
    const unicos = new Map<string, { dados: Record<string, unknown>; resposta?: unknown; ocorrencias: number }>();
    for (const item of grupo.itens) {
      const chave = JSON.stringify([item.dados, item.resposta ?? null]);
      const existente = unicos.get(chave);
      if (existente) { existente.ocorrencias++; duplicados++; }
      else unicos.set(chave, { ...item, ocorrencias: 1 });
    }
    // Mais frequentes primeiro; empate, o menor (mais minimizado).
    const ordenados = [...unicos.values()].sort((a, b) =>
      b.ocorrencias - a.ocorrencias ||
      JSON.stringify(a.dados).length - JSON.stringify(b.dados).length);
    const truncados = Math.max(0, ordenados.length - MAX_CENARIOS);
    const escolhidos = ordenados.slice(0, MAX_CENARIOS);

    // Campos iguais em todos os cenários sobem para "fixos" do molde.
    const fixos: Record<string, unknown> = {};
    if (escolhidos.length >= 2) {
      for (const chave of Object.keys(escolhidos[0].dados)) {
        const valor = JSON.stringify(escolhidos[0].dados[chave]);
        if (escolhidos.every((c) => JSON.stringify(c.dados[chave]) === valor)) {
          fixos[chave] = escolhidos[0].dados[chave];
        }
      }
      for (const c of escolhidos) {
        for (const chave of Object.keys(fixos)) { delete c.dados[chave]; contador.removidos++; }
      }
    }

    const nome = slugOperacao(grupo.operacao, grupo.status);
    fixtures.push({
      nome,
      operacao: grupo.operacao,
      status: grupo.status,
      ocorrencias: grupo.itens.length,
      fixos,
      truncados,
      cenarios: escolhidos.map((c, i) => ({
        nome: `${nome}-${i + 1}`,
        ocorrencias: c.ocorrencias,
        dados: c.dados,
        ...(c.resposta === undefined ? {} : { resposta: c.resposta }),
      })),
    });
  }

  const bytesDepois = fixtures.reduce(
    (soma, f) => soma + JSON.stringify([f.fixos, f.cenarios.map((c) => c.dados)]).length, 0);

  return {
    referencia: REFERENCIA,
    linhas, eventos: eventos.length, ignoradas, duplicados,
    camposRemovidos: contador.removidos,
    sensiveis: masc.contagem,
    camposSensiveis: [...masc.campos].sort(),
    bytesAntes, bytesDepois,
    fixtures,
  };
}

// Arquivo de fixtures pronto para versionar (JSON estável, indentado).
export function fixturesJSON(r: Relatorio): string {
  return JSON.stringify({
    geradoPor: "ara753 Fixtures Inteligentes",
    referencia: r.referencia,
    fixtures: r.fixtures,
  }, null, 2) + "\n";
}

export function resumoTexto(r: Relatorio): string {
  const totalCenarios = r.fixtures.reduce((s, f) => s + f.cenarios.length, 0);
  const totalSensiveis = Object.values(r.sensiveis).reduce((s, n) => s + n, 0);
  const reducao = r.bytesAntes > 0
    ? Math.round((1 - r.bytesDepois / r.bytesAntes) * 100) : 0;
  const linhas = [
    `Logs lidos: ${r.linhas} linhas → ${r.eventos} eventos (${r.ignoradas} ignorada(s))`,
    `Moldes derivados: ${r.fixtures.length} fixtures · ${totalCenarios} cenários · ${r.duplicados} duplicado(s) cortado(s)`,
    `Minimização: ${r.camposRemovidos} campos removidos (voláteis/defaults/fixos) · ${r.bytesAntes} → ${r.bytesDepois} bytes (−${reducao}%)`,
    `Sensíveis mascarados: ${totalSensiveis} — email ${r.sensiveis.email}, cpf ${r.sensiveis.cpf}, telefone ${r.sensiveis.telefone}, cartão ${r.sensiveis.cartao}, token ${r.sensiveis.token}, senha ${r.sensiveis.senha}`,
  ];
  for (const f of r.fixtures) {
    const fixos = Object.keys(f.fixos);
    linhas.push(`  [${f.nome}] ${f.operacao}${f.status ? ` → ${f.status}` : ""} · ${f.ocorrencias} ocorrência(s) · ${f.cenarios.length} cenário(s)` +
      (fixos.length ? ` · fixos: ${fixos.join(", ")}` : "") +
      (f.truncados ? ` · ${f.truncados} truncado(s)` : ""));
    for (const c of f.cenarios) {
      linhas.push(`    ${c.nome} (×${c.ocorrencias}): ${JSON.stringify(c.dados)}`);
    }
  }
  return linhas.join("\n") + "\n";
}
