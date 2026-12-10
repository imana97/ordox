import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MdArrowBack, MdRocketLaunch, MdPerson, MdCalendarToday, MdLabel } from 'react-icons/md';
import { parseService } from '../services/ParseService';
import { authStore } from '../stores/AuthStore';

interface TemplateDetails {
  id: string;
  title: string;
  description: string;
  keywords: string[];
  category: string;
  displayImage?: string;
  version: number;
  author: {
    id: string;
    displayName?: string;
    avatar?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const TemplateDetailPage = observer(() => {
  const { templateId } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<TemplateDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!templateId) return;

    const loadTemplate = async () => {
      try {
        setLoading(true);
        setError(null);
        const { template: data } = await parseService.getTemplate(templateId);
        setTemplate(data);
      } catch (err: any) {
        console.error('Failed to load template:', err);
        setError(err.message || 'Template not found');
      } finally {
        setLoading(false);
      }
    };

    loadTemplate();
  }, [templateId]);

  const handleMix = () => {
    if (!authStore.isAuthenticated) {
      // Store template ID and redirect to login
      sessionStorage.setItem('pendingTemplateId', templateId!);
      navigate('/login');
      return;
    }

    // Navigate to apps page with template param
    navigate(`/apps?templateId=${templateId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (error || !template) {
    return (
      <div className="min-h-screen bg-base-200">
        <header className="navbar bg-base-100 border-b border-base-300 px-6">
          <div className="navbar-start">
            <Link to="/" className="btn btn-ghost gap-2">
              <MdArrowBack size={20} />
              Back
            </Link>
          </div>
        </header>
        <div className="container max-w-4xl mx-auto px-6 py-12">
          <div className="card bg-base-100 shadow-lg">
            <div className="card-body text-center py-12">
              <h2 className="text-xl font-semibold mb-2">Template Not Found</h2>
              <p className="text-base-content/70 mb-4">{error || 'This template may have been removed or is not yet approved.'}</p>
              <Link to="/" className="btn btn-primary">
                Browse Templates
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header */}
      <header className="navbar bg-base-100 border-b border-base-300 px-6">
        <div className="navbar-start">
          <Link to="/" className="btn btn-ghost gap-2">
            <MdArrowBack size={20} />
            Back to Templates
          </Link>
        </div>
        <div className="navbar-end">
          <button className="btn btn-primary gap-2" onClick={handleMix}>
            <MdRocketLaunch size={18} />
            Mix This Template
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="container max-w-4xl mx-auto px-6 py-8">
        {/* Hero Section */}
        <div className="card bg-base-100 shadow-lg overflow-hidden mb-6">
          {/* Display Image */}
          {template.displayImage ? (
            <figure className="h-64 bg-base-300">
              <img
                src={template.displayImage}
                alt={template.title}
                className="w-full h-full object-cover"
              />
            </figure>
          ) : (
            <div className="h-64 bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center">
              <span className="text-6xl opacity-30">{template.title[0]}</span>
            </div>
          )}

          <div className="card-body">
            {/* Category Badge */}
            <div className="flex items-center gap-2 mb-2">
              <span className="badge badge-primary">{template.category}</span>
              <span className="text-sm text-base-content/50">v{template.version}</span>
            </div>

            {/* Title */}
            <h1 className="text-3xl font-bold mb-2">{template.title}</h1>

            {/* Author & Date */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-base-content/70 mb-4">
              <div className="flex items-center gap-2">
                {template.author.avatar ? (
                  <img
                    src={template.author.avatar}
                    alt={template.author.displayName}
                    className="w-6 h-6 rounded-full"
                  />
                ) : (
                  <MdPerson size={18} />
                )}
                <span>{template.author.displayName || 'Anonymous'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MdCalendarToday size={16} />
                <span>Updated {formatDate(template.updatedAt)}</span>
              </div>
            </div>

            {/* Description */}
            {template.description && (
              <p className="text-base-content/80 mb-4">{template.description}</p>
            )}

            {/* Keywords */}
            {template.keywords && template.keywords.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <MdLabel size={18} className="text-base-content/50" />
                {template.keywords.map((keyword, index) => (
                  <span key={index} className="badge badge-outline badge-sm">
                    {keyword}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Call to Action */}
        <div className="card bg-gradient-to-r from-primary/10 to-secondary/10 border border-primary/20">
          <div className="card-body text-center">
            <h3 className="text-xl font-semibold mb-2">Ready to build with this template?</h3>
            <p className="text-base-content/70 mb-4">
              Create your own app based on this template and customize it however you want.
            </p>
            <button className="btn btn-primary btn-lg gap-2 mx-auto" onClick={handleMix}>
              <MdRocketLaunch size={20} />
              Mix This Template
            </button>
            {!authStore.isAuthenticated && (
              <p className="text-sm text-base-content/50 mt-2">
                You'll need to sign in to create an app
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

export default TemplateDetailPage;

