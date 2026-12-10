import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { useNavigate } from 'react-router-dom';
import 'highlight.js/styles/github-dark.css';

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer = ({ content }: MarkdownRendererProps) => {
  const navigate = useNavigate();

  const handleInternalLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    // Check if it's an internal doc link (not starting with http/https and not an anchor)
    if (!href.startsWith('http') && !href.startsWith('#')) {
      e.preventDefault();
      // Remove any .md extension and navigate to /docs/{section}
      const section = href.replace(/\.md$/, '').split('#')[0];
      navigate(`/docs/${section}`);
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="markdown-content prose prose-lg max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-4xl font-bold mb-6 mt-8 text-base-content border-b border-base-300 pb-4">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-3xl font-bold mb-4 mt-8 text-base-content">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-2xl font-semibold mb-3 mt-6 text-base-content">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-xl font-semibold mb-2 mt-4 text-base-content">
              {children}
            </h4>
          ),
          h5: ({ children }) => (
            <h5 className="text-lg font-semibold mb-2 mt-3 text-base-content">
              {children}
            </h5>
          ),
          p: ({ children }) => (
            <p className="mb-4 text-base-content/80 leading-relaxed">
              {children}
            </p>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              className="link link-primary"
              onClick={(e) => href && handleInternalLink(e, href)}
              target={href?.startsWith('http') ? '_blank' : undefined}
              rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
            >
              {children}
            </a>
          ),
          ul: ({ children }) => (
            <ul className="list-disc list-inside mb-4 space-y-2 text-base-content/80">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-inside mb-4 space-y-2 text-base-content/80">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="ml-4">{children}</li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-primary pl-4 italic my-4 text-base-content/70">
              {children}
            </blockquote>
          ),
          code: ({ className, children }) => {
            const isInline = !className;
            if (isInline) {
              return (
                <code className="bg-base-200 text-primary px-1.5 py-0.5 rounded text-sm font-mono">
                  {children}
                </code>
              );
            }
            return (
              <code className={className}>
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="bg-base-300 rounded-lg p-4 overflow-x-auto mb-4 text-sm">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-6">
              <table className="table table-zebra w-full">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-base-200">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="text-left font-semibold text-base-content">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="text-base-content/80">
              {children}
            </td>
          ),
          hr: () => (
            <hr className="divider my-8" />
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-base-content">
              {children}
            </strong>
          ),
          em: ({ children }) => (
            <em className="italic text-base-content">
              {children}
            </em>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

