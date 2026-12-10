import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { MdArrowBack } from 'react-icons/md';
import Footer from '../components/Footer';

const PrivacyPolicyPage = () => {
  useEffect(() => {
    // Set page title for SEO
    document.title = 'Privacy Policy | Ordox - AI That Codes Within Boundaries';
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
          <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>

          <div className="prose prose-sm max-w-none text-base-content space-y-6">
            <p className="text-sm text-base-content/70">
              <strong>Last Updated:</strong> December 9, 2025
            </p>

            <section>
              <h2 className="text-2xl font-semibold mb-3">1. Introduction</h2>
              <p className="text-base-content/80 leading-relaxed">
                Welcome to Ordox ("we," "our," or "us"). This Privacy Policy explains how we collect,
                use, disclose, and safeguard your information when you use our platform. Ordox is AI that codes 
                within boundaries—React Native apps built by AI that follows structure, not chaos. Please read 
                this privacy policy carefully. If you do not agree with the terms of this privacy policy, please 
                do not access the application.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">2. Information We Collect</h2>

              <h3 className="text-xl font-semibold mt-4 mb-2">2.1 Account Information</h3>
              <p className="text-base-content/80 leading-relaxed mb-2">
                When you create an account with email/password or sign in with Google OAuth, we collect:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li>Email address</li>
                <li>Profile avatar (optional, from Google)</li>
                <li>User ID for authentication</li>
              </ul>
              <p className="text-base-content/80 leading-relaxed mt-2">
                We do not store your password in plain text. Authentication is handled securely through our system or Google's OAuth.
              </p>

              <h3 className="text-xl font-semibold mt-4 mb-2">2.2 User Content and Data</h3>
              <p className="text-base-content/80 leading-relaxed mb-2">
                We store the following data on our cloud servers (MongoDB and AWS S3):
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li>Apps and screens you create with component configurations</li>
                <li>Data stores and custom components</li>
                <li>Parse Server and MongoDB configurations per app</li>
                <li>Custom themes and style preferences</li>
                <li>Uploaded assets and images (stored in AWS S3)</li>
                <li>App sharing permissions and collaborator access levels</li>
                <li>AI generation usage statistics (text and image generation counts)</li>
                <li>Ordo AI agent conversation history and tool usage</li>
                <li>App deployment logs and runtime logs</li>
                <li>App snapshots and version history</li>
              </ul>

              <h3 className="text-xl font-semibold mt-4 mb-2">2.3 Usage and Quota Information</h3>
              <p className="text-base-content/80 leading-relaxed mb-2">
                We track the following for plan enforcement:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li>Cloud storage usage (free plan: 100MB limit)</li>
                <li>AI text generation usage (free plan: 300/month via DeepSeek)</li>
                <li>AI image generation usage (free plan: 100/month via Flux)</li>
                <li>Monthly usage reset dates</li>
              </ul>

              <h3 className="text-xl font-semibold mt-4 mb-2">2.4 Automatically Collected Information</h3>
              <p className="text-base-content/80 leading-relaxed mb-2">
                When you access Ordox, we may automatically collect:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li>Browser type and version</li>
                <li>Operating system information</li>
                <li>IP address (for authentication and security)</li>
                <li>Usage patterns and feature interactions</li>
                <li>Error logs and diagnostic information</li>
              </ul>

              <h3 className="text-xl font-semibold mt-4 mb-2">2.5 Local Storage</h3>
              <p className="text-base-content/80 leading-relaxed">
                Ordox uses browser localStorage to store your JWT authentication token and user preferences 
                (theme mode, device selection). Your projects, screens, and Parse Server data are automatically 
                saved to our cloud servers every second when you have edit permissions.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">3. How We Use Your Information</h2>
              <p className="text-base-content/80 leading-relaxed mb-2">
                We use the information we collect for the following purposes:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li>To authenticate you via Google OAuth or email/password and maintain your session</li>
                <li>To provide Parse Server and MongoDB instances for each app</li>
                <li>To provide, operate, and maintain your cloud hosted apps and screens</li>
                <li>To store and sync your designs and logic blocks across devices</li>
                <li>To enforce plan limits (storage, AI usage)</li>
                <li>To enable team collaboration and app sharing</li>
                <li>To power Ordo AI agent for conversational app building</li>
                <li>To proxy AI generation requests to third party services</li>
                <li>To deploy apps to Dokku servers with custom domains</li>
                <li>To store deployment and runtime logs for debugging</li>
                <li>To improve, personalize, and expand our services</li>
                <li>To understand and analyze how you use our application</li>
                <li>To develop new features, products, and services</li>
                <li>To detect, prevent, and address technical issues</li>
                <li>To comply with legal obligations</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">4. Third-Party Services</h2>
              <p className="text-base-content/80 leading-relaxed mb-2">
                Ordox integrates with the following third-party services:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li><strong>Google OAuth:</strong> For secure authentication (no password storage)</li>
                <li><strong>AWS S3:</strong> For cloud storage of uploaded assets</li>
                <li><strong>MongoDB Atlas:</strong> For storing apps, screens, Parse Server data, and user data</li>
                <li><strong>Docker:</strong> For isolated Parse Server and MongoDB instances per app</li>
                <li><strong>Dokku:</strong> For deploying apps to production with custom domains</li>
                <li><strong>GitHub:</strong> For optional code repository integration and push</li>
                <li><strong>AI Services:</strong> For text and image generation and Ordo agent (proxied through our servers)</li>
              </ul>
              <p className="text-base-content/80 leading-relaxed mt-2">
                We do not share your data with third parties for marketing purposes. AI generation requests 
                are proxied through our servers to protect your privacy. Third party AI services do not receive 
                your account information.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">5. Data Security</h2>
              <p className="text-base-content/80 leading-relaxed">
                We implement industry-standard security measures to protect your information:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4 mt-2">
                <li>JWT tokens for secure authentication with 30-day expiry</li>
                <li>HTTPS/SSL encryption for all data transmission</li>
                <li>Secure cloud storage with AWS S3 and MongoDB Atlas</li>
                <li>Permission-based access control for shared apps</li>
                <li>Regular security updates and monitoring</li>
              </ul>
              <p className="text-base-content/80 leading-relaxed mt-3">
                However, no method of transmission over the internet or electronic storage is 100% secure. 
                While we strive to use commercially acceptable means to protect your personal information, 
                we cannot guarantee its absolute security.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">6. Data Retention and Deletion</h2>
              <p className="text-base-content/80 leading-relaxed">
                Your apps, screens, Parse Server data, and assets remain in cloud storage until you delete them. You can delete:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4 mt-2">
                <li>Individual screens and data stores within your apps</li>
                <li>Uploaded assets from S3 storage</li>
                <li>Parse Server data through Parse Dashboard</li>
                <li>Ordo AI agent conversation history</li>
                <li>App snapshots and version history</li>
                <li>Deployed apps from Dokku servers</li>
                <li>Entire apps (owner permission required)</li>
                <li>Your account and all associated data by contacting us</li>
              </ul>
              <p className="text-base-content/80 leading-relaxed mt-2">
                Deleted data is permanently removed from our servers and cannot be recovered.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">7. Your Privacy Rights</h2>
              <p className="text-base-content/80 leading-relaxed mb-2">
                Depending on your location, you may have the following rights:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4">
                <li><strong>Access:</strong> View all your apps, screens, and account data in the application</li>
                <li><strong>Correction:</strong> Update your app names, descriptions, and designs at any time</li>
                <li><strong>Deletion:</strong> Delete apps, screens, assets, or your entire account</li>
                <li><strong>Portability:</strong> Access your designs from any device</li>
                <li><strong>Objection:</strong> Opt out of AI features by not using them (no data sent to AI services)</li>
              </ul>
              <p className="text-base-content/80 leading-relaxed mt-2">
                You can exercise most of these rights directly within the application. For account deletion, 
                please contact us.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">8. Free Plan and Paid Plans</h2>
              <p className="text-base-content/80 leading-relaxed">
                Ordox offers a free plan with no credit card required. The free plan includes:
              </p>
              <ul className="list-disc list-inside space-y-1 text-base-content/80 ml-4 mt-2">
                <li>2 apps with unlimited screens</li>
                <li>Parse Server and MongoDB per app</li>
                <li>100MB cloud storage for assets</li>
                <li>Ordo AI agent for conversational app building</li>
                <li>AI text and image generation</li>
                <li>Team collaboration with permissions</li>
                <li>Dokku deployment with custom domains</li>
                <li>Deploy to web, iOS, and Android</li>
              </ul>
              <p className="text-base-content/80 leading-relaxed mt-2">
                Paid plans with increased limits are coming soon. We will notify you before implementing 
                any billing features.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3">9. Contact Us</h2>
              <p className="text-base-content/80 leading-relaxed">
                If you have any questions about this Privacy Policy, please contact us:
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

export default PrivacyPolicyPage;

