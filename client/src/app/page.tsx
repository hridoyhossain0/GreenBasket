"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bike,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Leaf,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBasket,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import Image from "next/image";
import { formatPrice as money } from "@/lib/products";
import { getOfferProducts, getProducts, type Product } from "@/lib/products";
import { authClient } from "@/lib/auth-client";
import { consumePendingCartAdd, handleAddToCart } from "@/lib/cart";

const heroSlides = [
  {
    eyebrow: "FRESHNESS, DELIVERED",
    title: "Good food.\nGood mood.\nGood every day.",
    description:
      "Bring home farm-fresh essentials and everyday favourites, without making a trip to the store.",
    cta: "Explore groceries",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1800&q=90",
    accent: "Fresh picks for your table",
  },
  {
    eyebrow: "A LITTLE MORE FOR LESS",
    title: "Fresh deals.\nBetter meals.\nHappier you.",
    description:
      "Discover handpicked offers on the groceries you love and make every basket go further.",
    cta: "See today's offers",
    image:
      "https://images.unsplash.com/photo-1543168256-418811576931?auto=format&fit=crop&w=1800&q=90",
    accent: "Everyday value, made simple",
  },
  {
    eyebrow: "YOUR NEIGHBOURHOOD, ONLINE",
    title: "Your local\nmarket, just\na tap away.",
    description:
      "Shop trusted local stores, find your favourites, and get them delivered to your door.",
    cta: "Find your favourites",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1800&q=90",
    accent: "Shop local. Live fresh.",
  },
];

const benefits = [
  {
    icon: Leaf,
    title: "Fresh & quality",
    description: "Carefully selected everyday essentials from trusted stores.",
  },
  {
    icon: BadgeCheck,
    title: "Prices you'll love",
    description: "Great value and offers that help your budget go further.",
  },
  {
    icon: Truck,
    title: "At your doorstep",
    description: "Convenient home delivery that saves you time and effort.",
  },
  {
    icon: ShieldCheck,
    title: "Secure checkout",
    description: "A smooth checkout with trusted payment options.",
  },
];

const categories = [
  { name: "Fresh fruits", subtitle: "Naturally delicious", image: "photo-1610832958506-aa56368176cf", query: "fruits" },
  { name: "Vegetables", subtitle: "Fresh from the market", image: "photo-1540420773420-3366772f4999", query: "vegetables" },
  { name: "Dairy & eggs", subtitle: "Daily essentials", image: "photo-1628088062854-d1870b4553da", query: "dairy" },
  { name: "Bakery", subtitle: "Freshly baked", image: "photo-1509440159596-0249088772ff", query: "bakery" },
];

function getDiscountedPrice(product: Product) {
  return product.discountPrice;
}

function getProductId(product: Product) {
  return product._id;
}

function ProductCard({
  product,
  index,
  onAdd,
}: {
  product: Product;
  index: number;
  onAdd: (product: Product) => void;
}) {
  const reducedMotion = useReducedMotion();
  const discounted = getDiscountedPrice(product);
  const hasDiscount =
    typeof discounted === "number" && discounted > 0 && discounted < product.price;
  const available = product.isAvailable ?? (product.stock === undefined || product.stock > 0);

  return (
    <motion.article
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: index * 0.055 }}
      whileHover={reducedMotion ? undefined : { y: -5 }}
      className="group overflow-hidden rounded-[1.6rem] border border-[#e8eee7] bg-white shadow-[0_8px_30px_rgba(25,55,31,0.045)] transition-shadow hover:shadow-[0_18px_45px_rgba(25,55,31,0.11)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#f3f7f0]">
        <Image
          width={100}
          height={100}
          src={product.image || "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80"}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />
        {hasDiscount && (
          <span className="absolute left-3 top-3 rounded-full bg-[#e9f7d9] px-3 py-1.5 text-xs font-bold text-[#2f6b32]">
            Save {Math.round(((product.price - discounted!) / product.price) * 100)}%
          </span>
        )}
        {!available && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/65 text-sm font-bold text-[#344638] backdrop-blur-[2px]">
            Currently unavailable
          </span>
        )}
        <button
          type="button"
          aria-label={`Add ${product.name} to cart`}
          disabled={!available}
          onClick={() => onAdd(product)}
          className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-white text-[#28733a] shadow-lg transition hover:scale-105 hover:bg-[#28733a] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={20} strokeWidth={2.5} />
        </button>
      </div>
      <div className="p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold uppercase tracking-[0.12em] text-[#7c907d]">
            {product.category || "Grocery"}
          </span>
          <span className={`shrink-0 text-xs font-medium ${available ? "text-[#43864a]" : "text-[#b45b4c]"}`}>
            {available ? "In stock" : "Out of stock"}
          </span>
        </div>
        <h3 className="line-clamp-1 text-base font-bold text-[#203b27]">{product.name}</h3>
        <p className="mt-1 text-xs text-[#829084]">
          {product.storeName || "GreenBasket store"} · {product.unit || "1 unit"}
        </p>
        <div className="mt-4 flex items-end justify-between gap-2">
          <div>
            {hasDiscount && <p className="text-xs text-[#98a398] line-through">{money(product.price)}</p>}
            <p className="text-lg font-extrabold tracking-tight text-[#245d31]">
              {money(hasDiscount ? discounted! : product.price)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onAdd(product)}
            disabled={!available}
            className="rounded-full border border-[#dce9da] px-3 py-2 text-xs font-bold text-[#2c713b] transition hover:border-[#2c713b] hover:bg-[#eff7ec] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add to cart
          </button>
        </div>
      </div>
    </motion.article>
  );
}

