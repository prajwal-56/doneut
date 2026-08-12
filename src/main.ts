import {
	Editor,
	MarkdownView,
	MarkdownFileInfo,
	Notice,
	Plugin,
	CachedMetadata
} from 'obsidian';
import {
	DEFAULT_SETTINGS,
	DoneutSettings,
	SampleSettingTab,
} from './settings';


export default class Doneut extends Plugin {
	settings!: DoneutSettings;
	headingRings = new Map<string, SVGSVGElement>();

	async onload() {
		await this.loadSettings();

		console.log("Doneut loaded!")
		
		// for every change in file - update the progress content :
		this.registerEvent(
			this.app.metadataCache.on( 'changed' , (file) => {
				const cache = this.app.metadataCache.getFileCache(file);

				if(!cache) return;

				const groups = groupChecklistsByHeading(cache);

				groups.forEach(( group) => {
					if(group.total === 0) return;

					const key = `${file.path}::${group.heading}`;
					const oldRing = this.headingRings.get(key);
					
					if(!oldRing) return;
					
					// updates the progressCircle/Ring with updated progress 
					const percentCompleted = Math.round( (group.checked/group.total) * 100);
					const newRing = drawProgressCircle(percentCompleted);
					
					// replaces the oldRing with newRing
					oldRing.replaceWith(newRing);

					// update the map to point at the new element, since the old one is gone
					this.headingRings.set(key, newRing);
				});
				
			})
		)
		
		// Post processor
		this.registerMarkdownPostProcessor((element, context) => {
			const headingElms = element.querySelector('h1 , h2');
			if (!headingElms) return;

			const file = this.app.vault.getFileByPath(context.sourcePath);
			if(!file) return;

			const cache = this.app.metadataCache.getFileCache(file);
			if(!cache) return;

			const groups = groupChecklistsByHeading(cache);

			const match = groups.find((g) => g.heading === headingElms.textContent);
			if(!match || match.total === 0) return; // if no heading found
				
			
			// calculates and update the text content near the heading
			const percentCompleted = Math.round( match.checked/match.total * 100);
			const span = headingElms.appendChild( drawProgressCircle(percentCompleted));
			const key = `${context.sourcePath}::${match.heading}`;
			this.headingRings.set(key, span);
			console.log(this.headingRings);
		})


		this.app.workspace.onLayoutReady(() => {
			const file = this.app.workspace.getActiveFile();
			if (!file) return;
			const cache = this.app.metadataCache.getFileCache(file);
			if (!cache) return;
		});

	}

	onunload() {}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<DoneutSettings>,
		);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}

// returns the ranges (positions of each headings)
function getHeadingRanges(cache: CachedMetadata){
	const headings = cache.headings ?? [];

	const ranges = headings.map((h, i) => {
		const startLine = h.position.start.line;
		const nextHeading = headings[i+1];
		const endLine = nextHeading ? nextHeading.position.start.line : Infinity;
		
		return {
			heading: h.heading,
			level: h.level,
			startLine, 
			endLine
		};

	});
	return ranges;
}


// Groups all the checklists under their headings.
function groupChecklistsByHeading(cache: CachedMetadata) {
	const ranges = getHeadingRanges(cache);
	const listItems = cache.listItems ?? [];

	const result = ranges.map((range) => {
		let total = 0;
		let checked = 0;
		

		// updates attributes ( total and checked checkboxes)
		listItems.forEach((item) => {
			const line = item.position.start.line;
			const isInRange = line >= range.startLine && line < range.endLine;
			const isCheckBox = item.task !== undefined;

			// counts total checkboxes per heading
			if (isInRange && isCheckBox){
				total++;

				// updates checked if the checkbox is checked
				if (item.task === 'x' || item.task === 'X') {
					checked++;
				}
			}
		});

		return {
			heading: range.heading,
			level: range.level,
			total,
			checked,
		};

	});
	
	return result;
}

// To generate and draw the progress circle - Returns the SVG element
function drawProgressCircle( percent: Number): SVGSVGElement{
	const size = 42;	// Overall size of the progressCircle
	const strokeWidth = 3;		// thickness 
	const radius = (size - strokeWidth) / 2;
	const circumference = 2*Math.PI*radius;		// total circumference of the circle

	const offset = -circumference*(1 -  percent/100);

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