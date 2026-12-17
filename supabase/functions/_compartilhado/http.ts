// Respostas HTTP e CORS das Edge Functions.
// CORS: o navegador só deixa o site chamar a função se a resposta disser que a
// origem do site é permitida. ORIGENS_PERMITIDAS = "https://site.netlify.app,http://localhost:5173"

const origens = (Deno.env.get("ORIGENS_PERMITIDAS") ?? "")
  .split(",").map((o) => o.trim()).filter(Boolean);

export function cabecalhosCors(req: Request): Record<string, string> {
  const origem = req.headers.get("Origin") ?? "";
  const cab: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (origens.includes(origem)) cab["Access-Control-Allow-Origin"] = origem;
  return cab;
}

export function json(req: Request, corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...cabecalhosCors(req), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

// Erro com mensagem que pode ser mostrada à cliente.
export class ErroCliente extends Error {
  constructor(mensagem: string, public status = 400) { super(mensagem); }
}

// Lê o corpo JSON com limite de tamanho.
export async function lerJson(req: Request, maxBytes = 10_000): Promise<unknown> {
  const texto = await req.text();
  if (texto.length > maxBytes) throw new ErroCliente("Pedido grande demais.", 413);
  try { return JSON.parse(texto); } catch { throw new ErroCliente("Dados inválidos."); }
}
