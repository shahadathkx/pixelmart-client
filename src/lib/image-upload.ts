export async function uploadImageToImgbb(file: File): Promise<string> {
  const key = process.env.NEXT_PUBLIC_IMGBB_KEY;
  if (!key) throw new Error("Image uploads are not configured.");
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 32 * 1024 * 1024) throw new Error("Images must be 32 MB or smaller.");

  const body = new FormData();
  body.set("image", file);
  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(key)}`,
    { method: "POST", body },
  );
  const result: unknown = await response.json();
  if (
    !response.ok ||
    typeof result !== "object" ||
    result === null ||
    !("success" in result) ||
    result.success !== true ||
    !("data" in result) ||
    typeof result.data !== "object" ||
    result.data === null ||
    !("url" in result.data) ||
    typeof result.data.url !== "string"
  ) {
    throw new Error("Image upload failed. Try another image.");
  }
  return result.data.url;
}
