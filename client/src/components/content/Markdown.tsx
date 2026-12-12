import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router';

/**
 * Безопасно визуализиране на markdown съдържание от администрацията.
 * react-markdown не изпълнява суров HTML (skipHtml) — защита от XSS.
 */
export default function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-studio">
      <ReactMarkdown
        skipHtml
        components={{
          a: ({ href = '', children: c }) =>
            href.startsWith('/') ? (
              <Link to={href}>{c}</Link>
            ) : (
              <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                {c}
              </a>
            ),
          img: ({ src, alt }) =>
            typeof src === 'string' && src.startsWith('/images/') ? (
              <img src={src} alt={alt ?? ''} loading="lazy" className="rounded-2xl" />
            ) : null,
          h1: ({ children: c }) => <h2>{c}</h2>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