function ProductGrid({
  products,
  loading,
  error,
  onAdd,
  emptyTitle,
}: {
  products: Product[];
  loading: boolean;
  error: string;
  onAdd: (product: Product) => void;
  emptyTitle: string;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="animate-pulse overflow-hidden rounded-[1.6rem] border border-[#e8eee7] bg-white">
            <div className="aspect-[4/3] bg-[#edf2eb]" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-1/3 rounded bg-[#edf2eb]" />
              <div className="h-4 w-4/5 rounded bg-[#edf2eb]" />
              <div className="h-5 w-1/2 rounded bg-[#edf2eb]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || products.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[#d8e5d5] bg-white px-6 py-12 text-center">
        <ShoppingBasket className="mx-auto mb-3 text-[#80a681]" size={32} />
        <h3 className="font-bold text-[#28432d]">{error ? "Products couldn't be loaded" : emptyTitle}</h3>
        <p className="mt-2 text-sm text-[#829084]">
          {error || "New picks are on their way. Please check back soon."}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product, index) => (
        <ProductCard key={getProductId(product)} product={product} index={index} onAdd={onAdd} />
      ))}
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { data: session } = authClient.useSession();
  const sessionRole = (session?.user as { role?: string } | undefined)?.role;
  const pendingAddHandled = useRef(false);
  const [slide, setSlide] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [offers, setOffers] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [productError, setProductError] = useState("");
  const activeSlide = heroSlides[slide];

  useEffect(() => {
    if (pendingAddHandled.current || sessionRole !== "CUSTOMER") return;
    pendingAddHandled.current = true;
    void consumePendingCartAdd();
  }, [sessionRole]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlide((current) => (current + 1) % heroSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        const [latest, offerList] = await Promise.all([
          getProducts({ page: 1, limit: 8 }),
          getOfferProducts(),
        ]);
        if (!active) return;
        setProducts(latest.products);
        setOffers(offerList.slice(0, 4));
      } catch (error) {
        if (active) {
          setProductError(error instanceof Error ? error.message : "Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  async function addToCart(product: Product) {
    const returnTo =
      typeof window !== "undefined"
        ? `${window.location.pathname}${window.location.search}`
        : "/";
    await handleAddToCart(product, 1, returnTo, (href) => router.push(href));
  }

  function goToSlide(direction: number) {
    setSlide((current) => (current + direction + heroSlides.length) % heroSlides.length);
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#fbfcf8] text-[#203b27]">
      {/* Hero */}
      <section className="relative mx-auto max-w-[1440px] px-4 pb-12 pt-5 sm:px-6 lg:px-10 lg:pb-20 lg:pt-8">
        <div className="relative min-h-[570px] overflow-hidden rounded-[2rem] bg-[#173d25] sm:min-h-[610px] lg:min-h-[650px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide}
              initial={reducedMotion ? false : { opacity: 0, scale: 1.035 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0"
            >
              <Image width={100} height={100} src={activeSlide.image} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#102d1c]/95 via-[#173d25]/75 to-[#173d25]/10" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#102d1c]/45 via-transparent to-transparent" />
            </motion.div>
          </AnimatePresence>

          <div className="relative z-10 flex min-h-[570px] flex-col justify-center px-6 py-16 sm:min-h-[610px] sm:px-12 lg:min-h-[650px] lg:w-[62%] lg:px-20">
            <AnimatePresence mode="wait">
              <motion.div
                key={slide}
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45 }}
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[10px] font-bold tracking-[0.2em] text-[#d9f4ce] backdrop-blur-md sm:text-xs">
                  <Sparkles size={14} /> {activeSlide.eyebrow}
                </span>
                <h1 className="mt-7 whitespace-pre-line text-[3.2rem] font-black leading-[0.98] tracking-[-0.055em] text-white sm:text-6xl lg:text-[5.2rem]">
                  {activeSlide.title}
                </h1>
                <p className="mt-6 max-w-lg text-sm leading-7 text-white/75 sm:text-base sm:leading-8">
                  {activeSlide.description}
                </p>
                <a
                  href="/shop"
                  className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#d7f3a9] px-6 py-4 text-sm font-extrabold text-[#214b2b] shadow-lg shadow-black/10 transition hover:-translate-y-1 hover:bg-white"
                >
                  {activeSlide.cta} <ArrowUpRight size={18} />
                </a>
              </motion.div>
            </AnimatePresence>

            <div className="mt-12 flex items-center gap-4">
              <div className="flex gap-2">
                {heroSlides.map((item, index) => (
                  <button
                    key={item.eyebrow}
                    type="button"
                    aria-label={`Go to slide ${index + 1}`}
                    onClick={() => setSlide(index)}
                    className={`h-1.5 rounded-full transition-all ${slide === index ? "w-9 bg-[#d7f3a9]" : "w-4 bg-white/40 hover:bg-white/70"}`}
                  />
                ))}
              </div>
              <div className="ml-auto flex gap-2">
                <button onClick={() => goToSlide(-1)} aria-label="Previous slide" className="grid h-10 w-10 place-items-center rounded-full border border-white/25 text-white transition hover:bg-white/15">
                  <ChevronLeft size={18} />
                </button>
                <button onClick={() => goToSlide(1)} aria-label="Next slide" className="grid h-10 w-10 place-items-center rounded-full border border-white/25 text-white transition hover:bg-white/15">
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>

          <div className="absolute bottom-7 right-8 z-10 hidden items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-white backdrop-blur-lg md:flex">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#d7f3a9] text-[#245d31]"><Leaf size={20} /></div>
            <div><p className="text-xs font-bold">A fresher way to shop</p><p className="mt-0.5 text-[10px] text-white/65">{activeSlide.accent}</p></div>
          </div>
        </div>
      </section>

      {/* Benefits strip */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-3 rounded-[1.7rem] border border-[#e8eee5] bg-white p-4 shadow-sm lg:grid-cols-4 lg:gap-0 lg:p-6">
          {benefits.map(({ icon: Icon, title, description }, index) => (
            <motion.div
              key={title}
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.07 }}
              className={`flex gap-3 p-3 lg:px-5 ${index !== 0 ? "lg:border-l lg:border-[#edf1eb]" : ""}`}
            >
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#eff7e9] text-[#398047]"><Icon size={21} /></div>
              <div><h3 className="text-sm font-extrabold text-[#28432d]">{title}</h3><p className="mt-1 text-xs leading-5 text-[#839084]">{description}</p></div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Categories - additional section */}
      <section className="mx-auto max-w-[1440px] px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6d9a68]">Browse by category</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-[#203b27] sm:text-4xl">What are you craving?</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#7b897d]">Find the everyday essentials and fresh favourites for your kitchen.</p>
          </div>
          <a href="/shop" className="hidden items-center gap-2 text-sm font-bold text-[#337640] transition hover:gap-3 sm:inline-flex">All categories <ArrowRight size={17} /></a>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {categories.map((category, index) => (
            <motion.a
              href={`/shop?category=${encodeURIComponent(category.query)}`}
              key={category.name}
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: index * 0.07 }}
              whileHover={reducedMotion ? undefined : { y: -5 }}
              className="group relative aspect-[1/1.05] overflow-hidden rounded-[1.5rem] bg-[#e9f0e6]"
            >
              <Image width={100} height={100} src={`https://images.unsplash.com/${category.image}?auto=format&fit=crop&w=700&q=85`} alt={category.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#102d1c]/85 via-[#102d1c]/10 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#d7f3a9]">{category.subtitle}</p>
                <h3 className="mt-1 text-lg font-extrabold text-white sm:text-xl">{category.name}</h3>
                <span className="mt-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition group-hover:bg-[#d7f3a9] group-hover:text-[#245d31]"><ArrowUpRight size={16} /></span>
              </div>
            </motion.a>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="bg-[#f1f6ed] py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-9 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#6d9a68]">Picked for your basket</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-[#203b27] sm:text-4xl">Popular fresh picks</h2>
              <p className="mt-3 text-sm text-[#7b897d]">Customer favourites, ready for your next basket.</p>
            </div>
            <a href="/shop" className="hidden items-center gap-2 rounded-full border border-[#d5e4d0] bg-white px-5 py-3 text-sm font-bold text-[#337640] transition hover:bg-[#e6f2df] sm:inline-flex">View all <ArrowRight size={16} /></a>
          </div>
          <ProductGrid products={products.slice(0, 8)} loading={loading} error={productError} onAdd={addToCart} emptyTitle="No featured products yet" />
        </div>
      </section>

      {/* Special offers */}
      <section className="mx-auto max-w-[1440px] px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <div className="relative mb-10 overflow-hidden rounded-[1.8rem] bg-[#dff0d3] px-6 py-9 sm:px-10 lg:flex lg:items-center lg:justify-between lg:px-14">
          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#4b874d]"><Sparkles size={13} /> Good things, better prices</span>
            <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-[#214b2b] sm:text-4xl">A little treat for your basket.</h2>
            <p className="mt-3 text-sm leading-6 text-[#55745a]">Explore current discounts and make room for something delicious.</p>
          </div>
          <div className="relative z-10 mt-6 flex items-center gap-3 lg:mt-0">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-white text-[#347540]"><ShoppingBasket size={23} /></div>
            <div><p className="text-sm font-extrabold text-[#214b2b]">Fresh deals, regularly</p><p className="text-xs text-[#66856a]">Don&apos;t miss out on the savings</p></div>
          </div>
          <div className="pointer-events-none absolute -right-8 -top-20 h-64 w-64 rounded-full border-[35px] border-white/25" />
        </div>
        {offers.length > 0 ? (
          <ProductGrid products={offers} loading={false} error="" onAdd={addToCart} emptyTitle="No active offers right now" />
        ) : (
          <div className="rounded-3xl border border-dashed border-[#d8e5d5] bg-white px-6 py-10 text-center">
            <Star className="mx-auto mb-3 text-[#80a681]" size={28} />
            <h3 className="font-bold text-[#28432d]">{loading ? "Finding the latest offers..." : "Fresh offers are coming soon"}</h3>
            <p className="mt-2 text-sm text-[#829084]">Check back soon for discounts on selected groceries.</p>
          </div>
        )}
      </section>

      {/* How it works - additional section */}
      <section className="bg-[#173d25] py-20 text-white lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b9e59b]">Easy as one, two, three</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Fresh groceries, made simple.</h2>
            <p className="mt-4 text-sm leading-7 text-white/65">From browsing to doorstep, your next grocery run is just a few easy steps away.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { number: "01", icon: ShoppingBasket, title: "Choose your groceries", text: "Explore local stores and add your favourite products to your basket." },
              { number: "02", icon: Check, title: "Place your order", text: "Enter your delivery details and choose a convenient payment method." },
              { number: "03", icon: Bike, title: "Enjoy the delivery", text: "Your selected store prepares the order and gets it on its way to you." },
            ].map(({ number, icon: Icon, title, text }, index) => (
              <motion.div
                key={number}
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.12 }}
                className="relative rounded-[1.6rem] border border-white/10 bg-white/[0.055] p-7"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black tracking-[0.18em] text-[#b9e59b]">{number}</span>
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#d7f3a9] text-[#245d31]"><Icon size={22} /></div>
                </div>
                <h3 className="mt-8 text-xl font-extrabold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-white/60">{text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-[1440px] px-4 py-20 sm:px-6 lg:px-10 lg:py-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#eaf4e3] px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -left-12 -top-20 h-52 w-52 rounded-full bg-[#d5eac9]" />
          <div className="pointer-events-none absolute -bottom-24 -right-8 h-64 w-64 rounded-full bg-[#d5eac9]" />
          <div className="relative mx-auto max-w-2xl">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-[#347540] shadow-sm"><Leaf size={26} /></span>
            <h2 className="mt-6 text-3xl font-black tracking-tight text-[#214b2b] sm:text-4xl">Make room for a fresher routine.</h2>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#66806a]">Your everyday groceries, local stores, and fresh finds are waiting. Start filling your basket today.</p>
            <a href="/shop" className="mt-7 inline-flex items-center gap-3 rounded-full bg-[#28733a] px-7 py-4 text-sm font-extrabold text-white shadow-lg shadow-[#28733a]/15 transition hover:-translate-y-1 hover:bg-[#1e5a2d]">Start shopping <ArrowRight size={18} /></a>
          </div>
        </div>
      </section>

    </main>
  );
}
