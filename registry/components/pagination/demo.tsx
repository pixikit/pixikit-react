'use client';

import { useState } from 'react';
import { Pagination } from '@/components/pixikit/pagination';

export default function Demo() {
  const [page, setPage] = useState(5);
  const [small, setSmall] = useState(1);
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-8 p-6">
      <Pagination page={page} pageCount={24} onPageChange={setPage} />
      <Pagination page={small} pageCount={7} onPageChange={setSmall} size="sm" siblings={0} />
      <div className="mx-auto w-64">
        <Pagination page={page} pageCount={24} onPageChange={setPage} />
      </div>
    </div>
  );
}
