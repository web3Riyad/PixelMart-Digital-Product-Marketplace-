/**
 * Uploads an image file to imgbb when NEXT_PUBLIC_IMGBB_API_KEY is configured,
 * otherwise falls back to a local base64 data URL so development keeps working.
 */
export async function uploadImageFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file.");
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Image size must be 2 MB or less.");
  }

  const imgbbKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (imgbbKey) {
    const formData = new FormData();
    formData.append("image", file);
    const res = await fetch(`https://api.imgbb.com/1/upload?key=${imgbbKey}`, {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (!res.ok || !data?.data?.display_url) {
      throw new Error("imgbb upload failed. Check NEXT_PUBLIC_IMGBB_API_KEY in .env.");
    }
    return data.data.display_url as string;
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}
