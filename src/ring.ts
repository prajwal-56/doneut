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

	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	svg.setAttribute('width', String(size));
	svg.setAttribute('height', String(size));
	svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
	svg.classList.add('doneut-progress-ring');
	svg.setAttribute('style', 'margin-left: 8px; vertical-align: middle;');

	// Background track
	const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
	bgCircle.setAttribute('cx', String(size / 2));
	bgCircle.setAttribute('cy', String(size / 2));
	bgCircle.setAttribute('r', String(radius));
	bgCircle.setAttribute('fill', 'none');
	bgCircle.setAttribute('stroke', trackColor);
	bgCircle.setAttribute('stroke-width', String(sw));

	// Foreground progress arc
	const fgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
	fgCircle.setAttribute('cx', String(size / 2));
	fgCircle.setAttribute('cy', String(size / 2));
	fgCircle.setAttribute('r', String(radius));
	fgCircle.setAttribute('fill', 'none');
	fgCircle.setAttribute('stroke', progressColor);
	fgCircle.setAttribute('stroke-width', String(sw));
	fgCircle.setAttribute('stroke-dasharray', String(circumference));
	fgCircle.setAttribute('stroke-dashoffset', String(offset));
	fgCircle.setAttribute('stroke-linecap', settings.linecap);
	fgCircle.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);
	fgCircle.setAttribute(
		'style',
		`transition: stroke-dashoffset ${settings.animationDuration}ms ease;`,
	);
	fgCircle.classList.add('doneut-progress-fill');

	svg.appendChild(bgCircle);
	svg.appendChild(fgCircle);

	// Optional percent label
	if (settings.showPercentText) {
		const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
		text.setAttribute('x', '50%');
		text.setAttribute('y', '50%');
		text.setAttribute('text-anchor', 'middle');
		text.setAttribute('dominant-baseline', 'central');
		text.setAttribute('font-size', String(fontSize));
		text.setAttribute('fill', textColor);
		text.setAttribute('font-weight', 'bold');
		text.classList.add('doneut-progress-text');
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
		fill.setAttribute(
			'style',
			`transition: stroke-dashoffset ${settings.animationDuration}ms ease;`,
		);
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
	const wrapper = document.createElement('div');
	wrapper.innerHTML = confettiSvg;
	wrapper.classList.add('doneut-confetti');

	const ringWidth = ring.getAttribute('width');
	const ringHeight = ring.getAttribute('height');
	if (ringWidth) wrapper.style.width = `${ringWidth}px`;
	if (ringHeight) wrapper.style.height = `${ringHeight}px`;

	ring.parentElement?.appendChild(wrapper);

	setTimeout(() => wrapper.remove(), 2000);
}