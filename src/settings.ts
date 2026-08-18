import { App, PluginSettingTab, Setting } from 'obsidian';
import type Doneut from './main';

export interface DoneutSettings {
	// Master
	enabled: boolean;

	// Appearance — ring
	ringBaseSize: number;          // px, diameter for H1
	ringSizeStep: number;          // px decrease per heading level
	strokeWidth: number;           // base stroke width for H1
	strokeWidthStep: number;       // how much stroke decreases per level
	trackColor: string;            // background ring color (hex)
	progressColor: string;         // foreground ring color (hex)
	linecap: 'round' | 'butt' | 'square';
	animationDuration: number;     // ms

	// Appearance — text
	showPercentText: boolean;
	percentFontSize: number;       // px base font size for H1
	percentFontSizeStep: number;   // decrease per level
	percentColor: string;          // hex

	// Behavior
	confettiEnabled: boolean;
	headingLevels: {
		h1: boolean;
		h2: boolean;
		h3: boolean;
		h4: boolean;
		h5: boolean;
		h6: boolean;
	};
	// Per-heading progress color overrides (empty string = use global progressColor)
	headingColors: {
		h1: string;
		h2: string;
		h3: string;
		h4: string;
		h5: string;
		h6: string;
	};
}

export const DEFAULT_SETTINGS: DoneutSettings = {
	enabled: true,

	ringBaseSize: 40,
	ringSizeStep: 3,
	strokeWidth: 5,
	strokeWidthStep: 0.5,
	trackColor: '',            // empty = use Obsidian CSS var
	progressColor: '',         // empty = use Obsidian CSS var
	linecap: 'round',
	animationDuration: 400,

	showPercentText: true,
	percentFontSize: 10,
	percentFontSizeStep: 1,
	percentColor: '',          // empty = use Obsidian CSS var

	confettiEnabled: true,
	headingLevels: {
		h1: true,
		h2: true,
		h3: false,
		h4: false,
		h5: false,
		h6: false,
	},
	headingColors: {
		h1: '',
		h2: '',
		h3: '',
		h4: '',
		h5: '',
		h6: '',
	},
};

// ─── helpers ────────────────────────────────────────────────────────────────

/** Mini live-preview of the progress ring, rendered in settings. */
function buildPreviewSvg(settings: DoneutSettings): SVGSVGElement {
	const size = settings.ringBaseSize;
	const sw = settings.strokeWidth;
	const radius = (size - sw) / 2;
	const circumference = 2 * Math.PI * radius;
	const percent = 65; // demo value
	const offset = -circumference * (1 - percent / 100);

	const trackColor = settings.trackColor || 'var(--background-modifier-border)';
	const progressColor = settings.progressColor || 'var(--interactive-accent)';
	const textColor = settings.percentColor || 'var(--text-normal)';

	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
	svg.setAttribute('width', String(size));
	svg.setAttribute('height', String(size));
	svg.setAttribute('viewBox', `0 0 ${size} ${size}`);

	const bg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
	bg.setAttribute('cx', String(size / 2));
	bg.setAttribute('cy', String(size / 2));
	bg.setAttribute('r', String(radius));
	bg.setAttribute('fill', 'none');
	bg.setAttribute('stroke', trackColor);
	bg.setAttribute('stroke-width', String(sw));

	const fg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
	fg.setAttribute('cx', String(size / 2));
	fg.setAttribute('cy', String(size / 2));
	fg.setAttribute('r', String(radius));
	fg.setAttribute('fill', 'none');
	fg.setAttribute('stroke', progressColor);
	fg.setAttribute('stroke-width', String(sw));
	fg.setAttribute('stroke-dasharray', String(circumference));
	fg.setAttribute('stroke-dashoffset', String(offset));
	fg.setAttribute('stroke-linecap', settings.linecap);
	fg.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);

	svg.appendChild(bg);
	svg.appendChild(fg);

	if (settings.showPercentText) {
		const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
		text.setAttribute('x', '50%');
		text.setAttribute('y', '50%');
		text.setAttribute('text-anchor', 'middle');
		text.setAttribute('dominant-baseline', 'central');
		text.setAttribute('font-size', String(settings.percentFontSize));
		text.setAttribute('fill', textColor);
		text.setAttribute('font-weight', 'bold');
		text.textContent = `${percent}%`;
		svg.appendChild(text);
	}

	return svg;
}

// ─── Setting Tab ─────────────────────────────────────────────────────────────

export class DoneutSettingTab extends PluginSettingTab {
	plugin: Doneut;
	private previewEl: HTMLElement | null = null;

