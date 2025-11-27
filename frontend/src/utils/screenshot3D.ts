/**
 * Take a screenshot from a WebGL canvas and trigger download
 */
export function takeScreenshot3D(
  canvas: HTMLCanvasElement,
  filename: string = 'home-theater-3d.png'
): void {
  canvas.toBlob((blob) => {
    if (!blob) {
      console.error('Failed to create screenshot blob');
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();

    // Cleanup
    URL.revokeObjectURL(url);
  }, 'image/png');
}

/**
 * Get screenshot as data URL (for embedding in reports)
 */
export function getScreenshotDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}

/**
 * Get screenshot as Blob (for API uploads)
 */
export function getScreenshotBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}
