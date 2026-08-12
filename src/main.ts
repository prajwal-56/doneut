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
	headingsSpan = new Map<String, HTMLElement>();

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
					// skips empty headings 
					if(group.total === 0) return;

					const key = `${file.path}::${group.heading}`;
					const span = this.headingsSpan.get(key);
					
					if(!span) return;
					
					// calculates & append progress 
					const percentCompleted = Math.round( group.checked/group.total * 100);
					span.textContent = ` ( Completed : ${percentCompleted}%)`;
					
				})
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
			const span = headingElms.createSpan({ text: ` completed : (${percentCompleted}%)`});
			const key = `${context.sourcePath}::${match.heading}`;
			this.headingsSpan.set(key, span);
			console.log(this.headingsSpan);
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