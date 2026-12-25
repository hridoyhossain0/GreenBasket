"use client";

import { Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchCart } from '@/lib/api';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { formatPrice } from '@/lib/utils';

export default function CartPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['cart', 'me'],
    queryFn: async () => {
      const res = await fetch('/api/v1/cart/me', {
        credentials: 'include',
      });
      if (!res.ok) {
        throw new Error(
          isError ? (error instanceof Error ? error.message : 'Unknown error') : 'Failed to load cart'
        );
      }
      return res.json();
    },
    staleTime: 30_000,
    retry: 2,
  });

  if (isLoading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center py-12">
        <Loader2 className="w-16 h-16 text-gray-400 mb-4" />
        <span className="text-gray-600">Loading cart...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-red-100 text-red-800 p-6 rounded-lg max-w-md mx-auto mb-6">
        <h3 className="font-medium mb-2">Error</h3>
        <p className="text-sm">
          {error instanceof Error ? error.message : 'Failed to load cart. Please try again.'}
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

  if (!data?.items?.length) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center py-12">
        <div className="bg-white rounded-lg p-8 text-center shadow-sm border border-gray-200">
          <svg
            className="w-12 h-12 mx-auto mb-4 text-gray-300"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M9 16a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm0-3a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM3 3h2v5H3V3zm16 0h2v5h-5v-5zm0 16h2v5h-5v-5zm-6-6h2v5h-5V9zm0 14h2v5H3v-5z" />
          </svg>
          <h3 className="font-medium mb-2">Your cart is empty</h3>
          <p className="text-gray-500">
            Add products to your cart to see them here.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Start Shopping
          </button>
        </div>
      </div>
    );
  }

  const total = data.items.reduce(
    (sum: number, item: any) => sum + item.totalPriceMinor, 0,
  );

  return (
    <div className="py-8">
      <div className="max-w-2xl mx-auto px-4">
        {/* Cart Items */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Cart Summary</h2>
          
          {data.items.map((item: any, index: number) => (
            <div
              key={index}
              className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
            >
              <div className="flex items-center space-x-4">
                {/* Product Image */}
                {item.product.images && item.product.images.length > 0 ? (
                  <img
                    src={`/api/v1/products/images/${item.product.images[0]}`}
                    alt={item.product.name}
                    className="w-16 h-16 object-cover rounded"
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-100 rounded flex items-center justify-center">
                    <svg
                      className="w-8 h-8 text-gray-300"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M21 21l-5-5c-.58-.58-.58-1.52 0-2.1l5-5c.58-.58 1.52-.58 2.1 0s.58 1.52 0 2.1l-5 5zM3 3h2v5H3V3zm16 0h2v5h-5v-5zm-6-6h2v5h-5V9zm0 14h2v5H3v-5z" />
                    </svg>
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate line-clamp-1">
                    {item.product.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    × {item.quantity}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-gray-500 text-sm">
                  ৳ {formatPrice(item.product.price)}
                </p>
                <p className="font-medium text-gray-700">
                  ৳ {formatPrice(item.totalPriceMinor)}
                </p>
              </div>
            </div>
          ))}

          {/* Cart Total */}
          <div className="pt-6 mt-6 border-t border-gray-100 flex items-baseline justify-between">
            <span className="text-lg font-medium text-gray-700">Total</span>
            <span className="text-2xl font-bold text-green-600">
              ৳ {formatPrice(total)}
            </span>
          </div>

          {/* Checkout button */}
          <button
            onClick={() => window.location.href='/checkout'}
            className="w-full py-3 rounded-lg bg-blue-600 text-white font-medium text-lg hover:bg-blue-700 transition-colors mt-4"
          >
            Proceed to Checkout
          </button>
        </div>

        {/* Empty state message */}
        {!data.items.length && (
          <p className="text-center text-gray-500 text-sm mt-4">
            Your cart is empty. <a href="/shop" className="font-medium text-blue-600 hover:text-blue-700">Start shopping</a> now.
          </p>
        )}
      </div>
    </div>
  );
}