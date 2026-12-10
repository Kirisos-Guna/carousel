use std::io::Cursor;
use std::path::Path;

/// A captured screen region as tightly packed RGB bytes.
pub struct Frame {
    pub rgb: Vec<u8>,
    pub width: u32,
    pub height: u32,
}

impl Frame {
    pub fn encode_jpeg(&self, quality: u8) -> Option<Vec<u8>> {
        let mut buf = Cursor::new(Vec::new());
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut buf, quality)
            .encode(&self.rgb, self.width, self.height, image::ExtendedColorType::Rgb8)
            .ok()?;
        Some(buf.into_inner())
    }

    pub fn save_jpeg(&self, path: &Path, quality: u8) -> Option<()> {
        std::fs::write(path, self.encode_jpeg(quality)?).ok()
    }

    /// Per-pixel luma, used to compare small probes of the screen.
    pub fn luma(&self) -> Vec<u8> {
        self.rgb
            .as_chunks::<3>()
            .0
            .iter()
            .map(|p| ((p[0] as u32 * 54 + p[1] as u32 * 183 + p[2] as u32 * 19) >> 8) as u8)
            .collect()
    }
}

/// Mean absolute difference between two equally sized luma probes, 0-255.
pub fn luma_difference(a: &[u8], b: &[u8]) -> f32 {
    if a.is_empty() || a.len() != b.len() {
        return 255.0;
    }
    let total: u64 = a
        .iter()
        .zip(b)
        .map(|(x, y)| (*x as i32 - *y as i32).unsigned_abs() as u64)
        .sum();
    total as f32 / a.len() as f32
}

/// Copies a screen region, downscaling it to at most `max_width` pixels wide.
#[cfg(target_os = "windows")]
pub fn capture_rgb(x: i32, y: i32, width: i32, height: i32, max_width: i32) -> Option<Frame> {
    use std::ptr::null_mut;
    use windows_sys::Win32::Graphics::Gdi::{
        CreateCompatibleBitmap, CreateCompatibleDC, DeleteDC, DeleteObject, GetDC, GetDIBits,
        ReleaseDC, SelectObject, SetBrushOrgEx, SetStretchBltMode, StretchBlt, BITMAPINFO,
        BITMAPINFOHEADER, BI_RGB, DIB_RGB_COLORS, HALFTONE, SRCCOPY,
    };

    if width <= 0 || height <= 0 || max_width <= 0 {
        return None;
    }

    let scale = (width as f64 / max_width as f64).max(1.0);
    let target_w = (width as f64 / scale).round() as i32;
    let target_h = (height as f64 / scale).round() as i32;

    unsafe {
        let hdc_screen = GetDC(null_mut());
        if hdc_screen.is_null() {
            return None;
        }

        let hdc_mem = CreateCompatibleDC(hdc_screen);
        if hdc_mem.is_null() {
            ReleaseDC(null_mut(), hdc_screen);
            return None;
        }

        let hbm = CreateCompatibleBitmap(hdc_screen, target_w, target_h);
        if hbm.is_null() {
            DeleteDC(hdc_mem);
            ReleaseDC(null_mut(), hdc_screen);
            return None;
        }

        let old_bm = SelectObject(hdc_mem, hbm);

        // HALFTONE mode ensures proper bilinear/bicubic color averaging instead of nearest-neighbor pixel dropping
        SetStretchBltMode(hdc_mem, HALFTONE);
        SetBrushOrgEx(hdc_mem, 0, 0, null_mut());

        // Hardware-accelerated GDI blit & downsample
        let blt_res = StretchBlt(
            hdc_mem,
            0,
            0,
            target_w,
            target_h,
            hdc_screen,
            x,
            y,
            width,
            height,
            SRCCOPY,
        );

        if blt_res == 0 {
            SelectObject(hdc_mem, old_bm);
            DeleteObject(hbm);
            DeleteDC(hdc_mem);
            ReleaseDC(null_mut(), hdc_screen);
            return None;
        }

        let mut bi = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: target_w,
                biHeight: -target_h, // Negative for top-down raster scan
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB,
                biSizeImage: 0,
                biXPelsPerMeter: 0,
                biYPelsPerMeter: 0,
                biClrUsed: 0,
                biClrImportant: 0,
            },
            bmiColors: [windows_sys::Win32::Graphics::Gdi::RGBQUAD {
                rgbBlue: 0,
                rgbGreen: 0,
                rgbRed: 0,
                rgbReserved: 0,
            }; 1],
        };

        let mut raw_bytes = vec![0u8; (target_w * target_h * 4) as usize];
        let get_di_res = GetDIBits(
            hdc_mem,
            hbm,
            0,
            target_h as u32,
            raw_bytes.as_mut_ptr() as *mut _,
            &mut bi,
            DIB_RGB_COLORS,
        );

        SelectObject(hdc_mem, old_bm);
        DeleteObject(hbm);
        DeleteDC(hdc_mem);
        ReleaseDC(null_mut(), hdc_screen);

        if get_di_res == 0 {
            return None;
        }

        // Convert BGRA to RGB
        let rgb = raw_bytes
            .as_chunks::<4>()
            .0
            .iter()
            .flat_map(|bgra| [bgra[2], bgra[1], bgra[0]])
            .collect();

        Some(Frame {
            rgb,
            width: target_w as u32,
            height: target_h as u32,
        })
    }
}

#[cfg(target_os = "windows")]
pub fn capture_monitor_thumbnail(x: i32, y: i32, width: i32, height: i32) -> Option<String> {
    use base64::Engine;

    // Scale to high quality 1280px width (clean downsample with full color fidelity)
    let jpeg = capture_rgb(x, y, width, height, 1280)?.encode_jpeg(88)?;
    Some(base64::engine::general_purpose::STANDARD.encode(jpeg))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_luma_difference() {
        assert_eq!(luma_difference(&[10, 20, 30], &[10, 20, 30]), 0.0);
        assert_eq!(luma_difference(&[0, 0], &[10, 30]), 20.0);
        assert_eq!(luma_difference(&[1, 2], &[1]), 255.0);
    }

    #[test]
    fn test_frame_luma_weights_green_most() {
        let frame = Frame { rgb: vec![255, 0, 0, 0, 255, 0, 0, 0, 255], width: 3, height: 1 };
        let luma = frame.luma();
        assert!(luma[1] > luma[0] && luma[0] > luma[2]);
    }
}
