import { App, PluginSettingTab, Setting } from 'obsidian';
import Doneut from './main';

export interface DoneutSettings {
	mySetting: string;
}

export const DEFAULT_SETTINGS: DoneutSettings = {
	mySetting: 'default',
};

export class SampleSettingTab extends PluginSettingTab {
	plugin: Doneut;

	constructor(app: App, plugin: Doneut) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();


	}
}
