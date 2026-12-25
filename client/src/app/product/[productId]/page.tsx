"use client";

import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchProductById } from '@/lib/api';
import { useParams } from 'next/navigation';

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-[600px] flex items-center justify-center"><Loader2 className="w-12 h-12 animate-spin text-gray-400" /></div>}>
      <ProductDetailContent />
    </Suspense>
  );
}

function ProductDetailContent() {
  const params = useParams();
  const productId = params?.productId as string;
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['product', productId],
    queryFn: async () => {
      const res = await fetch(`/api/v1/products/${productId}`, {
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error(
          isError ? (error instanceof Error ? error.message : 'Unknown error') : 'Failed to load product'
        );
      }
      return res.json();
    },
    staleTime: 60_000,
    retry: 2,
    enabled: !!productId,
  });

  if (isLoading && !data) {
    return (
      <div className="min-h-[600px] flex flex-col items-center justify-center py-12">
        <Loader2 className="w-16 h-16 text-gray-400 mb-4" />
        <span className="text-gray-600">Loading product details...</span>
      </div>
    );
  }

  if (isError && !data) {
    return (
      <div className="bg-red-100 text-red-800 p-6 rounded-lg max-w-md mx-auto mb-6">
        <h3 className="font-medium mb-2">Error</h3>
        <p className="text-sm">
          {error instanceof Error ? error.message : 'Failed to load product. Please try again.'}
        </p>
        <button
          onClick={() => window.history.back()}
          className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Go Back
        </button>
      </div>
    );
  }

  if (!data || !productId) {
    return null;
  }

  const product = data.product || data;

  return (
    <div className="py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-8 items-center">
          {/* Product Image */}
          <div className="relative">
            {product.images && product.images.length > 0 ? (
              <img
                src={`/api/v1/products/images/${product.images[0]}`}
                alt={product.name}
                className="w-full h-96 object-cover rounded-lg shadow-lg transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div
                className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center"
              >
                <svg
                  className="w-24 h-24 text-gray-300"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M21 21l-5-5c-.58-.58-.58-1.52 0-2.1l5-5c.58-.58 1.52-.58 2.1 0s.58 1.52 0 2.1l-5 5zM3 3h2v5H3V3zm16 0h2v5h-5v-5zm0 16h2v5h-5v-5zm-6-6h2v5h-5V9zm0 14h2v5H3v-5z" />
                </svg>
              </div>
            )}

            {/* Image thumbnail gallery */}
            {product.images && product.images.length > 1 && (
              <div className="absolute bottom-2 left-2 flex gap-2">
                {product.images.map((imgId: string, index: number) => (
                  <button
                    key={index}
                    onClick={() => {}}
                    className={`w-8 h-8 rounded-full border ${
                      index === 0 ? 'border-blue-600' : 'border-transparent'
                    } bg-gray-100`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{product.name}</h1>
            <p className="text-2xl font-medium text-green-600 mb-4">
              ৳ {product.price.toLocaleString()}
            </p>

            {/* Price strike-through if discounted */}
            {product.discountPrice && product.discountPrice < product.price && (
              <p className="text-lg text-gray-500 line-through mb-4">
                ৳ {product.price.toLocaleString()}
              </p>
            )}

            {/* Discount badge */}
            {product.discountPrice && product.discountPrice < product.price && (
              <span className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-600 mb-4">
                <span className="sr-only">Discount</span>
                {Math.round((1 - product.discountPrice / product.price) * 100)}% off
              </span>
            )}

            {/* Stock status */}
            {product.stock > 0 && (
              <div className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-600 mb-4">
                <svg className="w-3.5 h-3.5 mr-1.5 fill-current text-green-600" viewBox="0 0 24 24"><path d="M9 16a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm0-3a4 4 0 1 0-8 0 4 4 0 0 0 8 0z"/></svg>
                In stock (${product.stock} available)
              </div>
            )}
            {product.stock === 0 && (
              <div className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-500 mb-4">
                <svg className="w-3.5 h-3.5 mr-1.5 fill-current text-red-500" viewBox="0 0 24 24"><path d="M6 2L3 6v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6l-3-4H6zm3 4H8v10c0 1.1.9 2 2 2h6v-2H9v-1zm3-5c-2.76 0-5 2.24-5 5 0 .41.04.82.06 1.23l3 16a2 2 0 0 0 1.78 1.35L21 21l-3-4a2 2 0 0 1-1.78-1.35l-3-16a2 2 0 0 0-2.05 0L3 6c0-.41.04-.82.06-1.23z"/></svg>
                Out of stock
              </div>
            )}

            {/* Quantity selector */}
            <div className="mb-6">
              <label className="block text-sm text-gray-600 mb-2">
                Quantity
              </label>
              <div className="flex items-center rounded-border bg-gray-50 p-2">
                <button
                  type="button"
                  onClick={() => {}}
                  className="flex-1 rounded-l-md bg-white py-2 px-3 text-sm font-medium text-gray-500 hover:text-gray-700"
                >
                  -
                </button>
                <span className="flex-1 text-center py-2">
                  1
                </span>
                <button
                  type="button"
                  onClick={() => {}}
                  className="rounded-r-md bg-white py-2 px-3 text-sm font-medium text-gray-500 hover:text-gray-700"
                >
                  +
                </button>
              </div>
            </div>

            {/* Add to Cart button */}
            <div className="w-full py-3 rounded-lg bg-blue-600 text-white font-medium text-lg hover:bg-blue-700 transition-colors">
              Add to Cart
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}