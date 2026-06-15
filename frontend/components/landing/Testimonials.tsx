export default function Testimonials() {
  return (
    <section className="testimonials">
      <h2 className="reveal">What Students Are Saying</h2>
      <div className="testimonials-grid reveal">
        <div className="testimonial">
          <div className="stars">★★★★★</div>
          <blockquote>&quot;I was terrified Turnitin would flag my dissertation draft. Sleek AI made it completely undetectable. I got a first.&quot;</blockquote>
          <div className="testimonial-author">
            <div className="avatar">AT</div>
            <div className="author-info">
              <strong>Amara T.</strong>
              <span>Final Year, University of Leeds</span>
            </div>
          </div>
        </div>
        <div className="testimonial">
          <div className="stars">★★★★★</div>
          <blockquote>&quot;GPTZero flagged everything I wrote. After Sleek AI, nothing. It genuinely sounds like me — better than my actual writing.&quot;</blockquote>
          <div className="testimonial-author">
            <div className="avatar">JO</div>
            <div className="author-info">
              <strong>James O.</strong>
              <span>MBA Student, London Business School</span>
            </div>
          </div>
        </div>
        <div className="testimonial">
          <div className="stars">★★★★★</div>
          <blockquote>&quot;Worth every penny. My professor literally told me my writing has &#39;improved so much this semester.&#39; I&apos;m not telling her why.&quot;</blockquote>
          <div className="testimonial-author">
            <div className="avatar">SC</div>
            <div className="author-info">
              <strong>Sofia C.</strong>
              <span>Undergrad, University of Toronto</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
