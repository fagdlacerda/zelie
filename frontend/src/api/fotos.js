// Fotos no Supabase Storage (bucket "produtos").

import { db, BUCKET_FOTOS } from "./cliente.js";

// Reduz a foto no navegador antes de enviar: 3–5 MB viram uns 150–300 KB.
async function reduzirFoto(arquivo, ladoMaximo = 1400, qualidade = 0.82) {
  if (!arquivo.type.startsWith("image/") || arquivo.type === "image/gif") return arquivo;
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise((ok, falha) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = falha;
      i.src = url;
    });
    const escala = Math.min(1, ladoMaximo / Math.max(img.naturalWidth, img.naturalHeight));
    const largura = Math.round(img.naturalWidth * escala);
    const altura = Math.round(img.naturalHeight * escala);
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, largura, altura);
    ctx.drawImage(img, 0, 0, largura, altura);
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", qualidade));
    if (!blob || blob.size >= arquivo.size) return arquivo;
    return new File([blob], "foto.jpg", { type: "image/jpeg" });
  } catch {
    return arquivo; // formato que o navegador não abre: envia o original
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Envia a foto (já reduzida) e devolve a URL pública.
// pasta: "" para produtos; "inicio/" para as fotos da página inicial (maiores).
export async function enviarFoto(original, { pasta = "", ladoMaximo = 1400 } = {}) {
  const arquivo = await reduzirFoto(original, ladoMaximo);
  if (arquivo.size > 5 * 1024 * 1024) {
    throw new Error("a foto ficou maior que 5 MB mesmo depois de reduzida; tente outra foto");
  }
  const extensao = (arquivo.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const caminho = `${pasta}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensao}`;
  const { error } = await db.storage.from(BUCKET_FOTOS)
    .upload(caminho, arquivo, { cacheControl: "31536000", contentType: arquivo.type });
  if (error) throw new Error(`falha ao enviar a foto (${error.message})`);
  return db.storage.from(BUCKET_FOTOS).getPublicUrl(caminho).data.publicUrl;
}

// Apaga uma foto do Storage (ignora URLs que não são do bucket). Falha só gera aviso.
export async function apagarFoto(url) {
  const marcador = `/object/public/${BUCKET_FOTOS}/`;
  if (!url || !url.includes(marcador)) return;
  const caminho = decodeURIComponent(url.split(marcador)[1]);
  const { error } = await db.storage.from(BUCKET_FOTOS).remove([caminho]);
  if (error) console.warn("Não foi possível apagar a foto antiga:", error);
}
