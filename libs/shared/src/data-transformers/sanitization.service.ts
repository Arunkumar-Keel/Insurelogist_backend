import { Injectable } from '@nestjs/common';

@Injectable()
export class SanitizationService {
  /**
   * Sanitize HTML by removing potentially dangerous tags and attributes
   * Production note: For comprehensive HTML sanitization, consider using DOMPurify or sanitize-html
   */
  sanitizeHTML(html: string, allowedTags: string[] = []): string {
    if (!html) return '';

    // Default allowed tags for basic formatting
    const defaultAllowedTags = ['b', 'i', 'em', 'strong', 'p', 'br', 'span'];
    const allowed = allowedTags.length > 0 ? allowedTags : defaultAllowedTags;

    // Remove script tags and their content
    let sanitized = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

    // Remove event handlers (onclick, onerror, etc.)
    sanitized = sanitized.replace(/\son\w+\s*=\s*["'][^"']*["']/gi, '');
    sanitized = sanitized.replace(/\son\w+\s*=\s*[^\s>]*/gi, '');

    // Remove javascript: protocol
    sanitized = sanitized.replace(/javascript:/gi, '');

    // Remove data: protocol (can be used for XSS)
    sanitized = sanitized.replace(/data:text\/html/gi, '');

    // If allowedTags is specified, remove all other tags
    if (allowed.length > 0) {
      const allowedPattern = allowed.join('|');
      const regex = new RegExp(`<(?!\\/?(${allowedPattern})\\b)[^>]+>`, 'gi');
      sanitized = sanitized.replace(regex, '');
    }

    return sanitized.trim();
  }

  /**
   * Escape special characters to prevent XSS
   */
  escapeSpecialChars(str: string): string {
    if (!str) return '';

    const escapeMap: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#x27;',
      '/': '&#x2F;',
    };

    return str.replace(/[&<>"'/]/g, (char) => escapeMap[char]);
  }

  /**
   * Unescape HTML entities
   */
  unescapeSpecialChars(str: string): string {
    if (!str) return '';

    const unescapeMap: Record<string, string> = {
      '&amp;': '&',
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&#x27;': "'",
      '&#x2F;': '/',
    };

    return str.replace(/&(?:amp|lt|gt|quot|#x27|#x2F);/g, (entity) => unescapeMap[entity]);
  }

  /**
   * Normalize whitespace - remove extra spaces, tabs, newlines
   */
  normalizeWhitespace(str: string): string {
    if (!str) return '';

    return str
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .replace(/^\s+|\s+$/g, '') // Trim leading and trailing spaces
      .trim();
  }

  /**
   * Remove all HTML tags
   */
  stripHTMLTags(html: string): string {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '');
  }

  /**
   * Sanitize SQL input to prevent SQL injection
   * Note: This is basic protection. Always use parameterized queries in production
   */
  sanitizeSQL(input: string): string {
    if (!input) return '';

    // Remove common SQL injection patterns
    return input
      .replace(/['";]/g, '') // Remove quotes and semicolons
      .replace(/--/g, '') // Remove SQL comments
      .replace(/\/\*/g, '') // Remove multi-line comment start
      .replace(/\*\//g, '') // Remove multi-line comment end
      .replace(/\bOR\b/gi, '') // Remove OR keyword
      .replace(/\bAND\b/gi, '') // Remove AND keyword
      .replace(/\bUNION\b/gi, '') // Remove UNION keyword
      .replace(/\bSELECT\b/gi, '') // Remove SELECT keyword
      .replace(/\bDROP\b/gi, '') // Remove DROP keyword
      .replace(/\bINSERT\b/gi, '') // Remove INSERT keyword
      .replace(/\bUPDATE\b/gi, '') // Remove UPDATE keyword
      .replace(/\bDELETE\b/gi, ''); // Remove DELETE keyword
  }

  /**
   * Sanitize filename to prevent directory traversal
   */
  sanitizeFilename(filename: string): string {
    if (!filename) return '';

    return filename
      .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace special chars with underscore
      .replace(/\.{2,}/g, '.') // Replace multiple dots with single dot
      .replace(/^\.+/, '') // Remove leading dots
      .substring(0, 255); // Limit length
  }

  /**
   * Sanitize for use in regular expressions
   */
  escapeRegex(str: string): string {
    if (!str) return '';
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Remove non-printable characters
   */
  removeNonPrintable(str: string): string {
    if (!str) return '';
    return str.replace(/[^\x20-\x7E]/g, '');
  }

  /**
   * Sanitize email address
   */
  sanitizeEmail(email: string): string {
    if (!email) return '';
    
    return email
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '');
  }

  /**
   * Remove zero-width characters (can be used to bypass filters)
   */
  removeZeroWidthChars(str: string): string {
    if (!str) return '';
    return str.replace(/[\u200B-\u200D\uFEFF]/g, '');
  }
}