	constructor(app: App, plugin: Doneut) {
		super(app, plugin);
		this.plugin = plugin;
	}

	private refreshPreview(): void {
		if (!this.previewEl) return;
		this.previewEl.empty();
		this.previewEl.appendChild(buildPreviewSvg(this.plugin.settings));
	}

	private addSection(containerEl: HTMLElement, title: string): void {
		containerEl.createEl('h3', { text: title, cls: 'doneut-settings-section' });
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl('h2', { text: 'Doneut — Progress Ring Settings' });

		// ── Live preview ──────────────────────────────────────────────────────
		const previewWrap = containerEl.createDiv({ cls: 'doneut-settings-preview' });
		previewWrap.createSpan({ text: 'Preview: ' });
		this.previewEl = previewWrap.createSpan({ cls: 'doneut-settings-preview-ring' });
		this.refreshPreview();

		// ── General ───────────────────────────────────────────────────────────
		this.addSection(containerEl, 'General');

		new Setting(containerEl)
			.setName('Enable plugin')
			.setDesc('Master toggle — when off, no rings are shown anywhere.')
			.addToggle((t) =>
				t.setValue(this.plugin.settings.enabled).onChange(async (v) => {
					this.plugin.settings.enabled = v;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl)
			.setName('Confetti on completion')
			.setDesc('Play a confetti burst when a heading reaches 100%.')
			.addToggle((t) =>
				t.setValue(this.plugin.settings.confettiEnabled).onChange(async (v) => {
					this.plugin.settings.confettiEnabled = v;
					await this.plugin.saveSettings();
				})
			);

		// ── Ring appearance ───────────────────────────────────────────────────
		this.addSection(containerEl, 'Ring appearance');

		new Setting(containerEl)
			.setName('Base ring size (H1)')
			.setDesc('Diameter in px for an H1 ring. Shrinks for deeper headings.')
			.addSlider((s) =>
				s
					.setLimits(16, 72, 1)
					.setValue(this.plugin.settings.ringBaseSize)
					.setDynamicTooltip()
					.onChange(async (v) => {
						this.plugin.settings.ringBaseSize = v;
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		new Setting(containerEl)
			.setName('Size decrease per heading level')
			.setDesc('How many px smaller each deeper heading level is.')
			.addSlider((s) =>
				s
					.setLimits(0, 10, 0.5)
					.setValue(this.plugin.settings.ringSizeStep)
					.setDynamicTooltip()
					.onChange(async (v) => {
						this.plugin.settings.ringSizeStep = v;
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		new Setting(containerEl)
			.setName('Stroke width (H1)')
			.setDesc('Ring stroke thickness in px for H1.')
			.addSlider((s) =>
				s
					.setLimits(1, 12, 0.5)
					.setValue(this.plugin.settings.strokeWidth)
					.setDynamicTooltip()
					.onChange(async (v) => {
						this.plugin.settings.strokeWidth = v;
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		new Setting(containerEl)
			.setName('Stroke decrease per heading level')
			.setDesc('How much thinner the stroke gets for deeper headings.')
			.addSlider((s) =>
				s
					.setLimits(0, 3, 0.25)
					.setValue(this.plugin.settings.strokeWidthStep)
					.setDynamicTooltip()
					.onChange(async (v) => {
						this.plugin.settings.strokeWidthStep = v;
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		new Setting(containerEl)
			.setName('Track color')
			.setDesc('Background ring color. Leave blank to use your theme\'s border color.')
			.addColorPicker((cp) =>
				cp
					.setValue(this.plugin.settings.trackColor || '#888888')
					.onChange(async (v) => {
						this.plugin.settings.trackColor = v;
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			)
			.addExtraButton((btn) =>
				btn
					.setIcon('reset')
					.setTooltip('Reset to theme default')
					.onClick(async () => {
						this.plugin.settings.trackColor = '';
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		new Setting(containerEl)
			.setName('Progress color')
			.setDesc('Foreground ring / fill color. Leave blank to use your theme\'s accent color.')
			.addColorPicker((cp) =>
				cp
					.setValue(this.plugin.settings.progressColor || '#7c3aed')
					.onChange(async (v) => {
						this.plugin.settings.progressColor = v;
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			)
			.addExtraButton((btn) =>
				btn
					.setIcon('reset')
					.setTooltip('Reset to theme default')
					.onClick(async () => {
						this.plugin.settings.progressColor = '';
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		new Setting(containerEl)
			.setName('Stroke linecap')
			.setDesc('Shape of the progress arc\'s ends.')
			.addDropdown((d) =>
				d
					.addOption('round', 'Round')
					.addOption('butt', 'Flat (butt)')
					.addOption('square', 'Square')
					.setValue(this.plugin.settings.linecap)
					.onChange(async (v) => {
						this.plugin.settings.linecap = v as 'round' | 'butt' | 'square';
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		new Setting(containerEl)
			.setName('Animation duration')
			.setDesc('How long (ms) the fill animation takes when progress changes.')
			.addSlider((s) =>
				s
					.setLimits(0, 1500, 50)
					.setValue(this.plugin.settings.animationDuration)
					.setDynamicTooltip()
					.onChange(async (v) => {
						this.plugin.settings.animationDuration = v;
						await this.plugin.saveSettings();
					})
			);

		// ── Percentage text ───────────────────────────────────────────────────
		this.addSection(containerEl, 'Percentage text');

		new Setting(containerEl)
			.setName('Show percentage text')
			.setDesc('Display the % number inside each ring.')
			.addToggle((t) =>
				t.setValue(this.plugin.settings.showPercentText).onChange(async (v) => {
					this.plugin.settings.showPercentText = v;
					await this.plugin.saveSettings();
					this.refreshPreview();
				})
			);

		new Setting(containerEl)
			.setName('Font size (H1)')
			.setDesc('Base font size (px) of the % label for H1 rings.')
			.addSlider((s) =>
				s
					.setLimits(4, 20, 1)
					.setValue(this.plugin.settings.percentFontSize)
					.setDynamicTooltip()
					.onChange(async (v) => {
						this.plugin.settings.percentFontSize = v;
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		new Setting(containerEl)
			.setName('Font size decrease per heading level')
			.setDesc('How many px smaller the label gets for deeper headings.')
			.addSlider((s) =>
				s
					.setLimits(0, 5, 0.5)
					.setValue(this.plugin.settings.percentFontSizeStep)
					.setDynamicTooltip()
					.onChange(async (v) => {
						this.plugin.settings.percentFontSizeStep = v;
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		new Setting(containerEl)
			.setName('Text color')
			.setDesc('Color of the % label. Leave blank to use your theme\'s normal text color.')
			.addColorPicker((cp) =>
				cp
					.setValue(this.plugin.settings.percentColor || '#cccccc')
					.onChange(async (v) => {
						this.plugin.settings.percentColor = v;
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			)
			.addExtraButton((btn) =>
				btn
					.setIcon('reset')
					.setTooltip('Reset to theme default')
					.onClick(async () => {
						this.plugin.settings.percentColor = '';
						await this.plugin.saveSettings();
						this.refreshPreview();
					})
			);

		// ── Heading levels ────────────────────────────────────────────────────
		this.addSection(containerEl, 'Heading levels');

		containerEl.createEl('p', {
			text: 'Toggle each level and optionally override its ring color. Leave color blank to use the global progress color.',
			cls: 'setting-item-description',
		});

		const levels: (keyof DoneutSettings['headingLevels'])[] = [
			'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
		];

		for (const level of levels) {
			new Setting(containerEl)
				.setName(`${level.toUpperCase()}`)
				.addToggle((t) =>
					t
						.setValue(this.plugin.settings.headingLevels[level])
						.onChange(async (v) => {
							this.plugin.settings.headingLevels[level] = v;
							await this.plugin.saveSettings();
						})
				)
				.addColorPicker((cp) =>
					cp
						.setValue(this.plugin.settings.headingColors[level] || '#7c3aed')
						.onChange(async (v) => {
							this.plugin.settings.headingColors[level] = v;
							await this.plugin.saveSettings();
						})
				)
				.addExtraButton((btn) =>
					btn
						.setIcon('reset')
						.setTooltip('Use global progress color')
						.onClick(async () => {
							this.plugin.settings.headingColors[level] = '';
							await this.plugin.saveSettings();
						})
				);
		}

		// ── Reset ─────────────────────────────────────────────────────────────
		this.addSection(containerEl, 'Reset');

		new Setting(containerEl)
			.setName('Reset all settings to defaults')
			.setDesc('This will wipe every customization back to factory defaults.')
			.addButton((btn) =>
				btn
					.setButtonText('Reset to defaults')
					.setWarning()
					.onClick(async () => {
						Object.assign(this.plugin.settings, DEFAULT_SETTINGS);
						await this.plugin.saveSettings();
						this.display(); // re-render the whole tab
					})
			);
	}
}