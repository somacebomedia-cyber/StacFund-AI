// utils/exportPptx.ts

export interface PptxSlideInput {
  id?: string;
  type?: 'cover' | 'content' | 'data' | 'quote' | string;
  title?: string;
  subtitle?: string;
  points?: string[];
  bullets?: string[];
  imageData?: string;
}

export interface PptxThemeInput {
  name?: string;
  swatch?: string[];
  graphColor?: string;
}

function stripHash(hex: string | undefined, fallback: string): string {
  if (!hex) return fallback;
  const cleaned = hex.replace('#', '').trim();
  return /^[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned : fallback;
}

/**
 * Generates and downloads a real 16:9 editable PowerPoint (.pptx) deck
 * using pptxgenjs. Works completely client-side with zero native popups.
 */
export async function exportSlidesToPptx(
  slides: PptxSlideInput[],
  theme: PptxThemeInput | null | undefined,
  filename: string,
  businessName?: string
): Promise<void> {
  if (!Array.isArray(slides) || slides.length === 0) {
    throw new Error('No slides available to export.');
  }

  const { default: PptxGenJS } = await import('pptxgenjs');
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = businessName || 'StacFund';
  pptx.company = businessName || 'StacFund';
  pptx.subject = 'Investor Pitch Deck';
  pptx.title = filename.replace(/\.pptx$/i, '');

  const bgColor = stripHash(theme?.swatch?.[0], '1B0B3B');
  const cardColor = stripHash(theme?.swatch?.[1], '2D1458');
  const accentColor = stripHash(theme?.graphColor || theme?.swatch?.[2], 'A3E635');
  const white = 'FFFFFF';
  const muted = 'D1D5DB';

  slides.forEach((slideData, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: bgColor };

    const title = slideData.title || `Slide ${idx + 1}`;
    const points = Array.isArray(slideData.points)
      ? slideData.points
      : Array.isArray(slideData.bullets)
        ? slideData.bullets
        : [];
    const hasImage = typeof slideData.imageData === 'string' && slideData.imageData.startsWith('data:image/');

    if (slideData.type === 'cover' || idx === 0) {
      if (hasImage && slideData.imageData) {
        slide.addImage({
          data: slideData.imageData,
          x: 6.4,
          y: 0.7,
          w: 3.1,
          h: 4.1,
          sizing: { type: 'cover', w: 3.1, h: 4.1 },
        });
      }

      slide.addShape(pptx.ShapeType.rect, {
        x: 0.7,
        y: 1.15,
        w: 1.4,
        h: 0.08,
        fill: { color: accentColor },
      });

      slide.addText((businessName || 'BUSINESS PROPOSAL').toUpperCase(), {
        x: 0.7,
        y: 1.35,
        w: hasImage ? 5.4 : 8.6,
        h: 0.35,
        fontSize: 11,
        bold: true,
        color: accentColor,
        fontFace: 'Calibri',
      });

      slide.addText(title, {
        x: 0.7,
        y: 1.8,
        w: hasImage ? 5.4 : 8.6,
        h: 1.9,
        fontSize: 34,
        bold: true,
        color: white,
        fontFace: 'Calibri',
        valign: 'top',
      });

      const subtitle = slideData.subtitle || points[0] || '';
      if (subtitle) {
        slide.addText(subtitle, {
          x: 0.7,
          y: 3.8,
          w: hasImage ? 5.4 : 8.6,
          h: 0.9,
          fontSize: 16,
          color: muted,
          fontFace: 'Calibri',
        });
      }
    } else if (slideData.type === 'quote') {
      slide.addText(`"${title}"`, {
        x: 1.0,
        y: 1.5,
        w: 8.0,
        h: 2.3,
        fontSize: 28,
        italic: true,
        bold: true,
        color: white,
        align: 'center',
        valign: 'middle',
        fontFace: 'Georgia',
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: 4.2,
        y: 4.0,
        w: 1.6,
        h: 0.07,
        fill: { color: accentColor },
      });
    } else if (slideData.type === 'data') {
      slide.addText(title, {
        x: 0.7,
        y: 0.5,
        w: 8.6,
        h: 0.7,
        fontSize: 26,
        bold: true,
        color: white,
        fontFace: 'Calibri',
      });

      const metrics = points.slice(0, 4);
      metrics.forEach((metric, mIdx) => {
        const [val, label] = metric.includes(':') ? metric.split(':') : [metric, ''];
        const yPos = 1.4 + mIdx * 0.9;
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.7,
          y: yPos,
          w: hasImage ? 4.4 : 8.6,
          h: 0.78,
          fill: { color: cardColor },
          line: { color: accentColor, width: 1 },
        });
        slide.addText(val.trim(), {
          x: 0.9,
          y: yPos + 0.08,
          w: hasImage ? 4.0 : 8.2,
          h: 0.34,
          fontSize: 17,
          bold: true,
          color: accentColor,
          fontFace: 'Calibri',
        });
        if (label) {
          slide.addText(label.trim(), {
            x: 0.9,
            y: yPos + 0.42,
            w: hasImage ? 4.0 : 8.2,
            h: 0.28,
            fontSize: 11,
            color: muted,
            fontFace: 'Calibri',
          });
        }
      });

      if (hasImage && slideData.imageData) {
        slide.addImage({
          data: slideData.imageData,
          x: 5.4,
          y: 1.4,
          w: 3.9,
          h: 3.4,
          sizing: { type: 'contain', w: 3.9, h: 3.4 },
        });
      }
    } else {
      slide.addShape(pptx.ShapeType.rect, {
        x: 0.7,
        y: 0.45,
        w: 0.9,
        h: 0.08,
        fill: { color: accentColor },
      });

      slide.addText(title, {
        x: 0.7,
        y: 0.65,
        w: 8.6,
        h: 0.7,
        fontSize: 26,
        bold: true,
        color: white,
        fontFace: 'Calibri',
      });

      const bulletRuns = points.map((p) => ({
        text: p.replace(/^- /, '').trim(),
        options: {
          bullet: { code: '2022', color: accentColor },
          paraSpaceAfter: 10,
          color: muted,
          fontSize: 15,
          fontFace: 'Calibri',
        },
      }));

      if (bulletRuns.length > 0) {
        slide.addText(bulletRuns, {
          x: 0.7,
          y: 1.5,
          w: hasImage ? 5.2 : 8.6,
          h: 3.5,
          valign: 'top',
        });
      }

      if (hasImage && slideData.imageData) {
        slide.addImage({
          data: slideData.imageData,
          x: 6.2,
          y: 1.5,
          w: 3.1,
          h: 3.3,
          sizing: { type: 'contain', w: 3.1, h: 3.3 },
        });
      }
    }

    // Footer
    slide.addText(`${businessName || 'StacFund'}  |  ${idx + 1} / ${slides.length}`, {
      x: 0.7,
      y: 5.15,
      w: 8.6,
      h: 0.3,
      fontSize: 9,
      color: '9CA3AF',
      align: 'right',
      fontFace: 'Calibri',
    });
  });

  const safeName = filename.toLowerCase().endsWith('.pptx') ? filename : `${filename}.pptx`;
  await pptx.writeFile({ fileName: safeName });
}
