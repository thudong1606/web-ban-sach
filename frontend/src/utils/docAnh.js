export function docAnhTuTep(files) {
  const selected = Array.from(files || []);
  if (selected.length > 8) return Promise.reject(new Error('Chọn tối đa 8 ảnh cho một sản phẩm.'));
  for (const file of selected) {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      return Promise.reject(new Error('Chỉ hỗ trợ ảnh JPG, PNG, WEBP hoặc GIF.'));
    }
    if (file.size > 2 * 1024 * 1024) return Promise.reject(new Error('Mỗi ảnh phải nhỏ hơn 2 MB.'));
  }
  return Promise.all(selected.map((file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Không đọc được ảnh ${file.name}.`));
    reader.readAsDataURL(file);
  })));
}
