import { Plugin } from 'obsidian';
import { DEFAULT_SETTINGS, DoneutSettings, DoneutSettingTab } from './settings';
import { groupChecklistsByHeading } from './metadata';
import { drawProgressCircle, showConfetti, updateProgressCircle } from './ring';

export default class Doneut extends Plugin {
	settings!: DoneutSettings;

	// Maps "filePath::headingText" → the SVG ring element in the DOM
	private headingRings = new Map<string, SVGSVGElement>();
	// Maps the same key → last known percent, so we can detect 0→100 transition
	private previousPercent = new Map<string, number>();

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new DoneutSettingTab(this.app, this));

		// ── React to checklist changes (metadata cache update) ─────────────
		this.registerEvent(
			this.app.metadataCache.on('changed', (file) => {
				if (!this.settings.enabled) return;

				const cache = this.app.metadataCache.getFileCache(file);
				if (!cache) return;

				const groups = groupChecklistsByHeading(cache, this.settings.includeSubheadings);

				groups.forEach((group) => {
					if (group.total === 0) return;

					// Skip heading levels that are disabled in settings
					const levelKey = `h${group.level}` as keyof DoneutSettings['headingLevels'];
					if (!this.settings.headingLevels[levelKey]) return;

					const key = `${file.path}::${group.heading}`;
					const ring = this.headingRings.get(key);
					if (!ring) return;

					const oldPercent = this.previousPercent.get(key) ?? 0;
					const percentCompleted = Math.round((group.checked / group.total) * 100);
					const isJustCompleted = oldPercent < 100 && percentCompleted === 100;

					const colorOverride = this.settings.headingColors[levelKey] || undefined;
					updateProgressCircle(ring, percentCompleted, group.level, this.settings, colorOverride);

					if (isJustCompleted && this.settings.confettiEnabled) {
						showConfetti(ring);
					}

					this.previousPercent.set(key, percentCompleted);
				});
			}),
		);

		// ── Inject ring into each rendered heading block ───────────────────
		this.registerMarkdownPostProcessor((element, context) => {
			if (!this.settings.enabled) return;

			const headingEl = element.querySelector('h1, h2, h3, h4, h5, h6');
			if (!headingEl) return;

			const file = this.app.vault.getFileByPath(context.sourcePath);
			if (!file) return;

			const cache = this.app.metadataCache.getFileCache(file);
			if (!cache) return;

			const groups = groupChecklistsByHeading(cache, this.settings.includeSubheadings);
			const match = groups.find((g) => g.heading === headingEl.textContent);
			if (!match || match.total === 0) return;

			// Skip disabled heading levels
			const levelKey = `h${match.level}` as keyof DoneutSettings['headingLevels'];
			if (!this.settings.headingLevels[levelKey]) return;

			const percentCompleted = Math.round((match.checked / match.total) * 100);
			const colorOverride = this.settings.headingColors[levelKey] || undefined;

			const ringWrapper = createSpan({ cls: 'doneut-ring-wrapper' });
			ringWrapper.appendChild(drawProgressCircle(percentCompleted, match.level, this.settings, colorOverride));
			headingEl.appendChild(ringWrapper);

			const ring = ringWrapper.querySelector('svg') as SVGSVGElement;
			const key = `${context.sourcePath}::${match.heading}`;
			this.headingRings.set(key, ring);
			this.previousPercent.set(key, percentCompleted);
		});
	}

	onunload() {
		this.headingRings.clear();
		this.previousPercent.clear();
	}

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