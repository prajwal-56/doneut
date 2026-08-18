import confettiSvg from '../attachments/confetti.svg';
import type { DoneutSettings } from './settings';

/**
 * Draw a fresh progress ring SVG.
 * Uses settings for all visual properties; falls back to Obsidian CSS vars when
 * a color field is left empty.
 */
export function drawProgressCircle(
	percent: number,
	headingLevel: number,
	settings: DoneutSettings,
	colorOverride?: string,
): SVGSVGElement {
	const size = Math.max(8, settings.ringBaseSize - (headingLevel - 1) * settings.ringSizeStep);
	const sw = Math.max(1, settings.strokeWidth - (headingLevel - 1) * settings.strokeWidthStep);
	const fontSize = Math.max(4, settings.percentFontSize - (headingLevel - 1) * settings.percentFontSizeStep);
	const radius = (size - sw) / 2;
	const circumference = 2 * Math.PI * radius;
	const offset = -circumference * (1 - percent / 100);

	const trackColor = settings.trackColor || 'var(--background-modifier-border)';
	const progressColor = colorOverride || settings.progressColor || 'var(--interactive-accent)';
	const textColor = settings.percentColor || 'var(--text-normal)';

	const svg = createSvg('svg', {
		attr: {
			width: String(size),
			height: String(size),
			viewBox: `0 0 ${size} ${size}`,
		},
		cls: 'doneut-progress-ring',
	});

	// Background track
	const bgCircle = createSvg('circle', {
		attr: {
			cx: String(size / 2),
			cy: String(size / 2),
			r: String(radius),
			fill: 'none',
			stroke: trackColor,
			'stroke-width': String(sw),
		},
	});

	// Foreground progress arc
	const fgCircle = createSvg('circle', {
		attr: {
			cx: String(size / 2),
			cy: String(size / 2),
			r: String(radius),
			fill: 'none',
			stroke: progressColor,
			'stroke-width': String(sw),
			'stroke-dasharray': String(circumference),
			'stroke-dashoffset': String(offset),
			'stroke-linecap': settings.linecap,
			transform: `rotate(-90 ${size / 2} ${size / 2})`,
		},
		cls: 'doneut-progress-fill',
	});
	// Animation duration is a dynamic value from settings, so setCssStyles is appropriate here
	fgCircle.setCssStyles({ transition: `stroke-dashoffset ${settings.animationDuration}ms ease` });

	svg.appendChild(bgCircle);
	svg.appendChild(fgCircle);

	// Optional percent label
	if (settings.showPercentText) {
		const text = createSvg('text', {
			attr: {
				x: '50%',
				y: '50%',
				'text-anchor': 'middle',
				'dominant-baseline': 'central',
				'font-size': String(fontSize),
				fill: textColor,
				'font-weight': 'bold',
			},
			cls: 'doneut-progress-text',
		});
		text.textContent = `${percent}%`;
		svg.appendChild(text);
	}

	return svg;
}

/**
 * Update an existing ring SVG element in-place.
 * Pass the same settings used during draw so sizes stay consistent.
 */
export function updateProgressCircle(
	svg: SVGSVGElement,
	percent: number,
	headingLevel: number,
	settings: DoneutSettings,
	colorOverride?: string,
): void {
	const size = Math.max(8, settings.ringBaseSize - (headingLevel - 1) * settings.ringSizeStep);
	const sw = Math.max(1, settings.strokeWidth - (headingLevel - 1) * settings.strokeWidthStep);
	const radius = (size - sw) / 2;
	const circumference = 2 * Math.PI * radius;
	const offset = -circumference * (1 - percent / 100);

	const fill = svg.querySelector<SVGCircleElement>('.doneut-progress-fill');
	const text = svg.querySelector<SVGTextElement>('.doneut-progress-text');

	if (fill) {
		fill.setAttribute('stroke-dasharray', String(circumference));
		fill.setAttribute('stroke-dashoffset', String(offset));
		// Sync animation duration and color with current settings
		fill.setCssStyles({ transition: `stroke-dashoffset ${settings.animationDuration}ms ease` });
		const resolvedColor = colorOverride || settings.progressColor || 'var(--interactive-accent)';
		fill.setAttribute('stroke', resolvedColor);
	}

	if (text) {
		text.textContent = `${percent}%`;
		// Show/hide based on setting
		text.setAttribute('display', settings.showPercentText ? '' : 'none');
	}
}

/** Play a confetti burst over the completed ring. */
export function showConfetti(ring: SVGSVGElement): void {
	const wrapper = createDiv({ cls: 'doneut-confetti' });

	// Parse the SVG string safely — no innerHTML
	const parser = new DOMParser();
	const doc = parser.parseFromString(confettiSvg, 'image/svg+xml');
	const confettiEl = doc.documentElement;
	if (confettiEl) wrapper.appendChild(confettiEl);

	const ringWidth = ring.getAttribute('width');
	const ringHeight = ring.getAttribute('height');
	if (ringWidth) wrapper.style.width = `${ringWidth}px`;
	if (ringHeight) wrapper.style.height = `${ringHeight}px`;

	ring.parentElement?.appendChild(wrapper);

	window.setTimeout(() => wrapper.remove(), 2000);
}