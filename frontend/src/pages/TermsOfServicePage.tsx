import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { MdArrowBack } from 'react-icons/md';
import Footer from '../components/Footer';

const TermsOfServicePage = () => {
  useEffect(() => {
    // Set page title for SEO
    document.title = 'Terms of Service | Ordox - AI That Codes Within Boundaries';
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
          <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>

          <div className="prose prose-sm max-w-none text-base-content space-y-6">
            <p className="text-sm text-base-content/70">
              <strong>Last Updated:</strong> December 9, 2025
            </p>

            <section>
              <h2 className="text-2xl font-semibold mb-3">1. Agreement to Terms</h2>
              <p className="text-base-content/80 leading-relaxed">
                These Terms of Service ("Terms") constitute a legally binding agreement between you and
                SilverGrid Technologies LLC ("Company," "we," "our," or "us") concerning your access to and
                use of Ordox ("Application," "Service," or "Software"). By accessing or using Ordox,
                you agree to be bound by these Terms. If you do not agree with any part of these Terms,
                you must not use the Application.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">2. Description of Service</h2>
              <p className="text-base-content/80 leading-relaxed">
                Ordox is AI that codes within boundaries—a visual builder for professional native mobile 
                applications. Unlike traditional AI tools that let AI write whatever code it wants, Ordox 
                constrains the AI to work within a structured system: predefined components, validated data 
                stores, and a real backend. The Service allows users to design mobile application interfaces 
                with drag and drop, build app logic with TypeScript data stores, use Ordo AI agent for 
                conversational app planning and building, and deploy complete apps with backend infrastructure 
                to custom domains. Each app includes its own Parse Server and MongoDB instance in an isolated 
                Docker container. All data is stored on our cloud servers (MongoDB and AWS S3) and synced 
                across your devices.
              </p>
              <p className="text-base-content/80 leading-relaxed mt-2">
                We reserve the right to modify, suspend, or discontinue any aspect of the Service at any 
                time with reasonable notice.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">3. Account Registration and Authentication</h2>
              <p className="text-base-content/80 leading-relaxed">
                To use Ordox, you may create an account using email and password, or sign in with your Google 
                account using OAuth 2.0. When using Google OAuth, you authorize us to access your email and 
                profile information. We do not store your Google password or account password in plain text.
              </p>
              <p className="text-base-content/80 leading-relaxed mt-2">
                You are responsible for maintaining the security of your account credentials. Any actions taken 
                through your account are your responsibility.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">4. License and Restrictions</h2>

              <h3 className="text-xl font-semibold mt-4 mb-2">4.1 License Grant</h3>
              <p className="text-base-content/80 leading-relaxed">
                Subject to your compliance with these Terms and applicable plan limits, we grant you a 
                limited, non-exclusive, non-transferable, revocable license to use Ordox for your personal 
                or commercial purposes.
              </p>

              <h3 className="text-xl font-semibold mt-4 mb-2">4.2 Restrictions</h3>
              <p className="text-base-content/80 leading-relaxed mb-2">
                You agree not to:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li>Copy, modify, or create derivative works of the Application</li>
                <li>Reverse engineer, decompile, or disassemble the Application</li>
                <li>Use the Application for any illegal or unauthorized purpose</li>
                <li>Attempt to gain unauthorized access to any part of the Service</li>
                <li>Interfere with or disrupt the integrity or performance of the Service</li>
                <li>Exceed plan limits through automated means or abuse</li>
                <li>Share your account credentials with others</li>
                <li>Upload malicious content or copyrighted material without authorization</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">5. User Content and Data</h2>

              <h3 className="text-xl font-semibold mt-4 mb-2">5.1 Ownership</h3>
              <p className="text-base-content/80 leading-relaxed">
                You retain all rights to the apps, screens, component designs, data stores, themes, 
                configurations, Parse Server data, uploaded assets, and other content you create using Ordox 
                ("User Content"). We do not claim ownership of your User Content.
              </p>

              <h3 className="text-xl font-semibold mt-4 mb-2">5.2 Storage and Backup</h3>
              <p className="text-base-content/80 leading-relaxed">
                Your User Content is stored on our cloud servers and automatically saved. While we implement 
                regular backups, you are responsible for maintaining your own backups of critical data. We 
                are not liable for any loss of data.
              </p>

              <h3 className="text-xl font-semibold mt-4 mb-2">5.3 Your Content</h3>
              <p className="text-base-content/80 leading-relaxed">
                All designs, components, and assets you create remain your property. You may use,
                modify, and distribute your content without restriction, subject to the licenses of any third-party
                libraries (such as React Native Paper) that your content may depend on.
              </p>

              <h3 className="text-xl font-semibold mt-4 mb-2">5.4 Sharing and Collaboration</h3>
              <p className="text-base-content/80 leading-relaxed">
                When you share an app with collaborators, you grant them access based on the permission 
                level you assign (view or edit). You are responsible for managing access to your apps.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">6. Free Plan and Usage Limits</h2>
              <p className="text-base-content/80 leading-relaxed">
                Ordox offers a free plan with the following limits:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4 mt-2">
                <li>2 apps with unlimited screens</li>
                <li>Parse Server and MongoDB per app in isolated Docker containers</li>
                <li>100MB cloud storage for assets</li>
                <li>Ordo AI agent for conversational app building</li>
                <li>AI text and image generation</li>
                <li>Team collaboration with permissions</li>
                <li>Dokku deployment with custom domains</li>
                <li>GitHub integration for code repository push</li>
                <li>IPA and APK export for app stores</li>
              </ul>
              <p className="text-base-content/80 leading-relaxed mt-2">
                No credit card is required for the free plan. We reserve the 
                right to modify plan limits with reasonable notice.
              </p>
              <p className="text-base-content/80 leading-relaxed mt-2">
                Paid plans with increased limits may be introduced in the future. We will provide advance 
                notice before implementing any billing features.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">7. AI Features and Backend Services</h2>
              <p className="text-base-content/80 leading-relaxed">
                Ordox includes the following features:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4 mt-2">
                <li><strong>Parse Server:</strong> Automatic backend setup per app with MongoDB database</li>
                <li><strong>Parse Dashboard:</strong> Direct access to manage your app data</li>
                <li><strong>Data Stores:</strong> MobX stores with TypeScript for app logic</li>
                <li><strong>Ordo AI Agent:</strong> Conversational AI assistant for building apps through natural language</li>
                <li><strong>AI Assistance:</strong> Text and image generation for styles and assets</li>
                <li><strong>Dokku Deployment:</strong> One-click deployment to production with custom domains</li>
                <li><strong>GitHub Integration:</strong> Push generated code to your GitHub repositories</li>
              </ul>
              <p className="text-base-content/80 leading-relaxed mt-2">
                AI requests (including Ordo agent conversations) are proxied through our servers for security. 
                AI generated content is provided as is and may require review and modification. You are responsible 
                for ensuring AI generated content meets your requirements and does not infringe on any rights.
              </p>
              <p className="text-base-content/80 leading-relaxed mt-2">
                <strong>Deployment Responsibility:</strong> When you deploy apps to Dokku servers with custom domains, 
                you are responsible for the content and functionality of your deployed apps. We provide the infrastructure 
                but are not liable for how you use it. Deployed apps must comply with all applicable laws.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">8. Disclaimer of Warranties</h2>
              <p className="text-base-content/80 leading-relaxed mb-3">
                THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND,
                EITHER EXPRESS OR IMPLIED. We do not warrant that:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li>The Service will be uninterrupted, secure, or error free</li>
                <li>The generated code or data store logic will be free from bugs or suitable for production use</li>
                <li>AI generated content (including Ordo agent responses) will be accurate or appropriate</li>
                <li>Parse Server, Dokku deployment, or backend services will never experience downtime</li>
                <li>Your data will never be lost (maintain your own backups and use snapshots)</li>
                <li>Deployed apps will remain accessible indefinitely</li>
              </ul>
              <p className="text-base-content/80 leading-relaxed mt-2">
                You are solely responsible for testing and validating any code, logic, or content generated using Ordox.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">9. Limitation of Liability</h2>
              <p className="text-base-content/80 leading-relaxed mb-3">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL SILVERGRID TECHNOLOGIES LLC BE LIABLE FOR:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li>Any indirect, incidental, special, consequential, or punitive damages</li>
                <li>Loss of profits, revenue, data, use, or goodwill</li>
                <li>Any damages resulting from your use or inability to use the Service</li>
                <li>Any damages resulting from unauthorized access to your data</li>
                <li>Any damages resulting from third-party services (Google, GitHub, AWS, Dokku, AI providers)</li>
                <li>Loss of data due to deletion, server issues, or service discontinuation</li>
                <li>Any issues with deployed apps, including downtime, security breaches, or data loss</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">10. Termination</h2>
              <p className="text-base-content/80 leading-relaxed">
                You may terminate your account at any time by contacting us. We reserve the right to 
                suspend or terminate your access to the Service if you violate these Terms or exceed 
                usage limits through abuse.
              </p>
              <p className="text-base-content/80 leading-relaxed mt-2">
                Upon termination, your access to the Service will cease, and your data may be deleted 
                after a reasonable grace period.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">11. Governing Law</h2>
              <p className="text-base-content/80 leading-relaxed">
                These Terms shall be governed by and construed in accordance with the laws of the
                jurisdiction in which SilverGrid Technologies LLC is registered, without regard to its
                conflict of law provisions.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">12. Changes to Terms</h2>
              <p className="text-base-content/80 leading-relaxed">
                We reserve the right to modify these Terms at any time. We will provide notice of 
                material changes through the Service or via email. Your continued use of the Service 
                after changes become effective constitutes acceptance of the revised Terms.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">13. Contact Information</h2>
              <p className="text-base-content/80 leading-relaxed">
                If you have any questions about these Terms of Service, please contact us:
              </p>
              <div className="mt-3 p-4 bg-base-200 rounded-lg">
                <p className="text-base-content/80">
                  <strong>SilverGrid Technologies LLC</strong><br />
                  Email: support@ordox.dev
                </p>
              </div>
            </section>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
};

export default TermsOfServicePage;

