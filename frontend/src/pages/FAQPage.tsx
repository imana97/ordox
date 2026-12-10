import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { MdArrowBack } from 'react-icons/md';
import Footer from '../components/Footer';
import FAQ from '../components/FAQ';

const FAQPage = () => {
  useEffect(() => {
    document.title = 'FAQ | Ordox - AI That Codes Within Boundaries';
    window.scrollTo(0, 0);
  }, []);

  const faqItems = [
    // Core Differentiator
    {
      question: 'How is this different from other AI code tools?',
      answer: 'Other tools let AI write whatever code it wants - wrong architecture, wrong patterns, hallucinated APIs. Ordox constrains the AI to work within a structured system: predefined components, validated data stores, and a real backend. The AI builds within boundaries, not in the wild.',
    },
    {
      question: 'How is Ordox better than FlutterFlow, Adalo, or Bubble?',
      answer: 'Ordox generates real React Native code (not a proprietary runtime), includes a complete backend per app (Parse Server + MongoDB), and the AI works within boundaries. Unlike competitors, you own your code, can export anytime, and deploy anywhere—including iOS/Android app stores.',
    },
    // Getting Started
    {
      question: 'Do I need coding experience to use Ordox?',
      answer: 'No! Ordox is designed for both non-developers and developers. You can build complete apps visually with drag-and-drop, and optionally dive into TypeScript for advanced customization. Our Ordo AI agent can also help you plan and build through natural conversation.',
    },
    {
      question: 'How do I get started?',
      answer: 'Just sign up (free, no credit card required) and talk to Ordo, our AI co-builder. Ordo will guide you through planning your app—choosing features, screens, and theme. Within minutes, you\'ll have a plan ready to build. You can also jump straight into the visual builder if you prefer.',
    },
    // Ordo AI
    {
      question: 'What is Ordo AI agent?',
      answer: 'Ordo is your AI co-builder that turns conversations into real, working apps. On the landing page, Ordo guides you through planning—choosing app type, features, screens, and theme via interactive cards. Once you\'re in the builder, Ordo can create screens, data stores, and connect everything together. Unlike other AI tools, every action Ordo takes either succeeds completely or tells you exactly what went wrong.',
    },
    {
      question: 'How does Ordo work within boundaries?',
      answer: 'Ordo uses a structured approach: during planning, it collects your requirements through interactive cards (not free-form interpretation). During building, it performs discrete actions—creating a screen, adding a component, connecting a data store—each validated before applying. The AI builds within boundaries, not in the wild.',
    },
    // Pricing & Plans
    {
      question: 'What comes with the free plan?',
      answer: 'The free plan includes 2 apps with unlimited screens, Parse Server + MongoDB backend per app, 100MB cloud storage, Ordo AI agent, AI text and image generation, team collaboration with permissions, and Dokku deployment to custom domains. No credit card required.',
    },
    {
      question: 'Do I need to pay to deploy my app?',
      answer: 'No! Deployment is included in all plans, including free. You can deploy to custom domains via our Dokku integration. For iOS/Android app stores, you\'ll need to export the code and use your own Apple Developer or Google Play accounts.',
    },
    // Technical
    {
      question: 'How does the backend work?',
      answer: 'Each app automatically gets its own Parse Server and MongoDB instance in an isolated Docker container. You get full backend capabilities including user authentication, database, cloud functions, and Parse Dashboard for data management—all configured automatically.',
    },
    {
      question: 'Can I export my app code?',
      answer: 'Yes! You can export production-ready React Native code anytime. The generated code is clean, uses standard libraries (React Native Paper, Expo), and is yours to use however you want. No vendor lock-in.',
    },
    {
      question: 'Can I deploy to iOS and Android app stores?',
      answer: 'Yes! Ordox generates standard Expo/React Native apps. You can export IPA files for iOS App Store and APK files for Google Play Store. You can also deploy instantly to the web with custom domains via our Dokku integration.',
    },
    {
      question: 'What technologies does Ordox use?',
      answer: 'Ordox generates React Native apps using Expo, 30+ React Native Paper components, MobX for state management, and TypeScript. The backend uses Parse Server with MongoDB. You can also create custom components, install npm packages, and version your app with snapshots. All industry-standard technologies you can take anywhere.',
    },
    // Data & Security
    {
      question: 'Is my data secure?',
      answer: 'Yes. Each app\'s backend runs in an isolated Docker container with its own MongoDB database. We use secure connections, role-based access control, and industry-standard security practices. Your data is never shared between apps or users.',
    },
    {
      question: 'Can I collaborate with my team?',
      answer: 'Yes! You can invite team members to your apps with different permission levels (view or edit). Changes sync in real-time. Team collaboration is included in all plans.',
    },
    // Support
    {
      question: 'How do I get help if I\'m stuck?',
      answer: 'Start by talking to Ordo—our AI agent can answer questions and guide you. You can also check our documentation at /docs, or reach out via the feedback option in the app.',
    },
  ];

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
            Start Building
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-6 py-12">
        <article className="max-w-4xl mx-auto">
          {/* Hero */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Frequently Asked Questions</h1>
            <p className="text-lg text-base-content/70 max-w-2xl mx-auto">
              Everything you need to know about Ordox—AI that codes within boundaries.
            </p>
          </div>

          {/* FAQ */}
          <div className="bg-base-100 rounded-lg shadow-lg p-6 md:p-8">
            <FAQ items={faqItems} />
          </div>

          {/* CTA */}
          <div className="text-center mt-12 p-8 bg-gradient-to-r from-cyan-500/10 to-purple-500/10 rounded-lg">
            <h2 className="text-2xl font-semibold mb-4">Still have questions?</h2>
            <p className="text-base-content/70 mb-6">
              Talk to Ordo, our AI co-builder. It's the fastest way to get started.
            </p>
            <Link to="/" className="btn btn-primary">
              Talk to Ordo
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
};

export default FAQPage;

