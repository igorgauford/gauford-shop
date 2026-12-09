import { useState, useEffect, useRef } from "react";
import { gsap } from "gsap";
import { Spinner } from "@nextui-org/react";

interface ComponentProps {
  children: React.ReactNode;
}

export default function SeaBackground({ children }: ComponentProps) {
  const [windowWidth, setWindowWidth] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const imageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const loadImage = () => {
      const img = new Image();
      const backgroundImage =
        windowWidth <= 768
          ? "/kakele/background-mobile.png"
          : "/kakele/background.png";

      img.src = backgroundImage;
      img.onload = () => {
        setIsLoading(false);
        gsap.to(imageRef.current, { opacity: 1, duration: 1 });
      };
    };

    loadImage();
  }, [windowWidth]);

  const backgroundImage =
    windowWidth <= 768
      ? "/kakele/background-mobile.png"
      : "/kakele/background.png";

  return (
    <div
      className="bg-gray-400"
      style={{
        position: "relative",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
      }}
    >
      {isLoading && (
        <div
          className="absolute left-0 top-0 flex h-full w-full items-center justify-center"
          style={{ backgroundColor: "#0b0817" }}
        >
          <Spinner />
        </div>
      )}
      <div
        ref={imageRef}
        style={{
          backgroundImage: `url(${backgroundImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          position: "absolute",
          top: 0,
          left: 0,
          height: "100%",
          width: "100%",
          opacity: isLoading ? 0 : 1,
        }}
      />
      {children}
    </div>
  );
}
