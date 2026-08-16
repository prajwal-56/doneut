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
import { drawProgressCircle, showConfetti, updateProgressCircle } from './ring';
import confettiSvg from '../attachments/confetti.svg';


export default class Doneut extends Plugin {
	settings!: DoneutSettings;
	headingRings = new Map<string, SVGSVGElement>();
	previousPercent = new Map<string, number>();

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
					const ring = this.headingRings.get(key);
					const oldPercent = this.previousPercent.get(key) ?? 0; // Keeps track of the current completed percent (before updating)
					
					if(!ring) return;
					
					// computes the headingLevel for the radius
					const size = 40 - (group.level - 1)*3;		// same as what drawProgressCircle is using.
					const strokeWidth = Math.max(1, 5 - (group.level - 1)*0.5 );
					const radius = (size - strokeWidth)/2;  

					// updates the parameters of progressCircle/Ring with updated progress 
					const percentCompleted = Math.round( (group.checked/group.total) * 100);
					
					//	check if it just hit 100% 
					const isJustCompleted = oldPercent < 100 && percentCompleted === 100;

					updateProgressCircle(ring, percentCompleted, radius);
					// if (isJustCompleted && oldPercent != 100) showConfetti(ring);
					 if( isJustCompleted){
						showConfetti(ring);
					};
					
					
					// Update the map for next time: 
					this.previousPercent.set(key, percentCompleted);

					// update the map to point at the new element, since the old one is gone
					this.headingRings.set(key, ring);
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
			// introduced wrapper for the confetti animation.
			const ringWrapper = document.createElement('span');
			ringWrapper.classList.add('doneut-ring-wrapper');
			ringWrapper.appendChild(drawProgressCircle(percentCompleted, match.level));
			headingElms.appendChild(ringWrapper);

			const ring = ringWrapper.querySelector('svg') as SVGSVGElement;

			const key = `${context.sourcePath}::${match.heading}`;
			this.headingRings.set(key, ring);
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