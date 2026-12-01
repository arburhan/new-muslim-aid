/**
 * ব্লগের লেখা render — সাধারণ টেক্সট ফরম্যাট:
 *  - ফাঁকা লাইন দিয়ে আলাদা করা অংশ = অনুচ্ছেদ
 *  - "## " দিয়ে শুরু লাইন = উপশিরোনাম
 *  - "> " দিয়ে শুরু = উদ্ধৃতি (আয়াত/হাদিস)
 * HTML render করা হয় না (React নিজেই escape করে) — তাই XSS ঝুঁকি নেই।
 */
export default function BlogContent({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);

  return (
    <div className="space-y-5 text-gray-800 leading-8 text-[17px]">
      {blocks.map((block, i) => {
        if (block.startsWith('## ')) {
          return (
            <h2 key={i} className="text-xl md:text-2xl font-black text-gray-900 pt-2">
              {block.slice(3)}
            </h2>
          );
        }
        if (block.startsWith('> ')) {
          return (
            <blockquote
              key={i}
              className="border-l-4 border-green-500 bg-green-50 rounded-xl px-5 py-4 text-green-900 whitespace-pre-line"
            >
              {block.replace(/^> ?/gm, '')}
            </blockquote>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line">
            {block}
          </p>
        );
      })}
    </div>
  );
}
