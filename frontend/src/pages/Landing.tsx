import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authStore } from '../stores/AuthStore';
import { parseService } from '../services/ParseService';
import OrdoChat from '../components/ordo/OrdoChat';

interface FeaturedTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  displayImage?: string;
  author: {
    displayName?: string;
    avatar?: string;
  };
}

const faqs = [
  {
    question: 'How is this different from other AI code tools?',
    answer: 'Other tools let AI write whatever code it wants - wrong architecture, wrong patterns, hallucinated APIs. Ordox constrains the AI to work within a structured system: predefined components, validated data stores, and a real backend. The AI builds within boundaries, not in the wild.',
  },
  {
    question: 'Do I need coding experience?',
    answer: 'No. Design screens visually, chat with the AI to add features, and deploy with one click. The AI handles the technical implementation. Developers can also export the code and continue in any IDE.',
  },
  {
    question: 'What do I get?',
    answer: 'React Native + Expo apps for iOS, Android, and web. Each app gets its own containerized backend and database - fully owned by you, scalable, and exportable.',
  },
  {
    question: 'Can I export my code?',
    answer: 'Yes. Push to GitHub or download the full codebase. Standard React Native with no proprietary runtime. Self-host, modify, or hand off to any development team.',
  },
  {
    question: 'Is there a free tier?',
    answer: 'Yes. 2 apps with unlimited screens, dedicated backend and database, 100MB storage, AI agent, team collaboration, one-click deployment. No credit card.',
  },
];

const Landing = observer(() => {
  const navigate = useNavigate();
  const [featuredTemplates, setFeaturedTemplates] = useState<FeaturedTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    document.title = 'Ordox | AI That Codes Within Boundaries';
  }, []);

  // Fetch featured templates
  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        setLoadingTemplates(true);
        const templates = await parseService.getPublicTemplates();
        setFeaturedTemplates(templates.slice(0, 6));
      } catch (error) {
        console.error('Failed to fetch templates:', error);
      } finally {
        setLoadingTemplates(false);
      }
    };
    fetchTemplates();
  }, []);

  const handleLaunchApp = () => {
    if (authStore.isAuthenticated) {
      navigate('/apps');
    } else {
      navigate('/signup');
    }
  };

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header - simplified */}
      <header className="navbar bg-base-100 border-b border-base-300 px-4 lg:px-8">
        <div className="navbar-start">
          <div className="flex items-center gap-2">
            <img
              src="/brand/ordox-logo-sm.png"
              alt="Ordox"
              className="w-8 h-8"
            />
            <span className="font-bold text-xl">Ordox</span>
          </div>
        </div>
        <div className="navbar-end gap-2">
          {authStore.isAuthenticated ? (
            <button onClick={handleLaunchApp} className="btn btn-primary btn-sm">
              Open App
            </button>
          ) : (
            <button onClick={handleLaunchApp} className="btn btn-primary btn-sm">
              Get Started
            </button>
          )}
        </div>
      </header>

      {/* Hero with Ordo Chat */}
      <section className="px-4 lg:px-8" style={{ height: 'calc(100vh - 180px)', minHeight: '500px' }}>
        <div className="max-w-4xl mx-auto h-full flex flex-col py-4">
          {/* Headline */}
          <div className="text-center mb-4">
            <h1 className="text-2xl lg:text-3xl font-bold">
              AI That Codes Within Boundaries
            </h1>
            <p className="text-base-content/60 text-sm mt-1">
              React Native apps built by AI that follows structure, not chaos.
            </p>
          </div>

          {/* Ordo Chat Window */}
          <div className="card bg-base-100 shadow-xl border border-base-300 flex-1 min-h-0">
            <div className="card-body p-0 h-full">
              <OrdoChat embedded />
            </div>
          </div>
        </div>
      </section>

      {/* Templates Section */}
      <section className="py-8 px-4 lg:px-8 bg-base-100">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold">Start from a Template</h2>
              <p className="text-base-content/70 text-sm mt-1">
                Mix and customize community templates
              </p>
            </div>
          </div>

          {loadingTemplates ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg"></span>
            </div>
          ) : featuredTemplates.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredTemplates.map((template) => (
                <div
                  key={template.id}
                  onClick={() => navigate(`/templates/${template.id}`)}
                  className="card bg-base-200 hover:bg-base-300 cursor-pointer transition-colors"
                >
                  {template.displayImage ? (
                    <figure className="h-40">
                      <img
                        src={template.displayImage}
                        alt={template.title}
                        className="w-full h-full object-cover"
                      />
                    </figure>
                  ) : (
                    <figure className="h-40 bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center">
                      <span className="text-4xl opacity-30">{template.title[0]}</span>
                    </figure>
                  )}

                  <div className="card-body p-4">
                    <div className="badge badge-outline badge-sm">{template.category}</div>
                    <h3 className="card-title text-base">{template.title}</h3>
                    {template.description && (
                      <p className="text-sm text-base-content/70 line-clamp-2">
                        {template.description}
                      </p>
                    )}
                    {template.author.displayName && (
                      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-base-300">
                        {template.author.avatar ? (
                          <img
                            src={template.author.avatar}
                            alt={template.author.displayName}
                            className="w-5 h-5 rounded-full"
                          />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-base-300" />
                        )}
                        <span className="text-xs text-base-content/60">
                          {template.author.displayName}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-base-content/50">
              <p>Templates coming soon</p>
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 px-4 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-xl font-bold text-center mb-8">Why Ordox?</h2>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="card bg-base-100">
              <div className="card-body p-5">
                <h3 className="font-semibold">Structured by Design</h3>
                <p className="text-base-content/70 text-sm">
                  AI works within boundaries: predefined components, validated stores, real backend. No hallucinations.
                </p>
              </div>
            </div>
            <div className="card bg-base-100">
              <div className="card-body p-5">
                <h3 className="font-semibold">Own Your Code</h3>
                <p className="text-base-content/70 text-sm">
                  Export React Native + Expo to GitHub. No lock-in, no proprietary runtime.
                </p>
              </div>
            </div>
            <div className="card bg-base-100">
              <div className="card-body p-5">
                <h3 className="font-semibold">Full Stack Included</h3>
                <p className="text-base-content/70 text-sm">
                  Dedicated containerized backend and database. Fully owned, scalable, exportable.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-12 px-4 lg:px-8 bg-base-100">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-xl font-bold text-center mb-8">Frequently Asked Questions</h2>
          <div className="space-y-2">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="collapse collapse-plus bg-base-200 rounded-lg"
              >
                <input
                  type="radio"
                  name="faq-accordion"
                  checked={openFaq === index}
                  onChange={() => setOpenFaq(openFaq === index ? null : index)}
                />
                <div className="collapse-title font-medium text-sm pr-8">
                  {faq.question}
                </div>
                <div className="collapse-content">
                  <p className="text-sm text-base-content/70 pt-0">
                    {faq.answer}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer footer-center p-6 bg-base-200 text-base-content border-t border-base-300">
        <nav className="flex flex-wrap justify-center gap-4">
          <Link to="/docs" className="link link-hover text-sm">Docs</Link>
          <Link to="/about" className="link link-hover text-sm">About</Link>
          <a href="#faq" className="link link-hover text-sm">FAQ</a>
          <Link to="/privacy" className="link link-hover text-sm">Privacy</Link>
          <Link to="/terms" className="link link-hover text-sm">Terms</Link>
        </nav>
        <aside>
          <p className="text-xs text-base-content/50">AI that codes within boundaries.</p>
        </aside>
      </footer>
    </div>
  );
});

export default Landing;
