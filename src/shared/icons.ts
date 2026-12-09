const SVG_NS = 'http://www.w3.org/2000/svg';

const FOLDER_OUTLINE =
  'M3 7a2 2 0 0 1 2-2h4.17a2 2 0 0 1 1.41.59L12 7h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z';

const CHECKBOX_OUTLINE =
  'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z';

export type IconName =
  | 'folder'
  | 'folder-open'
  | 'folder-plus'
  | 'folder-move'
  | 'folder-minus'
  | 'chevron-right'
  | 'plus'
  | 'search'
  | 'close'
  | 'more-vert'
  | 'eye'
  | 'eye-off'
  | 'chat'
  | 'trash'
  | 'edit'
  | 'check'
  | 'external-link'
  | 'list-checks'
  | 'check-square'
  | 'checkbox-unchecked'
  | 'checkbox-checked'
  | 'checkbox-indeterminate'
  | 'minus'
  | 'download'
  | 'upload'
  | 'file-text'
  | 'chevrons-up'
  | 'chevrons-down'
  | 'globe'
  | 'terminal'
  | 'rotate-ccw';

export function createSvgIcon(name: IconName, size = 16, className?: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.95');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  if (className) svg.setAttribute('class', className);

  const addPath = (d: string, fill?: string, strokeWidth?: string, stroke?: string) => {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    if (fill) p.setAttribute('fill', fill);
    if (strokeWidth) p.setAttribute('stroke-width', strokeWidth);
    if (stroke) p.setAttribute('stroke', stroke);
    svg.appendChild(p);
  };

  switch (name) {
    case 'folder':
      addPath(FOLDER_OUTLINE);
      break;
    case 'folder-open':
      addPath('M3 17V7a2 2 0 0 1 2-2h4.17a2 2 0 0 1 1.41.59L12 7h7a2 2 0 0 1 2 2v2');
      addPath(
        'M3 17a2 2 0 0 0 2 2h13.45a2 2 0 0 0 1.94-1.51l1.16-4.63A1.5 1.5 0 0 0 20.09 11H6.6a1.6 1.6 0 0 0-1.47.98L3 17Z'
      );
      break;
    case 'folder-plus':
      addPath(FOLDER_OUTLINE);
      addPath('M12 10.5v5');
      addPath('M9.5 13h5');
      break;
    case 'folder-move':
      addPath(FOLDER_OUTLINE);
      addPath('M9 13h6');
      addPath('m12.5 10.5 2.5 2.5-2.5 2.5');
      break;
    case 'folder-minus':
      addPath(FOLDER_OUTLINE);
      addPath('M9 13h6');
      break;
    case 'chevron-right':
      addPath('m9 6 6 6-6 6', undefined, '2.15');
      break;
    case 'plus':
      addPath('M12 5v14');
      addPath('M5 12h14');
      break;
    case 'search': {
      const c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('cx', '11');
      c.setAttribute('cy', '11');
      c.setAttribute('r', '7');
      svg.appendChild(c);
      addPath('m20 20-4-4');
      break;
    }
    case 'close':
      addPath('M18 6 6 18');
      addPath('m6 6 12 12');
      break;
    case 'more-vert': {
      for (const cy of [6, 12, 18]) {
        const c = document.createElementNS(SVG_NS, 'circle');
        c.setAttribute('cx', '12');
        c.setAttribute('cy', String(cy));
        c.setAttribute('r', '1.4');
        c.setAttribute('fill', 'currentColor');
        c.setAttribute('stroke', 'none');
        svg.appendChild(c);
      }
      break;
    }
    case 'eye':
      addPath('M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z');
      {
        const c = document.createElementNS(SVG_NS, 'circle');
        c.setAttribute('cx', '12');
        c.setAttribute('cy', '12');
        c.setAttribute('r', '2.5');
        svg.appendChild(c);
      }
      break;
    case 'eye-off':
      addPath('M3 3l18 18');
      addPath('M10.23 10.23a2.5 2.5 0 0 0 3.54 3.54');
      addPath('M9.47 6.36C10.26 6.13 11.1 6 12 6c6 0 9.5 6 9.5 6s-1.06 1.82-3.01 3.45');
      addPath('M5.51 8.55C3.56 10.18 2.5 12 2.5 12s3.5 6 9.5 6c.9 0 1.74-.13 2.53-.36');
      break;
    case 'chat':
      addPath('M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 3V6Z');
      break;
    case 'trash':
      addPath('M4 7h16');
      addPath('M10 11v6');
      addPath('M14 11v6');
      addPath('M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12');
      addPath('M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3');
      break;
    case 'edit':
      addPath('M12 20h9');
      addPath('M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z');
      break;
    case 'check':
      addPath('m5 12 5 5L20 7', undefined, '2.2');
      break;
    case 'external-link':
      addPath('M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5');
      addPath('M15 4h5v5');
      addPath('M11 13 20 4');
      break;
    case 'list-checks':
      addPath('m3 7 2 2 4-4');
      addPath('m3 17 2 2 4-4');
      addPath('M13 6h8');
      addPath('M13 12h8');
      addPath('M13 18h8');
      break;
    case 'check-square':
      addPath(CHECKBOX_OUTLINE);
      addPath('m8.5 12 2.25 2.25 4.75-4.75');
      break;
    case 'checkbox-unchecked':
      addPath(CHECKBOX_OUTLINE);
      break;
    case 'checkbox-checked':
      addPath(CHECKBOX_OUTLINE, 'currentColor');
      addPath('m8.5 12 2.25 2.25 4.75-4.75', 'none', '2.2', 'var(--gfe-on-primary, #062e6f)');
      break;
    case 'checkbox-indeterminate':
      addPath(CHECKBOX_OUTLINE, 'currentColor');
      addPath('M8.5 12h7', 'none', '2.2', 'var(--gfe-on-primary, #062e6f)');
      break;
    case 'minus':
      addPath('M6 12h12', undefined, '2.2');
      break;
    case 'download':
      addPath('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4');
      addPath('m7 10 5 5 5-5');
      addPath('M12 15V3');
      break;
    case 'upload':
      addPath('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4');
      addPath('m17 8-5-5-5 5');
      addPath('M12 3v12');
      break;
    case 'file-text':
      addPath('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z');
      addPath('M14 2v6h6');
      addPath('M16 13H8');
      addPath('M16 17H8');
      addPath('M10 9H8');
      break;
    case 'chevrons-up':
      addPath('m17 11-5-5-5 5');
      addPath('m17 18-5-5-5 5');
      break;
    case 'chevrons-down':
      addPath('m7 6 5 5 5-5');
      addPath('m7 13 5 5 5-5');
      break;
    case 'globe': {
      const c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('cx', '12');
      c.setAttribute('cy', '12');
      c.setAttribute('r', '9');
      svg.appendChild(c);
      addPath('M3.6 9h16.8');
      addPath('M3.6 15h16.8');
      addPath('M12 3a13 13 0 0 0 0 18');
      addPath('M12 3a13 13 0 0 1 0 18');
      break;
    }
    case 'terminal':
      addPath('m4 17 6-6-6-6');
      addPath('M12 19h8');
      break;
    case 'rotate-ccw':
      addPath('M3 12a9 9 0 1 0 3-6.7L3 8');
      addPath('M3 3v5h5');
      break;
  }

  return svg;
}
