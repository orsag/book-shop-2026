import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfigurationService, ToastService } from '@service';
import { LucideCheck, LucideMoon, LucideSun } from '@lucide/angular';
import { DAISY_THEMES } from '@store/shared-models';
import {
  NoBtnHoverDirective,
  TooltipDirective,
  RedFocusDirective,
} from '@core';

@Component({
  selector: 'app-theme-picker',
  imports: [
    CommonModule,
    LucideSun,
    LucideMoon,
    LucideCheck,
    TooltipDirective,
    NoBtnHoverDirective,
    RedFocusDirective,
  ],
  templateUrl: './theme-picker.html',
  styleUrl: './theme-picker.css',
})
export class ThemePicker {
  config = inject(ConfigurationService);
  toast = inject(ToastService);

  isChecked = computed(() => this.config.isDarkTheme());
  availableThemes = computed(() => DAISY_THEMES);
  currentTheme = this.config.theme;

  changeTheme(theme: string) {
    this.config.setTheme(theme);
    const capitalized = theme.charAt(0).toUpperCase() + theme.slice(1);
    this.toast.info('Theme changed: ' + capitalized);
  }

  toggleTheme() {
    const newTheme = this.config.isDarkTheme() ? 'light' : 'dark';
    const capitalized = newTheme.charAt(0).toUpperCase() + newTheme.slice(1);
    this.config.setTheme(newTheme);
    this.toast.info('Theme changed: ' + capitalized);
  }
}
