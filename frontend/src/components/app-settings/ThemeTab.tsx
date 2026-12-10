import { observer } from 'mobx-react-lite';
import { applyAppTheme, DAISY_UI_THEMES, type AppTheme } from '../../utils/appTheme';
import { uiStore } from '../../stores/UIStore';

const ThemeTab = observer(() => {
  const handleThemeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const theme = e.target.value as AppTheme;
    uiStore.setAppSettingsTheme(theme);
    localStorage.setItem('app-theme', theme);
    applyAppTheme(theme);
  };

  const { appSettings } = uiStore;

  return (
    <div>
      {/* Theme Selection */}
      <fieldset className="fieldset w-full max-w-md">
        <legend className="fieldset-legend">Theme</legend>
        <select 
          className="select w-full"
          value={appSettings.currentTheme}
          onChange={handleThemeChange}
        >
          {DAISY_UI_THEMES.map(theme => (
            <option key={theme.value} value={theme.value}>
              {theme.label}
            </option>
          ))}
        </select>
        <p className="label">
          Choose the appearance for the Ordox interface
        </p>
      </fieldset>
    </div>
  );
});

export default ThemeTab;

