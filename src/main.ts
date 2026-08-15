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

import { groupChecklistsByHeading } from './metadata';
import { drawProgressCircle } from './ring';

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
					const newRing = drawProgressCircle(percentCompleted, group.level);
					
					// replaces the oldRing with newRing
					oldRing.replaceWith(newRing);

					// update the map to point at the new element, since the old one is gone
					this.headingRings.set(key, newRing);
				});
				
			})
		)
		
		// Post processor
		this.registerMarkdownPostProcessor((element, context) => {
			const headingElms = element.querySelector('h1 , h2 , h3 , h4 , h5 , h6');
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
			const span = headingElms.appendChild( drawProgressCircle(percentCompleted , match.level));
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