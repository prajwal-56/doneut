// To generate and draw the progress circle - Returns the SVG element
export function drawProgressCircle( percent: Number): SVGSVGElement{
	const size = 42;	// Overall size of the progressCircle
	const strokeWidth = 3;		// thickness 
	const radius = (size - strokeWidth) / 2;
	const circumference = 2*Math.PI*radius;		// total circumference of the circle

	const offset = -circumference*(1 - percent/100);

	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	svg.setAttribute('width', String(size));
	svg.setAttribute('hright', String(size));
	svg.setAttribute('viewBox', `0 0 ${size} ${size}`);


	// Grey circle/Background/Track/First stroke 
	const bgCircle = document.createElementNS('http://www.w3.org/2000/svg' , 'circle');
	bgCircle.setAttribute('cx' , String(size/2)); 
	bgCircle.setAttribute('cy' , String(size/2)); 
	bgCircle.setAttribute('r' , String(radius)); 
	bgCircle.setAttribute('fill', 'none');
	bgCircle.setAttribute('stroke', 'var(--background-modifier-border)'); // theme grey
	bgCircle.setAttribute('stroke-width', String(strokeWidth));

	// the actual progress track - the foregroundCircle 
	const fgCircle  =document.createElementNS('http://www.w3.org/2000/svg', 'circle');
	fgCircle.setAttribute('cx' , String(size/2)); 
	fgCircle.setAttribute('cy' , String(size/2)); 
	fgCircle.setAttribute('r' , String(radius)); 
	fgCircle.setAttribute('fill', 'none');
	fgCircle.setAttribute('stroke', 'var(--interactive-accent)'); // the accent theme
	fgCircle.setAttribute('stroke-width', String(strokeWidth));
	fgCircle.setAttribute('stroke-dasharray', String(circumference));
	fgCircle.setAttribute('stroke-dashoffset', String(offset));
	fgCircle.setAttribute('stroke-linecap', 'round');
	// rotate so progress starts from the top (12 o'clock) instead of the default 3 o'clock
	fgCircle.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);

	// center text
	const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
	text.setAttribute('x', '50%');
	text.setAttribute('y', '50%');
	text.setAttribute('text-anchor', 'middle');
	text.setAttribute('dominant-baseline', 'central');
	text.setAttribute('font-size', '12');
	text.setAttribute('fill', 'var(--text-normal)');
	text.textContent = `${percent}%`;


	// stylings
	svg.setAttribute('style', 'margin-left: 8px; vertical-align: middle;');
	text.setAttribute('style', 'font-weight:bolder; color:var(--interactive-accent);');


	svg.appendChild(bgCircle);
	svg.appendChild(fgCircle);
	svg.appendChild(text);

	return svg;
}