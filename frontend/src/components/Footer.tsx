import { Link } from 'react-router-dom';

interface FooterProps {
  variant?: 'landing' | 'default';
}

const Footer = ({ variant = 'default' }: FooterProps) => {
  return (
    <>
      <footer className="footer footer-center p-6 sm:p-10 bg-base-100 text-base-content border-t border-base-300 mt-12">
        <nav>
          <div className="grid grid-flow-row sm:grid-flow-col gap-3 sm:gap-4 text-xs sm:text-sm">
            {variant === 'landing' && (
              <Link to="/about" className="link link-hover">
                About
              </Link>
            )}
            <Link to="/faq" className="link link-hover">
              FAQ
            </Link>
            <Link to="/privacy" className="link link-hover">
              Privacy Policy
            </Link>
            <Link to="/terms" className="link link-hover">
              Terms of Service
            </Link>
            {variant === 'default' && (
              <Link to="/" className="link link-hover">
                Home
              </Link>
            )}
          </div>
        </nav>
      </footer>
      <div className="bg-base-100 text-center py-4 border-t border-base-300">
        <p className="text-xs text-base-content/60">
          © {new Date().getFullYear()} SilverGrid Technologies LLC. All rights reserved.
        </p>
      </div>
    </>
  );
};

export default Footer;

