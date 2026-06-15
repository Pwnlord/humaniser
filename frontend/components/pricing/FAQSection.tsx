'use client'
import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const faqs = [
    {
      q: 'Do tokens expire?',
      a: 'No. They stay in your account forever until you use them.'
    },
    {
      q: 'How are tokens calculated?',
      a: '1 word = 1 token. It is a 1:1 ratio. A 500 word text will consume 500 tokens.'
    },
    {
      q: 'Are there any hidden subscription fees?',
      a: 'No. You pay once for the tokens, and there is no recurring billing. It is entirely pay-as-you-go.'
    },
    {
      q: 'Can I get a refund?',
      a: 'Due to the non-returnable nature of AI-generated content, we typically do not offer refunds, but our Sleek Guarantee covers any detected texts.'
    }
  ]

  return (
    <div className="faq-section">
      <div className="faq-header">
        <h2>Frequently Asked Questions</h2>
      </div>
      <div className="faq-grid">
        {faqs.map((faq, index) => (
          <div key={index} className="faq-item" onClick={() => setOpenIndex(openIndex === index ? null : index)}>
            <div className="faq-q">
               {faq.q}
               {openIndex === index ? <ChevronUp size={16} className="faq-toggle" /> : <ChevronDown size={16} className="faq-toggle" />}
            </div>
            {openIndex === index && <div className="faq-a">{faq.a}</div>}
          </div>
        ))}
      </div>
    </div>
  )
}
