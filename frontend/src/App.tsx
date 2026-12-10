import { observer } from 'mobx-react-lite';
import { PaperProvider } from 'react-native-paper';
import { Platform } from 'react-native';
import { Routes, Route } from 'react-router-dom';
import { themeStore } from './stores/ThemeStore';
import { ProtectedRoute } from './components/ProtectedRoute';
import ContainerGuard from './components/ContainerGuard';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import AuthCallbackPage from './pages/AuthCallbackPage';
import SignUpPage from './pages/SignUpPage';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AppsPage from './pages/AppsPage';
import GlobalSettingsPage from './pages/GlobalSettingsPage';
import AppSettingsPage from './pages/AppSettingsPage';
import AppResourcesPage from './pages/AppResourcesPage';
import AgentUsagePage from './pages/AgentUsagePage';
import AboutPage from './pages/AboutPage';
import FAQPage from './pages/FAQPage';
import PrivacyPolicyPage from './pages/PrivacyPolicyPage';
import TermsOfServicePage from './pages/TermsOfServicePage';
import DocsPage from './pages/DocsPage';
import { CompleteProfilePage } from './pages/CompleteProfilePage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import TemplateDetailPage from './pages/TemplateDetailPage';
import WireframePage from './pages/WireframePage';
import MaterialDesignIconsFont from '@react-native-vector-icons/material-design-icons/fonts/MaterialDesignIcons.ttf';
import { MaterialIcon } from './components/MaterialIcon';

const App = observer(() => {
  // Configure Paper Provider settings for web
  const paperSettings = Platform.OS === 'web' ? {
    icon: (props: any) => <MaterialIcon name={props.name} size={props.size} color={props.color} />
  } : undefined;

  return (
    <PaperProvider theme={themeStore.activeTheme as any} settings={paperSettings}>
      <>
        {Platform.OS === 'web' ? (
          <style type="text/css">{`
            @font-face {
              font-family: 'MaterialDesignIcons';
              src: url(${MaterialDesignIconsFont}) format('truetype');
            }
          `}</style>
        ) : null}
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
          <Route path="/complete-profile" element={<ProtectedRoute skipEmailCheck><CompleteProfilePage /></ProtectedRoute>} />
          <Route path="/verify-email" element={<ProtectedRoute skipEmailCheck><VerifyEmailPage /></ProtectedRoute>} />
          <Route path="/apps" element={<ProtectedRoute><AppsPage /></ProtectedRoute>} />
          <Route path="/apps/:appId" element={<ProtectedRoute><ContainerGuard><Dashboard /></ContainerGuard></ProtectedRoute>} />
          <Route path="/apps/:appId/settings" element={<ProtectedRoute><ContainerGuard><AppSettingsPage /></ContainerGuard></ProtectedRoute>} />
          <Route path="/apps/:appId/settings/:tab" element={<ProtectedRoute><ContainerGuard><AppSettingsPage /></ContainerGuard></ProtectedRoute>} />
          <Route path="/apps/:appId/resources" element={<ProtectedRoute><ContainerGuard><AppResourcesPage /></ContainerGuard></ProtectedRoute>} />
          <Route path="/apps/:appId/wireframe" element={<ProtectedRoute><ContainerGuard><WireframePage /></ContainerGuard></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><GlobalSettingsPage /></ProtectedRoute>} />
          <Route path="/agent-usage" element={<ProtectedRoute><AgentUsagePage /></ProtectedRoute>} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/docs/:section" element={<DocsPage />} />
          <Route path="/templates/:templateId" element={<TemplateDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfServicePage />} />
        </Routes>
      </>
    </PaperProvider>
  );
});

export default App;
