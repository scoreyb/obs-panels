/**
 * Read an image file and return a (downscaled) data URL, so that images live inside the saved
 * state and no file paths are needed. Large images would otherwise blow the storage quota.
 */
export function fileToDataUrl(file: File, maxSize = 1280): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.onload = () => {
            const original = String(reader.result);
            if (file.type === 'image/svg+xml' || file.type === 'image/gif') return resolve(original);
            const img = new Image();
            img.onerror = () => reject(new Error('Not a valid image'));
            img.onload = () => {
                const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
                if (scale === 1 && original.length < 300000) return resolve(original);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/webp', 0.9));
            };
            img.src = original;
        };
        reader.readAsDataURL(file);
    });
}
