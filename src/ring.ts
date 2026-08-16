import confettiSvg from '../attachments/confetti.svg';

// To generate and draw the progress circle - Returns the SVG element
                                                    // to get the heading level - to proportionalize the size of of the progress circle - so that it looks proportional to every heading.
export function drawProgressCircle( percent: Number, headingLevel: number ): SVGSVGElement{
	const size = 40 - (headingLevel - 1)*3;	// Overall size of the progressCircle
	const strokeWidth = Math.max(1,5 - (headingLevel -1) * 0.5);		// thickness - size of the stroke varies by the heading level 
    const fontSize = Math.max(6, 10 - (headingLevel - 1));
    const radius = (size - strokeWidth) / 2;
	const circumference = 2*Math.PI*radius;		// total circumference of the circle

	const offset = -circumference*(1 - percent/100);

	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	svg.setAttribute('width', String(size));
	svg.setAttribute('hright', String(size));
	svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.classList.add('doneut-progress-ring');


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

    fgCircle.setAttribute('style', 'transition: stroke-dashoffset 400ms ease;'); // for the progress animation
    fgCircle.classList.add('doneut-progress-fill');
    
    // rotate so progress starts from the top (12 o'clock) instead of the default 3 o'clock
	fgCircle.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);
    
    
	// center text
	const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
	text.setAttribute('x', '50%');
	text.setAttribute('y', '50%');
	text.setAttribute('text-anchor', 'middle');
	text.setAttribute('dominant-baseline', 'central');
	text.setAttribute('font-size', String(fontSize));
	text.setAttribute('fill', 'var(--text-normal)');
    text.classList.add('doneut-progress-text');
	text.textContent = `${percent}%`;


	// stylings
	svg.setAttribute('style', 'margin-left: 8px; vertical-align: middle;');
	text.setAttribute('style', 'font-weight:bolder; color:var(--interactive-accent);');


	svg.appendChild(bgCircle);
	svg.appendChild(fgCircle);
	svg.appendChild(text);

	return svg;
}

// To update the existing svg element
export function updateProgressCircle( svg: SVGSVGElement, percent: number, radius: number){

    const circle = svg.querySelector('.doneut-progress-fill'); // the actual progress Circle
    const text = svg.querySelector('.doneut-progress-text'); // the % text inside the circle

    if(!circle) return;
    if(!text) return;

    // recomputing the elements 
    const circumference = 2*Math.PI*radius;		// total circumference of the circle
	const offset = -circumference*(1 - percent/100);

    // updating the element(s).
    circle.setAttribute('stroke-dasharray', String(circumference)); // update progress
	circle.setAttribute('stroke-dashoffset', String(offset));   
    text.textContent = `${percent}%`;
}

// to display the confetti svg on complete (when progress hit 100%)
export function showConfetti(ring: SVGSVGElement) {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = confettiSvg;
    wrapper.classList.add('doneut-confetti');

    // match the ring's own rendered size exactly
    const ringHeight = ring.getAttribute('height');
    const ringWidth = ring.getAttribute('width');
    if (ringWidth) wrapper.style.width = `${ringWidth}px`;
    if (ringHeight) wrapper.style.height = `${ringHeight}px`;

    // position it directly on top of the ring
    ring.parentElement?.appendChild(wrapper);
    

    // remove it after the animation has had time to play
    setTimeout(() => {
      wrapper.remove();
    }, 2000); // adjust duration to match how long your confetti animation actually runs
}