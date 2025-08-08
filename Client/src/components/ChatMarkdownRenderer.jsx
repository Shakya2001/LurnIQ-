import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import PropTypes from "prop-types";

const ChatMarkdownRenderer = ({ content, isError = false }) => {
  return (
    <div className="chat-markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-base font-bold text-current mb-2 mt-2">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-sm font-semibold text-current mb-2 mt-2">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-medium text-current mb-1 mt-2">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="text-sm mb-2 leading-relaxed last:mb-0">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc ml-4 mb-2 text-sm">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ml-4 mb-2 text-sm">{children}</ol>
          ),
          li: ({ children }) => <li className="mb-1">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-current pl-2 italic mb-2 opacity-80">
              {children}
            </blockquote>
          ),
          code: ({ children, className }) => {
            const isBlock = className?.includes("language-");
            if (isBlock) {
              return (
                <pre
                  className={`${isError ? "bg-red-900 text-red-100" : "bg-gray-800 text-white"} p-2 rounded text-xs overflow-x-auto mb-2`}
                >
                  <code className={className}>{children}</code>
                </pre>
              );
            }
            return (
              <code
                className={`${isError ? "bg-red-200 text-red-900" : "bg-gray-200 text-gray-800"} px-1 py-0.5 rounded text-xs`}
              >
                {children}
              </code>
            );
          },
          a: ({ children, href }) => (
            <a
              href={href}
              className="text-blue-600 hover:text-blue-800 underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          table: ({ children }) => (
            <div className="overflow-x-auto my-2">
              <table className="min-w-full border-collapse border border-gray-300 text-xs">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-gray-300 bg-gray-50 px-2 py-1 text-left font-semibold text-xs">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-gray-300 px-2 py-1 text-xs">
              {children}
            </td>
          ),
        }}
      >
        {content || "*No content available*"}
      </ReactMarkdown>
    </div>
  );
};

ChatMarkdownRenderer.propTypes = {
  content: PropTypes.string.isRequired,
  isError: PropTypes.bool,
};

export default ChatMarkdownRenderer;
