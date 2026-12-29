import { CachedMetadata } from 'obsidian';

// returns the ranges (positions of each headings)
export function getHeadingRanges(cache: CachedMetadata){
	const headings = cache.headings ?? [];

	const ranges = headings.map((h, i) => {
		const startLine = h.position.start.line;
		// A heading owns everything until the next heading of the same or
		// higher level, so a parent heading (e.g. #) also counts the
		// checkboxes under its subheadings (e.g. ##) as overall progress.
		const nextHeading = headings
			.slice(i + 1)
			.find((next) => next.level <= h.level);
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
export function groupChecklistsByHeading(cache: CachedMetadata) {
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
