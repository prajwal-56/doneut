import { CachedMetadata } from 'obsidian';

// returns the ranges (positions of each headings)
export function getHeadingRanges(cache: CachedMetadata, includeSubheadings = true){
	const headings = cache.headings ?? [];

	const ranges = headings.map((h, i) => {
		const startLine = h.position.start.line;
		// When enabled, a heading owns everything until the next heading of the same
		// or higher level, so a parent heading (e.g. #) counts subheading checkboxes.
		const nextHeading = includeSubheadings
			? headings.slice(i + 1).find((next) => next.level <= h.level)
			: headings[i + 1];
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
export function groupChecklistsByHeading(cache: CachedMetadata, includeSubheadings = true) {
	const ranges = getHeadingRanges(cache, includeSubheadings);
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
