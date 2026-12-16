import { relatorioDemo } from "./demo.ts";

// Gráfico determinístico: compartimentos da caixa de ferramentas, um por
// molde derivado da demo — altura = ocorrências no log, etiqueta = nome.
export function graficoSVG(): string {
  const r = relatorioDemo();
  const cores = ["#c96f2e", "#2e7d5b", "#b3261e", "#2563eb", "#8a6d1f", "#5b4a8a", "#0f766e", "#9a3412"];
  const max = Math.max(...r.fixtures.map((f) => f.ocorrencias));
  const largura = 720;
  const passo = Math.floor((largura - 96) / r.fixtures.length);
  const partes = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="380" viewBox="0 0 ${largura} 380">`,
    `<rect width="${largura}" height="380" fill="#2b2118"/>`,
    `<text x="24" y="36" font-family="monospace" font-size="19" fill="#f3e9c8">ARA 753 — moldes derivados por operação (demo)</text>`,
  ];
  const totalCenarios = r.fixtures.reduce((s, f) => s + f.cenarios.length, 0);
  partes.push(`<text x="24" y="60" font-family="monospace" font-size="13" fill="#cbb98f">${r.eventos} eventos · ${r.fixtures.length} moldes · ${totalCenarios} cenários · ${r.duplicados} duplicados cortados</text>`);
  // corpo da caixa
  partes.push(`<rect x="36" y="86" width="${largura - 72}" height="238" rx="10" fill="#24504a" stroke="#17332f" stroke-width="4"/>`);
  r.fixtures.forEach((f, i) => {
    const x = 56 + i * passo;
    const w = passo - 14;
    const altura = 34 + Math.round((f.ocorrencias / max) * 128);
    const y = 300 - altura;
    // compartimento
    partes.push(`<rect x="${x - 4}" y="104" width="${w + 8}" height="204" fill="#1b3d38" stroke="#0f2723" stroke-width="2"/>`);
    // molde de papelão com linha de corte tracejada
    partes.push(`<rect x="${x}" y="${y}" width="${w}" height="${altura}" fill="#d9b380" stroke="#8a6d3b" stroke-width="2"/>`);
    partes.push(`<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${altura - 10}" fill="none" stroke="${cores[i % cores.length]}" stroke-width="2" stroke-dasharray="5 4"/>`);
    partes.push(`<text x="${x + w / 2}" y="${y - 8}" text-anchor="middle" font-family="monospace" font-size="17" fill="#f3e9c8">${f.ocorrencias}×</text>`);
    // etiqueta de fita com o nome do molde, girada de leve
    partes.push(`<g transform="rotate(-3 ${x + w / 2} 322)"><rect x="${x - 2}" y="312" width="${w + 4}" height="20" fill="#f3e9c8"/><text x="${x + w / 2}" y="326" text-anchor="middle" font-family="monospace" font-size="10.5" fill="#333">${f.nome}</text></g>`);
  });
  partes.push(`<text x="${largura / 2}" y="362" text-anchor="middle" font-family="monospace" font-size="13" fill="#cbb98f">caixa de moldes · sensíveis mascarados · só 127.0.0.1:7530</text>`);
  partes.push("</svg>", "");
  return partes.join("\n");
}
