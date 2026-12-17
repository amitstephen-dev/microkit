# Image Resizer

Resize JPG, PNG and WebP images to exact pixel dimensions, with an optional visual cropper. The image is decoded, cropped/resized with the browser Canvas API, and exported locally.

## How to use
1. Choose an image (up to 25 MB).
2. Optionally select **Crop image**, then drag over the image to choose the area to keep. Use **Clear crop** to return to the full image.
3. Enter the desired output width and height, or choose a quick size.
4. Keep the aspect ratio locked to preserve proportions. Unlock it only when you intentionally want to stretch the selected area.
5. Choose PNG, WebP or JPG, preview the output and download it.

## Privacy
The selected image is processed in this browser tab. It is not uploaded to a MicroKit file-processing server.

## Limits
- JPG, PNG and WebP input; PNG, JPG and WebP output.
- Maximum input size: 25 MB.
- Safety limit: 40 megapixels for source and output, and 12,000 pixels per side.
- JPG output uses a white background where the source has transparency.
