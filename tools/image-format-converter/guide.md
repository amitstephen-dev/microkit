# Image Format Converter

Convert PNG, JPG and WebP images using the browser's Canvas API. Files remain in the browser and are not uploaded to a processing server.

## How to use
1. Select a PNG, JPG or WebP image (up to 25 MB).
2. Choose PNG, JPG or WebP as the output format.
3. Adjust quality for JPG and WebP. PNG output is lossless.
4. Convert the image, compare the original and converted preview, and download.

## Format notes
- **PNG:** lossless output and supports transparency.
- **JPG:** suitable for photographs; transparent areas are flattened onto white.
- **WebP:** modern format with lossy quality control and transparency support.

## Limits
- Supported input and output: PNG, JPG and WebP.
- Maximum file size: 25 MB.
- Maximum decoded image size: 40 megapixels.
- Animated images are not supported; this tool is intended for still images.

## Privacy
The image is decoded and converted locally in this browser tab. The file is not sent to a MicroKit upload server.
