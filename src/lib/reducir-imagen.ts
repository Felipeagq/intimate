/**
 * Reduce una imagen en el navegador antes de subirla: lado largo de 1600 px
 * como máximo y JPEG. Una captura o una foto de móvil pesa varios megas;
 * procesarla aquí ahorra tiempo de subida y evita una librería de imágenes
 * en el servidor. Solo para el navegador.
 */
export async function reducirImagen(
  archivo: File,
  ladoMaximo = 1600,
  calidad = 0.85,
): Promise<Blob> {
  const bitmap = await createImageBitmap(archivo);

  const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height));
  const ancho = Math.max(1, Math.round(bitmap.width * escala));
  const alto = Math.max(1, Math.round(bitmap.height * escala));

  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;

  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no pudo procesar la imagen.");

  // JPEG no tiene transparencia: sin fondo, un PNG transparente sale negro.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, ancho, alto);
  ctx.drawImage(bitmap, 0, 0, ancho, alto);
  bitmap.close();

  return new Promise((resolver, rechazar) => {
    lienzo.toBlob(
      (blob) =>
        blob
          ? resolver(blob)
          : rechazar(new Error("No pudimos procesar la imagen.")),
      "image/jpeg",
      calidad,
    );
  });
}
