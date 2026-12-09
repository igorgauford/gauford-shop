import { useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import ProductCard, {
  ProductCardDisabled,
} from "@/components/shop/ProductCard";
import { GenericProduct } from "@/types";

export default function Carousel({ products }: { products: GenericProduct[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: "center",
  });

  const [emblaThumbsRef, emblaThumbsApi] = useEmblaCarousel({
    containScroll: "keepSnaps",
    dragFree: true,
  });

  const [selectedIndex, setSelectedIndex] = useState(0);

  const updateCurrent = () => {
    if (!emblaApi || !emblaThumbsApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    emblaThumbsApi.scrollTo(emblaApi.selectedScrollSnap());
  };

  const handlePrevious = () => {
    emblaApi?.scrollPrev();

    updateCurrent();
  };

  const handleNext = () => {
    emblaApi?.scrollNext();

    updateCurrent();
  };

  const handleThumbClick = (index: number) => {
    if (!emblaApi || !emblaThumbsApi) return;
    emblaApi.scrollTo(index);

    updateCurrent();
  };

  return (
    <div className="container mx-auto max-w-xl space-y-8 rounded-2xl drop-shadow-2xl p-6">
      <div className="relative">
        {/* <button
          onClick={handlePrevious}
          className="absolute left-[-1rem] top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-md"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="h-5 w-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 19.5L8.25 12l7.5-7.5"
            />
          </svg>
        </button>
        <button
          onClick={handleNext}
          className="absolute right-[-1rem] top-1/2 z-10 flex h-8 w-8  -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-md"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="h-5 w-5 rotate-180"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 19.5L8.25 12l7.5-7.5"
            />
          </svg>
        </button> */}
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex gap-8">
            {products &&
              products.map((product, index) => (
                <>
                  {product.disabled ? (
                    <ProductCardDisabled
                      key={index}
                      item={product}
                      index={index}
                    />
                  ) : (
                    <ProductCard key={index} item={product} index={index} />
                  )}
                </>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
