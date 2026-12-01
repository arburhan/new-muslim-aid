import { Suspense } from 'react';
import BlogEditor from '@/components/blog/BlogEditor';

export default function BlogEditorPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-gray-400">লোড হচ্ছে...</div>}>
      <BlogEditor />
    </Suspense>
  );
}
