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
	includeSubheadings: boolean;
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
	includeSubheadings: true,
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

	const svg = createSvg('svg', {
		attr: {
			width: String(size),
			height: String(size),
			viewBox: `0 0 ${size} ${size}`,
		},
	});

	const bg = createSvg('circle', {
		attr: {
			cx: String(size / 2),
			cy: String(size / 2),
			r: String(radius),
			fill: 'none',
			stroke: trackColor,
			'stroke-width': String(sw),
		},
	});

	const fg = createSvg('circle', {
		attr: {
			cx: String(size / 2),
			cy: String(size / 2),
			r: String(radius),
			fill: 'none',
			stroke: progressColor,
			'stroke-width': String(sw),
			'stroke-dasharray': String(circumference),
			'stroke-dashoffset': String(offset),
			'stroke-linecap': settings.linecap,
			transform: `rotate(-90 ${size / 2} ${size / 2})`,
		},
	});

	svg.appendChild(bg);
	svg.appendChild(fg);

	if (settings.showPercentText) {
		const text = createSvg('text', {
			attr: {
				x: '50%',
				y: '50%',
				'text-anchor': 'middle',
				'dominant-baseline': 'central',
				'font-size': String(settings.percentFontSize),
				fill: textColor,
				'font-weight': 'bold',
			},
		});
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

	// Allows Obsidian (v1.13+) to index these settings in the settings search.
	getSettingDefinitions() {
		return [];
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		// ── Live preview ──────────────────────────────────────────────────────
		const previewWrap = containerEl.createDiv({ cls: 'doneut-settings-preview' });
		previewWrap.createSpan({ text: 'Preview: ' });
		this.previewEl = previewWrap.createSpan({ cls: 'doneut-settings-preview-ring' });
		this.refreshPreview();

		// ── General settings (no heading — avoids prohibited 'General' heading) ─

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

		new Setting(containerEl)
			.setName('Include subheading checkboxes')
			.setDesc('Count checkboxes under nested subheadings toward parent heading progress.')
			.addToggle((t) =>
				t.setValue(this.plugin.settings.includeSubheadings).onChange(async (v) => {
					this.plugin.settings.includeSubheadings = v;
					await this.plugin.saveSettings();
				})
			);

		// ── Ring appearance ───────────────────────────────────────────────────
		new Setting(containerEl).setName('Ring appearance').setHeading();

		new Setting(containerEl)
			.setName('Base ring size (h1)')
			.setDesc('Diameter in px for an h1 ring. Shrinks for deeper headings.')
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
			.setName('Stroke width (h1)')
			.setDesc('Ring stroke thickness in px for h1.')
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
			.setDesc("Background ring color. Hit the reset button to use your theme's border color.")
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
			.setDesc("Foreground ring / fill color. Hit the reset button to use your theme's accent color.")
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
			.setDesc("Shape of the progress arc's ends.")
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
		new Setting(containerEl).setName('Percentage text').setHeading();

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
			.setName('Font size (h1)')
			.setDesc('Base font size (px) of the % label for h1 rings.')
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
			.setDesc("Color of the % label. Hit the reset button to use your theme's normal text color.")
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
		new Setting(containerEl).setName('Heading levels').setHeading();

		new Setting(containerEl)
			.setName('Heading level visibility and colors')
			.setDesc('Toggle each level and optionally override its ring color. Hit reset to fall back to the global progress color.');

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
		new Setting(containerEl).setName('Reset').setHeading();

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