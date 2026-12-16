import type { Package, TelescopeResult, TelescopeSourceItem } from '@inkdropapp/types'
import { TelescopeSource } from 'inkdrop'

import { PaletteIcon, ThemeSwatchIcon } from './components/icons'
import { getEnv } from './env'
import { applyTheme, getThemeAppearance } from './theme-switcher'

export const SOURCE_ID = 'themes'

/**
 * A telescope source listing all installed themes, with a palette swatch
 * preview per theme. Applying an item switches `core.theme` to it.
 */
export class TelescopeSourceThemes extends TelescopeSource {
  id = SOURCE_ID
  name = 'Themes'
  description = 'Switch between installed themes'
  defaultAlias = 'h'

  async getItems(): Promise<TelescopeResult> {
    const { themes } = getEnv()
    const activeName = themes.getEnabledThemeName()
    const loaded = [...themes.getLoadedThemes()].sort((a, b) => a.name.localeCompare(b.name))
    const palettes = await Promise.all(loaded.map(theme => themes.getThemePalette(theme.name)))

    return {
      options: loaded.map((theme, index) =>
        this.toItem(theme, palettes[index], theme.name === activeName)
      )
    }
  }

  apply(item: TelescopeSourceItem, action: string): boolean {
    if (action === 'apply') {
      applyTheme(item.id.replace(/^theme:/, ''))
    }
    return true
  }

  getIcon() {
    return <PaletteIcon />
  }

  private toItem(
    theme: Package,
    palette: Record<string, string> | null,
    isActive: boolean
  ): TelescopeSourceItem {
    return {
      id: `theme:${theme.name}`,
      type: 'Theme',
      label: theme.name,
      detail: getThemeAppearance(theme) === 'dark' ? 'Dark' : 'Light',
      icon: () => <ThemeSwatchIcon palette={palette} />,
      accessoryView: isActive
        ? () => <span className="telescope-themes-current">current</span>
        : undefined,
      boost: isActive ? 1 : 0,
      source: this.id,
      actions: [
        {
          type: 'apply',
          label: 'Apply Theme'
        }
      ]
    }
  }
}
