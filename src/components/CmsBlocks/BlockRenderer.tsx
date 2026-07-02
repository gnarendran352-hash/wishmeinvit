import React from 'react';
import { CmsBlock } from '@/lib/cmsService';
import Link from 'next/link';
import DynamicTrending from './DynamicTrending';
import DynamicCategories from './DynamicCategories';

interface WebsiteTemplate {
  id: string;
  name: string;
  category: string;
  tags?: string[];
  isPremium?: boolean;
  price?: number;
  currency?: string;
  preview_url?: string;
  previewUrl?: string;
}

// Basic CMS Blocks
const HeroBlock = ({ block }: { block: CmsBlock }) => (
  <div 
    className="py-20 text-center px-4" 
    style={{ backgroundColor: block.settings?.backgroundColor || '#fff' }}
  >
    <h1 className="text-4xl md:text-6xl font-black mb-6">{block.settings?.heading}</h1>
    <p className="text-xl text-zinc-600 mb-8 max-w-2xl mx-auto">{block.settings?.subheading}</p>
    {block.settings?.buttonText && (
      <Link href={block.settings?.buttonUrl || '#'} className="inline-block px-8 py-4 bg-zinc-900 text-white rounded-full font-bold">
        {block.settings.buttonText}
      </Link>
    )}
  </div>
);

const FeaturesBlock = ({ block }: { block: CmsBlock }) => (
  <div className="py-20 bg-zinc-50 px-4">
    <div className="max-w-6xl mx-auto">
      <h2 className="text-3xl font-bold text-center mb-12">{block.settings?.heading || 'Features'}</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {block.items?.map((item, i) => (
          <div key={i} className="bg-white p-8 rounded-2xl shadow-sm">
            <h3 className="text-xl font-bold mb-4">{item.title}</h3>
            <p className="text-zinc-600">{item.description}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const RichTextBlock = ({ block }: { block: CmsBlock }) => (
  <div className="py-12 px-4">
    <div 
      className="prose prose-zinc prose-lg mx-auto"
      dangerouslySetInnerHTML={{ __html: block.content || '' }}
    />
  </div>
);

const FaqBlock = ({ block }: { block: CmsBlock }) => (
  <div className="py-20 px-4 max-w-3xl mx-auto">
    <h2 className="text-3xl font-bold text-center mb-12">{block.settings?.heading || 'Frequently Asked Questions'}</h2>
    <div className="space-y-4">
      {block.items?.map((item, i) => (
        <div key={i} className="border border-zinc-200 rounded-xl p-6">
          <h3 className="text-lg font-bold mb-2">{item.question}</h3>
          <p className="text-zinc-600">{item.answer}</p>
        </div>
      ))}
    </div>
  </div>
);

export default function BlockRenderer({ blocks, templates = [] }: { blocks: CmsBlock[], templates?: WebsiteTemplate[] }) {
  if (!blocks || blocks.length === 0) return null;

  // Sort blocks by order
  const sortedBlocks = [...blocks].sort((a, b) => a.order - b.order);

  return (
    <div className="cms-blocks-container">
      {sortedBlocks.map((block) => {
        // Handle visibility
        if (block.visibility === 'desktop') {
          // You might use CSS classes for actual responsive hiding
        }
        
        switch (block.type) {
          case 'hero': return <HeroBlock key={block.id} block={block} />;
          case 'features': return <FeaturesBlock key={block.id} block={block} />;
          case 'faq': return <FaqBlock key={block.id} block={block} />;
          case 'rich-text': return <RichTextBlock key={block.id} block={block} />;
          
          // Dynamic React Components mapping
          case 'dynamic-trending': return <DynamicTrending key={block.id} templates={templates} />;
          case 'dynamic-categories': return <DynamicCategories key={block.id} />;
          
          default:
            return (
              <div key={block.id} className="p-4 border border-dashed border-red-300 bg-red-50 text-red-600 my-4 text-center">
                Unknown block type: {block.type}
              </div>
            );
        }
      })}
    </div>
  );
}
