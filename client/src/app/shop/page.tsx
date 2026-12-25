"use client"
import { Loader2 } from 'lucide-react';
import { Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, useRouter } from 'next/navigation';
import { fetchProducts, type ProductListItem } from '@/lib/api';
import { useDebounce } from '@/lib/hooks';

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-[600px] flex items-center justify-center"><Loader2 className="w-12 h-12 animate-spin text-gray-400" /></div>}>
      <ShopContent />
    </Suspense>
  );
}

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const page = searchParams.get('page') ? Number(searchParams.get('page') || '1') : 1;
  const limit = Number(searchParams.get('limit') || '12');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['products', 'list', { query, category, page, limit }],
    queryFn: async () => {
      const res = await fetch('/api/v1/products', {
        credentials: 'include',
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) {
        throw new Error(
          isError ? (error instanceof Error ? error.message : 'Unknown error') : 'Failed to load products'
        );
      }
      return res.json();
    },
    staleTime: 60_000,
    retry: 2,
    enabled: query || category ? false : true,
  });

  const debouncedQuery = useDebounce(query, 300);

  const updateParams = (newParams: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.push(`?${params.toString()}`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const newQuery = (e.target as HTMLFormElement).querySelector('input')?.value || '';
    updateParams({
      q: newQuery,
      category,
      page: '1',
      limit: '12',
    });
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCategory = e.target.value || '';
    updateParams({
      q: debouncedQuery,
      category: newCategory,
      page: '1',
      limit: '12',
    });
  };

  const handlePageChange = (newPage: number) => {
    updateParams({
      q: debouncedQuery,
      category,
      page: String(newPage),
      limit: '12',
    });
  };

  const handleResetFilters = () => {
    router.push('/shop');
  };

  let products: ProductListItem[] = [];
  let total = 0;

  if (data) {
    products = data.products || [];
    total = data.totalProducts || 0;
  }

  if (isLoading && !data) {
    return (
      <div className="min-h-[600px] flex flex-col items-center justify-center py-12">
        <Loader2 className="w-16 h-16 text-gray-400 mb-4" />
        <span className="text-gray-600">Loading products...</span>
      </div>
    );
  }

  if (isError && !data) {
    return (
      <div className="bg-red-100 text-red-800 p-6 rounded-lg max-w-md mx-auto mb-6">
        <h3 className="font-medium mb-2">Error</h3>
        <p className="text-sm">
          {error instanceof Error ? error.message : 'Failed to load products. Please try again.'}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Search and Filters */}
        <section className="bg-white rounded-lg shadow-sm p-4 mb-6 border border-gray-200">
          <form onSubmit={handleSearch} className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M21 21l-5-5c-.58-.58-.58-1.52 0-2.1l5-5c.58-.58 1.52-.58 2.1 0s.58 1.52 0 2.1l-5 5zM3 3h2v5H3V3zm16 0h2v5h-5v-5zm0 16h2v5h-5v-5zM3 21h2v5H3v-5zm16 0h2v5h-5v-5zm-6-6h2v5h-5V9zm0 14h2v5H3v-5z" />
              </svg>
              <input
                type="text"
                placeholder="Search products..."
                defaultValue={debouncedQuery}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateParams({
                  q: e.target.value,
                  category,
                  page: '1',
                  limit: '12',
                })}
                className="pl-10 w-full rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none py-3 px-4"
                maxLength={100}
              />
            </div>

            <select
              name="category"
              value={category || ''}
              onChange={handleCategoryChange}
              className="rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none py-3 px-4 bg-white shadow-sm"
            >
              <option value="">All Categories</option>
              <option value="fruits">Fruits</option>
              <option value="vegetables">Vegetables</option>
              <option value="dairy">Dairy</option>
              <option value="bakery">Bakery</option>
              <option value="meat">Meat</option>
            </select>

            <button
              type="submit"
              className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <svg
                className="w-4 h-4 mr-2"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M10 6L8.59 2.29L5 9l5.41 5.41L10 13l6-6z" />
              </svg>
              Filter
            </button>

            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-300"
            >
              Reset
            </button>
          </form>
        </section>

        {/* Products Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {isLoading && !products.length && (
            <div className="col-span-full flex items-center justify-center py-12">
              <Loader2 className="w-12 h-12 opacity-50" />
              <span className="ml-2 text-gray-500">Loading products...</span>
            </div>
          )}
          {data && data.products && data.products.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-500">
              <h3 className="font-medium mb-2">No products found</h3>
              <p className="text-sm">
                Try adjusting your search terms or filters.
              </p>
            </div>
          )}
          {products.map((product: ProductListItem) => (
            <article
              key={product.productId}
              className={`group hover:translate-y-1 hover:shadow-lg transition-transform transition-shadow duration-300 rounded-lg border border-gray-100 overflow-hidden`}
            >
              <a
                href={`/product/${product.productId}`}
                className="block relative"
              >
                {/* Product Image */}
                {product.images && product.images.length > 0 ? (
                  <img
                    src={`/api/v1/products/images/${product.images[0]}`}
                    alt={product.name}
                    className="w-full h-48 object-cover transition-opacity duration-300 group-hover:opacity-90"
                  />
                ) : (
                  <div
                    className="w-full h-48 bg-gray-100 flex items-center justify-center"
                  >
                    <svg
                      className="w-12 h-12 text-gray-300"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M21 21l-5-5c-.58-.58-.58-1.52 0-2.1l5-5c.58-.58 1.52-.58 2.1 0s.58 1.52 0 2.1l-5 5zM3 3h2v5H3V3zm16 0h2v5h-5v-5zm0 16h2v5h-5v-5zm-6-6h2v5h-5V9zm0 14h2v5H3v-5z" />
                    </svg>
                  </div>
                )}

                <div className="p-3">
                  <h4 className="font-medium text-gray-900 line-clamp-2">{product.name}</h4>
                  <p className="text-xs text-gray-500 line-clamp-1 mt-1">{product.description || ''}</p>
                </div>

                <div className="p-3 border-t border-gray-100">
                  <p className="text-lg font-bold text-gray-900">
                    ৳ {product.price.toLocaleString()}
                  </p>
                  {product.discountPrice && product.discountPrice < product.price && (
                    <p className="text-xs text-gray-400 line-through ml-1">
                      ৳ {product.price.toLocaleString()}
                    </p>
                  )}
                  {product.discountPrice && (
                    <p className="text-xs font-medium text-green-600 ml-1">
                      ৳ {product.discountPrice.toLocaleString()}
                    </p>
                  )}
                </div>
              </a>
            </article>
          ))}

          {/* Pagination */}
          {data && data.totalProducts > 0 && (
            <div className="mt-8 flex justify-center items-center">
              <nav aria-label="Product pagination">
                <ul className="flex gap-2">
                  {/* Previous page */}
                  {page > 1 && (
                    <li>
                      <button
                        onClick={() => handlePageChange(page - 1)}
                        className={`px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium ${
                          page === 1 ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                        }`}
                        disabled={page <= 1}
                        aria-label="Previous page"
                      >
                        Previous
                      </button>
                    </li>
                  )}

                  {/* Page numbers */}
                  {total > 0 && (
                    <>
                      {Array.from({ length: Math.min(Math.ceil(total / 12), 10) }, (_, i) => i + 1).map(
                        (pageNum) => (
                          <li key={pageNum}>
                            <button
                              onClick={() => handlePageChange(pageNum)}
                              className={`px-4 py-2 rounded-lg border ${
                                page === pageNum ? 'bg-blue-600 text-white' : 'border-gray-300 text-gray-600'
                              } focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}
                              aria-label={`Go to page ${pageNum}`}
                            >
                              {pageNum}
                            </button>
                          </li>
                        )
                      )}
                    </>
                  )}

                  {/* Next page */}
                  {page * 12 < total && (
                    <li>
                      <button
                        onClick={() => handlePageChange(page + 1)}
                        className={`px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium ${
                          page * 12 >= total ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                        }`}
                        disabled={page * 12 >= total}
                        aria-label="Next page"
                      >
                        Next
                      </button>
                    </li>
                  )}
                </ul>
              </nav>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}