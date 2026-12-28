const MAX_INPUT_BYTES = 15e6;
const MAX_SIDE = 1600;

// Foto dari HP dikecilkan dan dijadikan JPEG sebelum dikirim, supaya cepat terunggah.
export async function preparePhoto(file) {
  if (!file.type.startsWith("image/")) throw new Error("Berkas harus berupa foto.");
  if (file.size > MAX_INPUT_BYTES) throw new Error("Ukuran foto maksimal 15 MB.");

  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();

    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (!blob) throw new Error();
    return { blob, preview: canvas.toDataURL("image/jpeg", 0.82), name: file.name };
  } catch {
    throw new Error("Foto tidak bisa dibuka. Coba JPG, PNG, atau screenshot.");
  } finally {
    URL.revokeObjectURL(source);
  }
}
