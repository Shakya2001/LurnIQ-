import MarkdownRenderer from "./MarkdownRenderer";
import PropTypes from "prop-types";

const SmartContentRenderer = ({ content, className = "" }) => {
  // Helper function to detect if content is HTML
  const isHtmlContent = (str) => {
    if (!str) return false;
    // Check for HTML tags
    const htmlTagRegex = /<[^>]*>/;
    return htmlTagRegex.test(str);
  };

  // Helper function to clean HTML and convert tables to markdown
  const convertHtmlToMarkdown = (htmlContent) => {
    if (!htmlContent) return "";
    
    // Handle HTML content with table pipes - extract clean markdown
    if (htmlContent.includes('|')) {
      // Step 1: Replace </p> tags with double newlines to create paragraph breaks
      let cleaned = htmlContent.replace(/<\/p>/g, '\n\n');
      
      // Step 2: Remove all remaining HTML tags
      cleaned = cleaned.replace(/<[^>]*>/g, '');
      
      // Step 3: Decode HTML entities
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = cleaned;
      cleaned = tempDiv.textContent || tempDiv.innerText || '';
      
      // Step 4: Split into lines and filter for table rows
      const lines = cleaned.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);
      
      // Step 5: Reconstruct the table with proper line breaks
      const tableLines = [];
      for (const line of lines) {
        if (line.includes('|')) {
          // Ensure proper spacing around pipes
          const formattedLine = line.replace(/\s*\|\s*/g, ' | ').replace(/^\s*\|\s*/, '| ').replace(/\s*\|\s*$/, ' |');
          tableLines.push(formattedLine);
        }
      }
      
      // Return the formatted table with proper spacing
      return tableLines.length > 0 ? '\n\n' + tableLines.join('\n') + '\n\n' : cleaned;
    }
    
    // Create a temporary div to parse HTML for general content
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    
    // Extract text content
    let text = tempDiv.textContent || tempDiv.innerText || "";
    
    return text.trim();
  };

  if (!content) {
    return <p className={`text-gray-500 italic ${className}`}>No content available</p>;
  }

  // If content contains HTML tags, render as HTML
  if (isHtmlContent(content)) {
    // Check if this is a table that got mangled by rich text editor
    if (content.includes('|') && (content.includes('<span') || content.includes('<p>'))) {
      // This is likely a table that was entered as markdown but saved as HTML
      const markdownContent = convertHtmlToMarkdown(content);
      return (
        <div className={className}>
          <MarkdownRenderer content={markdownContent} />
        </div>
      );
    }
    
    // Regular HTML content - render as HTML
    return (
      <div 
        className={`prose prose-gray max-w-none ${className}`}
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }

  // Content appears to be markdown - render with MarkdownRenderer
  return (
    <div className={className}>
      <MarkdownRenderer content={content} />
    </div>
  );
};

SmartContentRenderer.propTypes = {
  content: PropTypes.string,
  className: PropTypes.string,
};

export default SmartContentRenderer;