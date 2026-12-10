import { observer } from 'mobx-react-lite';
import { componentStore } from '../stores/ComponentStore';
import { themeStore } from '../stores/ThemeStore';

const MobilePreview = observer(() => {
  // Get theme background color
  const theme = themeStore.activeTheme;
  const backgroundColor = theme.colors.background;
  
  // Get active screen route
  const activeRoute = componentStore.activeScreen?.route || '/';
  
  // Construct iframe URL with the active screen's route
  const iframeUrl = componentStore.appUrl 
    ? `${componentStore.appUrl}:19007${activeRoute}`
    : null;

  return (
    <div 
      style={{ 
        height: '100vh',
        width: '100vw',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'auto',
        backgroundColor: backgroundColor,
      }}
    >
      {!iframeUrl ? (
        <div className="flex items-center justify-center h-full">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : (
        <iframe
          key={activeRoute}
          src={iframeUrl}
          title="Mobile App Preview"
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin"
        />
      )}
    </div>
  );
});

export default MobilePreview;

