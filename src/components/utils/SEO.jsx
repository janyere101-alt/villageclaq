import React, { useEffect } from 'react';

export default function SEO({ title, description, image, url }) {
  useEffect(() => {
    const siteName = 'VillageClaq';
    const fullTitle = title.includes(siteName) ? title : `${title} | ${siteName}`;
    
    // Set Document Title
    document.title = fullTitle;

    // Helper function to update or create meta tags
    const updateMeta = (selector, attribute, value) => {
      if (!value) return;
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        // Extract attribute name and key from selector e.g. meta[name="description"] -> name, description
        // This is a bit complex to parse generically, so let's stick to explicit creation if not found
        // logic below is simplified for specific tags
      }
      // Actually, cleaner implementation:
    };

    const setMetaTag = (attrName, attrValue, content) => {
      if (!content) return;
      let element = document.querySelector(`meta[${attrName}="${attrValue}"]`);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attrName, attrValue);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // Standard SEO
    setMetaTag('name', 'description', description);
    
    // Open Graph / Facebook
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:url', url || window.location.href);
    setMetaTag('property', 'og:title', fullTitle);
    setMetaTag('property', 'og:description', description);
    if (image) setMetaTag('property', 'og:image', image);
    setMetaTag('property', 'og:site_name', siteName);

    // Twitter
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:url', url || window.location.href);
    setMetaTag('name', 'twitter:title', fullTitle);
    setMetaTag('name', 'twitter:description', description);
    if (image) setMetaTag('name', 'twitter:image', image);

  }, [title, description, image, url]);

  return null;
}