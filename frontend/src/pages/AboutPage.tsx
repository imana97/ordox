import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { MdArrowBack } from 'react-icons/md';
import Footer from '../components/Footer';

const AboutPage = () => {
  useEffect(() => {
    // Set page title for SEO
    document.title = 'About Ordox | AI That Codes Within Boundaries';
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header */}
      <header className="navbar bg-base-100 border-b border-base-300 sticky top-0 z-50 px-6">
        <div className="navbar-start">
          <Link to="/" className="btn btn-ghost btn-sm gap-2">
            <MdArrowBack size={20} />
            Back to Home
          </Link>
        </div>
        <div className="navbar-end">
          <Link to="/apps" className="btn btn-primary btn-sm">
            Launch App
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-6 py-12">
        <article className="max-w-4xl mx-auto bg-base-100 rounded-lg shadow-lg p-8 md:p-12">
          <h1 className="text-4xl font-bold mb-8">About Ordox</h1>

          <div className="space-y-8">
            {/* Introduction */}
            <section>
              <p className="text-lg text-base-content/80 leading-relaxed mb-4">
                <strong className="text-base-content">Ordox is AI that codes within boundaries.</strong> Other AI tools let the AI 
                write whatever code it wants—wrong architecture, wrong patterns, hallucinated APIs. Ordox constrains the AI to work 
                within a structured system: predefined components, validated data stores, and a real backend. The AI builds within 
                boundaries, not in the wild.
              </p>
              <p className="text-lg text-base-content/80 leading-relaxed">
                Build complete apps with backend, database, and user management, all in your browser. Deploy to custom 
                domains with one click. Every app gets its own Parse Server + MongoDB in an isolated container—no setup required.
              </p>
            </section>

            <div className="divider"></div>

            {/* What Makes Ordox Different */}
            <section>
              <h2 className="text-2xl font-semibold mb-4">What Makes Ordox Different</h2>
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="text-primary font-bold">•</div>
                  <div>
                    <strong className="text-base-content">Structured by Design:</strong>
                    <span className="text-base-content/80"> AI works within boundaries: predefined components, validated stores, real backend. No hallucinations.</span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary font-bold">•</div>
                  <div>
                    <strong className="text-base-content">Full Stack Included:</strong>
                    <span className="text-base-content/80"> Dedicated containerized backend and database per app. Fully owned, scalable, exportable.</span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary font-bold">•</div>
                  <div>
                    <strong className="text-base-content">Ordo AI Agent:</strong>
                    <span className="text-base-content/80"> Conversational AI co-builder that turns ideas into real apps through guided planning</span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary font-bold">•</div>
                  <div>
                    <strong className="text-base-content">Own Your Code:</strong>
                    <span className="text-base-content/80"> Export React Native + Expo to GitHub. No lock-in, no proprietary runtime.</span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary font-bold">•</div>
                  <div>
                    <strong className="text-base-content">Deploy Everywhere:</strong>
                    <span className="text-base-content/80"> One-click deployment to Dokku with custom domains, plus IPA/APK export for app stores</span>
                  </div>
                </div>
              </div>
            </section>

            <div className="divider"></div>

            {/* Features */}
            <section>
              <h2 className="text-2xl font-semibold mb-4">Complete Feature Set</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Parse Server + MongoDB per app</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Parse Dashboard for data management</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">MobX data stores with TypeScript</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">30+ React Native Paper components</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Expo integration for iOS, Android, Web</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Ordo AI agent for conversational app building</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Visual device frames (iPhone, iPad)</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Material Design 3 theming</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">AI powered style and image generation</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Dokku deployment with custom domains</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Team collaboration with permissions</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">App versioning with snapshots</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Custom components and npm packages</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Cloud storage and auto save</span>
                </div>
                <div className="flex gap-3">
                  <div className="text-primary">•</div>
                  <span className="text-base-content/80">Production ready code export</span>
                </div>
              </div>
            </section>

            <div className="divider"></div>

            {/* Who It's For */}
            <section>
              <h2 className="text-2xl font-semibold mb-4">Who Ordox Is For</h2>
              <div className="space-y-3">
                <p className="text-base-content/80">
                  <strong className="text-base-content">Solo Entrepreneurs:</strong> Build your MVP without technical skills or expensive developers
                </p>
                <p className="text-base-content/80">
                  <strong className="text-base-content">Startup Founders:</strong> Rapidly prototype and iterate on your app ideas
                </p>
                <p className="text-base-content/80">
                  <strong className="text-base-content">Small Teams:</strong> Collaborate on app development with visual tools everyone understands
                </p>
                <p className="text-base-content/80">
                  <strong className="text-base-content">Developers:</strong> Skip the boilerplate and focus on what makes your app unique
                </p>
              </div>
            </section>

            <div className="divider"></div>

            {/* Company */}
            <section>
              <h2 className="text-2xl font-semibold mb-4">Company</h2>
              <p className="text-base-content/80 mb-4 leading-relaxed">
                Ordox is built by{' '}
                <strong className="text-base-content">SilverGrid Technologies LLC</strong>, 
                a company dedicated to creating innovative tools that empower people to build software without barriers.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to="/privacy" className="btn btn-outline">
                  Privacy Policy
                </Link>
                <Link to="/terms" className="btn btn-outline">
                  Terms of Service
                </Link>
              </div>
            </section>

            <div className="divider"></div>

            {/* CTA */}
            <section className="text-center py-8">
              <h2 className="text-2xl font-semibold mb-4">Ready to Build Within Boundaries?</h2>
              <p className="text-base-content/70 mb-6">
                Create your first app in under 2 minutes. Backend, database, deployment—all included.
              </p>
              <Link to="/apps" className="btn btn-primary btn-lg">
                Start Building Now
              </Link>
            </section>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
};

export default AboutPage;

