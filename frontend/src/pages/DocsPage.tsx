import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MdMenu, MdClose } from 'react-icons/md';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import Footer from '../components/Footer';

// Import markdown files as raw strings
import gettingStarted from '../../docs/getting-started.md?raw';
import componentsOverview from '../../docs/components-overview.md?raw';
import componentsReference from '../../docs/components-reference.md?raw';
import dataStores from '../../docs/data-stores.md?raw';
import themes from '../../docs/themes.md?raw';
import permissions from '../../docs/permissions.md?raw';
import assets from '../../docs/assets.md?raw';
import aiFeatures from '../../docs/ai-features.md?raw';
import snapshots from '../../docs/snapshots.md?raw';
import deployment from '../../docs/deployment.md?raw';
import consoleDoc from '../../docs/console.md?raw';
import keyboardShortcuts from '../../docs/keyboard-shortcuts.md?raw';
import troubleshooting from '../../docs/troubleshooting.md?raw';

interface DocSection {
  id: string;
  title: string;
  content: string;
}

interface DocCategory {
  title: string;
  sections: DocSection[];
}

const docsContent: Record<string, string> = {
  'getting-started': gettingStarted,
  'components-overview': componentsOverview,
  'components-reference': componentsReference,
  'data-stores': dataStores,
  'themes': themes,
  'permissions': permissions,
  'assets': assets,
  'ai-features': aiFeatures,
  'snapshots': snapshots,
  'deployment': deployment,
  'console': consoleDoc,
  'keyboard-shortcuts': keyboardShortcuts,
  'troubleshooting': troubleshooting,
};

const docsMenu: DocCategory[] = [
  {
    title: 'Getting Started',
    sections: [
      { id: 'getting-started', title: 'Introduction', content: gettingStarted },
    ],
  },
  {
    title: 'Building Your App',
    sections: [
      { id: 'components-overview', title: 'Components', content: componentsOverview },
      { id: 'components-reference', title: 'Component Reference', content: componentsReference },
      { id: 'data-stores', title: 'Data Stores', content: dataStores },
      { id: 'themes', title: 'Themes & Styling', content: themes },
    ],
  },
  {
    title: 'Features',
    sections: [
      { id: 'ai-features', title: 'AI Features', content: aiFeatures },
      { id: 'assets', title: 'Assets & Images', content: assets },
      { id: 'snapshots', title: 'Snapshots', content: snapshots },
      { id: 'permissions', title: 'Sharing & Collaboration', content: permissions },
      { id: 'deployment', title: 'Publishing Your App', content: deployment },
    ],
  },
  {
    title: 'Help',
    sections: [
      { id: 'console', title: 'Console', content: consoleDoc },
      { id: 'keyboard-shortcuts', title: 'Keyboard Shortcuts', content: keyboardShortcuts },
      { id: 'troubleshooting', title: 'Troubleshooting', content: troubleshooting },
    ],
  },
];

const DocsPage = () => {
  const { section } = useParams<{ section?: string }>();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const activeSection = section || 'getting-started';
  const content = docsContent[activeSection] || docsContent['getting-started'];

  // Set dynamic page title based on section
  useEffect(() => {
    const sectionTitle = docsMenu
      .flatMap(category => category.sections)
      .find(s => s.id === activeSection)?.title || 'Documentation';
    document.title = `${sectionTitle} - Ordox Documentation`;
  }, [activeSection]);

  const handleSectionClick = (sectionId: string) => {
    navigate(`/docs/${sectionId}`);
    setIsMobileMenuOpen(false);
    window.scrollTo(0, 0);
  };

  const renderSidebar = () => (
    <div className="w-full h-full overflow-y-auto bg-base-100">
      <div className="p-4 border-b border-base-300 lg:hidden flex items-center justify-between">
        <h2 className="text-lg font-semibold">Documentation</h2>
        <button
          className="btn btn-ghost btn-sm btn-square"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <MdClose size={20} />
        </button>
      </div>
      <div className="menu p-4 w-full">
        {docsMenu.map((category, idx) => (
          <div key={idx} className="mb-4">
            <div className="menu-title text-xs font-semibold text-base-content/70 uppercase tracking-wide mb-2">
              {category.title}
            </div>
            <ul>
              {category.sections.map((item) => (
                <li key={item.id}>
                  <a
                    onClick={() => handleSectionClick(item.id)}
                    className={activeSection === item.id ? 'active bg-primary text-primary-content' : 'cursor-pointer'}
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-base-100 flex flex-col">
      {/* Header */}
      <header className="navbar bg-base-100 border-b border-base-300 sticky top-0 z-40 px-6">
        <div className="navbar-start">
          <button
            className="btn btn-ghost btn-square lg:hidden"
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <MdMenu size={24} />
          </button>
          <Link to="/" className="flex items-center gap-2">
            <img src="/brand/ordox-logo-sm.png" alt="Ordox" className="w-8 h-8" />
            <span className="text-xl font-bold hidden sm:inline">Ordox</span>
          </Link>
        </div>
        <div className="navbar-center">
          <span className="text-sm text-base-content/60">Documentation</span>
        </div>
        <div className="navbar-end">
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Mobile Sidebar (Drawer) */}
        {isMobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="absolute left-0 top-0 bottom-0 w-80 max-w-[85vw] bg-base-100 shadow-xl">
              {renderSidebar()}
            </div>
          </div>
        )}

        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-80 border-r border-base-300 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {renderSidebar()}
        </aside>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-6 py-8">
            <MarkdownRenderer content={content} />
            
            {/* Navigation Footer */}
            <div className="divider my-12"></div>
            <div className="flex justify-between items-center mb-8">
              <div>
                {getPreviousSection(activeSection) && (
                  <button
                    onClick={() => handleSectionClick(getPreviousSection(activeSection)!)}
                    className="btn btn-ghost gap-2"
                  >
                    ← Previous
                  </button>
                )}
              </div>
              <div>
                {getNextSection(activeSection) && (
                  <button
                    onClick={() => handleSectionClick(getNextSection(activeSection)!)}
                    className="btn btn-primary gap-2"
                  >
                    Next →
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      <Footer variant="landing" />
    </div>
  );
};

// Helper functions for navigation
function getPreviousSection(currentSection: string): string | null {
  const allSections = docsMenu.flatMap(category => category.sections.map(s => s.id));
  const currentIndex = allSections.indexOf(currentSection);
  return currentIndex > 0 ? allSections[currentIndex - 1] : null;
}

function getNextSection(currentSection: string): string | null {
  const allSections = docsMenu.flatMap(category => category.sections.map(s => s.id));
  const currentIndex = allSections.indexOf(currentSection);
  return currentIndex < allSections.length - 1 ? allSections[currentIndex + 1] : null;
}

export default DocsPage;

