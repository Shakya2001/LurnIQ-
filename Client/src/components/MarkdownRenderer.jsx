import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw"; // ✅ Enables raw HTML rendering
import PropTypes from "prop-types";

const MarkdownRenderer = ({ content, topImage }) => {
  return (
    <div className="markdown-content">
      {/* Top Image */}
      {topImage?.url && (
        <div className="mb-6">
          <img
            src={topImage.url}
            alt="Lecture cover"
            className="w-full max-w-2xl mx-auto rounded-lg shadow-sm"
          />
        </div>
      )}

      {/* Markdown Content */}
      <div className="prose prose-lg max-w-none">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw]} // ✅ Add this line
          components={{
            h1: ({ node, ...props }) => (
              <h1
                className="text-3xl font-bold text-gray-900 mb-4 mt-8"
                {...props}
              />
            ),
            h2: ({ node, ...props }) => (
              <h2
                className="text-2xl font-semibold text-gray-800 mb-3 mt-6"
                {...props}
              />
            ),
            h3: ({ node, ...props }) => (
              <h3
                className="text-xl font-medium text-gray-700 mb-2 mt-4"
                {...props}
              />
            ),
            p: ({ node, ...props }) => (
              <p
                className="text-gray-600 mb-4 leading-relaxed"
                {...props}
              />
            ),
            ul: ({ node, ...props }) => (
              <ul
                className="list-disc ml-6 mb-4 text-gray-600"
                {...props}
              />
            ),
            ol: ({ node, ...props }) => (
              <ol
                className="list-decimal ml-6 mb-4 text-gray-600"
                {...props}
              />
            ),
            li: ({ node, ...props }) => <li className="mb-1" {...props} />,
            blockquote: ({ node, ...props }) => (
              <blockquote
                className="border-l-4 border-blue-500 pl-4 italic text-gray-700 mb-4"
                {...props}
              />
            ),
            code: ({ node, inline, className, children, ...props }) => {
              const isBlock = className?.includes("language-");
              if (isBlock) {
                return (
                  <pre className="bg-gray-900 text-white p-4 rounded-lg overflow-x-auto mb-4">
                    <code className={className} {...props}>
                      {children}
                    </code>
                  </pre>
                );
              }
              return (
                <code
                  className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm"
                  {...props}
                >
                  {children}
                </code>
              );
            },
            a: ({ node, ...props }) => (
              <a
                className="text-blue-600 hover:text-blue-800 underline"
                target="_blank"
                rel="noopener noreferrer"
                {...props}
              />
            ),
            img: ({ node, ...props }) => (
              <img
                className="max-w-full h-auto rounded-lg shadow-sm my-4"
                {...props}
              />
            ),
            table: ({ node, ...props }) => (
              <div className="overflow-x-auto my-6">
                <table className="min-w-full border-collapse border border-gray-300 bg-white rounded-lg shadow-sm" {...props} />
              </div>
            ),
            thead: ({ node, ...props }) => <thead className="bg-gray-50" {...props} />,
            tbody: ({ node, ...props }) => <tbody className="divide-y divide-gray-200" {...props} />,
            tr: ({ node, ...props }) => <tr className="hover:bg-gray-50" {...props} />,
            th: ({ node, ...props }) => (
              <th
                className="border border-gray-300 bg-gray-100 px-4 py-3 text-left font-semibold text-gray-900 text-sm"
                {...props}
              />
            ),
            td: ({ node, ...props }) => (
              <td
                className="border border-gray-300 px-4 py-3 text-gray-700 text-sm"
                {...props}
              />
            ),
          }}
        >
          {content || "*No content available*"}
        </ReactMarkdown>
      </div>
    </div>
  );
};

MarkdownRenderer.propTypes = {
  content: PropTypes.string,
  topImage: PropTypes.shape({
    url: PropTypes.string,
    publicId: PropTypes.string,
  }),
};

export default MarkdownRenderer;
