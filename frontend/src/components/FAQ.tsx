import { useState } from 'react';
import { MdExpandMore, MdExpandLess } from 'react-icons/md';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQProps {
  items: FAQItem[];
}

const FAQ = ({ items }: FAQProps) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleItem = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div
          key={index}
          className="border border-base-300 rounded-lg overflow-hidden bg-base-100"
        >
          <button
            className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-base-200 transition-colors"
            onClick={() => toggleItem(index)}
            aria-expanded={openIndex === index}
          >
            <span className="font-semibold text-base-content pr-4">
              {item.question}
            </span>
            {openIndex === index ? (
              <MdExpandLess size={24} className="flex-shrink-0 text-primary" />
            ) : (
              <MdExpandMore size={24} className="flex-shrink-0 text-base-content/70" />
            )}
          </button>
          {openIndex === index && (
            <div className="px-6 py-4 border-t border-base-300 text-base-content/80 leading-relaxed">
              {item.answer}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default FAQ;

